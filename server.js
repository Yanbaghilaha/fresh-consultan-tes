#!/usr/bin/env node
/**
 * Fresh Consultant — zero-dependency static server + registration API.
 *
 * Stores submissions in data/pendaftaran.json (never served to the public),
 * assigns sequential references FCM-<year>-0001, rate-limits by IP, and sends
 * e-mail through Resend when RESEND_API_KEY is configured.
 *
 * Start: npm start
 * Env:   PORT, ADMIN_TOKEN, RESEND_API_KEY, MAIL_FROM, ADMIN_EMAIL
 */
'use strict';

const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;

/* Minimal .env loader (no dependency, no Node-version flag requirement). */
try {
  const envText = fs.readFileSync(path.join(ROOT, '.env'), 'utf8');
  for (const rawLine of envText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const index = line.indexOf('=');
    if (index < 1) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
} catch {
  /* .env is optional */
}

const DATA_DIR = path.join(ROOT, 'data');
const REGISTRATIONS_FILE = path.join(DATA_DIR, 'pendaftaran.json');
const QUESTIONS_FILE = path.join(DATA_DIR, 'pertanyaan.json');
const CACHE_DIR = path.join(DATA_DIR, 'cache');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const MAIL_FROM =
  process.env.MAIL_FROM || 'Fresh Consultant <no-reply@freshconsultant.co.id>';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'fresh.consultant@yahoo.com';

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX || 5);
const BODY_LIMIT = 64 * 1024;

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

const esc = (value) =>
  String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));

const json = (res, status, payload) => {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
};

const sha256 = (value) =>
  crypto.createHash('sha256').update(value).digest('hex');

const yearNow = () => new Date().getFullYear();
const pad4 = (value) => String(value).padStart(4, '0');

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];
const formatRange = (start, end) => {
  if (!start) return '';
  if (!end || start === end) {
    const [y, m, d] = start.split('-').map(Number);
    return `${d} ${MONTHS_ID[m - 1]} ${y}`;
  }
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  if (sy === ey && sm === em) return `${sd} – ${ed} ${MONTHS_ID[sm - 1]} ${sy}`;
  if (sy === ey) return `${sd} ${MONTHS_ID[sm - 1]} – ${ed} ${MONTHS_ID[em - 1]} ${sy}`;
  const [fy, fm, fd] = start.split('-').map(Number);
  const [ly, lm, ld] = end.split('-').map(Number);
  return `${fd} ${MONTHS_ID[fm - 1]} ${fy} – ${ld} ${MONTHS_ID[lm - 1]} ${ly}`;
};


async function ensureData() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  await fsp.mkdir(CACHE_DIR, { recursive: true });
  for (const file of [REGISTRATIONS_FILE, QUESTIONS_FILE]) {
    try {
      await fsp.access(file);
    } catch {
      await fsp.writeFile(file, '[]\n');
    }
  }
}

async function readList(file) {
  try {
    const raw = await fsp.readFile(file, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeList(file, list) {
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fsp.writeFile(temp, `${JSON.stringify(list, null, 2)}\n`);
  await fsp.rename(temp, file);
}

/* Serialise read-modify-write so two submissions cannot share a reference. */
let writeQueue = Promise.resolve();
function withLock(task) {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => {});
  return run;
}

function nextReference(entries) {
  const year = yearNow();
  const prefix = `FCM-${year}-`;
  let max = 0;
  for (const entry of entries) {
    if (typeof entry.ref === 'string' && entry.ref.startsWith(prefix)) {
      const number = Number(entry.ref.slice(prefix.length));
      if (Number.isFinite(number) && number > max) max = number;
    }
  }
  return `${prefix}${pad4(max + 1)}`;
}

/* Rate limiting ---------------------------------------------------- */
const rateBuckets = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const key = sha256(ip).slice(0, 16);
  const bucket = (rateBuckets.get(key) || []).filter(
    (stamp) => now - stamp < RATE_LIMIT_WINDOW_MS
  );
  if (bucket.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(key, bucket);
    return true;
  }
  bucket.push(now);
  rateBuckets.set(key, bucket);
  if (rateBuckets.size > 5000) {
    for (const [bucketKey, values] of rateBuckets) {
      if (!values.some((stamp) => now - stamp < RATE_LIMIT_WINDOW_MS)) {
        rateBuckets.delete(bucketKey);
      }
    }
  }
  return false;
}

function clientIp(req) {
  if (process.env.TRUST_PROXY === '1') {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      return forwarded.split(',')[0].trim();
    }
  }
  return req.socket.remoteAddress || 'unknown';
}

/* Body ------------------------------------------------------------- */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > BODY_LIMIT) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Body bukan JSON yang valid.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

/* Validation ------------------------------------------------------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-()\s]{8,20}$/;

function text(value, max = 200) {
  return String(value == null ? '' : value).trim().slice(0, max);
}

function validateRegistration(body, courses) {
  const fields = {};
  const data = {
    atas_nama: body.atas_nama === 'Perorangan' ? 'Perorangan' : 'Perusahaan',
    judul: text(body.judul, 220),
    jumlah: text(body.jumlah, 3) || '1',
    perusahaan: text(body.perusahaan, 160),
    pic: text(body.pic, 120),
    jabatan: text(body.jabatan, 120),
    email: text(body.email, 200).toLowerCase(),
    hp: text(body.hp, 24),
    sesi: text(body.sesi, 10),
    slug: text(body.slug, 120)
  };

  if (!data.judul) fields.judul = 'Judul pelatihan wajib diisi.';
  if (!/^\d+$/.test(data.jumlah)) fields.jumlah = 'Jumlah peserta harus berupa angka.';
  else {
    const amount = Number(data.jumlah);
    if (amount < 1 || amount > 200) fields.jumlah = 'Jumlah peserta antara 1 sampai 200.';
    else data.jumlah = amount;
  }
  if (data.atas_nama === 'Perusahaan' && !data.perusahaan) {
    fields.perusahaan = 'Nama perusahaan wajib diisi untuk pendaftaran perusahaan.';
  }
  if (!data.pic) fields.pic = 'Nama PIC wajib diisi.';
  if (!data.email) fields.email = 'Email wajib diisi.';
  else if (!EMAIL_RE.test(data.email)) fields.email = 'Format email tidak valid.';
  if (!data.hp) fields.hp = 'Nomor HP wajib diisi.';
  else if (!PHONE_RE.test(data.hp)) {
    fields.hp = 'Nomor HP harus 8–20 karakter berisi angka, +, -, tanda kurung, atau spasi.';
  }
  if (body.setuju !== true) fields.setuju = 'Persetujuan wajib dicentang.';
  if (text(body.website, 100)) fields.website = 'Permintaan tidak valid.';
  const startedAt = Number(body.startedAt);
  if (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < 800) {
    fields.form = 'Formulir dikirim terlalu cepat. Muat ulang halaman lalu coba lagi.';
  }

  const course = courses.find((item) => item.slug === data.slug) || null;
  const titleMatch =
    course ||
    courses.find(
      (item) => item.title.toLowerCase() === data.judul.toLowerCase()
    ) ||
    null;

  let session = null;
  if (titleMatch && data.sesi) {
    session =
      titleMatch.sessions.find((item) => item.start === data.sesi) || null;
  }

  const consentAt = body.consentAt ? new Date(body.consentAt) : new Date();
  const validConsent = !Number.isNaN(consentAt.getTime());

  return {
    fields,
    value: {
      ...data,
      setuju: body.setuju === true,
      consentAt: validConsent ? consentAt.toISOString() : new Date().toISOString(),
      course: titleMatch,
      session,
      di_luar_katalog:
        !titleMatch ||
        (titleMatch && data.judul.toLowerCase() !== titleMatch.title.toLowerCase())
    }
  };
}

function validateQuestion(body) {
  const fields = {};
  const data = {
    nama: text(body.nama, 120),
    perusahaan: text(body.perusahaan, 160),
    email: text(body.email, 200).toLowerCase(),
    hp: text(body.hp, 24),
    judul: text(body.judul, 220),
    slug: text(body.slug, 120),
    pesan: text(body.pesan, 2000)
  };
  if (!data.nama) fields.nama = 'Nama wajib diisi.';
  if (!data.email) fields.email = 'Email wajib diisi.';
  else if (!EMAIL_RE.test(data.email)) fields.email = 'Format email tidak valid.';
  if (!data.hp) fields.hp = 'Nomor HP wajib diisi.';
  else if (!PHONE_RE.test(data.hp)) fields.hp = 'Nomor HP tidak valid.';
  return { fields, value: data };
}

/* E-mail via Resend ------------------------------------------------ */
async function sendEmail({ to, subject, html, replyTo }) {
  if (!RESEND_API_KEY) return { status: 'skipped' };
  if (!to) return { status: 'skipped' };
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: MAIL_FROM,
        to: [to],
        subject,
        html,
        ...(replyTo ? { reply_to: replyTo } : {})
      }),
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error(`[email] Resend ${response.status}: ${detail.slice(0, 300)}`);
      return { status: 'failed' };
    }
    return { status: 'sent' };
  } catch (error) {
    console.error('[email] gagal mengirim:', error.message);
    return { status: 'failed' };
  }
}

function registrationEmailHtml(entry) {
  const d = entry.data;
  return `<div style="font-family:Arial,sans-serif;max-width:620px;color:#0d1526">
    <h2 style="color:#16368c;margin:0 0 8px">Pendaftaran pelatihan baru</h2>
    <p style="margin:0 0 18px;color:#5b6a82">Nomor referensi <strong>${esc(entry.ref)}</strong> · ${esc(entry.createdAt)}</p>
    <table style="border-collapse:collapse;width:100%;font-size:14px">
      <tr><td style="padding:6px 0;color:#5b6a82">Atas nama</td><td style="font-weight:700">${esc(d.atas_nama)}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6a82">Pelatihan</td><td style="font-weight:700">${esc(d.judul)}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6a82">Sesi</td><td>${esc(entry.session_label || 'Belum dipilih')}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6a82">Jumlah peserta</td><td>${esc(d.jumlah)}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6a82">Perusahaan</td><td>${esc(d.perusahaan || '—')}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6a82">PIC</td><td>${esc(d.pic)} (${esc(d.jabatan || '—')})</td></tr>
      <tr><td style="padding:6px 0;color:#5b6a82">Email</td><td>${esc(d.email)}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6a82">No HP</td><td>${esc(d.hp)}</td></tr>
      <tr><td style="padding:6px 0;color:#5b6a82">Di luar katalog</td><td>${entry.di_luar_katalog ? 'Ya' : 'Tidak'}</td></tr>
    </table>
    <p style="margin:18px 0 0;font-size:12px;color:#78859a">Balas email ini atau hubungi pendaftar dalam 1×24 jam kerja.</p>
  </div>`;
}

function confirmationEmailHtml(entry) {
  const d = entry.data;
  return `<div style="font-family:Arial,sans-serif;max-width:620px;color:#0d1526">
    <h2 style="color:#16368c;margin:0 0 8px">Pendaftaran Anda sudah kami terima</h2>
    <p>Halo ${esc(d.pic)},</p>
    <p>Terima kasih telah mendaftar <strong>${esc(d.judul)}</strong>. Nomor referensi Anda:</p>
    <p style="font-size:22px;font-weight:800;letter-spacing:.04em;color:#16368c;margin:12px 0">${esc(entry.ref)}</p>
    <p>Tim kami akan menghubungi Anda dalam <strong>1×24 jam kerja</strong> untuk konfirmasi jadwal, kuota, dan biaya pelatihan.</p>
    <p style="color:#5b6a82;font-size:13px">Simpan nomor referensi ini untuk korespondensi. Jika ada pertanyaan, balas email ini.</p>
  </div>`;
}

/* API handlers ----------------------------------------------------- */
async function handleRegistration(req, res) {
  const ip = clientIp(req);
  if (rateLimited(ip)) {
    return json(res, 429, {
      ok: false,
      message: 'Terlalu banyak kiriman dari alamat ini. Coba lagi beberapa menit lagi.'
    });
  }

  const body = await readJsonBody(req);
  const catalogue = JSON.parse(
    await fsp.readFile(path.join(DATA_DIR, 'pelatihan.json'), 'utf8')
  );
  const { fields, value } = validateRegistration(body, catalogue.courses || []);

  if (Object.keys(fields).length) {
    return json(res, 400, {
      ok: false,
      message: 'Periksa kembali isian yang ditandai.',
      fields
    });
  }

  const entry = await withLock(async () => {
    const entries = await readList(REGISTRATIONS_FILE);
    const now = new Date().toISOString();
    const course = value.course;
    const session = value.session;
    const sessionLabel = session
      ? `${formatRange(session.start, session.end)} · ${session.venue}, ${session.city} (${session.mode})`
      : null;

    const record = {
      ref: nextReference(entries),
      id: crypto.randomUUID(),
      type: 'pendaftaran',
      createdAt: now,
      status: 'Baru',
      catatan: '',
      di_luar_katalog: value.di_luar_katalog,
      consentAt: value.consentAt,
      session_label: sessionLabel,
      data: {
        atas_nama: value.atas_nama,
        judul: value.judul,
        slug: course ? course.slug : null,
        kategori: course ? course.category : null,
        sertifikat: course ? course.certificate : null,
        sesi: session
          ? {
              start: session.start,
              end: session.end,
              venue: session.venue,
              city: session.city,
              mode: session.mode
            }
          : null,
        jumlah: value.jumlah,
        perusahaan: value.perusahaan,
        pic: value.pic,
        jabatan: value.jabatan,
        email: value.email,
        hp: value.hp
      },
      meta: {
        ipHash: sha256(`${ip}:${process.env.IP_SALT || 'fresh-consultant'}`).slice(0, 20),
        userAgent: text(req.headers['user-agent'] || '', 300)
      },
      email: { admin: 'pending', pendaftar: 'pending' }
    };

    entries.push(record);
    await writeList(REGISTRATIONS_FILE, entries);
    return record;
  });

  const [adminEmail, userEmail] = await Promise.all([
    sendEmail({
      to: ADMIN_EMAIL,
      subject: `Pendaftaran ${entry.ref} — ${entry.data.judul}`,
      html: registrationEmailHtml(entry),
      replyTo: entry.data.email
    }),
    sendEmail({
      to: entry.data.email,
      subject: `Pendaftaran pelatihan diterima — ${entry.ref}`,
      html: confirmationEmailHtml(entry)
    })
  ]);

  entry.email = { admin: adminEmail.status, pendaftar: userEmail.status };
  await withLock(async () => {
    const entries = await readList(REGISTRATIONS_FILE);
    const index = entries.findIndex((item) => item.ref === entry.ref);
    if (index >= 0) {
      entries[index].email = entry.email;
      await writeList(REGISTRATIONS_FILE, entries);
    }
  });

  console.log(
    `[daftar] ${entry.ref} ${entry.data.pic} <${entry.data.email}> — ${entry.data.judul} (email admin: ${entry.email.admin})`
  );

  return json(res, 201, {
    ok: true,
    ref: entry.ref,
    createdAt: entry.createdAt,
    di_luar_katalog: entry.di_luar_katalog,
    email: entry.email
  });
}

async function handleQuestion(req, res) {
  const ip = clientIp(req);
  if (rateLimited(ip)) {
    return json(res, 429, {
      ok: false,
      message: 'Terlalu banyak kiriman dari alamat ini. Coba lagi beberapa menit lagi.'
    });
  }

  const body = await readJsonBody(req);
  const { fields, value } = validateQuestion(body);
  if (Object.keys(fields).length) {
    return json(res, 400, {
      ok: false,
      message: 'Periksa kembali isian yang ditandai.',
      fields
    });
  }
  if (text(body.website, 100)) {
    return json(res, 400, { ok: false, message: 'Permintaan tidak valid.' });
  }

  const record = await withLock(async () => {
    const entries = await readList(QUESTIONS_FILE);
    const item = {
      id: crypto.randomUUID(),
      type: 'pertanyaan',
      createdAt: new Date().toISOString(),
      status: 'Baru',
      data: value,
      meta: {
        ipHash: sha256(`${ip}:${process.env.IP_SALT || 'fresh-consultant'}`).slice(0, 20),
        userAgent: text(req.headers['user-agent'] || '', 300)
      }
    };
    entries.push(item);
    await writeList(QUESTIONS_FILE, entries);
    return item;
  });

  await sendEmail({
    to: ADMIN_EMAIL,
    subject: `Pertanyaan pelatihan — ${value.judul || 'tanpa judul'}`,
    html: `<div style="font-family:Arial,sans-serif;color:#0d1526">
      <h2 style="color:#16368c">Pertanyaan baru dari halaman detail</h2>
      <p><strong>${esc(value.nama)}</strong>${value.perusahaan ? ` — ${esc(value.perusahaan)}` : ''}<br>
      ${esc(value.email)} · ${esc(value.hp)}</p>
      <p><strong>Pelatihan:</strong> ${esc(value.judul || '—')}</p>
      <p style="white-space:pre-wrap">${esc(value.pesan || '—')}</p>
    </div>`,
    replyTo: value.email
  });

  console.log(`[tanya] ${record.data.nama} <${record.data.email}> — ${record.data.judul}`);
  return json(res, 201, { ok: true });
}

function authorized(req) {
  if (!ADMIN_TOKEN) {
    const ip = req.socket.remoteAddress || '';
    return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  }
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || token.length !== ADMIN_TOKEN.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(ADMIN_TOKEN));
}

function toCsv(entries) {
  const columns = [
    ['ref', (entry) => entry.ref],
    ['created_at', (entry) => entry.createdAt],
    ['status', (entry) => entry.status],
    ['atas_nama', (entry) => entry.data.atas_nama],
    ['judul', (entry) => entry.data.judul],
    ['sesi', (entry) => entry.session_label || ''],
    ['jumlah', (entry) => entry.data.jumlah],
    ['perusahaan', (entry) => entry.data.perusahaan],
    ['pic', (entry) => entry.data.pic],
    ['jabatan', (entry) => entry.data.jabatan],
    ['email', (entry) => entry.data.email],
    ['hp', (entry) => entry.data.hp],
    ['di_luar_katalog', (entry) => (entry.di_luar_katalog ? 'Ya' : 'Tidak')],
    ['catatan', (entry) => entry.catatan || '']
  ];
  const escapeCell = (value) => {
    let text = String(value == null ? '' : value);
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return [
    columns.map(([name]) => escapeCell(name)).join(','),
    ...entries.map((entry) =>
      columns.map(([, getter]) => escapeCell(getter(entry))).join(',')
    )
  ].join('\r\n');
}

async function handleAdminList(req, res, url) {
  if (!authorized(req)) {
    return json(res, 401, { ok: false, message: 'Tidak berwenang.' });
  }
  const entries = await readList(REGISTRATIONS_FILE);
  if (url.searchParams.get('format') === 'csv') {
    const csv = `\uFEFF${toCsv(entries)}`;
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="pendaftaran-fresh-consultant.csv"',
      'Cache-Control': 'no-store'
    });
    return res.end(csv);
  }
  return json(res, 200, { ok: true, entries });
}

async function handleAdminPatch(req, res, ref) {
  if (!authorized(req)) {
    return json(res, 401, { ok: false, message: 'Tidak berwenang.' });
  }
  const body = await readJsonBody(req);
  const allowed = ['Baru', 'Dihubungi', 'Terkonfirmasi', 'Batal'];
  if (body.status && !allowed.includes(body.status)) {
    return json(res, 400, { ok: false, message: 'Status tidak dikenal.' });
  }
  const updated = await withLock(async () => {
    const entries = await readList(REGISTRATIONS_FILE);
    const entry = entries.find((item) => item.ref === ref);
    if (!entry) return null;
    if (body.status) entry.status = body.status;
    if (typeof body.catatan === 'string') entry.catatan = text(body.catatan, 1000);
    entry.updatedAt = new Date().toISOString();
    await writeList(REGISTRATIONS_FILE, entries);
    return entry;
  });
  if (!updated) return json(res, 404, { ok: false, message: 'Pendaftaran tidak ditemukan.' });
  return json(res, 200, { ok: true, entry: updated });
}

/* Static files ----------------------------------------------------- */
function safePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split('?')[0]);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const normalized = path.normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const full = path.join(ROOT, normalized);
  if (!full.startsWith(ROOT + path.sep) && full !== ROOT) return null;
  const relative = path.relative(ROOT, full);
  const first = relative.split(path.sep)[0];
  if (first === 'data' || first === 'scripts' || first.startsWith('.')) return null;
  return full;
}

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end('Method not allowed');
  }

  const publicFiles = new Set([
    '/',
    '/index.html',
    '/pendaftaran.html',
    '/kebijakan-privasi.html',
    '/pelatihan.html',
    '/robots.txt',
    '/sitemap.xml',
    '/favicon.ico'
  ]);
  const isPublic =
    publicFiles.has(url.pathname) ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/pelatihan/');
  if (!isPublic) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not found');
  }

  let filePath = safePath(url.pathname);
  if (!filePath) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  try {
    let stat = await fsp.stat(filePath);
    if (stat.isDirectory()) {
      if (!url.pathname.endsWith('/')) {
        res.writeHead(301, { Location: `${url.pathname}/${url.search}` });
        return res.end();
      }
      filePath = path.join(filePath, 'index.html');
      stat = await fsp.stat(filePath);
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const immutable = /\.(webp|png|jpg|jpeg|svg|woff2)$/.test(ext);
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': immutable ? 'public, max-age=86400' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'SAMEORIGIN'
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      '<!doctype html><meta charset="utf-8"><title>404</title><body style="font-family:system-ui;padding:40px"><h1>Halaman tidak ditemukan</h1><p><a href="/">Kembali ke beranda</a></p></body>'
    );
  }
}

/* Server ----------------------------------------------------------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  try {
    if (url.pathname === '/api/pendaftaran' && req.method === 'POST') {
      return await handleRegistration(req, res);
    }
    if (url.pathname === '/api/pertanyaan' && req.method === 'POST') {
      return await handleQuestion(req, res);
    }
    if (url.pathname === '/api/pendaftaran' && req.method === 'GET') {
      return await handleAdminList(req, res, url);
    }
    const patch = url.pathname.match(/^\/api\/pendaftaran\/([A-Za-z0-9-]+)$/);
    if (patch && req.method === 'PATCH') {
      return await handleAdminPatch(req, res, patch[1]);
    }
    if (url.pathname.startsWith('/api/')) {
      return json(res, 404, { ok: false, message: 'Endpoint tidak ditemukan.' });
    }
    return await serveStatic(req, res, url);
  } catch (error) {
    console.error('[server]', error);
    if (!res.headersSent) {
      return json(res, error.status || 500, {
        ok: false,
        message:
          error.status && error.status < 500
            ? error.message
            : 'Terjadi kesalahan pada server. Silakan coba lagi.'
      });
    }
    res.end();
  }
});

ensureData()
  .then(() => {
    server.listen(PORT, HOST, () => {
      console.log(`Fresh Consultant berjalan di http://${HOST}:${PORT}`);
      console.log(
        ADMIN_TOKEN
          ? 'Admin API dilindungi ADMIN_TOKEN.'
          : 'Admin API terbuka hanya dari localhost (set ADMIN_TOKEN untuk produksi).'
      );
      console.log(
        RESEND_API_KEY
          ? 'Notifikasi email aktif melalui Resend.'
          : 'RESEND_API_KEY belum diisi — pendaftaran tetap tersimpan, email dilewati.'
      );
    });
  })
  .catch((error) => {
    console.error('Gagal menyiapkan folder data:', error);
    process.exit(1);
  });
