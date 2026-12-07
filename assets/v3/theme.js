/* Apply the preferred theme before the stylesheet paints the page. */
(() => {
  'use strict';

  const root = document.documentElement;
  let preference = null;

  try {
    const savedTheme = window.localStorage.getItem('rj-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      preference = savedTheme;
    }
  } catch {
    // The theme still works when the browser disallows local storage.
  }

  const systemPrefersDark = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-color-scheme: dark)').matches;

  root.dataset.theme = preference || (systemPrefersDark ? 'dark' : 'light');
  root.classList.add('js');
})();
