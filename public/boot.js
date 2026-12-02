try {
  var saved = localStorage.getItem('busybee-theme');
  if (saved === 'light' || saved === 'dark') {
    document.documentElement.setAttribute('data-theme', saved);
  }
} catch (_e) {
  // ignore storage restriction
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/busybee-video/sw.js', { scope: '/busybee-video/' }).catch(function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  });
}
