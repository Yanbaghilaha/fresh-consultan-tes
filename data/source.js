/**
 * Fresh Consultant — single source of truth for training data.
 *
 * Admin workflow (until the WordPress CMS is live):
 *   1. Edit courses / sessions / contact details in this file.
 *   2. Run `npm run build` to regenerate data/pelatihan.json,
 *      assets/js/data.js, and every page in pelatihan/<slug>/.
 *   3. Deploy the repository.
 *
 * Session dates are ISO (YYYY-MM-DD). Past sessions are automatically
 * hidden from the catalogue and from the detail-page schedule.
 */

const CONTACT = {
  company: 'PT FRESH GALANG MANDIRI',
  phone: '(0274) 422-1986',
  phoneHref: '+622744221986',
  email: 'fresh.consultant@yahoo.com',
  address:
    'No. 41/B1, Perum Nitikan Jaya Residence Jl. Nitikan Baru, Sorosutan, Kec. Umbulharjo, Kota Yogyakarta, Daerah Istimewa Yogyakarta 55162',
  whatsapp: '',
  hours: 'Senin – Jumat, 08.00 – 16.00 WIB'
};

const DEFAULT_FACILITIES = [
  'Training Kit',
  'Handout dan materi presentasi',
  'Sertifikat pelatihan',
  '1x Makan Siang & 2x Coffee Break',
  'Souvenir'
];

const DEFAULT_METHODS = [
  'Pre Test',
  'Presentation',
  'Discussion',
  'Case Study',
  'Post Test',
  'Evaluation'
];

const DEFAULT_REQUIREMENTS = [
  'Berpendidikan sekurang-kurangnya SD/sederajat',
  'Berbadan sehat dan tidak memiliki riwayat penyakit yang menghalangi kegiatan praktik',
  'Bersedia mengikuti seluruh rangkaian pelatihan',
  'Membawa fotokopi KTP dan pasfoto 3x4 sebanyak 2 lembar'
];

/**
 * Content packs keep the curriculum, requirements and description consistent.
 * Each course points to one pack; pack text may use {title} and {topic}.
 */
const PACKS = {
  tkbt: {
    certificate:
      'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Terjatuh dari ketinggian adalah salah satu penyebab kematian paling umum di lokasi konstruksi. Dalam setiap jenis usaha, bekerja di ketinggian selalu menjadi kegiatan berisiko tinggi — baik dari tangga, perancah, maupun platform.',
      'Pelatihan ini membekali peserta dengan pemahaman bahaya, keterampilan teknis, dan prosedur kerja aman pada ketinggian. Peserta juga dipersiapkan mengikuti ujian evaluasi kompetensi bersama KEMNAKER RI.'
    ],
    curriculum: [
      {
        title: 'Kelompok Dasar',
        items: [
          ['Peraturan Perundang-Undangan K3 dalam Pekerjaan Pada Ketinggian', 2]
        ]
      },
      {
        title: 'Kelompok Dasar — Lanjutan',
        items: [
          ['Karakteristik Lantai Kerja Terpal dan Lantai Kerja Sementara', 1],
          ['Alat Pengencang dan Penahan Jatuh Kolektif serta Alat Pembatas Gerak', 1],
          ['Prinsip Penanganan Faktor Jatuh', 1],
          ['Teori dan Praktek Bergerak Horizontal atau Vertikal Menggunakan Struktur Bangunan', 4],
          ['Teori dan Praktek Teknik Bekerja Aman pada Struktur Bangunan dan Bekerja dengan Posisi Miring', 1],
          ['Teori dan Praktek Teknik Menakkan dan Menurunkan Barang dengan Sistem Katrol', 1]
        ]
      },
      {
        title: 'Kelompok Penunjang',
        items: [
          ['Teori dan Praktek Upaya Penyelamatan dalam Keadaan Darurat', 2]
        ]
      }
    ],
    requirements: [
      'Berpendidikan sekurang-kurangnya SD/sederajat',
      'Berbadan sehat',
      'Beretiket baik',
      'Bekerja penuh di instansi yang bersangkutan'
    ]
  },
  k3umum: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Ahli K3 Umum adalah kualifikasi dasar yang dibutuhkan perusahaan untuk memenuhi kewajiban keselamatan dan kesehatan kerja. Pelatihan ini membahas regulasi, identifikasi bahaya, pengendalian risiko, hingga audit sistem manajemen K3.',
      'Peserta dibimbing menyusun dokumen K3 yang aplikatif dan bersiap mengikuti ujian sertifikasi kompetensi.'
    ],
    curriculum: [
      {
        title: 'Dasar-Dasar K3',
        items: [
          ['Kebijakan dan Regulasi K3 di Indonesia', 3],
          ['Dasar Keselamatan dan Kesehatan Kerja', 4],
          ['Statistik dan Pelaporan Kecelakaan Kerja', 2]
        ]
      },
      {
        title: 'Identifikasi Bahaya dan Risiko',
        items: [
          ['Identifikasi Bahaya dan Penilaian Risiko', 4],
          ['Job Safety Analysis (JSA) dan HIRARC', 4],
          ['Pengendalian Risiko dan Hierarki Pengendalian', 3]
        ]
      },
      {
        title: 'Sistem Manajemen dan Audit',
        items: [
          ['Sistem Manajemen K3 (SMK3) dan ISO 45001', 4],
          ['Audit Internal K3', 3],
          ['Tanggap Darurat dan Investigasi Kecelakaan', 4]
        ]
      }
    ]
  },
  konstruksi: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Pekerjaan konstruksi memiliki risiko tinggi: ketinggian, alat berat, penggalian, dan lalu lintas alat. Pelatihan ini membekali pengawas dan pengurus K3 dengan metode identifikasi, pengendalian, dan pengawasan keselamatan konstruksi.',
      'Materi disesuaikan dengan kebutuhan proyek sipil, gedung, dan infrastruktur.'
    ],
    curriculum: [
      {
        title: 'Regulasi dan Dasar K3 Konstruksi',
        items: [
          ['Regulasi K3 Konstruksi dan Standar SMKK', 3],
          ['Peran Pengurus dan Pengawas K3', 2]
        ]
      },
      {
        title: 'Bahaya Pekerjaan Konstruksi',
        items: [
          ['Bahaya Ketinggian, Penggalian, dan Alat Berat', 4],
          ['Identifikasi Bahaya dan Penilaian Risiko Proyek', 4],
          ['Pengendalian Risiko dan APD', 3]
        ]
      },
      {
        title: 'Pengawasan di Lapangan',
        items: [
          ['Inspeksi K3 dan Safety Patrol', 3],
          ['Scaffolding dan Angkat Angkut', 4],
          ['Tanggap Darurat Proyek', 3]
        ]
      }
    ]
  },
  ketinggian: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Bekerja di ketinggian menuntut sistem perlindungan jatuh yang benar, bukan sekadar keberanian. Pelatihan ini membahas pemilihan harness, anchor point, lanyard, dan prosedur penyelamatan.',
      'Peserta melakukan praktik pemakaian dan pemeriksaan alat serta simulasi rescue.'
    ],
    curriculum: [
      {
        title: 'Bahaya dan Regulasi',
        items: [
          ['Regulasi Pekerjaan di Ketinggian', 2],
          ['Bahaya Jatuh dan Faktor Jatuh', 3]
        ]
      },
      {
        title: 'Sistem Perlindungan Jatuh',
        items: [
          ['Full Body Harness dan Pemakaiannya', 3],
          ['Anchor Point, Lanyard, dan Lifeline', 3],
          ['Pemeriksaan dan Perawatan Alat', 2]
        ]
      },
      {
        title: 'Praktik dan Rescue',
        items: [
          ['Akses Tangga, Perancah, dan Platform', 3],
          ['Simulasi Penyelamatan di Ketinggian', 4]
        ]
      }
    ]
  },
  ruangterbatas: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Ruang terbatas menyimpan bahaya atmosfer yang tidak terlihat: kekurangan oksigen, gas beracun, dan atmosfer mudah terbakar. Pelatihan ini menekankan prosedur izin kerja, pengujian atmosfer, dan penyelamatan.',
      'Peserta berlatih menggunakan gas detector dan peralatan rescue pada simulasi ruang terbatas.'
    ],
    curriculum: [
      {
        title: 'Dasar Ruang Terbatas',
        items: [
          ['Definisi, Klasifikasi, dan Regulasi', 2],
          ['Bahaya Atmosfer dan Gas Beracun', 4]
        ]
      },
      {
        title: 'Prosedur Masuk Ruang Terbatas',
        items: [
          ['Izin Kerja dan Isolasi Energi', 3],
          ['Pengujian Atmosfer dan Ventilasi', 3],
          ['Attendant, Entrant, dan Supervisor', 2]
        ]
      },
      {
        title: 'Rescue',
        items: [
          ['Perencanaan Penyelamatan', 3],
          ['Praktik Rescue Non-Entry dan Entry', 4]
        ]
      }
    ]
  },
  kebakaran: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Kebakaran dapat dicegah jika bahaya dikenali lebih awal dan sistem proteksi dipelihara. Pelatihan ini membahas teori api, pencegahan, penggunaan APAR, serta evakuasi.',
      'Peserta melakukan praktik pemadaman api awal dengan APAR di area latihan yang aman.'
    ],
    curriculum: [
      {
        title: 'Teori Kebakaran',
        items: [
          ['Segitiga Api dan Klasifikasi Kebakaran', 2],
          ['Penyebab dan Perambatan Api', 2]
        ]
      },
      {
        title: 'Pencegahan dan Proteksi',
        items: [
          ['Pencegahan Kebakaran di Tempat Kerja', 3],
          ['APAR, Hydrant, dan Deteksi Dini', 3],
          ['Inspeksi dan Perawatan Sistem Proteksi', 2]
        ]
      },
      {
        title: 'Praktik dan Evakuasi',
        items: [
          ['Praktik Penggunaan APAR', 3],
          ['Prosedur Evakuasi dan Assembly Point', 3]
        ]
      }
    ]
  },
  listrik: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Bahaya listrik tidak selalu terlihat. Pelatihan ini membahas sumber bahaya, isolasi energi, APD, dan prosedur kerja aman pada instalasi listrik.',
      'Materi ditujukan bagi teknisi, pengawas, dan personel yang bekerja di sekitar peralatan listrik.'
    ],
    curriculum: [
      {
        title: 'Dasar Bahaya Listrik',
        items: [
          ['Regulasi dan Dasar Listrik', 3],
          ['Sengatan Listrik dan Bahaya Ikutan', 3]
        ]
      },
      {
        title: 'Pengendalian',
        items: [
          ['LOTO dan Isolasi Energi', 4],
          ['APD dan Alat Kerja Bertegangan', 3],
          ['Pemeriksaan Instalasi dan Grounding', 3]
        ]
      },
      {
        title: 'Tanggap Darurat',
        items: [
          ['Pertolongan Pertama Korban Sengatan Listrik', 3]
        ]
      }
    ]
  },
  kesehatan: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Bahaya kesehatan kerja dapat muncul dari debu, bahan kimia, kebisingan, getaran, dan beban kerja. Pelatihan ini membekali peserta dengan metode pengenalan, pengukuran, dan pengendalian bahaya kesehatan kerja.',
      'Peserta mempelajari higiene industri dan pemeriksaan kesehatan berkala.'
    ],
    curriculum: [
      {
        title: 'Bahaya Kesehatan Kerja',
        items: [
          ['Faktor Fisika, Kimia, Biologi, dan Ergonomi', 4],
          ['Penyakit Akibat Kerja', 3]
        ]
      },
      {
        title: 'Pengukuran dan Pengendalian',
        items: [
          ['Higiene Industri dan Sampling', 4],
          ['Hierarki Pengendalian Bahaya Kesehatan', 3],
          ['APD dan Pemeriksaan Kesehatan', 3]
        ]
      }
    ]
  },
  manajemen: {
    certificate: 'Termasuk Sertifikat Pelatihan Fresh Consultant',
    overview: [
      'Penerapan K3 berhasil ketika menjadi bagian dari cara kerja, bukan sekadar dokumen. Pelatihan ini membantu peserta membangun sistem, melakukan inspeksi, dan menumbuhkan budaya keselamatan.',
      'Materi cocok untuk supervisor, staf K3, dan manajer lini.'
    ],
    curriculum: [
      {
        title: 'Sistem dan Risiko',
        items: [
          ['Sistem Manajemen K3 dan ISO 45001', 4],
          ['Identifikasi Bahaya dan Penilaian Risiko', 4]
        ]
      },
      {
        title: 'Pengawasan',
        items: [
          ['Inspeksi dan Audit K3', 3],
          ['Investigasi Kecelakaan Kerja', 4],
          ['Kepemimpinan dan Budaya Keselamatan', 3]
        ]
      }
    ]
  },
  ergonomi: {
    certificate: 'Termasuk Sertifikat Pelatihan Fresh Consultant',
    overview: [
      'Ergonomi yang baik mengurangi keluhan otot, meningkatkan produktivitas, dan menurunkan absensi. Pelatihan ini membahas identifikasi risiko muskuloskeletal dan perbaikan stasiun kerja.',
      'Peserta melakukan penilaian ergonomi sederhana pada contoh pekerjaan.'
    ],
    curriculum: [
      {
        title: 'Dasar Ergonomi',
        items: [
          ['Prinsip dan Ruang Lingkup Ergonomi', 3],
          ['Gangguan Muskuloskeletal Akibat Kerja', 3]
        ]
      },
      {
        title: 'Penilaian dan Perbaikan',
        items: [
          ['Metode Penilaian Risiko Ergonomi', 4],
          ['Redesain Stasiun Kerja dan Manual Handling', 4]
        ]
      }
    ]
  },
  hazmat: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Bahan kimia berbahaya membutuhkan pengelolaan dari penerimaan hingga pembuangan. Pelatihan ini membahas klasifikasi, label, SDS, penyimpanan, penanganan tumpahan, dan pengelolaan limbah B3.',
      'Materi penting bagi gudang, laboratorium, dan area produksi yang menggunakan bahan kimia.'
    ],
    curriculum: [
      {
        title: 'Klasifikasi dan Informasi',
        items: [
          ['Klasifikasi dan Label B3', 3],
          ['Safety Data Sheet (SDS) dan Komunikasi Bahaya', 3]
        ]
      },
      {
        title: 'Penanganan Aman',
        items: [
          ['Penyimpanan dan Transportasi B3', 4],
          ['APD dan Penanganan Tumpahan', 4],
          ['Pengelolaan Limbah B3', 4]
        ]
      }
    ]
  },
  scaffolding: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Perancah yang salah pasang adalah penyebab seringnya jatuh dari ketinggian. Pelatihan ini membahas komponen, klasifikasi, inspeksi, serta prosedur erection dan dismantling.',
      'Peserta berlatih memeriksa perancah dan memahami tagging system.'
    ],
    curriculum: [
      {
        title: 'Dasar Perancah',
        items: [
          ['Regulasi dan Komponen Perancah', 3],
          ['Klasifikasi dan Beban Perancah', 3]
        ]
      },
      {
        title: 'Pemasangan dan Inspeksi',
        items: [
          ['Prosedur Erection dan Dismantling', 4],
          ['Inspeksi dan Tagging System', 3],
          ['Perlindungan Jatuh saat Bekerja di Perancah', 3]
        ]
      }
    ]
  },
  rigging: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Pengangkatan beban yang aman bergantung pada perencanaan, kondisi alat, dan komunikasi. Pelatihan ini membahas rigging gear, sling, hitch, dan sinyal komunikasi.',
      'Peserta melakukan pemeriksaan alat dan simulasi pengangkatan.'
    ],
    curriculum: [
      {
        title: 'Perencanaan Pengangkatan',
        items: [
          ['Dasar Rigging dan Perencanaan Lift', 3],
          ['Berat Beban dan Titik Gravitasi', 3]
        ]
      },
      {
        title: 'Peralatan dan Praktik',
        items: [
          ['Jenis Sling, Shackle, dan Hook', 3],
          ['Inspeksi dan Perawatan Rigging Gear', 3],
          ['Sinyal Tangan dan Komunikasi', 2],
          ['Praktik Safe Lifting', 4]
        ]
      }
    ]
  },
  p3k: {
    certificate: 'Termasuk Sertifikat Kompetensi KEMNAKER RI (Lulus Ujian Evaluasi)',
    overview: [
      'Pertolongan pertama yang tepat pada menit-menit awal dapat menyelamatkan nyawa. Pelatihan ini membekali peserta dengan penilaian korban, CPR, AED, dan penanganan cedera umum di tempat kerja.',
      'Peserta melakukan praktik pada manekin dan skenario cedera.'
    ],
    curriculum: [
      {
        title: 'Dasar P3K',
        items: [
          ['Peran Petugas P3K dan Perlengkapan', 2],
          ['Penilaian Korban dan Sistem Rujukan', 3]
        ]
      },
      {
        title: 'Tindakan Penyelamatan',
        items: [
          ['CPR dan Penggunaan AED', 4],
          ['Penanganan Luka, Perdarahan, dan Luka Bakar', 4],
          ['Fraktur, Evakuasi, dan Transportasi Korban', 3]
        ]
      }
    ]
  },
  apd: {
    certificate: 'Termasuk Sertifikat Pelatihan Fresh Consultant',
    overview: [
      'APD adalah lapisan terakhir pengendalian risiko, tetapi sering digunakan secara keliru. Pelatihan ini membahas pemilihan, pemakaian, perawatan, dan keterbatasan APD.',
      'Peserta mempraktikkan inspeksi APD dan pemakaian yang benar.'
    ],
    curriculum: [
      {
        title: 'Dasar APD',
        items: [
          ['Hierarki Pengendalian dan Peran APD', 2],
          ['Jenis APD dan Standar', 3]
        ]
      },
      {
        title: 'Pemakaian',
        items: [
          ['Pemilihan APD Sesuai Bahaya', 3],
          ['Pemakaian dan Pelepasan yang Benar', 3],
          ['Perawatan, Penyimpanan, dan Penggantian', 2]
        ]
      }
    ]
  },
  loto: {
    certificate: 'Termasuk Sertifikat Pelatihan Fresh Consultant',
    overview: [
      'Energi yang tersimpan dapat menggerakkan mesin saat perawatan. LOTO memastikan mesin benar-benar terisolasi dan tidak dapat dinyalakan kembali sebelum pekerjaan selesai.',
      'Pelatihan ini membahas prosedur, perangkat lock dan tag, serta verifikasi zero energy.'
    ],
    curriculum: [
      {
        title: 'Prinsip LOTO',
        items: [
          ['Bahaya Energi dan Regulasi', 2],
          ['Langkah-Langkah LOTO', 4]
        ]
      },
      {
        title: 'Praktik',
        items: [
          ['Lock, Tag, dan Verifikasi Zero Energy', 4],
          ['Studi Kasus dan Kesalahan Umum', 2]
        ]
      }
    ]
  }
};

const s = (start, end, venue, city, mode, status = 'Buka') => ({
  start,
  end,
  venue,
  city,
  mode,
  status
});

const yk = 'Fresh Consultant Training Center';
const hotel = 'Hotel Grand Tjokro';

const COURSES = [
  {
    slug: 'tkbt-tingkat-2',
    title:
      'Pembinaan dan Sertifikasi Tenaga Kerja Bangunan Tinggi (TKBT) Tingkat 2',
    category: 'Sertifikasi',
    topic: 'K3 & Safety',
    mode: 'Offline',
    location: 'Yogyakarta',
    photo: 'card-3.webp',
    content: 'tkbt',
    publishedAt: '2026-12-01',
    summary:
      'Pelatihan dan sertifikasi TKBT Tingkat 2 bersama KEMNAKER RI untuk pekerja bangunan tinggi.',
    sessions: [
      s('2027-01-12', '2027-01-14', yk, 'Yogyakarta', 'Offline'),
      s('2027-02-09', '2027-02-11', yk, 'Yogyakarta', 'Offline'),
      s('2027-03-09', '2027-03-11', hotel, 'Yogyakarta', 'Offline')
    ]
  },
  {
    slug: 'ahli-k3-umum',
    title: 'Pelatihan Ahli K3 Umum',
    category: 'Sertifikasi',
    topic: 'K3 & Safety',
    mode: 'Online',
    location: 'Yogyakarta',
    photo: 'card-1.webp',
    content: 'k3umum',
    publishedAt: '2026-12-01',
    summary:
      'Kualifikasi Ahli K3 Umum: regulasi, identifikasi bahaya, pengendalian risiko, dan SMK3.',
    sessions: [
      s('2027-01-19', '2027-01-23', 'Zoom Meeting', 'Yogyakarta', 'Online'),
      s('2027-02-16', '2027-02-20', 'Zoom Meeting', 'Yogyakarta', 'Online', 'Penuh'),
      s('2027-03-16', '2027-03-20', 'Zoom Meeting', 'Yogyakarta', 'Online')
    ]
  },
  {
    slug: 'ahli-k3-konstruksi',
    title: 'Pelatihan Ahli K3 Konstruksi',
    category: 'Sertifikasi',
    topic: 'Konstruksi',
    mode: 'Offline',
    location: 'Jakarta',
    photo: 'card-3.webp',
    content: 'konstruksi',
    publishedAt: '2026-12-01',
    summary:
      'Pengawasan K3 konstruksi: bahaya ketinggian, penggalian, alat berat, dan SMKK.',
    sessions: [
      s('2027-01-26', '2027-01-30', 'Hotel Santika Premiere', 'Jakarta', 'Offline'),
      s('2027-03-02', '2027-03-06', 'Hotel Santika Premiere', 'Jakarta', 'Offline')
    ]
  },
  {
    slug: 'k3-ketinggian',
    title: 'Pelatihan K3 Ketinggian (Working at Height)',
    category: 'Sertifikasi',
    topic: 'K3 & Safety',
    mode: 'Offline',
    location: 'Surabaya',
    photo: 'card-2.webp',
    content: 'ketinggian',
    publishedAt: '2026-12-02',
    summary:
      'Sistem perlindungan jatuh, harness, anchor point, dan simulasi rescue di ketinggian.',
    sessions: [
      s('2027-02-02', '2027-02-03', 'Fresh Consultant Surabaya', 'Surabaya', 'Offline'),
      s('2027-03-30', '2027-03-31', 'Fresh Consultant Surabaya', 'Surabaya', 'Offline')
    ]
  },
  {
    slug: 'k3-ruang-terbatas',
    title: 'Pelatihan K3 Ruang Terbatas (Confined Space)',
    category: 'Sertifikasi',
    topic: 'K3 & Safety',
    mode: 'Offline',
    location: 'Balikpapan',
    photo: 'card-1.webp',
    content: 'ruangterbatas',
    publishedAt: '2026-12-02',
    summary:
      'Izin kerja, pengujian atmosfer, ventilasi, dan penyelamatan di ruang terbatas.',
    sessions: [
      s('2027-02-09', '2027-02-10', 'Hotel Novotel Balikpapan', 'Balikpapan', 'Offline'),
      s('2027-04-06', '2027-04-07', 'Hotel Novotel Balikpapan', 'Balikpapan', 'Offline')
    ]
  },
  {
    slug: 'k3-kebakaran',
    title: 'Pelatihan K3 Kebakaran (Fire Safety)',
    category: 'Sertifikasi',
    topic: 'Kebakaran',
    mode: 'Online',
    location: 'Yogyakarta',
    photo: 'card-3.webp',
    content: 'kebakaran',
    publishedAt: '2026-12-03',
    summary:
      'Teori api, pencegahan kebakaran, penggunaan APAR, dan prosedur evakuasi.',
    sessions: [
      s('2027-02-16', '2027-02-17', 'Zoom Meeting', 'Yogyakarta', 'Online'),
      s('2027-04-13', '2027-04-14', 'Zoom Meeting', 'Yogyakarta', 'Online')
    ]
  },
  {
    slug: 'k3-listrik',
    title: 'Pelatihan K3 Listrik',
    category: 'Sertifikasi',
    topic: 'K3 & Safety',
    mode: 'Offline',
    location: 'Jakarta',
    photo: 'card-2.webp',
    content: 'listrik',
    publishedAt: '2026-12-03',
    summary:
      'Bahaya listrik, LOTO, APD, pemeriksaan instalasi, dan pertolongan pertama korban sengatan.',
    sessions: [
      s('2027-02-23', '2027-02-24', 'Hotel Santika Premiere', 'Jakarta', 'Offline'),
      s('2027-04-20', '2027-04-21', 'Hotel Santika Premiere', 'Jakarta', 'Offline')
    ]
  },
  {
    slug: 'k3-alat-berat',
    title: 'Pelatihan K3 Alat Berat',
    category: 'Sertifikasi',
    topic: 'Konstruksi',
    mode: 'Offline',
    location: 'Makassar',
    photo: 'card-1.webp',
    content: 'konstruksi',
    publishedAt: '2026-12-04',
    summary:
      'Inspeksi, blind spot, komunikasi, dan keselamatan operasi alat berat di proyek.',
    sessions: [
      s('2027-03-02', '2027-03-03', 'Hotel Claro Makassar', 'Makassar', 'Offline'),
      s('2027-04-27', '2027-04-28', 'Hotel Claro Makassar', 'Makassar', 'Offline')
    ]
  },
  {
    slug: 'k3-bahan-kimia',
    title: 'Pelatihan K3 Bahan Kimia (Hazmat)',
    category: 'Sertifikasi',
    topic: 'Kesehatan Kerja',
    mode: 'Online',
    location: 'Surabaya',
    photo: 'card-4.webp',
    content: 'hazmat',
    publishedAt: '2026-12-04',
    summary:
      'Klasifikasi B3, SDS, penyimpanan, penanganan tumpahan, dan pengelolaan limbah B3.',
    sessions: [
      s('2027-03-09', '2027-03-10', 'Zoom Meeting', 'Surabaya', 'Online'),
      s('2027-05-04', '2027-05-05', 'Zoom Meeting', 'Surabaya', 'Online')
    ]
  },
  {
    slug: 'k3-scaffolding',
    title: 'Pelatihan K3 Scaffolding',
    category: 'Sertifikasi',
    topic: 'Konstruksi',
    mode: 'Offline',
    location: 'Yogyakarta',
    photo: 'card-3.webp',
    content: 'scaffolding',
    publishedAt: '2026-12-05',
    summary:
      'Komponen, klasifikasi, erection, dismantling, inspeksi, dan tagging perancah.',
    sessions: [
      s('2027-03-16', '2027-03-17', yk, 'Yogyakarta', 'Offline'),
      s('2027-05-11', '2027-05-12', yk, 'Yogyakarta', 'Offline')
    ]
  },
  {
    slug: 'k3-rigging-slinging',
    title: 'Pelatihan K3 Rigging & Slinging',
    category: 'Sertifikasi',
    topic: 'Konstruksi',
    mode: 'Online',
    location: 'Balikpapan',
    photo: 'card-2.webp',
    content: 'rigging',
    publishedAt: '2026-12-05',
    summary:
      'Perencanaan pengangkatan, inspeksi rigging gear, sling, hitch, dan sinyal komunikasi.',
    sessions: [
      s('2027-03-23', '2027-03-24', 'Zoom Meeting', 'Balikpapan', 'Online'),
      s('2027-05-18', '2027-05-19', 'Zoom Meeting', 'Balikpapan', 'Online')
    ]
  },
  {
    slug: 'petugas-p3k',
    title: 'Pelatihan Petugas P3K di Tempat Kerja',
    category: 'Sertifikasi',
    topic: 'Kesehatan Kerja',
    mode: 'Offline',
    location: 'Jakarta',
    photo: 'card-4.webp',
    content: 'p3k',
    publishedAt: '2026-12-06',
    summary:
      'Penilaian korban, CPR, AED, penanganan cedera, dan evakuasi korban di tempat kerja.',
    sessions: [
      s('2027-03-30', '2027-03-31', 'Hotel Santika Premiere', 'Jakarta', 'Offline'),
      s('2027-05-25', '2027-05-26', 'Hotel Santika Premiere', 'Jakarta', 'Offline')
    ]
  },

  {
    slug: 'dasar-keselamatan-konstruksi',
    title: 'Pelatihan Dasar Keselamatan Konstruksi',
    category: 'Non Sertifikasi',
    topic: 'Konstruksi',
    mode: 'Online',
    location: 'Yogyakarta',
    photo: 'card-1.webp',
    content: 'konstruksi',
    publishedAt: '2026-12-01',
    summary:
      'Pengenalan bahaya konstruksi, APD, housekeeping, dan tanggap darurat untuk pekerja baru.',
    sessions: [
      s('2027-01-14', '2027-01-15', 'Zoom Meeting', 'Yogyakarta', 'Online'),
      s('2027-02-25', '2027-02-26', 'Zoom Meeting', 'Yogyakarta', 'Online')
    ]
  },
  {
    slug: 'penggunaan-apd',
    title: 'Pelatihan Penggunaan APD yang Benar',
    category: 'Non Sertifikasi',
    topic: 'K3 & Safety',
    mode: 'Online',
    location: 'Yogyakarta',
    photo: 'card-2.webp',
    content: 'apd',
    publishedAt: '2026-12-01',
    summary:
      'Pemilihan, pemakaian, perawatan, dan keterbatasan alat pelindung diri di tempat kerja.',
    sessions: [
      s('2027-01-21', '2027-01-22', 'Zoom Meeting', 'Yogyakarta', 'Online'),
      s('2027-03-04', '2027-03-05', 'Zoom Meeting', 'Yogyakarta', 'Online')
    ]
  },
  {
    slug: 'manajemen-risiko-k3',
    title: 'Pelatihan Manajemen Risiko K3',
    category: 'Non Sertifikasi',
    topic: 'Manajemen K3',
    mode: 'Online',
    location: 'Jakarta',
    photo: 'card-3.webp',
    content: 'manajemen',
    publishedAt: '2026-12-02',
    summary:
      'Identifikasi bahaya, penilaian risiko, hierarki pengendalian, dan pemantauan risiko.',
    sessions: [
      s('2027-01-28', '2027-01-29', 'Zoom Meeting', 'Jakarta', 'Online'),
      s('2027-03-11', '2027-03-12', 'Zoom Meeting', 'Jakarta', 'Online')
    ]
  },
  {
    slug: 'inspeksi-k3',
    title: 'Pelatihan Inspeksi K3 di Tempat Kerja',
    category: 'Non Sertifikasi',
    topic: 'Manajemen K3',
    mode: 'Offline',
    location: 'Surabaya',
    photo: 'card-1.webp',
    content: 'manajemen',
    publishedAt: '2026-12-02',
    summary:
      'Menyusun checklist, melakukan inspeksi, mencatat temuan, dan menindaklanjuti perbaikan.',
    sessions: [
      s('2027-02-04', '2027-02-05', 'Fresh Consultant Surabaya', 'Surabaya', 'Offline'),
      s('2027-03-18', '2027-03-19', 'Fresh Consultant Surabaya', 'Surabaya', 'Offline')
    ]
  },
  {
    slug: 'safety-leadership',
    title: 'Pelatihan Safety Leadership untuk Supervisor',
    category: 'Non Sertifikasi',
    topic: 'Manajemen K3',
    mode: 'Offline',
    location: 'Yogyakarta',
    photo: 'card-2.webp',
    content: 'manajemen',
    publishedAt: '2026-12-03',
    summary:
      'Peran supervisor dalam membangun budaya keselamatan, komunikasi, dan keteladanan.',
    sessions: [
      s('2027-02-11', '2027-02-12', yk, 'Yogyakarta', 'Offline'),
      s('2027-04-08', '2027-04-09', yk, 'Yogyakarta', 'Offline')
    ]
  },
  {
    slug: 'investigasi-kecelakaan',
    title: 'Pelatihan Investigasi Kecelakaan Kerja',
    category: 'Non Sertifikasi',
    topic: 'Manajemen K3',
    mode: 'Online',
    location: 'Makassar',
    photo: 'card-3.webp',
    content: 'manajemen',
    publishedAt: '2026-12-03',
    summary:
      'Metode investigasi, pengumpulan bukti, analisis akar masalah, dan rekomendasi pencegahan.',
    sessions: [
      s('2027-02-18', '2027-02-19', 'Zoom Meeting', 'Makassar', 'Online'),
      s('2027-04-15', '2027-04-16', 'Zoom Meeting', 'Makassar', 'Online')
    ]
  },
  {
    slug: 'ergonomi-tempat-kerja',
    title: 'Pelatihan Ergonomi di Tempat Kerja',
    category: 'Non Sertifikasi',
    topic: 'Kesehatan Kerja',
    mode: 'Online',
    location: 'Jakarta',
    photo: 'card-4.webp',
    content: 'ergonomi',
    publishedAt: '2026-12-04',
    summary:
      'Penilaian risiko muskuloskeletal, manual handling, dan perbaikan stasiun kerja.',
    sessions: [
      s('2027-02-25', '2027-02-26', 'Zoom Meeting', 'Jakarta', 'Online'),
      s('2027-04-22', '2027-04-23', 'Zoom Meeting', 'Jakarta', 'Online')
    ]
  },
  {
    slug: 'keselamatan-kebakaran-dasar',
    title: 'Pelatihan Keselamatan Kebakaran Dasar',
    category: 'Non Sertifikasi',
    topic: 'Kebakaran',
    mode: 'Offline',
    location: 'Yogyakarta',
    photo: 'card-1.webp',
    content: 'kebakaran',
    publishedAt: '2026-12-04',
    summary:
      'Pengenalan api, pencegahan, penggunaan APAR, dan evakuasi untuk seluruh karyawan.',
    sessions: [
      s('2027-03-04', '2027-03-05', yk, 'Yogyakarta', 'Offline'),
      s('2027-04-29', '2027-04-30', yk, 'Yogyakarta', 'Offline')
    ]
  },
  {
    slug: 'loto',
    title: 'Pelatihan LOTO (Lockout Tagout)',
    category: 'Non Sertifikasi',
    topic: 'K3 & Safety',
    mode: 'Offline',
    location: 'Balikpapan',
    photo: 'card-2.webp',
    content: 'loto',
    publishedAt: '2026-12-05',
    summary:
      'Isolasi energi, lock dan tag, verifikasi zero energy, serta kesalahan umum LOTO.',
    sessions: [
      s('2027-03-11', '2027-03-12', 'Hotel Novotel Balikpapan', 'Balikpapan', 'Offline'),
      s('2027-05-06', '2027-05-07', 'Hotel Novotel Balikpapan', 'Balikpapan', 'Offline')
    ]
  },
  {
    slug: 'penanganan-bahan-kimia-aman',
    title: 'Pelatihan Penanganan Bahan Kimia Aman',
    category: 'Non Sertifikasi',
    topic: 'Kesehatan Kerja',
    mode: 'Online',
    location: 'Surabaya',
    photo: 'card-4.webp',
    content: 'hazmat',
    publishedAt: '2026-12-05',
    summary:
      'Pembacaan SDS, APD, penyimpanan aman, dan penanganan tumpahan bahan kimia.',
    sessions: [
      s('2027-03-18', '2027-03-19', 'Zoom Meeting', 'Surabaya', 'Online'),
      s('2027-05-13', '2027-05-14', 'Zoom Meeting', 'Surabaya', 'Online')
    ]
  },
  {
    slug: 'safety-induction',
    title: 'Pelatihan Safety Induction Karyawan Baru',
    category: 'Non Sertifikasi',
    topic: 'Manajemen K3',
    mode: 'Online',
    location: 'Yogyakarta',
    photo: 'card-3.webp',
    content: 'manajemen',
    publishedAt: '2026-12-06',
    summary:
      'Pengenalan kebijakan K3, bahaya di area kerja, rambu, APD, dan jalur evakuasi.',
    sessions: [
      s('2027-03-25', '2027-03-26', 'Zoom Meeting', 'Yogyakarta', 'Online'),
      s('2027-05-20', '2027-05-21', 'Zoom Meeting', 'Yogyakarta', 'Online')
    ]
  },
  {
    slug: 'pengelolaan-limbah-b3',
    title: 'Pelatihan Pengelolaan Limbah B3',
    category: 'Non Sertifikasi',
    topic: 'Kesehatan Kerja',
    mode: 'Offline',
    location: 'Jakarta',
    photo: 'card-4.webp',
    content: 'hazmat',
    publishedAt: '2026-12-06',
    summary:
      'Identifikasi, pengemasan, penyimpanan, dan pelaporan limbah B3 sesuai regulasi.',
    sessions: [
      s('2027-04-01', '2027-04-02', 'Hotel Santika Premiere', 'Jakarta', 'Offline'),
      s('2027-05-27', '2027-05-28', 'Hotel Santika Premiere', 'Jakarta', 'Offline')
    ]
  }
];

module.exports = {
  CONTACT,
  DEFAULT_FACILITIES,
  DEFAULT_METHODS,
  DEFAULT_REQUIREMENTS,
  PACKS,
  COURSES
};
