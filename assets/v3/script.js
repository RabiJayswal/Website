/* Shared, dependency-free interactions for every portfolio page. */
(() => {
  'use strict';

  const THEME_KEY = 'rj-theme';
  const isTheme = (value) => value === 'light' || value === 'dark';

  function listenToMediaQuery(query, callback) {
    if (!query) return;
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', callback);
    } else if (typeof query.addListener === 'function') {
      query.addListener(callback);
    }
  }

  function initialize() {
    const root = document.documentElement;
    const themeButton = document.getElementById('theme-toggle');
    const themeLabel = themeButton?.querySelector('.theme-label');
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const systemThemeQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;
    let preference = null;

    try {
      const storedTheme = window.localStorage.getItem(THEME_KEY);
      if (isTheme(storedTheme)) preference = storedTheme;
    } catch {
      // Keep this visit's selection in memory if storage is unavailable.
    }

    function systemTheme() {
      if (systemThemeQuery) return systemThemeQuery.matches ? 'dark' : 'light';
      return isTheme(root.dataset.theme) ? root.dataset.theme : 'light';
    }

    function applyTheme(theme) {
      root.dataset.theme = theme;
      const dark = theme === 'dark';
      const label = `Switch to ${dark ? 'light' : 'dark'} mode`;

      if (themeButton) {
        themeButton.setAttribute('aria-label', label);
        themeButton.setAttribute('aria-pressed', String(dark));
        themeButton.title = label;
      }
      if (themeLabel) themeLabel.textContent = dark ? 'Light' : 'Dark';
      if (themeColor) themeColor.content = dark ? '#111a18' : '#f6f5ef';
    }

    applyTheme(preference || systemTheme());

    themeButton?.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(preference);
      try {
        window.localStorage.setItem(THEME_KEY, preference);
      } catch {
        // Do not prevent switching themes in private or restricted contexts.
      }
    });

    listenToMediaQuery(systemThemeQuery, () => {
      if (!preference) applyTheme(systemTheme());
    });

    window.addEventListener('storage', (event) => {
      if (event.key !== THEME_KEY && event.key !== null) return;
      preference = isTheme(event.newValue) ? event.newValue : null;
      applyTheme(preference || systemTheme());
    });

    const menuButton = document.getElementById('menu-toggle');
    const navigation = document.getElementById('site-nav');

    if (menuButton && navigation) {
      const menuLabel = menuButton.querySelector('.menu-label');

      function setMenu(open, restoreFocus = false) {
        navigation.classList.toggle('is-open', open);
        menuButton.setAttribute('aria-expanded', String(open));
        if (menuLabel) menuLabel.textContent = open ? 'Close' : 'Menu';
        if (restoreFocus) menuButton.focus();
      }

      function menuIsOpen() {
        return menuButton.getAttribute('aria-expanded') === 'true';
      }

      setMenu(false);

      menuButton.addEventListener('click', () => setMenu(!menuIsOpen()));

      navigation.addEventListener('click', (event) => {
        if (event.target instanceof Element && event.target.closest('a[href]')) {
          setMenu(false);
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menuIsOpen()) {
          setMenu(false, true);
        }
      });

      document.addEventListener('click', (event) => {
        if (menuIsOpen()
          && !navigation.contains(event.target)
          && !menuButton.contains(event.target)) {
          setMenu(false);
        }
      });

      const desktopQuery = typeof window.matchMedia === 'function'
        ? window.matchMedia('(min-width: 761px)')
        : null;
      listenToMediaQuery(desktopQuery, (event) => {
        if (event.matches) setMenu(false);
      });
    }

    document.querySelectorAll('[data-year]').forEach((element) => {
      element.textContent = String(new Date().getFullYear());
    });

    document.querySelectorAll('[data-print-cv]').forEach((button) => {
      button.addEventListener('click', () => window.print());
    });

    const copyStatus = document.getElementById('copy-status');

    function offerManualCopy(email) {
      const emailElement = Array.from(document.querySelectorAll('a[href^="mailto:"]'))
        .find((element) => element.textContent.includes(email)
          && element.getClientRects().length > 0);
      const selection = window.getSelection();

      if (emailElement && selection) {
        const range = document.createRange();
        range.selectNodeContents(emailElement);
        selection.removeAllRanges();
        selection.addRange(range);
        if (copyStatus) {
          copyStatus.textContent = 'Email selected. Use your device’s Copy command.';
        }
      } else if (copyStatus) {
        copyStatus.textContent = `Copy this email address: ${email}`;
      }
    }

    document.querySelectorAll('[data-copy-email]').forEach((button) => {
      button.addEventListener('click', async () => {
        const email = button.dataset.copyEmail;
        if (!email) return;

        button.disabled = true;
        if (copyStatus) copyStatus.textContent = '';

        try {
          if (!window.isSecureContext || !navigator.clipboard?.writeText) {
            offerManualCopy(email);
            return;
          }
          await navigator.clipboard.writeText(email);
          if (copyStatus) copyStatus.textContent = 'Email address copied.';
        } catch {
          offerManualCopy(email);
        } finally {
          button.disabled = false;
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
