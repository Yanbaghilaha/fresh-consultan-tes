/* Fresh Consultant — 3-step registration form. Talks to POST /api/pendaftaran. */
(function () {
  'use strict';

  const FC = window.FC;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  const form = document.getElementById('register-form');
  const status = document.getElementById('register-status');
  const flow = document.getElementById('register-flow');
  const successView = document.getElementById('success-view');
  const submitBtn = document.getElementById('submit-btn');
  const stepNumber = document.querySelector('[data-step-number]');
  const stepName = document.querySelector('[data-step-name]');
  const modeInputs = $$('input[name="atas_nama"]');
  const companyField = document.getElementById('perusahaan-field');
  const picLabel = document.getElementById('pic-label');
  const titleInput = form.elements.judul;
  const sessionSelect = form.elements.sesi;
  const catalogueNote = document.getElementById('katalog-note');
  const sessionField = document.getElementById('sesi-field');

  const STEP_NAMES = { 1: 'Kebutuhan Pelatihan', 2: 'Informasi Kontak', 3: 'Konfirmasi' };
  let currentStep = 1;
  let currentCourse = null;
  let started = false;
  const pageLoadedAt = Date.now();

  const courses = FC.getCourses();

  const track = (name, params = {}) => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...params });
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
  };

  /* Course picker ---------------------------------------------------- */
  const datalist = document.getElementById('daftar-pelatihan');
  if (datalist) {
    datalist.innerHTML = courses
      .filter((course) => FC.upcomingSessions(course).length)
      .map((course) => `<option value="${FC.escapeHtml(course.title)}"></option>`)
      .join('');
  }

  function isCompany() {
    return form.elements.atas_nama.value !== 'Perorangan';
  }

  function applyMode() {
    const company = isCompany();
    companyField.hidden = !company;
    form.elements.perusahaan.required = company;
    picLabel.innerHTML = company
      ? 'Nama PIC <span class="req" aria-hidden="true">*</span>'
      : 'Nama Lengkap <span class="req" aria-hidden="true">*</span>';
  }

  function fillSessions(course, selectedStart) {
    sessionSelect.innerHTML = '';
    const sessions = course ? FC.upcomingSessions(course) : [];
    if (!sessions.length) {
      sessionField.hidden = true;
      sessionSelect.innerHTML = '<option value="">Jadwal segera diumumkan</option>';
      return;
    }
    sessionField.hidden = false;
    sessionSelect.innerHTML =
      '<option value="">Pilih sesi (opsional)</option>' +
      sessions
        .map(
          (session) =>
            `<option value="${session.start}"${session.status === 'Penuh' ? ' disabled' : ''}>${FC.formatRange(session.start, session.end)} — ${FC.escapeHtml(session.venue)}, ${FC.escapeHtml(session.city)} (${FC.escapeHtml(session.mode)}${session.status === 'Penuh' ? ', penuh' : ''})</option>`
        )
        .join('');
    if (
      selectedStart &&
      sessions.some(
        (session) => session.start === selectedStart && session.status !== 'Penuh'
      )
    ) {
      sessionSelect.value = selectedStart;
    }
  }

  function selectCourse(course, selectedStart) {
    currentCourse = course || null;
    form.elements.slug.value = course ? course.slug : '';
    if (course && form.elements.judul.value.trim() !== course.title) {
      form.elements.judul.value = course.title;
    }
    fillSessions(course, selectedStart);
    if (catalogueNote) {
      catalogueNote.hidden = Boolean(course);
      if (!course) {
        catalogueNote.textContent =
          'Judul ini tidak ada di katalog. Tetap lanjutkan untuk pelatihan inhouse atau kebutuhan khusus; tim kami akan menandainya sebagai pendaftaran di luar katalog.';
      }
    }
  }

  function matchTypedTitle() {
    const value = form.elements.judul.value.trim();
    const match =
      courses.find((course) => course.title.toLowerCase() === value.toLowerCase()) ||
      null;
    if (match) {
      const keepSession = sessionSelect.value;
      selectCourse(match, keepSession);
    } else {
      selectCourse(null);
    }
  }

  titleInput.addEventListener('change', matchTypedTitle);
  titleInput.addEventListener('blur', matchTypedTitle);
  titleInput.addEventListener('input', () => {
    if (!started) {
      started = true;
      track('mulai_daftar', { judul: titleInput.value.trim() });
    }
  });

  modeInputs.forEach((input) => input.addEventListener('change', applyMode));

  /* Prefill from detail page / shared link --------------------------- */
  const params = new URLSearchParams(window.location.search);
  const paramSlug = params.get('slug');
  const paramTitle = params.get('judul');
  const paramSession = params.get('sesi');

  if (paramTitle) form.elements.judul.value = paramTitle;
  if (params.get('nama')) form.elements.pic.value = params.get('nama');
  if (params.get('perusahaan')) form.elements.perusahaan.value = params.get('perusahaan');
  if (params.get('email')) form.elements.email.value = params.get('email');
  if (params.get('hp')) form.elements.hp.value = params.get('hp');
  if (params.get('jumlah')) form.elements.jumlah.value = params.get('jumlah');

  const initialCourse =
    (paramSlug && courses.find((course) => course.slug === paramSlug)) ||
    (paramTitle && FC.findCourse(paramTitle)) ||
    (paramTitle && courses.find((course) => course.title.toLowerCase() === paramTitle.toLowerCase())) ||
    null;

  selectCourse(initialCourse, paramSession);
  if (initialCourse) titleInput.value = initialCourse.title;
  applyMode();

  /* Validation ------------------------------------------------------- */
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

  form.querySelectorAll('input, select').forEach((input) => {
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') clearError(input);
      if (input.name === 'setuju') input.removeAttribute('aria-invalid');
      if (status && !status.hidden) status.hidden = true;
      if (!started) {
        started = true;
        track('mulai_daftar');
      }
    });
  });

  function validateEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function validatePhone(value) {
    return /^[0-9+\-()\s]{8,20}$/.test(value);
  }

  function validateStep(step) {
    let firstInvalid = null;
    const fail = (input, message) => {
      setError(input, message);
      firstInvalid = firstInvalid || input;
    };

    if (step === 1) {
      ['judul'].forEach((name) => {
        const input = form.elements[name];
        clearError(input);
        if (!input.value.trim()) fail(input, 'Wajib diisi. Pilih dari daftar atau tulis judul sendiri.');
      });
      if (isCompany()) {
        const input = form.elements.perusahaan;
        clearError(input);
        if (!input.value.trim()) fail(input, 'Wajib diisi untuk pendaftaran atas nama perusahaan.');
      }
      const jumlah = form.elements.jumlah;
      clearError(jumlah);
      if (jumlah.value.trim()) {
        const value = Number(jumlah.value);
        if (!Number.isInteger(value) || value < 1 || value > 200) {
          fail(jumlah, 'Jumlah peserta harus bilangan bulat antara 1 sampai 200.');
        }
      }
    }

    if (step === 2) {
      const pic = form.elements.pic;
      clearError(pic);
      if (!pic.value.trim()) fail(pic, 'Wajib diisi.');

      const email = form.elements.email;
      clearError(email);
      if (!email.value.trim()) fail(email, 'Wajib diisi.');
      else if (!validateEmail(email.value.trim()))
        fail(email, 'Masukkan alamat email yang valid, contoh: nama@perusahaan.com');

      const hp = form.elements.hp;
      clearError(hp);
      const hpValue = hp.value.trim();
      if (!hpValue) fail(hp, 'Wajib diisi.');
      else if (!validatePhone(hpValue))
        fail(hp, 'Nomor HP harus 8 sampai 20 karakter, berisi angka, +, -, tanda kurung, atau spasi.');
    }

    if (firstInvalid) {
      if (status) status.hidden = true;
      firstInvalid.focus();
    }
    return !firstInvalid;
  }

  /* Summary ---------------------------------------------------------- */
  const summaryMap = () => ({
    'atas-nama': form.elements.atas_nama.value,
    judul: form.elements.judul.value.trim() || '—',
    sesi: sessionSelect.value
      ? sessionSelect.options[sessionSelect.selectedIndex].textContent.replace(' — ', ' — ')
      : 'Belum dipilih',
    jumlah: `${form.elements.jumlah.value.trim() || '1'} peserta`,
    perusahaan: isCompany() ? form.elements.perusahaan.value.trim() || '—' : 'Perorangan',
    pic: form.elements.pic.value.trim() || '—',
    jabatan: form.elements.jabatan.value.trim() || '—',
    email: form.elements.email.value.trim() || '—',
    hp: form.elements.hp.value.trim() || '—'
  });

  function fillSummary() {
    Object.entries(summaryMap()).forEach(([key, value]) => {
      document.querySelectorAll(`[data-summary="${key}"]`).forEach((node) => {
        node.textContent = value;
      });
    });
  }

  /* Steps ------------------------------------------------------------ */
  function showStep(step) {
    currentStep = step;
    form.querySelectorAll('.step-page').forEach((page) => {
      page.hidden = Number(page.dataset.step) !== step;
    });
    document.querySelectorAll('[data-bar]').forEach((bar) => {
      const n = Number(bar.dataset.bar);
      bar.classList.toggle('is-done', n < step);
      bar.classList.toggle('is-current', n === step);
    });
    if (stepNumber) stepNumber.textContent = String(step);
    if (stepName) stepName.textContent = STEP_NAMES[step];
    if (step === 3) fillSummary();
    const heading = document.querySelector(`[data-step="${step}"] .panel-heading`);
    if (heading) heading.focus({ preventScroll: false });
  }

  form.addEventListener('click', (event) => {
    const nextBtn = event.target.closest('[data-next]');
    if (nextBtn) {
      if (validateStep(currentStep)) showStep(Number(nextBtn.dataset.next));
      return;
    }
    const backBtn = event.target.closest('[data-back]');
    if (backBtn) showStep(Number(backBtn.dataset.back));
  });

  /* Submit ----------------------------------------------------------- */
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (!validateStep(3)) return;
    if (!form.elements.setuju.checked) {
      form.elements.setuju.setAttribute('aria-invalid', 'true');
      if (status) {
        status.hidden = false;
        status.dataset.tone = 'error';
        status.textContent =
          'Centang pernyataan persetujuan dan Kebijakan Privasi sebelum mengirim pendaftaran.';
      }
      form.elements.setuju.focus();
      return;
    }

    if (status) status.hidden = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mengirim…';

    const payload = Object.fromEntries(new FormData(form).entries());
    payload.setuju = true;
    payload.startedAt = pageLoadedAt;
    payload.consentAt = new Date().toISOString();
    payload.atas_nama = form.elements.atas_nama.value;
    payload.slug = currentCourse ? currentCourse.slug : form.elements.slug.value;
    if (!payload.jumlah) payload.jumlah = '1';
    payload.sumber = 'pendaftaran';
    payload.halaman = window.location.href;

    try {
      if (window.location.protocol === 'file:') throw new Error('file-protocol');

      const response = await fetch('api/pendaftaran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.ok) {
        if (result.fields) {
          Object.entries(result.fields).forEach(([name, message]) => {
            const input = form.elements[name];
            if (input) setError(input, message);
          });
          showStep(1);
          const first = form.querySelector('[aria-invalid="true"]');
          if (first) first.focus();
        }
        throw new Error(
          result.message ||
            (response.status === 429
              ? 'Terlalu banyak kiriman. Coba lagi beberapa menit lagi.'
              : 'Pendaftaran belum terkirim. Silakan coba lagi.')
        );
      }

      flow.hidden = true;
      successView.hidden = false;
      successView.querySelector('[data-success-name]').textContent =
        form.elements.pic.value.trim() || 'Bapak/Ibu';
      successView.querySelector('[data-ref]').textContent = result.ref;
      const sessionNode = successView.querySelector('[data-success-session]');
      if (sessionNode) {
        sessionNode.textContent = sessionSelect.value
          ? sessionSelect.options[sessionSelect.selectedIndex].textContent
          : 'Jadwal akan dikonfirmasi tim kami';
      }
      successView.setAttribute('tabindex', '-1');
      successView.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'auto' });
      track('daftar_terkirim', { ref: result.ref, judul: payload.judul });
    } catch (error) {
      if (status) {
        status.hidden = false;
        status.dataset.tone = 'error';
        status.innerHTML =
          window.location.protocol === 'file:'
            ? 'Formulir membutuhkan server agar pendaftaran benar-benar tersimpan. Jalankan <code>npm start</code> lalu buka <code>http://localhost:3000/pendaftaran.html</code>.'
            : `${FC.escapeHtml(
                error.message === 'Failed to fetch'
                  ? 'Pendaftaran belum terkirim karena koneksi ke server gagal. Data Anda belum tersimpan — silakan coba lagi.'
                  : error.message
              )} Bila tetap gagal, email <a href="mailto:${FC.escapeHtml(
                FC.config.contact?.email || ''
              )}">${FC.escapeHtml(FC.config.contact?.email || '')}</a> atau telepon <a href="tel:${FC.escapeHtml(
                FC.config.contact?.phoneHref || ''
              )}">${FC.escapeHtml(FC.config.contact?.phone || '')}</a>.`;
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Kirim Pendaftaran';
    }
  });
})();
