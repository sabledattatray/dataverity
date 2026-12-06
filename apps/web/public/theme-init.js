/* global window, document */
(function () {
  var root = document.documentElement;
  root.classList.add('dv-no-transition');
  try {
    var stored = window.localStorage.getItem('dataverity-theme');
    var theme = stored === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', theme);
  } catch {
    root.setAttribute('data-theme', 'light');
  }
  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () {
      root.classList.remove('dv-no-transition');
    });
  });
})();
