# LAB137 Android signing standard

**Owner-controlled, persistent release key.** All new permanent LAB137 Android builds use one long-lived, password-protected PKCS12 keystore with alias `lab137-android`. Each app keeps its own unique application ID and monotonically increasing versionCode. Preview/debug builds use separate IDs and are never published as permanent upgrades.

## One-time setup on Damien (Windows)

1. Download and inspect [Initialize-LAB137Signing.ps1](Initialize-LAB137Signing.ps1). Run it from PowerShell:
   ```powershell
   .\Initialize-LAB137Signing.ps1
   ```
   If needed, install GitHub CLI and JDK 17+ using their official installers; the script checks for both. Authenticate through the official GitHub CLI/browser flow. You must have admin access to the targeted repository.
2. Enter a **new** password of at least 16 printable ASCII characters. Save the password in a password manager, not in a message, a Git file, or a plaintext note.
3. Inspect the displayed repository list and public certificate SHA-256. Type `REGISTER` to store the encrypted keystore and password in GitHub Actions secrets. The key remains at `%LOCALAPPDATA%\LAB137\Signing\LAB137-android-signing.p12`. Keep one additional protected/offline backup; losing both copies or the password prevents future sideloaded upgrades.
4. The script triggers the Word Search Android workflow automatically. Its permanent release should be published only after verification of the signing certificate.

For any authorized additional LAB137 Android repo, **reuse the existing key**, and provide the repository names explicitly:
```powershell
.\Initialize-LAB137Signing.ps1 -Repositories Lab137-dev/YourAndroidRepo -SkipWordSearchBuild
```
Never put the keystore, password, or its Base64 representation in Git, Issues, releases, logs, or chat. The GitHub variable contains **only** the public certificate fingerprint. GitHub secrets store the encrypted key data and the password; restrict write access to trusted maintainers and do not use signing secrets in pull-request workflows. This is for LAB137 sideloaded releases; Play App Signing requires separate publishing setup and may use its own keys.

## Build contract

- Repository secrets: `LAB137_ANDROID_KEYSTORE_B64`, `LAB137_ANDROID_KEYSTORE_PASSWORD`.
- Repository variable: `LAB137_ANDROID_CERT_SHA256` (64 lowercase hex characters, public certificate digest). Register the same digest in every authorized app repository.
- CI decodes the key into a temporary file with restricted permissions. Gradle uses `LAB137_ANDROID_KEYSTORE_PATH`, `LAB137_ANDROID_KEYSTORE_PASSWORD`, fixed alias `lab137-android` and PKCS12.
- Require all three values or none; incomplete registration is a build error. Before distributing any permanent APK, run Android SDK `apksigner verify --print-certs` and compare its certificate SHA-256 to the registered digest. Fail closed on mismatch. For subsequent releases, additionally compare the previous permanent APK's certificate and application ID. Preserve previously published, signed binaries; never replace an existing release's APK with a newly signed one.
- Delete temporary key material after the build. Do not upload it with artifacts.
- Local signing: set the keystore path and password in the build process environment (not source). Remove the password environment variable immediately after building.

## Migration of older apps

Earlier LAB137 test APKs were signed by ephemeral CI debug keys. Android does not support upgrading an existing application to an unrelated signing key. For each such app, choose a new permanent package ID **once**, or uninstall the old debug app (which erases its local app data) before installing the permanent signed build. Keep the permanent package ID and signing key for every subsequent update. Existing test builds and their saved data are not touched by this setup. For Crumb Word Search the permanent ID is `com.lab137.tv.wordsearch.release`; its debug previews have distinct version-specific IDs.

Status: bootstrap and CI contract are prepared. A persistent identity exists only after the owner has run the script, secured the backup, and the workflow has verified the resulting permanent APK.
