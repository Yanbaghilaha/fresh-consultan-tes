/* Fresh Consultant — shared behaviour. No build step needed to edit. */
(function () {
  'use strict';

  const FC = (window.FC = window.FC || {});
  const CONFIG = window.FRESH_CONFIG || {};
  const CONTACT = CONFIG.contact || (window.FRESH_DATA && window.FRESH_DATA.contact) || {};

  FC.config = CONFIG;

  FC.escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));

  FC.parseISO = (iso) => new Date(`${iso}T12:00:00`);

  FC.todayISO = () => {
    const now = new Date();
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0')
    ].join('-');
  };

  FC.formatDate = (iso) => {
    if (!iso) return '';
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const [y, m, d] = iso.split('-').map(Number);
    return `${d} ${months[m - 1]} ${y}`;
  };

  FC.formatRange = (start, end) => {
    if (!start) return '';
    if (!end || start === end) return FC.formatDate(start);
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const [sy, sm, sd] = start.split('-').map(Number);
    const [ey, em, ed] = end.split('-').map(Number);
    if (sy === ey && sm === em) return `${sd} – ${ed} ${months[sm - 1]} ${sy}`;
    if (sy === ey) return `${sd} ${months[sm - 1]} – ${ed} ${months[em - 1]} ${sy}`;
    return `${FC.formatDate(start)} – ${FC.formatDate(end)}`;
  };

  FC.upcomingSessions = (course, today = FC.todayISO()) =>
    (course.sessions || [])
      .filter((session) => session.end >= today)
      .sort((a, b) => a.start.localeCompare(b.start));

  FC.nextSession = (course) => FC.upcomingSessions(course)[0] || null;

  FC.getCourses = () => (window.FRESH_DATA && window.FRESH_DATA.courses) || [];

  FC.findCourse = (value) => {
    if (!value) return null;
    const needle = String(value).trim().toLowerCase();
    return (
      FC.getCourses().find((course) => course.slug.toLowerCase() === needle) ||
      FC.getCourses().find((course) => course.title.toLowerCase() === needle) ||
      null
    );
  };

  FC.courseUrl = (course, root = '') =>
    `${root}pelatihan/${course.slug}/`;

  FC.setContact = function () {
    document.querySelectorAll('[data-contact="email"]').forEach((node) => {
      if (CONTACT.email) {
        node.textContent = CONTACT.email;
        if (node.tagName === 'A') node.setAttribute('href', `mailto:${CONTACT.email}`);
      }
    });
    document.querySelectorAll('[data-contact="phone"]').forEach((node) => {
      if (CONTACT.phone) node.textContent = CONTACT.phone;
    });
    document.querySelectorAll('[data-contact="phoneHref"]').forEach((node) => {
      if (CONTACT.phoneHref) node.setAttribute('href', `tel:${CONTACT.phoneHref}`);
      if (node.dataset.contactText === 'phone' && CONTACT.phone) {
        node.textContent = CONTACT.phone;
      }
    });
    document.querySelectorAll('[data-contact="address"]').forEach((node) => {
      if (CONTACT.address) node.textContent = CONTACT.address;
    });
    document.querySelectorAll('[data-contact="hours"]').forEach((node) => {
      if (CONTACT.hours) node.textContent = CONTACT.hours;
    });
  };

  /* Toast ------------------------------------------------------------ */
  let toastTimer;
  FC.toast = function (message, tone = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.dataset.tone = tone;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3800);
  };

  /* Navigation ------------------------------------------------------- */
  function initNav() {
    const nav = document.getElementById('site-nav');
    const navToggle = document.getElementById('nav-toggle');

    if (navToggle && nav) {
      navToggle.addEventListener('click', () => {
        const open = !nav.classList.contains('is-open');
        nav.classList.toggle('is-open', open);
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.setAttribute(
          'aria-label',
          open ? 'Tutup menu navigasi' : 'Buka menu navigasi'
        );
      });
      nav.addEventListener('click', (event) => {
        if (event.target.closest('a')) {
          nav.classList.remove('is-open');
          navToggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    document.querySelectorAll('[data-nav-drop]').forEach((drop) => {
      const btn = drop.querySelector('button');
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        const open = !drop.classList.contains('is-open');
        document.querySelectorAll('[data-nav-drop]').forEach((other) => {
          if (other !== drop) {
            other.classList.remove('is-open');
            other.querySelector('button').setAttribute('aria-expanded', 'false');
          }
        });
        drop.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
      });
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('[data-nav-drop]')) {
        document.querySelectorAll('[data-nav-drop]').forEach((drop) => {
          drop.classList.remove('is-open');
          drop.querySelector('button').setAttribute('aria-expanded', 'false');
        });
      }
    });

    const page = document.body.dataset.page;
    if (page) {
      document.querySelectorAll(`[data-nav="${page}"]`).forEach((link) => {
        link.setAttribute('aria-current', 'page');
      });
      if (page === 'detail') {
        const dropBtn = document.querySelector('[data-nav-drop] > button');
        if (dropBtn) dropBtn.setAttribute('aria-current', 'page');
      }
    }
  }

  function initSoon() {
    document.querySelectorAll('[data-soon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        FC.toast(
          `Halaman ${btn.dataset.soon} akan segera tersedia. Sementara itu, lihat program pelatihan kami.`
        );
        const nav = document.getElementById('site-nav');
        const navToggle = document.getElementById('nav-toggle');
        if (nav && nav.classList.contains('is-open') && navToggle) {
          nav.classList.remove('is-open');
          navToggle.setAttribute('aria-expanded', 'false');
        }
      });
    });
  }

  function initSearchJump() {
    document.querySelectorAll('[data-search-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById('course-search');
        if (input) {
          document.getElementById('cari')?.scrollIntoView({ block: 'center' });
          input.focus({ preventScroll: true });
          return;
        }
        const root = document.body.dataset.root || '';
        window.location.assign(`${root}index.html#cari`);
      });
    });
  }


  /* Cross-document transitions: CSS View Transitions where supported,
     with a short body fade as the fallback. */
  function initPageTransitions() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsViewTransition = typeof document.startViewTransition === 'function';
    let navigating = false;

    window.addEventListener('pageshow', () => {
      navigating = false;
      document.body.classList.remove('is-leaving');
    });

    if (supportsViewTransition || reduceMotion) return;

    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = event.target.closest('a[href]');
      if (!link) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;

      const rawHref = link.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#')) return;

      let url;
      try {
        url = new URL(link.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (!/^https?:$/.test(url.protocol)) return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }

      event.preventDefault();
      if (navigating) return;
      navigating = true;
      document.body.classList.add('is-leaving');
      window.setTimeout(() => window.location.assign(url.href), 170);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    FC.setContact();
    initNav();
    initSoon();
    initSearchJump();
    initPageTransitions();
  });
})();
