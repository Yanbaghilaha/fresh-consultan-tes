/* Fresh Consultant — detail page: accordions, tabs, schedule hygiene, interest form. */
(function () {
  'use strict';

  const FC = window.FC;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  /* Accordions ------------------------------------------------------- */
  $$('.acc-panel').forEach((panel) => {
    panel.removeAttribute('hidden');
    panel.inert = !panel.closest('.acc-item').classList.contains('is-open');
  });

  $$('.acc-head').forEach((head) => {
    head.addEventListener('click', () => {
      const item = head.closest('.acc-item');
      const panel = document.getElementById(head.getAttribute('aria-controls'));
      const open = head.getAttribute('aria-expanded') === 'true';
      head.setAttribute('aria-expanded', String(!open));
      item.classList.toggle('is-open', !open);
      panel.inert = open;
    });
  });

  /* Refresh the hero from the same data the catalogue uses ---------- */
  const slug = window.location.pathname.match(/\/pelatihan\/([^/]+)\//)?.[1];
  const course = slug ? FC.findCourse(slug) : null;
  const nextSession = course ? FC.nextSession(course) : null;
  if (course) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'lihat_detail', slug: course.slug, judul: course.title });
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'lihat_detail', { slug: course.slug, judul: course.title });
    }
    const dateNode = document.querySelector('[data-info="date"]');
    const modeNode = document.querySelector('[data-info="mode"]');
    const cityNode = document.querySelector('[data-info="city"]');
    if (dateNode) {
      dateNode.textContent = nextSession
        ? FC.formatRange(nextSession.start, nextSession.end)
        : 'Jadwal segera diumumkan';
    }
    if (modeNode) {
      modeNode.textContent = nextSession
        ? nextSession.mode === 'Online'
          ? 'Online'
          : `Tatap Muka (${nextSession.mode})`
        : course.mode;
    }
    if (cityNode) cityNode.textContent = nextSession ? nextSession.city : course.location;
    const registerLink = document.querySelector('[data-register]');
    if (registerLink) {
      registerLink.setAttribute(
        'href',
        `../../pendaftaran.html?slug=${encodeURIComponent(course.slug)}${
          nextSession ? `&sesi=${nextSession.start}` : ''
        }`
      );
    }
    if (!nextSession) document.querySelector('[data-jadwal]')?.remove();
  }

  /* Remove sessions that have already ended ------------------------- */
  const today = FC.todayISO();
  $$('#jadwal tbody tr').forEach((row) => {
    if (row.dataset.end && row.dataset.end < today) row.remove();
  });
  const scheduleBody = $('#jadwal tbody');
  if (scheduleBody && scheduleBody.children.length === 0) {
    const section = $('#jadwal');
    const tab = $('.tab[data-target="jadwal"]');
    if (tab) tab.remove();
    if (section) {
      section.insertAdjacentHTML(
        'beforebegin',
        '<section class="detail-section" id="jadwal"><h2>Jadwal Pelatihan Tersedia</h2><p class="form-note">Jadwal sesi berikutnya sedang disusun. <a href="../../index.html#kontak">Hubungi tim kami</a> untuk informasi terbaru.</p></section>'
      );
      section.remove();
    }
  }

  /* Tabs + scrollspy ------------------------------------------------- */
  const tabs = $$('.tab');
  const sections = tabs
    .map((tab) => document.getElementById(tab.dataset.target))
    .filter(Boolean);

  const setActive = (id) => {
    tabs.forEach((tab) => {
      tab.setAttribute('aria-current', String(tab.dataset.target === id));
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const section = document.getElementById(tab.dataset.target);
      if (!section) return;
      setActive(tab.dataset.target);
      const top = section.getBoundingClientRect().top + window.scrollY - 72;
      window.scrollTo({
        top,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth'
      });
    });
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        next.focus();
      }
      if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        tabs[event.key === 'Home' ? 0 : tabs.length - 1].focus();
      }
    });
  });

  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-96px 0px -55% 0px', threshold: [0.01, 0.4] }
    );
    sections.forEach((section) => spy.observe(section));
  }

  /* Interest form ---------------------------------------------------- */
  const form = document.getElementById('interest-form');
  const status = document.getElementById('interest-status');
  const pageLoadedAt = Date.now();

  function setError(input, message) {
    input.setAttribute('aria-invalid', 'true');
    let note = input.parentElement.querySelector('.field-error');
    if (!note) {
      note = document.createElement('span');
      note.className = 'field-error';
      note.id = `${input.id}-error`;
      input.parentElement.appendChild(note);
    }
    note.textContent = message;
    input.setAttribute('aria-describedby', note.id);
  }

  function clearError(input) {
    input.removeAttribute('aria-invalid');
    const note = input.parentElement.querySelector('.field-error');
    if (note) note.remove();
    input.removeAttribute('aria-describedby');
  }

  if (form) {
    form.querySelectorAll('input, textarea').forEach((input) => {
      input.addEventListener('input', () => {
        if (input.getAttribute('aria-invalid') === 'true') clearError(input);
        if (status && !status.hidden) status.hidden = true;
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      let firstInvalid = null;

      ['nama', 'email', 'hp'].forEach((name) => {
        const input = form.elements[name];
        clearError(input);
        const value = input.value.trim();
        if (!value) {
          setError(input, 'Wajib diisi.');
          firstInvalid = firstInvalid || input;
        } else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          setError(input, 'Masukkan alamat email yang valid, contoh: nama@perusahaan.com');
          firstInvalid = firstInvalid || input;
        } else if (input.type === 'tel' && !/^[0-9+\-()\s]{8,20}$/.test(value)) {
          setError(input, 'Masukkan nomor HP yang valid, 8 sampai 20 karakter angka.');
          firstInvalid = firstInvalid || input;
        }
      });

      if (firstInvalid) {
        if (status) status.hidden = true;
        firstInvalid.focus();
        return;
      }

      const button = form.querySelector('button[type="submit"]');
      const original = button.textContent;
      button.disabled = true;
      button.textContent = 'Mengirim…';
      if (status) status.hidden = true;

      const payload = Object.fromEntries(new FormData(form).entries());
      payload.setuju = true;
      payload.startedAt = pageLoadedAt;
      payload.sumber = 'pertanyaan-detail';

      try {
        if (window.location.protocol === 'file:') {
          throw new Error('file-protocol');
        }
        const response = await fetch(form.dataset.endpoint || 'api/pertanyaan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.ok) {
          throw new Error(result.message || 'Gagal mengirim pertanyaan.');
        }
        form.reset();
        if (status) {
          status.hidden = false;
          status.dataset.tone = 'success';
          status.textContent =
            'Pertanyaan Anda sudah terkirim. Tim kami akan menghubungi Anda dalam 1×24 jam kerja.';
        }
      } catch (error) {
        if (status) {
          status.hidden = false;
          status.dataset.tone = 'error';
          status.innerHTML =
            window.location.protocol === 'file:'
              ? 'Formulir membutuhkan server. Jalankan <code>npm start</code> lalu buka <code>http://localhost:3000</code>.'
              : `${FC.escapeHtml(
                  error.message === 'Failed to fetch'
                    ? 'Pertanyaan belum terkirim. Periksa koneksi Anda atau hubungi admin.'
                    : error.message
                )} Anda juga dapat mengirim email ke <a href="mailto:${FC.escapeHtml(
                  FC.config.contact?.email || ''
                )}">${FC.escapeHtml(FC.config.contact?.email || '')}</a>.`;
        }
      } finally {
        button.disabled = false;
        button.textContent = original;
      }
    });
  }
})();
