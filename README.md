# Fresh Consultant — situs pelatihan

Implementasi tema tiga halaman dari PRD `Website Pelatihan Fresh Consultant` (12 Des 2026). Tampilan dan komponen CSS dari prototipe dipertahankan; data, validasi, dan alur pendaftaran dibuat nyata.

## Isi

| Berkas | Fungsi |
| --- | --- |
| `index.html` | Beranda + katalog Sertifikasi & Non Sertifikasi: pencarian, filter topik/metode/lokasi, urutan, paginasi 6 kartu, empty state, state di URL |
| `pelatihan/<slug>/index.html` | Satu halaman detail statis per pelatihan (24 halaman), dibuat oleh `scripts/build.js` |
| `pelatihan.html` | Pengalih untuk tautan lama `pelatihan.html?judul=…` dan `?slug=…` |
| `pendaftaran.html` | Formulir 3 langkah: kebutuhan pelatihan, kontak, konfirmasi + persetujuan |
| `kebijakan-privasi.html` | Tautan Kebijakan Privasi untuk persetujuan (UU PDP) |
| `data/source.js` | **Satu sumber data**: kontak, 24 pelatihan, sesi, kurikulum, persyaratan, fasilitas |
| `data/pelatihan.json` | Hasil build untuk server dan validasi |
| `assets/js/data.js` | Hasil build untuk browser |
| `server.js` | Server statis tanpa dependensi + API pendaftaran/pertanyaan |

## Menjalankan

Butuh Node.js 20.6 atau lebih baru.

```bash
npm run build     # membuat data + 24 halaman detail
npm start         # http://127.0.0.1:3000
```

Buka `http://127.0.0.1:3000`. Jangan membuka `index.html` lewat `file://` jika ingin menguji pendaftaran: formulir membutuhkan API sehingga pendaftaran benar-benar tersimpan. Halaman katalog tetap bisa dibuka lewat `file://` setelah build.

### Mengubah data

1. Edit `data/source.js` (tambah pelatihan, sesi, atau ubah kontak).
2. Jalankan `npm run build`.
3. Deploy ulang.

Semua halaman membaca data yang sama. Sesi yang sudah lewat otomatis disembunyikan dari katalog dan tabel jadwal tanpa perlu build ulang (filter dilakukan saat halaman dibuka).

## Pendaftaran

`POST /api/pendaftaran` memvalidasi isian, menolak honeypot, membatasi 5 kiriman per IP per 10 menit, lalu:

- menyimpan entri di `data/pendaftaran.json`;
- memberi nomor referensi berurutan `FCM-<tahun>-0001` (bukan angka acak);
- mencatat waktu persetujuan, `ipHash` (bukan IP mentah), dan status awal `Baru`;
- menandai judul di luar katalog (`di_luar_katalog`);
- mengirim email ke admin dan konfirmasi ke pendaftar **bila** `RESEND_API_KEY` diisi.

Pertanyaan dari halaman detail disimpan terpisah di `data/pertanyaan.json` melalui `POST /api/pertanyaan`.

### Konfigurasi

Salin `.env.example` menjadi `.env` lalu isi:

| Variabel | Keterangan |
| --- | --- |
| `PORT` | Port server, bawaan `3000` |
| `ADMIN_TOKEN` | Token untuk `GET /api/pendaftaran` dan `PATCH /api/pendaftaran/<ref>`. Tanpa token, akses hanya dari localhost |
| `RESEND_API_KEY` | Kunci Resend untuk notifikasi email. Tanpa kunci, pendaftaran tetap tersimpan dan kolom email berstatus `skipped` |
| `MAIL_FROM` | Pengirim email, domain harus terverifikasi di Resend |
| `ADMIN_EMAIL` | Penerima notifikasi pendaftaran |
| `IP_SALT` | Garam untuk hash IP |

Email produksi sebaiknya memakai SMTP domain `freshconsultant.co.id` dengan SPF, DKIM, dan DMARC. API Resend dipakai agar demo tidak membutuhkan dependensi tambahan.

### Admin

Belum ada halaman dasbor admin baru (di produksi PRD mengasumsikannya di WordPress). Data dapat diakses dengan:

```bash
# daftar JSON (localhost, tanpa ADMIN_TOKEN)
curl http://127.0.0.1:3000/api/pendaftaran

# ekspor CSV
curl "http://127.0.0.1:3000/api/pendaftaran?format=csv" -o pendaftaran.csv

# ubah status
curl -X PATCH http://127.0.0.1:3000/api/pendaftaran/FCM-2026-0001 \
  -H 'Content-Type: application/json' \
  -d '{"status":"Dihubungi","catatan":"Sudah ditelepon 13 Des"}'
```

Status yang diterima: `Baru`, `Dihubungi`, `Terkonfirmasi`, `Batal`.

## Perbaikan temuan prototipe

| Temuan PRD | Penanganan |
| --- | --- |
| 1. Formulir tidak mengirim, referensi acak | Submit nyata ke API; referensi berurutan dari server; layar sukses hanya muncul setelah respons sukses |
| 2. Katalog tertulis di JavaScript beranda | `data/source.js` → `data/pelatihan.json` + `assets/js/data.js`; halaman detail dibuat dari sumber yang sama |
| 3. Data TKBT kontradiktif | Satu data sesi untuk katalog, detail, dan rekomendasi. TKBT: 12–14 Jan, 9–11 Feb, 9–11 Mar 2027, Tatap Muka, Yogyakarta. Semua tanggal contoh lama diganti ke 2027 |
| 4. Rekomendasi selalu “Online” | Label metode diambil dari sesi masing-masing kartu |
| 5. Email kontak berbeda | Satu nilai `CONTACT.email` di `data/source.js`, disuntikkan ke semua halaman |
| 6. “Hubungi Kami” tiga tujuan | Semua halaman menuju `index.html#kontak` |
| 7. Menu tanpa halaman | Artikel & Aktivitas berupa tombol “segera hadir”, bukan tautan mati; menu Pelatihan mengarah ke katalog |
| 8. Detail hanya satu contoh, judul di URL | 24 halaman `pelatihan/<slug>/`; tautan lama `?judul=` dialihkan; formulir memakai `slug` + `sesi` |
| 9. “Terdaffar” | Diperbaiki menjadi “Terdaftar” |

Tambahan mengikuti PRD: pelatihan tanpa sesi mendatang tidak tampil; tab dan bagian kosong tidak dirender; jadwal memuat metode dan status per sesi; formulir menawarkan “Perusahaan/Perorangan”; judul bebas diterima dan ditandai di luar katalog; honeypot, time trap, dan rate limit; tautan Kebijakan Privasi; event analitik `mulai_daftar` dan `daftar_terkirim` (push ke `dataLayer`/`gtag` bila tersedia).

## Catatan dan batasan

- **Bukan tema WordPress.** PRD menyarankan WordPress; implementasi ini adalah situs statis + API kecil agar bisa diuji dan dipakai langsung. Pemetaan ke CPT Pelatihan/Sesi, ACF, dan Fluent Forms masih pekerjaan migrasi terpisah.
- **Konten kurikulum** untuk pelatihan selain TKBT adalah contoh yang konsisten per topik; tim admin perlu mengganti dengan silabus resmi. TKBT memakai isi dari prototipe.
- **Email** membutuhkan kunci Resend. Tanpa kunci, pendaftaran tetap masuk ke `data/pendaftaran.json` dan admin dapat mengeceknya; UI sukses tidak berbohong tentang pengiriman email (respons menyertakan status email).
- **Gambar** sudah diekstrak dari HTML (total aset ±200 KB, WebP) dan dimuat malas. Hero memakai `assets/img/hero.webp`; kartu memakai empat variasi foto.
- **Admin UI** belum dibuat. API daftar/CSV/PATCH tersedia untuk integrasi dasbor berikutnya.
- **Captcha** pihak ketiga (mis. Turnstile) belum dipasang; perlindungan spam saat ini honeypot, time trap 800 ms, dan batas 5 kiriman per IP per 10 menit.
- **Produksi**: jalankan dengan `HOST=0.0.0.0` di belakang reverse proxy HTTPS, set `ADMIN_TOKEN`, dan batasi akses `/api/pendaftaran`.
- **Analitik** hanya mengirim event bila `gtag`/`dataLayer` sudah dipasang; belum ada ID GA4.
