/* Optional motion: static content and native navigation remain the baseline. */
(() => {
  'use strict';

  const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

  function mediaListener(query, callback) {
    if (!query) return () => {};
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', callback);
      return () => query.removeEventListener('change', callback);
    }
    if (typeof query.addListener === 'function') {
      query.addListener(callback);
      return () => query.removeListener(callback);
    }
    return () => {};
  }

  function enhance(allowMotion, allowIntro) {
    const root = document.documentElement;
    const cleanup = [];
    const timers = new Set();
    const frames = new Set();
    const scrollUpdates = [];
    const layoutUpdates = [];
    let disposed = false;
    let scrollFrame = 0;
    let layoutChanged = true;

    function on(target, event, handler, options) {
      if (!target) return;
      target.addEventListener(event, handler, options);
      cleanup.push(() => target.removeEventListener(event, handler, options));
    }

    function later(callback, delay) {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        if (!disposed) callback();
      }, delay);
      timers.add(timer);
      return timer;
    }

    function cancelTimer(timer) {
      window.clearTimeout(timer);
      timers.delete(timer);
    }

    function frame(callback) {
      const id = window.requestAnimationFrame(() => {
        frames.delete(id);
        if (!disposed) callback();
      });
      frames.add(id);
      return id;
    }

    function cancelFrame(id) {
      window.cancelAnimationFrame(id);
      frames.delete(id);
    }

    function scheduleUpdate(resize = false) {
      layoutChanged = layoutChanged || resize;
      if (scrollFrame || disposed || document.hidden) return;
      scrollFrame = frame(() => {
        scrollFrame = 0;
        if (layoutChanged) {
          layoutUpdates.forEach((update) => update());
          layoutChanged = false;
        }
        scrollUpdates.forEach((update) => update());
      });
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      frames.forEach((id) => window.cancelAnimationFrame(id));
      cleanup.reverse().forEach((remove) => remove());
      root.classList.remove('motion-ready', 'intro-ready');
    }

    try {
      if (allowMotion) root.classList.add('motion-ready');
      const header = document.querySelector('.site-header');
      const navigation = document.getElementById('site-nav');
      const menuButton = document.getElementById('menu-toggle');

      /* Short entry animation; skip deep links and restored scroll positions. */
      if (allowMotion && allowIntro && window.scrollY < 8 && !window.location.hash) {
        root.classList.add('intro-ready');
        later(() => root.classList.remove('intro-ready'), 1100);

        document.querySelectorAll('[data-typewriter]').forEach((element) => {
          if (typeof element.replaceChildren !== 'function'
            || element.getBoundingClientRect().top >= window.innerHeight) return;
          const original = Array.from(element.childNodes);
          const visual = document.createElement('span');
          visual.className = 'typewriter-visual';
          visual.setAttribute('aria-hidden', 'true');
          original.forEach((node) => visual.append(node.cloneNode(true)));

          const readable = visual.cloneNode(true);
          readable.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
          const accessible = document.createElement('span');
          accessible.className = 'sr-only';
          accessible.textContent = readable.textContent.replace(/\s+/g, ' ').trim();

          const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT);
          const textNodes = [];
          while (walker.nextNode()) textNodes.push(walker.currentNode);
          const count = textNodes.reduce((sum, node) => sum
            + Array.from(node.textContent).filter((character) => !/\s/.test(character)).length, 0);
          let index = 0;
          let lastCharacter = null;
          textNodes.forEach((node) => {
            const fragment = document.createDocumentFragment();
            Array.from(node.textContent).forEach((character) => {
              if (/\s/.test(character)) {
                fragment.append(document.createTextNode(character));
                return;
              }
              const span = document.createElement('span');
              span.className = 'type-character';
              span.textContent = character;
              span.style.setProperty('--type-delay', `${Math.round(70 + index * 710 / Math.max(1, count - 1))}ms`);
              index += 1;
              fragment.append(span);
              lastCharacter = span;
            });
            node.replaceWith(fragment);
          });

          let restored = false;
          const restore = () => {
            if (restored) return;
            restored = true;
            element.replaceChildren(...original);
          };
          cleanup.push(restore);
          element.replaceChildren(accessible, visual);
          if (lastCharacter) on(lastCharacter, 'animationend', restore, { once: true });
          later(restore, 1000);
        });
      }

      /* Reveal only content wholly below the initial viewport. */
      if (allowMotion && typeof window.IntersectionObserver === 'function') {
        const targets = Array.from(document.querySelectorAll('[data-reveal]'))
          .filter((element) => !element.parentElement?.closest('[data-reveal]'));
        const pending = new Set();
        const revealTimers = new Map();
        let observer = null;

        function finishReveal(element) {
          if (revealTimers.has(element)) cancelTimer(revealTimers.get(element));
          revealTimers.delete(element);
          pending.delete(element);
          element.classList.remove('reveal-pending', 'is-revealed');
          element.style.removeProperty('--reveal-delay');
          observer?.unobserve(element);
        }

        function revealNow(node) {
          if (!(node instanceof Element)) return;
          const target = node.closest('[data-reveal]');
          if (target) finishReveal(target);
        }

        function hashTarget(hash) {
          try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
          catch { return null; }
        }

        cleanup.push(() => {
          observer?.disconnect();
          targets.forEach(finishReveal);
        });

        try {
          observer = new IntersectionObserver((entries) => {
            entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
              if (!pending.has(target)) return;
              observer.unobserve(target);
              const group = target.closest('[data-reveal-group]');
              const siblings = group ? targets.filter((item) => item.closest('[data-reveal-group]') === group) : [];
              const delay = group ? Math.min(Math.max(siblings.indexOf(target), 0) * 70, 140) : 0;
              target.style.setProperty('--reveal-delay', `${delay}ms`);
              target.classList.add('is-revealed');
              revealTimers.set(target, later(() => finishReveal(target), 850 + delay));
            });
          }, { threshold: 0, rootMargin: '0px 0px -24px 0px' });

          targets.forEach((element) => {
            if (element.getClientRects().length && element.getBoundingClientRect().top >= window.innerHeight) {
              pending.add(element);
              element.classList.add('reveal-pending');
              observer.observe(element);
            }
          });
          revealNow(hashTarget(window.location.hash));
          revealNow(document.activeElement);
          on(document, 'focusin', (event) => revealNow(event.target));
          on(window, 'hashchange', () => revealNow(hashTarget(window.location.hash)));
          on(document, 'click', (event) => {
            const anchor = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
            if (anchor) revealNow(hashTarget(anchor.getAttribute('href')));
          }, true);
          on(document, 'transitionend', (event) => {
            if (event.target instanceof Element && event.target.classList.contains('is-revealed')
              && (event.propertyName === 'opacity' || event.propertyName === 'transform')) {
              finishReveal(event.target);
            }
          });
        } catch {
          observer?.disconnect();
          targets.forEach(finishReveal);
        }
      }

      if (allowMotion && header) {
        let lastY = window.scrollY;
        let direction = 0;
        let distance = 0;
        let keyboardMode = false;
        const showHeader = () => header.classList.remove('is-hidden');
        cleanup.push(showHeader);
        on(document, 'focusin', () => { if (header.contains(document.activeElement)) showHeader(); });
        on(document, 'keydown', (event) => {
          if (['Tab', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
            keyboardMode = true;
            showHeader();
          }
        });
        on(document, 'pointerdown', () => { keyboardMode = false; }, { passive: true });
        scrollUpdates.push(() => {
          const y = Math.max(0, window.scrollY);
          const delta = y - lastY;
          lastY = y;
          if (y < header.offsetHeight + 32 || keyboardMode || header.contains(document.activeElement)
            || menuButton?.getAttribute('aria-expanded') === 'true') {
            showHeader();
            distance = 0;
            return;
          }
          if (Math.abs(delta) < 1) return;
          const nextDirection = delta > 0 ? 1 : -1;
          distance = nextDirection === direction ? distance + Math.abs(delta) : Math.abs(delta);
          direction = nextDirection;
          if (direction === 1 && distance > 38) header.classList.add('is-hidden');
          if (direction === -1 && distance > 20) showHeader();
        });
      }

      /* A transform-only underline supplements the existing current-page link. */
      if (allowMotion && navigation) {
        const indicator = document.createElement('span');
        indicator.className = 'nav-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        indicator.hidden = true;
        navigation.append(indicator);
        const active = navigation.querySelector('a[aria-current="page"]');
        let hovered = null;

        function positionNavigation() {
          const focused = navigation.contains(document.activeElement)
            ? document.activeElement.closest('a') : null;
          const target = focused || hovered || active;
          const visible = window.innerWidth > 760 && target && navigation.getClientRects().length;
          indicator.hidden = !visible;
          navigation.classList.toggle('has-nav-indicator', Boolean(visible));
          if (!visible) return;
          const rect = target.getBoundingClientRect();
          const navRect = navigation.getBoundingClientRect();
          indicator.style.transform = `translateX(${rect.left - navRect.left}px) scaleX(${rect.width})`;
        }

        navigation.querySelectorAll('a').forEach((anchor) => {
          on(anchor, 'pointerenter', () => { hovered = anchor; positionNavigation(); });
        });
        on(navigation, 'pointerleave', () => { hovered = null; positionNavigation(); });
        on(navigation, 'focusin', positionNavigation);
        on(navigation, 'focusout', () => later(positionNavigation, 0));
        layoutUpdates.push(positionNavigation);
        cleanup.push(() => { indicator.remove(); navigation.classList.remove('has-nav-indicator'); });
      }

      if (menuButton && typeof MutationObserver === 'function') {
        const menuObserver = new MutationObserver(() => {
          if (menuButton.getAttribute('aria-expanded') === 'true') header?.classList.remove('is-hidden');
          scheduleUpdate(true);
        });
        menuObserver.observe(menuButton, { attributes: true, attributeFilter: ['aria-expanded'] });
        cleanup.push(() => menuObserver.disconnect());
      }

      /* Scrollspy remains useful with reduced motion; only its indicator moves. */
      document.querySelectorAll('.case-nav').forEach((caseNav) => {
        const items = Array.from(caseNav.querySelectorAll('a[href^="#"]')).map((anchor) => {
          let section = null;
          try { section = document.getElementById(decodeURIComponent(anchor.hash.slice(1))); } catch { /* Invalid fragment. */ }
          return { anchor, section, original: anchor.getAttribute('aria-current'), anchorOffset: 0 };
        }).filter((item) => item.section);
        if (!items.length) return;
        const indicator = allowMotion ? document.createElement('span') : null;
        if (indicator) {
          indicator.className = 'case-nav-indicator';
          indicator.setAttribute('aria-hidden', 'true');
          caseNav.append(indicator);
        }
        let selected = null;

        function measureCaseOffsets() {
          const padding = parseFloat(window.getComputedStyle(root).scrollPaddingTop) || 0;
          items.forEach((item) => {
            const margin = parseFloat(window.getComputedStyle(item.section).scrollMarginTop) || 0;
            // Native fragment navigation combines the scroll container's padding
            // with the destination's margin; include a small rounding tolerance.
            item.anchorOffset = padding + margin + 4;
          });
        }

        function updateCaseNavigation() {
          const top = Math.max((header?.offsetHeight || 0) + 28, Math.min(window.innerHeight * 0.3, 180));
          let current = items[0];
          items.forEach((item) => {
            if (item.section.getBoundingClientRect().top <= Math.max(top, item.anchorOffset)) current = item;
          });
          if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) current = items[items.length - 1];
          if (selected !== current) {
            items.forEach(({ anchor }) => anchor.removeAttribute('aria-current'));
            current.anchor.setAttribute('aria-current', 'location');
            selected = current;
          }
          if (indicator) {
            indicator.hidden = window.innerWidth <= 760;
            if (!indicator.hidden) {
              const anchorRect = current.anchor.getBoundingClientRect();
              const navRect = caseNav.getBoundingClientRect();
              indicator.style.transform = `translateY(${anchorRect.top - navRect.top}px) scaleY(${anchorRect.height})`;
            }
          }
        }

        layoutUpdates.push(measureCaseOffsets);
        scrollUpdates.push(updateCaseNavigation);
        cleanup.push(() => {
          indicator?.remove();
          items.forEach(({ anchor, original }) => {
            if (original === null) anchor.removeAttribute('aria-current');
            else anchor.setAttribute('aria-current', original);
          });
        });
      });

      if (allowMotion) {
        document.querySelectorAll('.experience-list').forEach((list) => {
          const track = document.createElement('span');
          const progress = document.createElement('span');
          track.className = 'timeline-track';
          track.setAttribute('aria-hidden', 'true');
          progress.className = 'timeline-progress';
          track.append(progress);
          list.append(track);
          scrollUpdates.push(() => {
            const rect = track.getBoundingClientRect();
            const amount = clamp((window.innerHeight * 0.72 - rect.top) / Math.max(1, rect.height), 0, 1);
            progress.style.setProperty('--timeline-progress', amount.toFixed(4));
          });
          cleanup.push(() => track.remove());
        });
      }

      /* Fine-pointer effects have no idle animation loop and keep the native cursor. */
      if (allowMotion && typeof window.matchMedia === 'function') {
        const finePointer = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
        let stopPointer = () => {};

        function configurePointer() {
          stopPointer();
          stopPointer = () => {};
          if (!finePointer.matches) return;
          const removers = [];
          const cards = Array.from(document.querySelectorAll('.project-card'));
          const glow = document.createElement('span');
          glow.className = 'cursor-glow';
          glow.setAttribute('aria-hidden', 'true');
          document.body.append(glow);
          let pointerFrame = 0;
          let lastPointer = null;
          let tilted = null;
          let cardRect = null;
          let alive = true;

          function pointerOn(target, name, handler) {
            target.addEventListener(name, handler, { passive: true });
            removers.push(() => target.removeEventListener(name, handler));
          }

          function resetTilt() {
            if (tilted) {
              tilted.classList.remove('is-tilting');
              tilted.style.removeProperty('--tilt-x');
              tilted.style.removeProperty('--tilt-y');
            }
            tilted = null;
            cardRect = null;
          }

          function hidePointer() {
            glow.classList.remove('is-visible');
            lastPointer = null;
            if (pointerFrame) cancelFrame(pointerFrame);
            pointerFrame = 0;
            resetTilt();
          }

          pointerOn(document, 'pointermove', (event) => {
            if (event.pointerType === 'touch') return;
            const candidate = event.target instanceof Element ? event.target.closest('.project-card') : null;
            const card = candidate && !candidate.classList.contains('reveal-pending') ? candidate : null;
            if (card !== tilted) {
              resetTilt();
              if (card) {
                tilted = card;
                cardRect = card.getBoundingClientRect();
              }
            }
            lastPointer = { x: event.clientX, y: event.clientY };
            if (pointerFrame) return;
            pointerFrame = frame(() => {
              pointerFrame = 0;
              if (!alive || !lastPointer || document.hidden) return;
              const x = clamp(lastPointer.x, 24, document.documentElement.clientWidth - 24);
              const y = clamp(lastPointer.y, 24, document.documentElement.clientHeight - 24);
              glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
              glow.classList.add('is-visible');
              if (tilted && cardRect && !tilted.classList.contains('reveal-pending')) {
                const tiltX = clamp((0.5 - (lastPointer.y - cardRect.top) / cardRect.height) * 4, -2, 2);
                const tiltY = clamp(((lastPointer.x - cardRect.left) / cardRect.width - 0.5) * 4, -2, 2);
                tilted.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
                tilted.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
                tilted.classList.add('is-tilting');
              }
            });
          });

          cards.forEach((card) => {
            pointerOn(card, 'pointerenter', (event) => {
              if (event.pointerType === 'touch' || card.classList.contains('reveal-pending')) return;
              resetTilt();
              tilted = card;
              cardRect = card.getBoundingClientRect();
            });
            pointerOn(card, 'pointerleave', resetTilt);
          });
          pointerOn(document.documentElement, 'pointerleave', hidePointer);
          pointerOn(window, 'blur', hidePointer);
          pointerOn(window, 'scroll', resetTilt);
          pointerOn(window, 'resize', hidePointer);
          pointerOn(document, 'visibilitychange', hidePointer);

          stopPointer = () => {
            alive = false;
            hidePointer();
            removers.forEach((remove) => remove());
            glow.remove();
          };
        }

        cleanup.push(() => stopPointer());
        cleanup.push(mediaListener(finePointer, configurePointer));
        configurePointer();
      }

      on(window, 'scroll', () => scheduleUpdate(), { passive: true });
      on(window, 'resize', () => scheduleUpdate(true), { passive: true });
      on(window, 'load', () => scheduleUpdate(true), { once: true });
      on(document, 'visibilitychange', () => {
        if (!document.hidden) scheduleUpdate(true);
        else header?.classList.remove('is-hidden');
      });
      scheduleUpdate(true);
      return dispose;
    } catch {
      // Failure in an optional enhancement must never leave content hidden.
      dispose();
      return () => {};
    }
  }

  function initialize() {
    if (typeof window.requestAnimationFrame !== 'function') return;
    const reduced = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let stop = () => {};
    let firstVisit = true;
    let suspended = false;

    function refresh() {
      stop();
      if (suspended) return;
      stop = enhance(!reduced?.matches, firstVisit);
      firstVisit = false;
    }

    mediaListener(reduced, refresh);
    window.addEventListener('pagehide', () => { suspended = true; stop(); });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) { suspended = false; refresh(); }
    });
    refresh();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})();
