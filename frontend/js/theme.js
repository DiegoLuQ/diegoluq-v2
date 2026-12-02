/**
 * Sistema de Temas (Light / Dark / System) sin parpadeos (Anti-FOUC)
 * Debe cargarse en el <head> antes del renderizado del body.
 */
(function () {
  var STORAGE_KEY = 'dl-theme';
  var VALID_MODES = ['light', 'dark', 'system'];

  function getSystemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function getSavedMode() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      return VALID_MODES.indexOf(saved) !== -1 ? saved : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function applyTheme(mode) {
    var resolved = mode === 'system' ? getSystemTheme() : mode;
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-theme-mode', mode);
    document.documentElement.style.colorScheme = resolved;
  }

  // Aplicar inmediatamente antes del primer pintado
  var initialMode = getSavedMode();
  applyTheme(initialMode);

  // Escuchar cambios del sistema operativo si está en modo 'system'
  if (window.matchMedia) {
    var mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    var onMediaChange = function () {
      if (getSavedMode() === 'system') {
        applyTheme('system');
        syncThemeControls('system');
      }
    };
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', onMediaChange);
    } else if (mediaQuery.addListener) {
      mediaQuery.addListener(onMediaChange);
    }
  }

  function syncThemeControls(mode) {
    var buttons = document.querySelectorAll('[data-theme-value]');
    buttons.forEach(function (btn) {
      var isSelected = btn.getAttribute('data-theme-value') === mode;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });
  }

  function setThemeMode(mode) {
    if (VALID_MODES.indexOf(mode) === -1) return;
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch (e) {
      // Ignorar si localStorage no está disponible
    }
    applyTheme(mode);
    syncThemeControls(mode);
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncThemeControls(getSavedMode());
    document.querySelectorAll('[data-theme-value]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setThemeMode(btn.getAttribute('data-theme-value'));
      });
    });
  });

  window.__dlTheme = {
    setMode: setThemeMode,
    getMode: getSavedMode
  };
})();
