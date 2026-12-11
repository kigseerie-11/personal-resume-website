/* ==========================================================================
   Personal Portfolio — Vanilla JS
   Скрипт отвечает за меню, активную навигацию, появление секций,
   прогресс прокрутки, часы и небольшие интерактивные детали.
   ========================================================================== */
'use strict';

(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------------
     1. Мобильное меню
     ------------------------------------------------------------------------ */
  const nav = $('#primary-nav');
  const menuToggle = $('[data-menu-toggle]');
  const menuLabel = $('[data-menu-label]');
  const brand = $('.brand');
  const mobileNavQuery = window.matchMedia('(max-width: 980px)');
  let lastFocusedElement = null;

  const isMenuOpen = () => Boolean(nav && nav.classList.contains('is-open'));

  const getMenuFocusables = () => {
    if (!nav) return [];
    const elements = [
      brand,
      ...$$('a[href], button:not([disabled])', nav),
      menuToggle,
    ].filter(Boolean);

    return elements.filter((element) => element.getClientRects().length > 0);
  };

  const openMenu = () => {
    if (!nav || !menuToggle) return;
    lastFocusedElement = document.activeElement;
    document.body.classList.add('menu-open');
    nav.classList.add('is-open');
    menuToggle.setAttribute('aria-expanded', 'true');
    if (menuLabel) menuLabel.textContent = 'Закрыть';

    const firstLink = $('a[href]', nav);
    if (firstLink) firstLink.focus({ preventScroll: true });
  };

  const closeMenu = (restoreFocus = true) => {
    if (!nav || !menuToggle) return;
    document.body.classList.remove('menu-open');
    nav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    if (menuLabel) menuLabel.textContent = 'Меню';

    if (restoreFocus) {
      const focusTarget =
        lastFocusedElement instanceof HTMLElement &&
        lastFocusedElement !== document.body
          ? lastFocusedElement
          : menuToggle;

      focusTarget.focus({ preventScroll: true });
    }
  };

  if (nav && menuToggle) {
    menuToggle.addEventListener('click', () => {
      if (isMenuOpen()) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    $$('a[href^="#"]', nav).forEach((link) => {
      link.addEventListener('click', () => closeMenu());
    });

    brand?.addEventListener('click', () => {
      if (isMenuOpen()) closeMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (!isMenuOpen()) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusables = getMenuFocusables();
      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      } else if (!focusables.includes(active)) {
        event.preventDefault();
        first.focus();
      }
    });

    // При переходе на десктоп меню должно закрыться без возврата фокуса.
    mobileNavQuery.addEventListener('change', (event) => {
      if (!event.matches && isMenuOpen()) closeMenu(false);
    });
  }

  /* ------------------------------------------------------------------------
     2. Прокрутка: тень шапки, прогресс, активный раздел, кнопка «наверх»
     ------------------------------------------------------------------------ */
  const header = $('[data-header]');
  const progressBar = $('[data-progress]');
  const toTopButton = $('[data-to-top]');
  const sections = $$('main section[id]');
  const navLinks = $$('.nav__link');

  let activeSectionId = null;
  let scrollTicking = false;

  const setActiveLink = (id) => {
    navLinks.forEach((link) => {
      const targetId = (link.getAttribute('href') || '').replace('#', '');
      const isActive = targetId === id;
      link.classList.toggle('is-active', isActive);

      if (isActive) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const updateScrollUI = () => {
    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;
    const documentHeight = document.documentElement.scrollHeight;
    const maxScroll = documentHeight - viewportHeight;
    const progress = maxScroll > 0 ? Math.min(scrollY / maxScroll, 1) : 0;

    header?.classList.toggle('is-scrolled', scrollY > 12);

    if (progressBar) {
      progressBar.style.transform = `scaleX(${progress})`;
    }

    const showToTop = scrollY > viewportHeight * 0.7;
    if (toTopButton) {
      toTopButton.classList.toggle('is-visible', showToTop);
      toTopButton.setAttribute('aria-hidden', String(!showToTop));
    }

    // Активный раздел определяем по линии чуть выше середины экрана.
    const marker = scrollY + Math.min(viewportHeight * 0.36, 320);
    let currentId = '';

    sections.forEach((section) => {
      const sectionTop = section.getBoundingClientRect().top + scrollY;
      if (sectionTop <= marker) currentId = section.id;
    });

    // У самого низа страницы всегда подсвечиваем контакты.
    if (scrollY + viewportHeight >= documentHeight - 4) {
      currentId = 'contacts';
    }

    if (currentId !== activeSectionId) {
      activeSectionId = currentId;
      setActiveLink(currentId);
    }

    scrollTicking = false;
  };

  const requestScrollUpdate = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollUI);
  };

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });
  window.addEventListener('load', requestScrollUpdate);
  updateScrollUI();

  toTopButton?.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion.matches ? 'auto' : 'smooth',
    });
  });

  /* ------------------------------------------------------------------------
     3. Появление элементов при прокрутке
     ------------------------------------------------------------------------ */
  const revealElements = $$('[data-reveal]');

  const showAllRevealed = () => {
    revealElements.forEach((element) => element.classList.add('is-visible'));
  };

  if (prefersReducedMotion.matches || !('IntersectionObserver' in window)) {
    showAllRevealed();
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      {
        rootMargin: '0px 0px -10% 0px',
        threshold: 0.08,
      }
    );

    revealElements.forEach((element) => revealObserver.observe(element));

    if (typeof prefersReducedMotion.addEventListener === 'function') {
      prefersReducedMotion.addEventListener('change', (event) => {
        if (event.matches) {
          revealObserver.disconnect();
          showAllRevealed();
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Часы и год
     ------------------------------------------------------------------------ */
  const clockElement = $('[data-clock]');
  const yearElements = $$('[data-year]');
  const timeFormatter = new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const updateClock = () => {
    if (!clockElement) return;
    clockElement.textContent = timeFormatter.format(new Date());
  };

  if (clockElement) {
    updateClock();
    window.setInterval(updateClock, 30000);
  }

  yearElements.forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  /* ------------------------------------------------------------------------
     5. Курсор-компаньон (только мышь + разрешённая анимация)
     ------------------------------------------------------------------------ */
  const cursor = $('.cursor');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  if (cursor && finePointer.matches && !prefersReducedMotion.matches) {
    let targetX = -100;
    let targetY = -100;
    let currentX = targetX;
    let currentY = targetY;
    let animationFrame = null;
    let hasMoved = false;

    const animateCursor = () => {
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;

      if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
        animationFrame = window.requestAnimationFrame(animateCursor);
      } else {
        animationFrame = null;
      }
    };

    document.addEventListener(
      'pointermove',
      (event) => {
        targetX = event.clientX;
        targetY = event.clientY;

        if (!hasMoved) {
          hasMoved = true;
          currentX = targetX;
          currentY = targetY;
          cursor.classList.add('is-visible');
        }

        if (animationFrame === null) {
          animationFrame = window.requestAnimationFrame(animateCursor);
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerover', (event) => {
      const interactive = event.target.closest('a, button');
      if (interactive) cursor.classList.add('is-active');
    });

    document.addEventListener('pointerout', (event) => {
      const fromInteractive = event.target.closest('a, button');
      const toInteractive = event.relatedTarget
        ? event.relatedTarget.closest('a, button')
        : null;

      if (fromInteractive && !toInteractive) {
        cursor.classList.remove('is-active');
      }
    });

    document.addEventListener('mouseleave', () => {
      cursor.classList.remove('is-visible', 'is-active');
    });

    window.addEventListener('blur', () => {
      cursor.classList.remove('is-visible', 'is-active');
    });
  }
})();
