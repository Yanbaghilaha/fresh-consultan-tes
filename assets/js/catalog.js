/* Fresh Consultant — catalogue: search, filters, sort, pagination, URL state. */
(function () {
  'use strict';

  const FC = window.FC;
  const PAGE_SIZE = 6;
  const MONTHS = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const courses = FC.getCourses().filter(
    (course) => FC.upcomingSessions(course).length > 0
  );

  const TOPICS = [...new Set(courses.map((course) => course.topic))].sort((a, b) =>
    a.localeCompare(b, 'id')
  );
  const LOCATIONS = [...new Set(courses.map((course) => course.location))].sort((a, b) =>
    a.localeCompare(b, 'id')
  );

  const FILTER_OPTIONS = {
    topik: ['Semua', ...TOPICS],
    metode: ['Semua', 'Online', 'Offline'],
    lokasi: ['Semua', ...LOCATIONS],
    urutkan: ['Terbaru', 'Terlama', 'Nama A–Z']
  };

  const FILTER_LABELS = {
    topik: 'Topik',
    metode: 'Metode',
    lokasi: 'Lokasi',
    urutkan: 'Urutkan'
  };

  const state = {
    query: '',
    filters: {
      topik: 'Semua',
      metode: 'Semua',
      lokasi: 'Semua',
      urutkan: 'Terbaru'
    },
    pages: { sertifikasi: 1, 'non-sertifikasi': 1 }
  };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const esc = FC.escapeHtml;
  const isMobile = () => window.matchMedia('(max-width: 640px)').matches;

  let filterBackdrop = null;
  function ensureBackdrop() {
    if (filterBackdrop) return filterBackdrop;
    filterBackdrop = document.createElement('div');
    filterBackdrop.className = 'filter-backdrop';
    filterBackdrop.hidden = true;
    filterBackdrop.addEventListener('click', closeAllFilters);
    /* Keep the backdrop inside the search band's stacking context so the
       sheet (z-index 100) can sit above it (z-index 90) and stay clickable. */
    (document.querySelector('.search-shell') ||
      document.querySelector('.search-band') ||
      document.body).appendChild(filterBackdrop);
    return filterBackdrop;
  }

  function closeAllFilters() {
    document.querySelectorAll('.filter-panel').forEach((panel) => {
      panel.hidden = true;
    });
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false');
    });
    if (filterBackdrop) filterBackdrop.hidden = true;
    document.body.classList.remove('filter-open');
  }

  function readUrl() {
    const params = new URLSearchParams(window.location.search);
    state.query = params.get('q') || '';
    ['topik', 'metode', 'lokasi', 'urutkan'].forEach((key) => {
      const value = params.get(key);
      if (value && FILTER_OPTIONS[key].includes(value)) state.filters[key] = value;
    });
    const pageS = Number(params.get('page_s'));
    const pageN = Number(params.get('page_n'));
    if (pageS > 0) state.pages.sertifikasi = pageS;
    if (pageN > 0) state.pages['non-sertifikasi'] = pageN;

    const input = $('#course-search');
    if (input) input.value = state.query;
  }

  function writeUrl() {
    const params = new URLSearchParams();
    if (state.query.trim()) params.set('q', state.query.trim());
    ['topik', 'metode', 'lokasi'].forEach((key) => {
      if (state.filters[key] !== 'Semua') params.set(key, state.filters[key]);
    });
    if (state.filters.urutkan !== 'Terbaru') params.set('urutkan', state.filters.urutkan);
    if (state.pages.sertifikasi > 1) params.set('page_s', state.pages.sertifikasi);
    if (state.pages['non-sertifikasi'] > 1)
      params.set('page_n', state.pages['non-sertifikasi']);
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    window.history.replaceState(null, '', next);
  }

  function matches(course) {
    const needle = state.query.trim().toLowerCase();
    if (needle) {
      const haystack = [
        course.title,
        course.topic,
        course.location,
        course.mode,
        course.category,
        course.summary,
        ...FC.upcomingSessions(course).map((session) => `${session.venue} ${session.city}`)
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    const session = FC.upcomingSessions(course)[0];
    const filters = state.filters;
    if (filters.topik !== 'Semua' && course.topic !== filters.topik) return false;
    if (filters.metode !== 'Semua' && session.mode !== filters.metode) return false;
    if (filters.lokasi !== 'Semua' && session.city !== filters.lokasi) return false;
    return true;
  }

  function sortCourses(list) {
    const mode = state.filters.urutkan;
    const withDate = list.map((course) => ({
      course,
      date: (FC.upcomingSessions(course)[0] || { start: '' }).start
    }));
    if (mode === 'Nama A–Z') {
      withDate.sort((a, b) => a.course.title.localeCompare(b.course.title, 'id'));
    } else if (mode === 'Terlama') {
      withDate.sort((a, b) => b.date.localeCompare(a.date));
    } else {
      // "Terbaru" keeps the approved prototype behaviour: the next schedule first.
      withDate.sort((a, b) => a.date.localeCompare(b.date));
    }
    return withDate.map((item) => item.course);
  }

  function getResults(category) {
    return sortCourses(
      courses.filter((course) => course.category === category && matches(course))
    );
  }

  function cardTemplate(course, index = 0) {
    const next = FC.upcomingSessions(course)[0];
    const href = FC.courseUrl(course);
    const status =
      next.status === 'Penuh'
        ? '<span class="sched-status is-full">Penuh</span>'
        : '';
    return `<article class="course-card" style="--i:${index}">
      <div class="course-thumb">
        <span class="mode-pill">${esc(next.mode)}</span>
        <img src="assets/img/${esc(course.photo)}" alt="" width="480" height="360" loading="lazy">
      </div>
      <div class="course-body">
        <h3 class="course-title">${esc(course.title)}</h3>
        <p class="course-meta"><span>${esc(course.topic)}</span><span class="dot" aria-hidden="true">|</span><span>${esc(next.city)}</span>${status}</p>
        <p class="course-date">
          <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M8 3v4m8-4v4M3.5 10h17"/></svg>
          <span>${FC.formatDate(next.start)}</span>
        </p>
      </div>
      <a class="card-link" href="${href}" aria-label="Lihat detail ${esc(course.title)}"></a>
    </article>`;
  }

  const contactInfo = FC.config.contact || {};
  const emptyTemplate = (category) => `<div class="empty-state">
    <h3>Belum ada pelatihan yang cocok</h3>
    <p>Coba ubah kata kunci atau atur ulang filter untuk melihat seluruh program ${esc(category.toLowerCase())}.</p>
    <div class="empty-actions">
      <button class="btn btn--ghost" type="button" data-reset-empty>Atur ulang pencarian</button>
      <a class="btn btn--ghost" href="mailto:${esc(contactInfo.email || '')}">Hubungi admin</a>
    </div>
  </div>`;

  function renderSection(category) {
    const key = category === 'Sertifikasi' ? 'sertifikasi' : 'non-sertifikasi';
    const results = getResults(category);
    const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
    if (state.pages[key] > totalPages) state.pages[key] = totalPages;
    const page = state.pages[key];
    const slice = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const grid = document.querySelector(`[data-grid="${key}"]`);
    const count = document.querySelector(`[data-count="${key}"]`);
    const pager = document.querySelector(`[data-pagination="${key}"]`);
    if (!grid || !count || !pager) return;

    grid.innerHTML = results.length
      ? slice.map((course, index) => cardTemplate(course, index)).join('')
      : emptyTemplate(category);

    if (!grid.dataset.animated) {
      grid.dataset.animated = '1';
      grid.classList.add('is-entering');
      window.setTimeout(() => grid.classList.remove('is-entering'), 1300);
    }

    count.textContent = results.length === 0
      ? 'Tidak ada hasil untuk pencarian ini'
      : `Menampilkan ${slice.length} dari ${results.length} pelatihan`;

    if (results.length <= PAGE_SIZE) {
      pager.innerHTML = '';
      pager.hidden = true;
      return;
    }
    pager.hidden = false;

    const pageButtons = Array.from({ length: totalPages }, (_, index) => {
      const number = index + 1;
      return `<button class="page-btn" type="button" data-page="${number}" ${number === page ? 'aria-current="page"' : ''} aria-label="Halaman ${number}">${number}</button>`;
    }).join('');

    pager.innerHTML = `
      <button class="page-btn" type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Halaman sebelumnya">
        <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>
      </button>
      ${pageButtons}
      <button class="page-btn" type="button" data-page="${page + 1}" ${page === totalPages ? 'disabled' : ''} aria-label="Halaman berikutnya">
        <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>
      </button>`;
  }

  function syncFilterUi() {
    document.querySelectorAll('[data-filter]').forEach((wrap) => {
      const key = wrap.dataset.filter;
      const value = state.filters[key];
      const label = wrap.querySelector('[data-filter-label]');
      const btn = wrap.querySelector('.filter-btn');
      const panel = wrap.querySelector('.filter-panel');

      panel.innerHTML = `<div class="filter-sheet-head">
          <strong>Pilih ${esc(FILTER_LABELS[key])}</strong>
          <button class="filter-sheet-close" type="button">Tutup</button>
        </div><div class="filter-options" role="menu" aria-label="Pilih ${esc(FILTER_LABELS[key])}">` +
        FILTER_OPTIONS[key]
          .map(
            (option) => `<button class="filter-option" type="button" role="menuitemradio" data-value="${esc(option)}" aria-checked="${option === value}">
              <span>${esc(option)}</span>
              <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>
            </button>`
          )
          .join('') + '</div>';

      label.textContent =
        value === 'Semua' && key !== 'urutkan' ? FILTER_LABELS[key] : value;
      btn.dataset.active = String(
        key === 'urutkan' ? value !== 'Terbaru' : value !== 'Semua'
      );
    });

    const reset = document.getElementById('filter-reset');
    if (reset) {
      reset.hidden =
        state.filters.topik === 'Semua' &&
        state.filters.metode === 'Semua' &&
        state.filters.lokasi === 'Semua' &&
        state.query.trim() === '';
    }
  }

  function renderAll() {
    renderSection('Sertifikasi');
    renderSection('Non Sertifikasi');
    syncFilterUi();
    writeUrl();
  }

  function resetAll() {
    state.query = '';
    const input = document.getElementById('course-search');
    if (input) input.value = '';
    state.filters = {
      topik: 'Semua',
      metode: 'Semua',
      lokasi: 'Semua',
      urutkan: 'Terbaru'
    };
    state.pages.sertifikasi = 1;
    state.pages['non-sertifikasi'] = 1;
    renderAll();
  }

  function startSearch(value) {
    state.query = value;
    state.pages.sertifikasi = 1;
    state.pages['non-sertifikasi'] = 1;
    renderAll();
  }

  function init() {
    readUrl();

    const form = document.getElementById('search-form');
    const input = document.getElementById('course-search');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        startSearch(input.value);
        document.getElementById('sertifikasi')?.scrollIntoView({ block: 'start' });
      });
    }
    if (input) {
      let timer;
      input.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => startSearch(input.value), 180);
      });
    }

    document.getElementById('filter-reset')?.addEventListener('click', resetAll);

    document.querySelectorAll('[data-grid]').forEach((grid) => {
      grid.addEventListener('click', (event) => {
        if (event.target.closest('[data-reset-empty]')) resetAll();
      });
    });

    document.querySelectorAll('[data-filter]').forEach((wrap) => {
      const key = wrap.dataset.filter;
      const btn = wrap.querySelector('.filter-btn');
      const panel = wrap.querySelector('.filter-panel');
      const label = wrap.querySelector('[data-filter-label]');

      btn.addEventListener('click', () => {
        const open = panel.hidden;
        closeAllFilters();
        if (!open) return;

        panel.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        if (isMobile()) {
          ensureBackdrop().hidden = false;
          document.body.classList.add('filter-open');
        }
        const current = panel.querySelector('[aria-checked="true"]');
        (current || panel.querySelector('.filter-option')).focus();
      });

      panel.addEventListener('click', (event) => {
        if (event.target.closest('.filter-sheet-close')) {
          closeAllFilters();
          btn.focus();
          return;
        }
        const option = event.target.closest('.filter-option');
        if (!option) return;
        state.filters[key] = option.dataset.value;
        state.pages.sertifikasi = 1;
        state.pages['non-sertifikasi'] = 1;
        label.textContent =
          option.dataset.value === 'Semua' && key !== 'urutkan'
            ? FILTER_LABELS[key]
            : option.dataset.value;
        btn.dataset.active = String(
          key === 'urutkan'
            ? option.dataset.value !== 'Terbaru'
            : option.dataset.value !== 'Semua'
        );
        panel.querySelectorAll('.filter-option').forEach((item) => {
          item.setAttribute('aria-checked', String(item === option));
        });
        closeAllFilters();
        btn.focus();
        renderAll();
      });

      panel.addEventListener('keydown', (event) => {
        const options = Array.from(panel.querySelectorAll('.filter-option'));
        const current = options.indexOf(document.activeElement);
        if (event.key === 'Escape') {
          event.stopPropagation();
          closeAllFilters();
          btn.focus();
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          const delta = event.key === 'ArrowDown' ? 1 : -1;
          options[(current + delta + options.length) % options.length].focus();
        }
      });
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('[data-filter]')) closeAllFilters();
    });

    document.querySelectorAll('[data-pagination]').forEach((pager) => {
      pager.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-page]');
        if (!btn || btn.disabled) return;
        const key = pager.dataset.pagination;
        state.pages[key] = Number(btn.dataset.page);
        renderSection(key === 'sertifikasi' ? 'Sertifikasi' : 'Non Sertifikasi');
        writeUrl();
        const heading = pager.closest('.container')?.querySelector('.section-head');
        heading?.scrollIntoView({ block: 'start' });
      });
    });

    window.addEventListener('popstate', () => {
      readUrl();
      renderAll();
    });

    window.addEventListener('resize', () => {
      if (!isMobile()) closeAllFilters();
    });

    renderAll();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
