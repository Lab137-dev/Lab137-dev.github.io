(() => {
  const button = document.getElementById('sanchez-download');
  const status = document.getElementById('sanchez-status');
  const base = '/wallpapers/uss-sanchez/USS-Sanchez-1.8.1';
  const digest = '6f23c60afe1955358302a3733d1d800e7c3ac678828f2343f2802a41bfc00bd2';

  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = 'Preparing download…';
    try {
      const parts = await Promise.all([1, 2].map(async part => {
        const response = await fetch(base + '.part' + part);
        if (!response.ok) throw new Error('Download failed');
        return response.arrayBuffer();
      }));
      const apk = new Blob(parts, {type: 'application/vnd.android.package-archive'});
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await apk.arrayBuffer()));
      if (Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('') !== digest) {
        throw new Error('Incomplete APK');
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(apk);
      link.download = 'USS-Sanchez-1.8.1.apk';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      status.textContent = 'Download started.';
    } catch {
      status.textContent = 'Download failed. Tap to try again.';
    } finally {
      button.disabled = false;
    }
  });
})();
