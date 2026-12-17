let deferredInstallPrompt = null;

function isAppInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function updateInstallButtons() {
  const topBtn = document.getElementById('btn-install-top');
  const banner = document.getElementById('install-banner');

  if (isAppInstalled()) {
    if (topBtn) topBtn.classList.add('hidden');
    if (banner) banner.classList.add('hidden');
    return;
  }

  if (deferredInstallPrompt) {
    if (topBtn) topBtn.classList.remove('hidden');
    if (banner) banner.classList.remove('hidden');
  }
}

async function triggerAppInstall() {
  if (isAppInstalled()) {
    alert('Chess King pehle se hi app ke roop mein install hai!');
    return;
  }

  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (outcome === 'accepted') {
      updateInstallButtons();
    }
    return;
  }

  // Fallback instructions for iOS Safari or browsers where prompt isn't fired yet
  alert('App install karne ke liye browser menu (⋮ ya Share) se "Add to Home Screen" / "Install App" select karein.');
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updateInstallButtons();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallButtons();
});

document.addEventListener('DOMContentLoaded', () => {
  updateInstallButtons();
});