# LAB137 owner-controlled Android signing bootstrap (Windows PowerShell 5.1+).
# It never writes passwords or private-key bytes to logs, Git, or console.
[CmdletBinding()]
param(
    [string[]]$Repositories = @('Lab137-dev/Lab137-dev.github.io'),
    [string]$KeyDirectory = (Join-Path $env:LOCALAPPDATA 'LAB137\Signing'),
    [switch]$SkipWordSearchBuild
)
$ErrorActionPreference = 'Stop'
$aliasName = 'lab137-android'
$variableName = 'LAB137_ANDROID_CERT_SHA256'
$keystoreSecret = 'LAB137_ANDROID_KEYSTORE_B64'
$passwordSecret = 'LAB137_ANDROID_KEYSTORE_PASSWORD'

foreach ($repo in $Repositories) {
    if ($repo -notmatch '^Lab137-dev/[A-Za-z0-9_.-]+$') {
        throw 'Only repositories in the Lab137-dev GitHub account are accepted.'
    }
}
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    throw 'Install GitHub CLI from https://cli.github.com/ (or winget install --id GitHub.cli -e), reopen PowerShell, then rerun.'
}
$keytool = Get-Command keytool -ErrorAction SilentlyContinue
if (-not $keytool -and $env:JAVA_HOME) {
    $candidate = Join-Path $env:JAVA_HOME 'bin\keytool.exe'
    if (Test-Path $candidate) { $keytool = Get-Item $candidate }
}
if (-not $keytool) {
    throw 'Install a Java JDK 17+ (e.g. winget install --id EclipseAdoptium.Temurin.17.JDK -e), reopen PowerShell, then rerun.'
}
$kt = if ($keytool.Source) { $keytool.Source } else { $keytool.FullName }
$ghPath = (Get-Command gh).Source
# Authentication stays entirely in the user's GitHub CLI/browser. No token is read.
& $ghPath auth status --hostname github.com
if ($LASTEXITCODE -ne 0) {
    Write-Host 'GitHub requires sign-in. Complete its official browser sign-in.'
    & $ghPath auth login --hostname github.com --web --git-protocol https
    if ($LASTEXITCODE -ne 0) { throw 'GitHub sign-in was not completed.' }
}

function Invoke-GhJson([string[]]$Arguments) {
    $result = & $ghPath @Arguments
    if ($LASTEXITCODE -ne 0) { throw ('GitHub command failed: ' + ($Arguments -join ' ')) }
    return ($result | ConvertFrom-Json)
}
function Set-Secret([string]$Name, [string]$Value, [string]$Repo) {
    # Write directly to child stdin (no CLI argument, trailing newline, or file).
    $info = New-Object System.Diagnostics.ProcessStartInfo
    $info.FileName = $ghPath
    $info.Arguments = "secret set $Name --repo $Repo"
    $info.UseShellExecute = $false
    $info.RedirectStandardInput = $true
    $process = [System.Diagnostics.Process]::Start($info)
    try {
        $process.StandardInput.Write($Value)
        $process.StandardInput.Close()
        $process.WaitForExit()
        if ($process.ExitCode -ne 0) { throw "Could not set $Name in $Repo." }
    } finally { $process.Dispose() }
}
function Read-PlainPassword([string]$Prompt) {
    $secure = Read-Host $Prompt -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr); $secure.Dispose() }
}

$keyPath = Join-Path $KeyDirectory 'LAB137-android-signing.p12'
$previous = @{}
# Fail closed on preexisting credentials. Never generate or replace a key
# if a repository already has a different fingerprint (or an unknown key).
foreach ($repo in $Repositories) {
    $vars = Invoke-GhJson @('variable','list','--repo',$repo,'--json','name,value')
    $secrets = Invoke-GhJson @('secret','list','--repo',$repo,'--json','name')
    $stored = @($vars | Where-Object { $_.name -eq $variableName })
    $secretNames = @($secrets | ForEach-Object { $_.name })
    if ($stored.Count -gt 0) {
        if (-not (Test-Path -LiteralPath $keyPath)) {
            throw "A signing identity already exists for $repo. Restore its original encrypted keystore; do not generate a replacement."
        }
        $previous[$repo] = $stored[0].value.ToLowerInvariant().Replace(':','')
    } elseif (($secretNames -contains $keystoreSecret) -or ($secretNames -contains $passwordSecret)) {
        throw "$repo has signing secrets without a registered fingerprint. Stop and recover the existing signing identity."
    }
}

$new = -not (Test-Path -LiteralPath $keyPath)
if ($new) {
    Write-Host "A new password-protected release key will be created at $keyPath"
    Write-Host 'Save the password separately in your password manager. Do not use an existing account password.'
}
$password = Read-PlainPassword 'LAB137 signing password (at least 16 printable ASCII characters, without spaces)'
if ($password -notmatch '^[!-~]{16,}$') { throw 'Use at least 16 printable ASCII characters without spaces.' }
if ($new) {
    $again = Read-PlainPassword 'Confirm signing password'
    if ($again -cne $password) { throw 'Passwords did not match.' }
    $again = $null
}
$env:LAB137_LOCAL_SIGNING_PASSWORD = $password
$certTemp = Join-Path ([System.IO.Path]::GetTempPath()) ('lab137-cert-' + [guid]::NewGuid() + '.der')
try {
    if ($new) {
        New-Item -ItemType Directory -Force -Path $KeyDirectory | Out-Null
        # PKCS12 protects the private key with the password, not merely a filename.
        & $kt -genkeypair -alias $aliasName -keyalg RSA -keysize 4096 -sigalg SHA256withRSA -validity 36500 -storetype PKCS12 -keystore $keyPath '-storepass:env' LAB137_LOCAL_SIGNING_PASSWORD '-keypass:env' LAB137_LOCAL_SIGNING_PASSWORD -dname 'CN=LAB137 Android Release, O=LAB137' -noprompt
        if ($LASTEXITCODE -ne 0) { throw 'Key generation failed. Check the message from keytool.' }
    }
    & $kt -exportcert -alias $aliasName -storetype PKCS12 -keystore $keyPath '-storepass:env' LAB137_LOCAL_SIGNING_PASSWORD -file $certTemp
    if ($LASTEXITCODE -ne 0) { throw 'Could not open the existing keystore. No secrets were changed.' }
    $fingerprint = (Get-FileHash -Algorithm SHA256 -LiteralPath $certTemp).Hash.ToLowerInvariant()
    foreach ($repo in $Repositories) {
        if ($previous.ContainsKey($repo) -and $previous[$repo] -ne $fingerprint) {
            throw "Certificate mismatch for $repo. Restore the original keystore. No secrets were changed."
        }
    }
    Write-Host "Public signing certificate SHA-256: $fingerprint"
    Write-Host "Repositories to configure: $($Repositories -join ', ')"
    Write-Host 'The password-protected keystore and its password will be stored as encrypted GitHub Actions secrets.'
    $approval = Read-Host 'Type REGISTER to continue'
    if ($approval -cne 'REGISTER') { throw 'Registration cancelled; your encrypted local key remains safe.' }
    $base64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($keyPath))
    foreach ($repo in $Repositories) {
        # Register fingerprint first so an interrupted upload can be resumed
        # using this same encrypted keystore; never clobber a different identity.
        & $ghPath variable set $variableName --repo $repo --body $fingerprint
        if ($LASTEXITCODE -ne 0) { throw "Could not register certificate in $repo." }
        Set-Secret $keystoreSecret $base64 $repo
        Set-Secret $passwordSecret $password $repo
        Write-Host "Signing identity registered in $repo."
    }
    Write-Host "Keep $keyPath and an encrypted offline backup. Record its password separately."
    if (-not $SkipWordSearchBuild -and ($Repositories -contains 'Lab137-dev/Lab137-dev.github.io')) {
        & $ghPath workflow run lab137tv-word-search-android.yml --repo Lab137-dev/Lab137-dev.github.io --ref main
        if ($LASTEXITCODE -ne 0) { Write-Warning 'The key is registered. Start the Word Search Android workflow manually from GitHub Actions.' }
        else { Write-Host 'Permanent Word Search build requested. Check GitHub Actions for its verified release.' }
    }
} finally {
    if (Test-Path -LiteralPath $certTemp) { Remove-Item -LiteralPath $certTemp -Force }
    Remove-Item Env:LAB137_LOCAL_SIGNING_PASSWORD -ErrorAction SilentlyContinue
    $password = $null
    $base64 = $null
}
