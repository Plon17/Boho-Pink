(function () {
  'use strict';

  const toggle = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const mobileLinks = drawer ? drawer.querySelectorAll('.mobile-nav-link') : [];
  const desktopBreakpoint = window.matchMedia('(min-width: 768px)');
  const yearEl = document.getElementById('year');

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  if (!toggle || !drawer || !backdrop) {
    return;
  }

  let isOpen = false;
  let closeTimer = null;

  function openMenu() {
    if (isOpen) return;
    isOpen = true;
    window.clearTimeout(closeTimer);

    drawer.hidden = false;
    backdrop.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('menu-open');

    // Trigger CSS transition on next frame
    window.requestAnimationFrame(function () {
      drawer.classList.add('is-open');
      backdrop.classList.add('is-open');
    });
  }

  function closeMenu(immediate) {
    if (!isOpen) return;
    isOpen = false;

    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-open');
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');

    if (immediate) {
      drawer.hidden = true;
      backdrop.hidden = true;
      return;
    }

    closeTimer = window.setTimeout(function () {
      if (!isOpen) {
        drawer.hidden = true;
        backdrop.hidden = true;
      }
    }, 220);
  }

  toggle.addEventListener('click', function () {
    if (isOpen) {
      closeMenu(false);
    } else {
      openMenu();
    }
  });

  backdrop.addEventListener('click', function () {
    closeMenu(false);
  });

  mobileLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      closeMenu(false);
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && isOpen) {
      closeMenu(false);
      toggle.focus();
    }
  });

  desktopBreakpoint.addEventListener('change', function (event) {
    if (event.matches && isOpen) {
      closeMenu(true);
    }
  });
})();
