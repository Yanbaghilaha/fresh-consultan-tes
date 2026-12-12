#!/usr/bin/env node
/**
 * Build script — turns data/source.js into:
 *   - data/pelatihan.json          (runtime data for the registration API)
 *   - assets/js/config.js          (contact + site config, one place)
 *   - assets/js/data.js            (catalogue data for the browser)
 *   - pelatihan/<slug>/index.html  (one static, SEO-friendly detail page per course)
 *
 * Run: npm run build
 */
const fs = require('fs');
const path = require('path');
const {
  CONTACT,
  DEFAULT_FACILITIES,
  DEFAULT_METHODS,
  DEFAULT_REQUIREMENTS,
  PACKS,
  COURSES
} = require('../data/source');

const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://www.freshconsultant.co.id';
const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));

const parseISO = (iso) => new Date(`${iso}T12:00:00`);
const todayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const fmtDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

const fmtRange = (start, end) => {
  if (!end || start === end) return fmtDate(start);
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  if (sy === ey && sm === em) return `${sd} – ${ed} ${MONTHS[sm - 1]} ${sy}`;
  if (sy === ey) return `${sd} ${MONTHS[sm - 1]} – ${ed} ${MONTHS[em - 1]} ${sy}`;
  return `${fmtDate(start)} – ${fmtDate(end)}`;
};

const isUpcoming = (session, today = todayISO()) => session.end >= today;
const upcomingSessions = (course, today = todayISO()) =>
  course.sessions
    .filter((session) => isUpcoming(session, today))
    .sort((a, b) => a.start.localeCompare(b.start));

const applyPack = (text, course) =>
  String(text)
    .replaceAll('{title}', course.title)
    .replaceAll('{topic}', course.topic);

function resolveCourse(course) {
  const pack = PACKS[course.content] || {};
  const overview = (pack.overview || ['{title}'].map(() => '')).map((p) =>
    applyPack(p, course)
  );
  return {
    ...course,
    certificate: applyPack(
      pack.certificate ||
        (course.category === 'Sertifikasi'
          ? 'Termasuk sertifikat pelatihan Fresh Consultant'
          : 'Termasuk sertifikat pelatihan Fresh Consultant'),
      course
    ),
    overview,
    curriculum: (pack.curriculum || []).map((group) => ({
      title: applyPack(group.title, course),
      items: group.items.map(([text, jp]) => ({ text: applyPack(text, course), jp }))
    })),
    requirements: (pack.requirements || DEFAULT_REQUIREMENTS).map((item) => applyPack(item, course)),
    facilities: (pack.facilities || DEFAULT_FACILITIES).map((item) => applyPack(item, course)),
    methods: (pack.methods || DEFAULT_METHODS).map((item) => applyPack(item, course)),
    sessions: [...course.sessions].sort((a, b) => a.start.localeCompare(b.start))
  };
}

const COURSES_RESOLVED = COURSES.map(resolveCourse);
const today = todayISO();

/* ------------------------------------------------------------------ */
/* Shared chrome                                                      */
/* ------------------------------------------------------------------ */
function header(root = '') {
  return `<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="${root}index.html" aria-label="Fresh Consultant — Beranda">
      <img src="${root}assets/img/logo-blue.webp" alt="Fresh Consultant" width="158" height="34">
    </a>

    <nav class="site-nav" id="site-nav" aria-label="Navigasi utama">
      <a class="nav-link" href="${root}index.html" data-nav="beranda">Beranda</a>
      <a class="nav-link" href="${root}index.html#tentang" data-nav="tentang">Tentang Kami</a>
      <div class="nav-drop" data-nav-drop>
        <button class="nav-link" type="button" aria-expanded="false" aria-controls="nav-pelatihan">
          Pelatihan
          <svg class="od-icon chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div class="nav-drop-panel" id="nav-pelatihan">
          <a href="${root}index.html#sertifikasi">Pelatihan Sertifikasi</a>
          <a href="${root}index.html#non-sertifikasi">Pelatihan Non Sertifikasi</a>
          <a href="${root}index.html#cari">Cari Semua Pelatihan</a>
        </div>
      </div>
      <button class="nav-link" type="button" data-soon="Artikel">Artikel</button>
      <button class="nav-link" type="button" data-soon="Aktivitas">Aktivitas</button>
      <a class="nav-link" href="${root}index.html#kontak" data-nav="kontak">Kontak</a>
    </nav>

    <div class="header-actions">
      <button class="icon-btn" type="button" data-search-jump aria-label="Cari pelatihan">
        <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      </button>
      <a class="btn btn--primary btn--contact" href="${root}index.html#kontak">Hubungi Kami</a>
      <button class="icon-btn nav-toggle" type="button" id="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Buka menu navigasi">
        <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
    </div>
  </div>
</header>`;
}

function footer(root = '') {
  return `<footer class="site-footer" id="kontak">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand" id="tentang">
        <img class="footer-logo" src="${root}assets/img/logo-white.svg" alt="Fresh Consultant" width="150" height="83">
        <p class="footer-brand-name">${esc(CONTACT.company)}</p>
        <hr class="footer-rule">
        <p class="footer-address">${esc(CONTACT.address)}</p>
        <div class="footer-badges">
          <div>
            <span class="badge-group-label">Terdaftar di</span>
            <img class="badge-alpik3" src="${root}assets/img/badge-alpik3.webp" alt="Terdaftar di ALPIK3" width="116" height="43">
          </div>
          <div>
            <span class="badge-group-label">Tersertifikasi</span>
            <div class="badge-mini-row">
              <img src="${root}assets/img/badge-iso-9001.webp" alt="ISO 9001:2015" width="34" height="34">
              <img src="${root}assets/img/badge-iso-45001.webp" alt="ISO 45001:2018" width="34" height="34">
            </div>
          </div>
        </div>
      </div>

      <div class="footer-col">
        <h2>Navigasi</h2>
        <ul class="footer-nav">
          <li><a href="${root}index.html">Beranda</a></li>
          <li><a href="${root}index.html#tentang">Tentang Kami</a></li>
          <li><a href="${root}index.html#sertifikasi">Pelatihan Sertifikasi</a></li>
          <li><a href="${root}index.html#non-sertifikasi">Pelatihan Non Sertifikasi</a></li>
          <li><a href="${root}kebijakan-privasi.html">Kebijakan Privasi</a></li>
          <li><a href="${root}index.html#kontak">Kontak</a></li>
          <li><button type="button" data-soon="Artikel">Artikel</button></li>
          <li><button type="button" data-soon="Aktivitas">Aktivitas</button></li>
        </ul>
      </div>

      <div class="footer-col">
        <h2>Butuh bantuan?</h2>
        <div class="contact-row">
          <span class="contact-ico" aria-hidden="true">
            <svg class="od-icon" viewBox="0 0 24 24"><path d="M6.5 3h3l1.8 4.2-2.2 1.6a12.4 12.4 0 0 0 6.1 6.1l1.6-2.2L21 14.5v3a2.5 2.5 0 0 1-2.7 2.5A16.5 16.5 0 0 1 3.5 5.7 2.5 2.5 0 0 1 6 3Z"/></svg>
          </span>
          <div>
            <strong>Kontak</strong>
            <a href="tel:${esc(CONTACT.phoneHref)}" data-contact="phoneHref" data-contact-text="phone">${esc(CONTACT.phone)}</a>
          </div>
        </div>
        <div class="contact-row">
          <span class="contact-ico" aria-hidden="true">
            <svg class="od-icon" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>
          </span>
          <div>
            <strong>Email</strong>
            <a href="mailto:${esc(CONTACT.email)}" data-contact="email">${esc(CONTACT.email)}</a>
          </div>
        </div>
        <div class="contact-row">
          <span class="contact-ico" aria-hidden="true">
            <svg class="od-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          </span>
          <div>
            <strong>Jam layanan</strong>
            <span>${esc(CONTACT.hours)}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="footer-bottom">
      <p class="footer-copy">Copyright 2026. ${esc(CONTACT.company)}</p>
      <div class="social-row">
        <a href="https://www.linkedin.com/" aria-label="LinkedIn Fresh Consultant" target="_blank" rel="noopener">
          <svg class="od-icon od-icon--fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.94 8.5H4.56V19h2.38V8.5ZM5.75 7.4a1.38 1.38 0 1 0 0-2.76 1.38 1.38 0 0 0 0 2.76ZM19 13.4c0-2.9-1.55-4.25-3.62-4.25-1.67 0-2.42.92-2.84 1.56V8.5H10.2V19h2.38v-5.6c0-1.1.49-1.75 1.47-1.75.95 0 1.4.64 1.4 1.75V19H19v-5.6Z"/></svg>
        </a>
        <a href="https://www.instagram.com/" aria-label="Instagram Fresh Consultant" target="_blank" rel="noopener">
          <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.9" r="1" fill="currentColor" stroke="none"/></svg>
        </a>
        <a href="https://www.facebook.com/" aria-label="Facebook Fresh Consultant" target="_blank" rel="noopener">
          <svg class="od-icon od-icon--fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.25-1.5 1.55-1.5h1.65V3.6c-.3-.04-1.3-.13-2.45-.13-2.43 0-4.1 1.48-4.1 4.2v2.24H7.4V13h2.75v8h3.35Z"/></svg>
        </a>
        <a href="https://www.youtube.com/" aria-label="YouTube Fresh Consultant" target="_blank" rel="noopener">
          <svg class="od-icon od-icon--fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M21.6 8.2a2.5 2.5 0 0 0-1.76-1.77C18.3 6 12 6 12 6s-6.3 0-7.84.43A2.5 2.5 0 0 0 2.4 8.2 26 26 0 0 0 2 12c0 1.28.13 2.55.4 3.8a2.5 2.5 0 0 0 1.76 1.77C5.7 18 12 18 12 18s6.3 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77c.27-1.25.4-2.52.4-3.8 0-1.28-.13-2.55-.4-3.8Z"/><path d="m10 15 5-3-5-3v6Z" fill="#fff" stroke="none"/></svg>
        </a>
        <a href="https://www.tiktok.com/" aria-label="TikTok Fresh Consultant" target="_blank" rel="noopener">
          <svg class="od-icon od-icon--fill" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.6 3c.4 2.2 1.9 3.7 4.1 4v3c-1.6 0-3-.5-4.1-1.4v5.9a5.8 5.8 0 1 1-5-5.75v3.06a2.8 2.8 0 1 0 2 2.67V3h3Z"/></svg>
        </a>
      </div>
    </div>
  </div>
</footer>

<div class="form-status" id="toast" role="status" aria-live="polite" hidden></div>`;
}

/* ------------------------------------------------------------------ */
/* Detail page                                                        */
/* ------------------------------------------------------------------ */
const CHECK = '<span class="check-ico"><svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>';

function checkList(items) {
  return `<ul class="stack-list">${items
    .map((item) => `<li>${CHECK}<span>${esc(item)}</span></li>`)
    .join('')}</ul>`;
}

function renderCurriculum(groups) {
  return `<div class="accordion">${groups
    .map(
      (group, index) => `<article class="acc-item${index === 0 ? ' is-open' : ''}">
  <h3 style="margin:0;">
    <button class="acc-head" type="button" aria-expanded="${index === 0}" aria-controls="acc-${index + 1}">
      ${esc(group.title)}
      <svg class="od-icon chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
    </button>
  </h3>
  <div class="acc-panel" id="acc-${index + 1}"${index === 0 ? '' : ' inert'}>
    <ul class="check-list">${group.items
      .map(
        (item) =>
          `<li>${CHECK}<span>${esc(item.text)}${item.jp ? ` (${item.jp} JP)` : ''}</span></li>`
      )
      .join('')}</ul>
  </div>
</article>`
    )
    .join('')}</div>`;
}

function renderSchedule(sessions) {
  if (!sessions.length) {
    return `<p class="form-note">Jadwal sesi berikutnya sedang disusun. <a href="../../index.html#kontak">Hubungi tim kami</a> untuk informasi terbaru.</p>`;
  }
  return `<div class="table-scroll"><table class="schedule-table">
  <caption>Kuota terbatas. Hubungi tim kami untuk konfirmasi ketersediaan tempat.</caption>
  <thead>
    <tr><th scope="col">Tanggal</th><th scope="col">Tempat</th><th scope="col">Kota</th><th scope="col">Metode</th><th scope="col">Status</th></tr>
  </thead>
  <tbody>${sessions
    .map(
      (session) => `<tr data-start="${session.start}" data-end="${session.end}">
      <td>${fmtRange(session.start, session.end)}</td>
      <td>${esc(session.venue)}</td>
      <td>${esc(session.city)}</td>
      <td>${esc(session.mode)}</td>
      <td><span class="sched-status ${session.status === 'Penuh' ? 'is-full' : 'is-open'}">${session.status === 'Penuh' ? 'Penuh' : 'Tersedia'}</span></td>
    </tr>`
    )
    .join('')}</tbody>
</table></div>`;
}

function courseCard(course, root = '') {
  const next = upcomingSessions(course)[0];
  if (!next) return '';
  const href = `${root}pelatihan/${course.slug}/`;
  return `<article class="course-card">
  <div class="course-thumb">
    <span class="mode-pill">${esc(next.mode)}</span>
    <img src="${root}assets/img/${esc(course.photo)}" alt="" width="480" height="360" loading="lazy">
  </div>
  <div class="course-body">
    <h3 class="course-title">${esc(course.title)}</h3>
    <p class="course-meta"><span>${esc(course.topic)}</span><span class="dot" aria-hidden="true">|</span><span>${esc(next.city)}</span></p>
    <p class="course-date">
      <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M8 3v4m8-4v4M3.5 10h17"/></svg>
      <span>${fmtDate(next.start)}</span>
    </p>
  </div>
  <a class="card-link" href="${href}" aria-label="Lihat detail ${esc(course.title)}"></a>
</article>`;
}

function recommendations(course, root = '') {
  const pool = COURSES_RESOLVED.filter(
    (item) => item.slug !== course.slug && upcomingSessions(item).length
  );
  const sameTopic = pool.filter((item) => item.topic === course.topic);
  const sameCategory = pool.filter(
    (item) => item.category === course.category && item.topic !== course.topic
  );
  const picked = [...sameTopic, ...sameCategory].slice(0, 3);
  if (!picked.length) return '';
  return `<section class="reco" aria-labelledby="reco-title">
  <div class="container">
    <h2 id="reco-title">Pelatihan yang Mungkin Anda Butuhkan</h2>
    <div class="card-grid">${picked.map((item) => courseCard(item, root)).join('')}</div>
  </div>
</section>`;
}

function renderDetail(course) {
  const root = '../../';
  const sessions = upcomingSessions(course);
  const next = sessions[0];
  const hasUpcoming = sessions.length > 0;
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'kurikulum', label: 'Kurikulum' },
    { id: 'persyaratan', label: 'Persyaratan' },
    { id: 'fasilitas', label: 'Fasilitas' },
    { id: 'metode', label: 'Training Method' },
    { id: 'jadwal', label: 'Jadwal' }
  ];
  const visibleTabs = tabs.filter((tab) => {
    if (tab.id === 'kurikulum') return course.curriculum.length > 0;
    if (tab.id === 'persyaratan') return course.requirements.length > 0;
    if (tab.id === 'fasilitas') return course.facilities.length > 0;
    if (tab.id === 'metode') return course.methods.length > 0;
    if (tab.id === 'jadwal') return hasUpcoming;
    return true;
  });

  const sessionParam = next ? `&sesi=${next.start}` : '';
  const registerHref = `${root}pendaftaran.html?slug=${encodeURIComponent(course.slug)}${sessionParam}`;
  const canonical = `${SITE_URL}/pelatihan/${course.slug}/`;
  const description = course.summary;
  const ogImage = `${SITE_URL}/assets/img/${course.photo}`;
  const heroPhoto = ['Kesehatan Kerja', 'Manajemen K3'].includes(course.topic)
    ? 'register.webp'
    : 'hero-detail.webp';

  const courseInstances = sessions.map((session) => ({
    '@type': 'CourseInstance',
    courseMode: session.mode === 'Online' ? 'Online' : 'Onsite',
    startDate: session.start,
    endDate: session.end,
    location: {
      '@type': 'Place',
      name: session.venue,
      address: {
        '@type': 'PostalAddress',
        addressLocality: session.city,
        addressCountry: 'ID'
      }
    },
  }));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Course',
        name: course.title,
        description: course.summary,
        provider: {
          '@type': 'Organization',
          name: CONTACT.company,
          sameAs: SITE_URL
        },
        hasCourseInstance: courseInstances
      },
      ...sessions.map((session) => ({
        '@type': 'Event',
        name: `${course.title} — ${fmtRange(session.start, session.end)}`,
        startDate: session.start,
        endDate: session.end,
        eventAttendanceMode:
          session.mode === 'Online'
            ? 'https://schema.org/OnlineEventAttendanceMode'
            : 'https://schema.org/OfflineEventAttendanceMode',
        eventStatus: 'https://schema.org/EventScheduled',
        location:
          session.mode === 'Online'
            ? {
                '@type': 'VirtualLocation',
                url: SITE_URL
              }
            : {
                '@type': 'Place',
                name: session.venue,
                address: {
                  '@type': 'PostalAddress',
                  addressLocality: session.city,
                  addressCountry: 'ID'
                }
              },
        organizer: {
          '@type': 'Organization',
          name: CONTACT.company,
          url: SITE_URL
        }
      })),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Pelatihan', item: `${SITE_URL}/#sertifikasi` },
          {
            '@type': 'ListItem',
            position: 3,
            name: course.title,
            item: canonical
          }
        ]
      }
    ]
  };

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(course.title)} — Fresh Consultant</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(course.title)} — Fresh Consultant">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${ogImage}">
<meta property="og:url" content="${canonical}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="icon" href="${root}assets/img/logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}assets/css/styles.css">
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
</head>
<body data-page="detail" data-root="../../">
<a class="skip-link" href="#main">Lewati ke konten utama</a>

${header(root)}

<main id="main" class="page-main">
  <div class="container">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="${root}index.html">Beranda</a>
      <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      <a href="${root}index.html#${course.category === 'Sertifikasi' ? 'sertifikasi' : 'non-sertifikasi'}">Pelatihan ${esc(course.category)}</a>
      <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      <span aria-current="page">${esc(course.title)}</span>
    </nav>

    <section class="course-hero" aria-labelledby="course-title">
      <div>
        <h1 id="course-title">${esc(course.title)}</h1>
        <p class="cert-chip">
          <svg class="od-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>
          <span>${esc(course.certificate)}</span>
        </p>
        <div class="hero-actions">
          <a class="btn btn--primary" data-register href="${registerHref}">Daftar Pelatihan Sekarang</a>
          ${hasUpcoming ? `<a class="btn btn--ghost" data-jadwal href="#jadwal">Lihat Jadwal</a>` : ''}
        </div>
      </div>
      <figure class="course-hero-media">
        <img src="${root}assets/img/${heroPhoto}" alt="Peserta ${esc(course.title)}" width="1010" height="812" fetchpriority="high">
      </figure>
    </section>

    <div class="info-bar">
      <p class="info-item">
        <span class="info-ico" aria-hidden="true">
          <svg class="od-icon" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M8 3v4m8-4v4M3.5 10h17"/></svg>
        </span>
        <span data-info="date">${next ? fmtRange(next.start, next.end) : 'Jadwal segera diumumkan'}</span>
      </p>
      <p class="info-item">
        <span class="info-ico" aria-hidden="true">
          <svg class="od-icon" viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8 20h8m-4-3.5V20"/></svg>
        </span>
        <span data-info="mode">${next ? (next.mode === 'Online' ? 'Online' : `Tatap Muka (${esc(next.mode)})`) : esc(course.mode)}</span>
      </p>
      <p class="info-item">
        <span class="info-ico" aria-hidden="true">
          <svg class="od-icon" viewBox="0 0 24 24"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>
        </span>
        <span data-info="city">${esc(next ? next.city : course.location)}</span>
      </p>
      <p class="info-item">
        <span class="info-ico" aria-hidden="true">
          <svg class="od-icon" viewBox="0 0 24 24"><path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/></svg>
        </span>
        <span>${esc(course.category)} · ${esc(course.topic)}</span>
      </p>
    </div>
  </div>

  <div class="tabs-bar">
    <div class="container">
      <div class="tabs" aria-label="Bagian detail pelatihan">
        ${visibleTabs
          .map(
            (tab, index) =>
              `<button class="tab" type="button" aria-current="${index === 0}" aria-controls="${tab.id}" data-target="${tab.id}">${tab.label}</button>`
          )
          .join('')}
      </div>
    </div>
  </div>

  <div class="container">
    <div class="detail-layout">
      <div class="detail-main">
        <section class="detail-section" id="overview" aria-labelledby="overview-title">
          <h2 id="overview-title">Tentang Pelatihan</h2>
          <div class="prose">${(course.overview.length ? course.overview : [course.summary])
            .map((paragraph) => `<p>${esc(paragraph)}</p>`)
            .join('')}</div>
        </section>

        ${
          course.curriculum.length
            ? `<section class="detail-section" id="kurikulum" aria-labelledby="kurikulum-title">
          <h2 id="kurikulum-title">Modul yang Dipelajari</h2>
          ${renderCurriculum(course.curriculum)}
        </section>`
            : ''
        }

        ${
          course.requirements.length
            ? `<section class="detail-section" id="persyaratan" aria-labelledby="persyaratan-title">
          <h2 id="persyaratan-title">Persyaratan Peserta</h2>
          ${checkList(course.requirements)}
        </section>`
            : ''
        }

        ${
          course.facilities.length
            ? `<section class="detail-section" id="fasilitas" aria-labelledby="fasilitas-title">
          <h2 id="fasilitas-title">Fasilitas</h2>
          ${checkList(course.facilities)}
        </section>`
            : ''
        }

        ${
          course.methods.length
            ? `<section class="detail-section" id="metode" aria-labelledby="metode-title">
          <h2 id="metode-title">Training Method</h2>
          ${checkList(course.methods)}
        </section>`
            : ''
        }

        ${
          hasUpcoming
            ? `<section class="detail-section" id="jadwal" aria-labelledby="jadwal-title">
          <h2 id="jadwal-title">Jadwal Pelatihan Tersedia</h2>
          ${renderSchedule(sessions)}
        </section>`
            : ''
        }
      </div>

      <aside class="side-form" aria-labelledby="side-form-title">
        <h2 id="side-form-title">Tertarik dengan pelatihan ini?</h2>
        <form id="interest-form" novalidate data-endpoint="${root}api/pertanyaan">
          <input type="hidden" name="slug" value="${esc(course.slug)}">
          <input type="hidden" name="judul" value="${esc(course.title)}">
          <div class="hp-field" aria-hidden="true">
            <label for="i-website">Website</label>
            <input id="i-website" name="website" type="text" tabindex="-1" autocomplete="off">
          </div>
          <div class="field">
            <label for="f-nama">Nama Lengkap <span class="req" aria-hidden="true">*</span></label>
            <input id="f-nama" name="nama" type="text" placeholder="Masukkan nama lengkap Anda" required autocomplete="name">
          </div>
          <div class="field">
            <label for="f-perusahaan">Nama Perusahaan</label>
            <input id="f-perusahaan" name="perusahaan" type="text" placeholder="Masukkan nama perusahaan" autocomplete="organization">
          </div>
          <div class="field">
            <label for="f-email">Email <span class="req" aria-hidden="true">*</span></label>
            <input id="f-email" name="email" type="email" placeholder="Masukkan email Anda" required autocomplete="email">
          </div>
          <div class="field">
            <label for="f-hp">No HP <span class="req" aria-hidden="true">*</span></label>
            <input id="f-hp" name="hp" type="tel" inputmode="tel" placeholder="Masukkan nomor HP Anda" required autocomplete="tel">
          </div>
          <div class="field">
            <label for="f-pesan">Pesan</label>
            <textarea id="f-pesan" name="pesan" placeholder="Tulis pertanyaan Anda, misalnya jumlah peserta atau kebutuhan inhouse"></textarea>
          </div>
          <button class="btn btn--primary btn--block" type="submit">Kirim Pertanyaan</button>
          <p class="form-note">Pertanyaan ini terpisah dari pendaftaran. Tim kami akan menghubungi Anda untuk konfirmasi jadwal dan biaya. Ingin langsung mendaftar? <a href="${registerHref}">Buka formulir pendaftaran</a>.</p>
          <p class="form-status" id="interest-status" role="status" aria-live="polite" hidden></p>
        </form>
      </aside>
    </div>
  </div>

  ${recommendations(course, root)}
</main>

${footer(root)}

<script src="${root}assets/js/config.js"></script>
<script src="${root}assets/js/data.js"></script>
<script src="${root}assets/js/common.js"></script>
<script src="${root}assets/js/detail.js"></script>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/* Write output                                                       */
/* ------------------------------------------------------------------ */
const publicCourses = COURSES_RESOLVED.map((course) => {
  const upcoming = upcomingSessions(course);
  return {
    ...course,
    sessions: course.sessions,
    nextSession: upcoming[0] || null
  };
});

fs.writeFileSync(
  path.join(ROOT, 'data/pelatihan.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      contact: CONTACT,
      courses: publicCourses
    },
    null,
    2
  )
);

fs.writeFileSync(
  path.join(ROOT, 'assets/js/data.js'),
  `window.FRESH_DATA = ${JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      contact: CONTACT,
      courses: publicCourses
    },
    null,
    2
  )};\n`
);

fs.writeFileSync(
  path.join(ROOT, 'assets/js/config.js'),
  `window.FRESH_CONFIG = ${JSON.stringify(
    {
      siteUrl: SITE_URL,
      contact: CONTACT,
      currency: 'IDR',
      referencePrefix: 'FCM'
    },
    null,
    2
  )};\n`
);

const sitemapUrls = [
  `${SITE_URL}/`,
  `${SITE_URL}/kebijakan-privasi.html`,
  ...COURSES_RESOLVED.map((course) => `${SITE_URL}/pelatihan/${course.slug}/`)
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (url) => `  <url><loc>${url}</loc><lastmod>${today}</lastmod></url>`
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap);
fs.writeFileSync(
  path.join(ROOT, 'robots.txt'),
  `User-agent: *\nAllow: /\nDisallow: /pendaftaran.html\nSitemap: ${SITE_URL}/sitemap.xml\n`
);

let written = 0;
for (const course of COURSES_RESOLVED) {
  const dir = path.join(ROOT, 'pelatihan', course.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), renderDetail(course));
  written += 1;
}

const withUpcoming = COURSES_RESOLVED.filter(
  (course) => upcomingSessions(course).length
).length;

console.log(
  `Built ${written} detail pages (${withUpcoming} with upcoming sessions), data/pelatihan.json and assets/js data.`
);
console.log(`Today is ${today}; sessions ending before today are excluded at runtime.`);
