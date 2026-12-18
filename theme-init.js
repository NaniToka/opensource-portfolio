(function () {
  var STORAGE_KEY = 'theme-preference';
  var meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) return;
  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      meta.content = saved;
    }
  } catch (_) {
    // Ignore storage access failures in restricted browsing modes.
  }
})();
