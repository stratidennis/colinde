const button = document.getElementById('fullscreen');
const help = document.getElementById('screen-help');
const root = document.documentElement;
const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)');
const active = () => document.fullscreenElement || document.webkitFullscreenElement;

function updateButton() {
  const full = !!active();
  const canEnter = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
  button.hidden = !full && !canEnter && (navigator.standalone || standalone.matches);
  button.setAttribute('aria-pressed', String(full));
  button.title = full ? 'Ieși din ecranul complet' : 'Ecran complet';
}

function showHelp() {
  document.getElementById('apple-help').hidden = !appleMobile;
  document.getElementById('other-help').hidden = appleMobile;
  if (!help.open) help.showModal();
}

button.addEventListener('click', async () => {
  try {
    if (active()) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else document.webkitExitFullscreen();
    } else if (document.fullscreenEnabled && root.requestFullscreen) {
      await root.requestFullscreen({ navigationUI: 'hide' });
    } else if (document.webkitFullscreenEnabled && root.webkitRequestFullscreen) {
      root.webkitRequestFullscreen();
    } else {
      showHelp();
    }
  } catch {
    showHelp();
  }
});
document.addEventListener('fullscreenchange', updateButton);
document.addEventListener('webkitfullscreenchange', updateButton);
document.addEventListener('webkitfullscreenerror', showHelp);
standalone.addEventListener?.('change', updateButton);
document.getElementById('dismiss').onclick = () => help.close();
updateButton();
