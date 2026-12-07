import type { Article } from '../types';

export const INTENSIVE_ACADEMY_MODULES: Article[] = [
  // =========================================================================
  // KELAS 1 (PEMULA): Dasar Pilah Sampah & Kode Plastik
  // =========================================================================
  {
    id: 'mod-1-1-kelompok-sampah',
    trackId: 'track-dasar-pilah',
    trackTitle: 'Dasar Pilah Sampah & Kode Plastik',
    trackLevel: 'Pemula',
    moduleOrder: 1,
    title: 'Sistem 3 Kelompok Sampah Rumah Tangga & SOP Dapur',
    author: 'Tim Edukasi NeuroCycle',
    category: 'Pemilahan Dasar',
    excerpt: 'Memahami alur pemilahan organik, anorganik bernilai daur ulang, dan residu/B3 sejak dari sumber agar tidak terkontaminasi.',
    readTime: '10 mnt',
    contentType: 'text',
    isPublished: true,
    createdAt: '2026-01-10T00:00:00.000Z',
    color: 'emerald',
    icon: 'Recycle',
    heroPhoto: {
      src: '/images/academy/mod_1_1_sorting.webp',
      alt: 'Wadah pemilahan sampah warna-warni untuk pemisahan material',
      caption: 'Pemisahan wadah sejak dari sumber menjaga material daur ulang tetap bersih dan bernilai ekonomis.',
      credit: 'epSos .de via Wikimedia Commons',
      license: 'CC BY 2.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Colorful_Recycling_Containers_for_Trash.jpg',
    },
    video: {
      title: 'Pengelolaan Sampah Bertanggung Jawab dari Sumber',
      channel: 'Waste4Change',
      youtubeId: '4ExqoNCyNbc',
      duration: '3 mnt',
      note: 'Tonton gambaran nyata bagaimana sampah terpilah diproses di fasilitas pemulihan material.',
    },
    learningObjectives: [
      'Membedakan secara tepat karakteristik sampah Organik, Anorganik layak setor, dan Residu/B3.',
      'Menghindari 4 kesalahan kontaminasi paling umum di dapur yang membuat sampah gagal didaur ulang.',
      'Menerapkan SOP sederhana 3 wadah di rumah atau kamar kos dengan ruang terbatas.',
    ],
    sections: [
      {
        id: 'sec-1-1-konteks',
        title: '1. Mengapa Pemilahan Harus Dimulai dari Dapur?',
        paragraphs: [
          'Menurut data Sistem Informasi Pengelolaan Sampah Nasional (SIPSN) KLHK, lebih dari **50% timbulan sampah di Indonesia** berasal dari rumah tangga, dan hampir separuhnya adalah sisa makanan/organik. Ketika sampah kering (botol, kardus, kertas) dicampur dalam satu kantong bersama kuah sayur atau sisa nasi, terjadi **kontaminasi silang**.',
          'Material yang sudah basah oleh minyak dan sisa makanan akan berjamur, berbau, dan ditolak oleh pengepul maupun industri daur ulang. Akhirnya seluruh kantong berakhir di TPA meskipun 40% isinya sebenarnya bernilai ekonomi.',
        ],
        highlight: 'Satu gelas kuah berminyak yang tumpah ke kardus dapat menurunkan nilai daur ulang seluruh tumpukan kertas di dalam kantong yang sama.',
      },
      {
        id: 'sec-1-1-klasifikasi',
        title: '2. Peta Lengkap 3 Kelompok Sampah Rumah Tangga',
        paragraphs: [
          'Agar tidak bingung di depan tempat sampah, gunakan standar **3 warna utama** yang juga diterapkan pada mini-game dan mitra Bank Sampah NeuroCycle:',
        ],
        table: {
          headers: ['Kelompok & Warna', 'Contoh Material', 'Kondisi Ideal', 'Tujuan Akhir'],
          rows: [
            ['Organik (Hijau)', 'Sisa sayur, kulit buah, ampas kopi/teh, daun kering', 'Terpisah dari plastik/karet gelang', 'Kompos mandiri, Eco-Enzyme, biopori'],
            ['Anorganik Daur Ulang (Kuning)', 'Botol PET, botol sampo HDPE, kaleng, kardus, kertas HVS, botol kaca', 'Kosong, dibilas singkat, kering', 'Setor ke Bank Sampah → NeuroPoints'],
            ['Residu & B3 (Merah)', 'Popok, styrofoam kotor, sachet multilayer, tisu, baterai, lampu neon', 'Tertutup rapat; B3 dipisah khusus', 'TPA (residu) / Dropbox B3 resmi'],
          ],
        },
      },
      {
        id: 'sec-1-1-sop',
        title: '3. SOP Praktis 3 Wadah untuk Rumah & Kamar Kos',
        paragraphs: [
          'Anda tidak harus membeli 3 tempat sampah mahal sekaligus. Kunci keberhasilan pemilahan adalah **penempatan wadah yang mengikuti kebiasaan harian**:',
        ],
        bullets: [
          '**Wadah Basah Bertutup (Dapur):** Khusus sisa sayur/buah sebelum dipindah ke komposter atau pengangkutan organik harian.',
          '**Kardus/Karung Kering (Dekat Pintu/Teras):** Tempat menampung botol bersih, kaleng, dan kardus pipih untuk jadwal setor Bank Sampah tiap 1–2 minggu.',
          '**Wadah Residu Kecil (Kamar Mandi/Meja):** Untuk tisu, kemasan sachet, dan sampah yang tidak bisa didaur ulang.',
          '**Kotak Khusus B3 (Rak Tinggi & Kering):** Wadah bekas toples bertutup khusus baterai bekas dan lampu rusak agar jauh dari jangkauan anak.',
        ],
      },
    ],
    caseStudy: {
      title: 'Studi Kasus: Keluarga 4 Orang dengan Dapur Sempit',
      scenario: 'Keluarga Pak Budi tinggal di rumah tipe 36. Mereka ingin menyetor sampah ke Bank Sampah RT, tetapi setiap akhir pekan kantong anorganik selalu bau dan ditolak petugas karena anak-anak sering membuang botol teh manis yang masih tersisa separuh.',
      analysis: 'Masalah utamanya bukan kurangnya niat, melainkan tidak adanya langkah "tiriskan & bilas" di dekat wastafel. Sisa gula mengundang semut dan memfermentasi bau asam.',
      takeaway: 'Taruh 1 keranjang tirisan kecil di samping wastafel. Setelah botol dibilas dan kering semalaman, barulah dipindahkan ke karung setor Bank Sampah.',
    },
    dosDonts: {
      dos: [
        'Kosongkan dan bilas singkat botol/kaleng bekas minuman sebelum disimpan.',
        'Robek bagian tutup kotak pizza yang masih bersih untuk didaur ulang, pisahkan bagian berminyak.',
        'Kumpulkan sampah kering dalam kardus terpisah agar mudah ditimbang di Bank Sampah.',
      ],
      donts: [
        'Jangan mencampur tisu bekas dan popok ke dalam tumpukan kertas daur ulang.',
        'Jangan membiarkan karet gelang atau tusuk sate masuk ke wadah kompos organik.',
        'Jangan membakar sampah plastik di halaman karena menghasilkan gas dioksin karsinogenik.',
      ],
    },
    actionChecklist: [
      'Siapkan minimal 2 wadah terpisah di dapur (organik basah vs anorganik kering).',
      'Terapkan aturan "kosongkan–bilas–tiriskan" untuk semua botol dan kaleng minggu ini.',
      'Catat jadwal setor Bank Sampah mitra terdekat lewat menu Bank Sampah di NeuroCycle.',
    ],
    tips: 'Letakkan keranjang tirisan kecil di samping wastafel agar botol minuman kering sempurna sebelum masuk karung setor.',
    references: [
      { title: 'Sistem Informasi Pengelolaan Sampah Nasional (SIPSN)', org: 'KLHK Republik Indonesia', url: 'https://sipsn.menlhk.go.id/' },
      { title: 'Panduan Pemilahan Sampah dari Rumah', org: 'Waste4Change', url: 'https://waste4change.com/' },
    ],
    quiz: [
      {
        id: 'q-1-1-1',
        question: 'Apa penyebab utama sampah anorganik rumah tangga sering ditolak oleh Bank Sampah mitra?',
        options: [
          'Ukurannya terlalu kecil untuk ditimbang',
          'Terkontaminasi sisa makanan basah, minyak, atau cairan manis sehingga berjamur dan bau',
          'Warna botol plastiknya berbeda-beda',
        ],
        correctIndex: 1,
        explanation: 'Kontaminasi cairan dan minyak menurunkan kualitas material daur ulang dan memicu bau serta jamur.',
      },
      {
        id: 'q-1-1-2',
        question: 'Bagian kotak pizza yang sudah terkena minyak tebal sebaiknya dimasukkan ke kelompok mana?',
        options: [
          'Bak Kuning (kertas daur ulang bersih)',
          'Dipisahkan dari kertas bersih (masuk residu atau kompos sobekan kecil tanpa lapisan plastik)',
          'Dicampur dengan botol kaca',
        ],
        correctIndex: 1,
        explanation: 'Minyak merusak proses pembuatan bubur kertas (pulping), jadi hanya bagian kardus yang bersih yang masuk daur ulang kertas.',
      },
      {
        id: 'q-1-1-3',
        question: 'Mengapa membakar sampah plastik di pekarangan rumah sangat dilarang?',
        options: [
          'Karena abunya terlalu banyak',
          'Karena pembakaran suhu rendah melepaskan gas dioksin dan furan yang bersifat racun karsinogenik',
          'Karena membutuhkan korek api khusus',
        ],
        correctIndex: 1,
        explanation: 'Pembakaran terbuka plastik menghasilkan dioksin, furan, dan partikulat halus berbahaya bagi pernapasan dan kesehatan jangka panjang.',
      },
      {
        id: 'q-1-1-4',
        question: 'Di mana posisi paling efektif meletakkan tempat tirisan botol bekas di dapur sempit?',
        options: [
          'Di samping wastafel agar mudah dibilas dan dikeringkan sebelum masuk karung setor',
          'Di dalam lemari pakaian',
          'Di luar pagar rumah tanpa penutup hujan',
        ],
        correctIndex: 0,
        explanation: 'Menaruh tirisan di samping wastafel membuat langkah bilas-kering terjadi otomatis tanpa merepotkan anggota keluarga.',
      },
      {
        id: 'q-1-1-5',
        question: 'Manakah benda berikut yang seharusnya dipisahkan ke wadah khusus B3 (bukan dicampur sampah dapur)?',
        options: [
          'Kulit jeruk dan ampas teh',
          'Baterai remote bekas dan lampu neon rusak',
          'Kardus paket belanja online kering',
        ],
        correctIndex: 1,
        explanation: 'Baterai dan lampu neon mengandung logam berat berbahaya (merkuri/kadmium) yang harus disimpan terpisah sebagai limbah B3.',
      },
    ],
  },

  {
    id: 'mod-1-2-kode-plastik',
    trackId: 'track-dasar-pilah',
    trackTitle: 'Dasar Pilah Sampah & Kode Plastik',
    trackLevel: 'Pemula',
    moduleOrder: 2,
    title: 'Bedah Tuntas Kode Plastik (#1–#7) & Strategi Setor Bank Sampah',
    author: 'Tim Edukasi NeuroCycle',
    category: 'Kode Plastik',
    excerpt: 'Memahami 7 kode resin plastik, keamanan pakai ulang, serta cara menyiapkan botol plastik agar bernilai poin maksimal.',
    readTime: '12 mnt',
    contentType: 'text',
    isPublished: true,
    createdAt: '2026-01-11T00:00:00.000Z',
    color: 'blue',
    icon: 'ShoppingBag',
    heroPhoto: {
      src: '/images/academy/mod_1_2_plastic.webp',
      alt: 'Tumpukan bal botol plastik PET siap didaur ulang',
      caption: 'Botol PET (#1) yang bersih dan dipilah rapi dipadatkan menjadi bal untuk masuk kembali ke pabrik daur ulang.',
      credit: 'Grendelkhan via Wikimedia Commons',
      license: 'CC BY-SA 4.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bales_of_PET_bottles_closeup.jpg',
    },
    video: {
      title: 'What Really Happens to the Plastic You Throw Away',
      channel: 'TED-Ed',
      youtubeId: '_6xlNyWPpB8',
      duration: '4 mnt',
      note: 'Animasi TED-Ed (tersedia subtitle Indonesia di YouTube) tentang 3 nasib berbeda dari botol plastik yang kita buang.',
    },
    learningObjectives: [
      'Membaca arti simbol segitiga angka #1 hingga #7 (Resin Identification Code) pada kemasan sehari-hari.',
      'Membedakan plastik bernilai jual tinggi di Bank Sampah (#1, #2, #5) dengan plastik residu (#3, #6, #7).',
      'Mempraktikkan SOP pra-setor botol plastik (lepas label, pisah tutup, bilas, remas) untuk menaikkan nilai tukar.',
    ],
    sections: [
      {
        id: 'sec-1-2-mitos',
        title: '1. Mitos Simbol Segitiga Panah pada Plastik',
        paragraphs: [
          'Banyak orang mengira setiap plastik yang memiliki **simbol segitiga panah** pasti bisa didaur ulang. Faktanya, simbol tersebut adalah **Resin Identification Code (RIC)** yang hanya mengidentifikasi **jenis bahan kimia polimer** pembuat plastik tersebut.',
          'Setiap nomor memiliki titik leleh dan komposisi berbeda. Jika plastik #1 (PET) dan #3 (PVC) tercampur dalam satu mesin peleburan, seluruh batch bijih plastik bisa rusak karena PVC melepaskan asam klorida saat dipanaskan.',
        ],
      },
      {
        id: 'sec-1-2-tabel',
        title: '2. Tabel Lengkap 7 Kode Resin Plastik di Indonesia',
        paragraphs: [
          'Simpan tabel referensi berikut saat memilah kemasan plastik di rumah atau sebelum memindainya dengan kamera AI NeuroCycle:',
        ],
        table: {
          headers: ['Kode', 'Nama Resin', 'Contoh Kemasan', 'Status Daur Ulang & Nilai Bank Sampah'],
          rows: [
            ['#1', 'PET / PETE', 'Botol air mineral, botol teh/soda bening', 'Sangat Tinggi — paling dicari industri daur ulang'],
            ['#2', 'HDPE', 'Botol sampo, jeriken deterjen, botol susu tebal', 'Tinggi — kuat, stabil, mudah didaur ulang'],
            ['#3', 'PVC', 'Pipa paralon, plastik wrap tertentu, mainan', 'Rendah — mengandung klorin, jarang diterima'],
            ['#4', 'LDPE', 'Kantong kresek, plastik pembungkus roti', 'Sedang — hanya diterima jika bersih & kering'],
            ['#5', 'PP', 'Gelas air mineral, tutup botol, kotak makan', 'Tinggi — tahan panas, bernilai baik di Bank Sampah'],
            ['#6', 'PS / Styrofoam', 'Kotak makanan busa, sendok plastik tipis', 'Sangat Rendah — rapuh, mudah jadi mikroplastik'],
            ['#7', 'Other / Multilayer', 'Sachet kopi, bungkus mi instan, galon PC', 'Sangat Sulit (kecuali galon utuh) — hindari sachet'],
          ],
        },
      },
      {
        id: 'sec-1-2-sop',
        title: '3. SOP 4 Langkah Menaikkan Nilai Jual Botol PET (#1)',
        paragraphs: [
          'Di banyak Bank Sampah Indonesia, harga beli **PET Bening Bersih (tanpa label & tutup)** bisa **30%–50% lebih tinggi** daripada botol kotor campur. Mengapa? Karena tutup botol biasanya berbahan **PP (#5)** atau **HDPE (#2)**, berbeda dengan badan botolnya (**PET #1**).',
        ],
        bullets: [
          '**Langkah 1 — Kosongkan & Bilas:** Buang sisa cairan, kocok singkat dengan sedikit air bekas cucian piring, lalu tiriskan.',
          '**Langkah 2 — Pisahkan Tutup & Cincin Leher:** Kumpulkan tutup botol di wadah terpisah (tutup PP/HDPE tetap punya nilai jual tersendiri!).',
          '**Langkah 3 — Lepas Label Plastik:** Sobek selongsong label agar badan botol murni PET.',
          '**Langkah 4 — Remas Pipih:** Menghemat ruang penyimpanan hingga 70% sehingga Anda bisa mengumpulkan lebih banyak sebelum setor.',
        ],
      },
    ],
    caseStudy: {
      title: 'Studi Kasus: Perbedaan Poin dari 5 Kg Botol Terpilah vs Campur',
      scenario: 'Dina dan Raka sama-sama menyetor 5 kg sampah plastik ke Bank Sampah kampus. Raka menyetor botol campur lengkap dengan label, tutup, dan sisa air. Dina memisahkan PET bening bersih (3,5 kg), tutup botol PP/HDPE (0,5 kg), dan botol sampo HDPE (1 kg).',
      analysis: 'Petugas Bank Sampah harus memotong grade setoran Raka menjadi kategori "plastik campur kotor" karena butuh tenaga tambahan untuk menyortir ulang.',
      takeaway: 'Dengan meluangkan 10 detik per botol di rumah, Dina mendapatkan nilai poin hingga 40% lebih tinggi dan mempercepat proses pencacahan di mitra daur ulang.',
    },
    dosDonts: {
      dos: [
        'Cek angka segitiga di bagian bawah kemasan sebelum menentukan kategori.',
        'Pisahkan botol PET bening dari botol berwarna (hijau/biru) jika Bank Sampah membedakan gradenya.',
        'Beli produk isi ulang ukuran besar (botol HDPE/pouch besar) dibanding puluhan sachet kecil.',
      ],
      donts: [
        'Jangan mengisi ulang botol PET (#1) sekali pakai dengan air panas karena berisiko melepaskan zat kimia.',
        'Jangan memasukkan puntung rokok atau tisu ke dalam botol kosong yang akan didaur ulang.',
        'Jangan mencampur styrofoam (#6) dengan tumpukan gelas plastik PP (#5).',
      ],
    },
    actionChecklist: [
      'Periksa 5 kemasan plastik di dapur hari ini dan identifikasi angka kodenya (#1–#7).',
      'Siapkan 1 toples khusus untuk mengumpulkan tutup botol plastik (PP/HDPE).',
      'Coba pindai 2 jenis kemasan berbeda memakai fitur Pindai AI di NeuroCycle.',
    ],
    tips: 'Simpan 1 toples khusus tutup botol di dapur — tutup plastik berbahan PP/HDPE tetap laku disetor terpisah dan membuat badan botol PET bernilai maksimal.',
    references: [
      { title: 'Resin Identification Codes (ASTM D7611)', org: 'ASTM International / EPA', url: 'https://www.epa.gov/facts-and-figures-about-materials-waste-and-recycling/plastics-material-specific-data' },
      { title: 'Visual Feature: Beat Plastic Pollution', org: 'UNEP (UN Environment Programme)', url: 'https://www.unep.org/interactives/beat-plastic-pollution/' },
    ],
    quiz: [
      {
        id: 'q-1-2-1',
        question: 'Apa arti sebenarnya dari simbol segitiga dengan angka 1–7 di bawah kemasan plastik?',
        options: [
          'Menunjukkan berapa kali plastik tersebut boleh dicuci',
          'Menunjukkan jenis resin/polimer plastik pembuatnya, bukan jaminan semua pasti mudah didaur ulang',
          'Menunjukkan tanggal kedaluwarsa kemasan',
        ],
        correctIndex: 1,
        explanation: 'Simbol tersebut adalah Resin Identification Code (RIC) untuk membedakan jenis polimer agar tidak tercampur saat daur ulang.',
      },
      {
        id: 'q-1-2-2',
        question: 'Mengapa tutup botol air mineral sebaiknya dipisahkan dari badan botolnya sebelum disetor?',
        options: [
          'Karena bahan tutup (PP #5 / HDPE #2) berbeda jenis polimernya dengan badan botol (PET #1)',
          'Karena tutup botol tidak terbuat dari plastik',
          'Agar botol terlihat lebih estetik',
        ],
        correctIndex: 0,
        explanation: 'Perbedaan jenis resin dan titik leleh membuat pemisahan tutup dan badan botol meningkatkan kemurnian serta harga jual daur ulang.',
      },
      {
        id: 'q-1-2-3',
        question: 'Kelompok kode plastik manakah yang paling dicari dan memiliki nilai jual paling stabil di Bank Sampah?',
        options: [
          'Kode #3 (PVC) dan #6 (Styrofoam)',
          'Kode #1 (PET), #2 (HDPE), dan #5 (PP)',
          'Kode #7 (Sachet Multilayer)',
        ],
        correctIndex: 1,
        explanation: 'PET (#1), HDPE (#2), dan PP (#5) memiliki rantai pasok daur ulang terbesar dan paling ekonomis.',
      },
      {
        id: 'q-1-2-4',
        question: 'Mengapa kemasan sachet kopi atau sampo (#7 multilayer) sangat sulit didaur ulang secara konvensional?',
        options: [
          'Karena terdiri dari beberapa lapisan plastik berbeda dan aluminium foil yang direkatkan permanen',
          'Karena ukurannya terlalu besar untuk mesin pencacah',
          'Karena terbuat dari 100% kertas murni',
        ],
        correctIndex: 0,
        explanation: 'Lapisan gabungan (multilayer) tidak bisa dipisahkan secara mekanis biasa, sehingga sebagian besar berakhir menjadi residu.',
      },
      {
        id: 'q-1-2-5',
        question: 'Apa kesalahan yang sebaiknya dihindari pada botol PET (#1) bekas air mineral?',
        options: [
          'Meremasnya hingga pipih setelah dibilas kering',
          'Mengisinya berulang kali dengan air panas atau memasukinya puntung rokok',
          'Melepas label plastiknya sebelum disetor',
        ],
        correctIndex: 1,
        explanation: 'PET (#1) tidak dirancang untuk suhu panas berulang, dan puntung rokok di dalam botol mengontaminasi material daur ulang.',
      },
    ],
  },

  {
    id: 'mod-1-3-mikroplastik',
    trackId: 'track-dasar-pilah',
    trackTitle: 'Dasar Pilah Sampah & Kode Plastik',
    trackLevel: 'Pemula',
    moduleOrder: 3,
    title: 'Siklus Mikroplastik: Dari Selokan Kota hingga Meja Makan',
    author: 'Tim Edukasi NeuroCycle',
    category: 'Ekologi Air',
    excerpt: 'Mempelajari proses fragmentasi plastik di sungai, perbedaan mikroplastik primer & sekunder, serta dampaknya pada kesehatan.',
    readTime: '12 mnt',
    contentType: 'text',
    isPublished: true,
    createdAt: '2026-01-12T00:00:00.000Z',
    color: 'teal',
    icon: 'Droplets',
    heroPhoto: {
      src: '/images/academy/mod_1_3_microplastic.webp',
      alt: 'Serpihan mikroplastik yang ditemukan bercampur dengan pasir pantai',
      caption: 'Serpihan mikroplastik (< 5 mm) hasil pelapukan sampah plastik besar yang sulit dibersihkan setelah menyebar di perairan.',
      credit: 'Emina Mamaca (Ifremer) via Wikimedia Commons',
      license: 'CC BY 4.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Micro-plastiques_sur_la_plage_de_Famara_aux_Canaries_(Ifremer_00377-48871_-_208).jpg',
    },
    learningObjectives: [
      'Membedakan mikroplastik primer dan mikroplastik sekunder beserta sumber hariannya.',
      'Memahami mekanisme fotodegradasi (sinar UV + arus sungai) yang memecah plastik menjadi serpihan mikro.',
      'Mengetahui jalur perpindahan mikroplastik ke rantai makanan dan cara konkret memutusnya dari rumah.',
    ],
    sections: [
      {
        id: 'sec-1-3-definisi',
        title: '1. Plastik Tidak Pernah Benar-Benar Hilang',
        paragraphs: [
          '**Mikroplastik** adalah fragmen plastik berukuran **kurang dari 5 milimeter** — bahkan sebagian mengecil hingga skala nano yang tak kasatmata. Berbeda dengan daun atau kulit buah yang diurai bakteri menjadi tanah subur, plastik konvensional mengalami **fotodegradasi**: sinar UV matahari membuat strukturnya rapuh, lalu arus sungai dan ombak memecahnya menjadi jutaan serpihan kecil.',
          'Karena Indonesia merupakan negara kepulauan dengan ribuan aliran sungai yang bermuara ke laut, sampah plastik yang dibuang di selokan perkotaan dapat berpindah ratusan kilometer dan mencemari ekosistem pesisir.',
        ],
      },
      {
        id: 'sec-1-3-perbandingan',
        title: '2. Mikroplastik Primer vs Mikroplastik Sekunder',
        paragraphs: [
          'Untuk memutus sumbernya, kita perlu mengenali dua jalur utama terbentuknya mikroplastik:',
        ],
        table: {
          headers: ['Jenis', 'Asal Terbentuknya', 'Contoh Nyata di Kehidupan Sehari-hari'],
          rows: [
            ['Mikroplastik Primer', 'Sengaja diproduksi dalam ukuran < 5 mm sejak dari pabrik', 'Microbeads pada sabun scrub lama, glitter plastik, pelet resin industri (nurdles)'],
            ['Mikroplastik Sekunder', 'Terbentuk dari pelapukan & gesekan benda plastik besar', 'Pecahan kantong kresek, styrofoam, botol PET di sungai, serta serat mikro (microfiber) dari pencucian baju poliester'],
          ],
        },
        highlight: 'Setiap satu kali pencucian pakaian berbahan poliester/nilon dapat melepaskan ratusan ribu serat mikroplastik ke saluran air limbah rumah tangga.',
      },
      {
        id: 'sec-1-3-rantai',
        title: '3. Jalur Masuk ke Rantai Makanan & Kesehatan',
        paragraphs: [
          'Permukaan mikroplastik bersifat **hidrofobik** — artinya ia mudah menyerap polutan kimia dan logam berat yang larut di air sungai (seperti pestisida dan limbah industri). Ketika plankton, kerang, dan ikan kecil menyangka serpihan ini sebagai makanan, terjadilah **bioakumulasi**:',
        ],
        bullets: [
          '**Tingkat 1:** Plankton & ikan kecil menelan serpihan mikroplastik di sungai/muara.',
          '**Tingkat 2:** Ikan konsumsi berukuran lebih besar memangsa ikan kecil sehingga konsentrasi partikel menumpuk.',
          '**Tingkat 3:** Masuk ke tubuh manusia melalui ikan, garam laut, air minum yang terkontaminasi, serta debu udara.',
          '**Risiko Kesehatan:** Penelitian medis terus mengkaji kaitan paparan kronis mikroplastik dengan stres oksidatif, peradangan saluran cerna, dan gangguan hormon dari zat aditif plastik.',
        ],
      },
    ],
    caseStudy: {
      title: 'Studi Kasus: Sampah Styrofoam di Sungai Perkotaan',
      scenario: 'Sebuah warung makan di dekat kali kota menggunakan kotak styrofoam (#6) untuk pesanan bungkus. Sebagian kotak yang dibuang sembarangan jatuh ke saluran air dan tersangkut di pinggir kali.',
      analysis: 'Dalam hitungan minggu terkena terik matahari dan aliran air, styrofoam hancur menjadi ribuan butiran putih kecil yang langsung hanyut ke muara dan tidak mungkin lagi dijaring secara manual.',
      takeaway: 'Mencegah styrofoam dan plastik sekali pakai masuk ke selokan sejak awal jauh lebih efektif daripada membersihkan serpihan mikroplastik setelah terlanjur pecah.',
    },
    dosDonts: {
      dos: [
        'Bawa tumbler minum dan kotak makan guna ulang saat membeli makanan bungkus.',
        'Pilih produk perawatan diri bebas microbeads (cek komposisi: hindari polyethylene/polypropylene scrub).',
        'Ikut aksi bersih sungai atau disiplin menyetorkan plastik ke Bank Sampah.',
      ],
      donts: [
        'Jangan membuang sampah sekecil apa pun (termasuk puntung rokok yang filternya berbahan plastik selulosa asetat) ke selokan.',
        'Jangan memanaskan makanan dalam wadah plastik tipis/styrofoam karena mempercepat pelepasan partikel mikro.',
        'Jangan mencuci pakaian sintetis dengan air terlalu panas bila tidak perlu.',
      ],
    },
    actionChecklist: [
      'Ganti pembelian air kemasan botol sekali pakai dengan tumbler minimal selama 7 hari.',
      'Hindari wadah styrofoam saat membeli makanan bungkus minggu ini.',
      'Mainkan 1 stage mini-game Bersih Kali Nusantara untuk melihat simulasi dampak sampah sungai!',
    ],
    tips: 'Filter puntung rokok terbuat dari serat plastik selulosa asetat, bukan kapas — membuangnya ke selokan langsung menambah beban mikroplastik sungai.',
    references: [
      { title: 'What are Microplastics?', org: 'NOAA National Ocean Service', url: 'https://oceanservice.noaa.gov/facts/microplastics.html' },
      { title: 'Microplastics in Drinking-Water', org: 'World Health Organization (WHO)', url: 'https://www.who.int/publications/i/item/9789241516198' },
    ],
    quiz: [
      {
        id: 'q-1-3-1',
        question: 'Berapa ukuran ambang batas fragmen plastik yang dikategorikan sebagai mikroplastik?',
        options: [
          'Kurang dari 5 milimeter',
          'Antara 2 hingga 5 sentimeter',
          'Lebih dari 10 sentimeter',
        ],
        correctIndex: 0,
        explanation: 'Mikroplastik didefinisikan sebagai partikel plastik dengan diameter kurang dari 5 mm.',
      },
      {
        id: 'q-1-3-2',
        question: 'Proses apa yang membuat botol dan styrofoam di sungai pecah menjadi jutaan serpihan mikroplastik?',
        options: [
          'Fotosintesis oleh tumbuhan air',
          'Fotodegradasi oleh sinar UV matahari disertai gesekan arus air',
          'Pembekuan alami di air sungai tropis',
        ],
        correctIndex: 1,
        explanation: 'Sinar UV melemahkan ikatan polimer plastik sehingga mudah rapuh dan hancur oleh arus air menjadi mikroplastik sekunder.',
      },
      {
        id: 'q-1-3-3',
        question: 'Manakah contoh sumber mikroplastik sekunder yang berasal dari aktivitas rumah tangga harian?',
        options: [
          'Serat mikro (microfiber) yang lepas saat mencuci pakaian poliester serta pecahan kantong kresek',
          'Daun kering yang jatuh ke halaman',
          'Ampas kopi yang diseduh di dapur',
        ],
        correctIndex: 0,
        explanation: 'Pencucian kain sintetis (poliester/nilon) dan pelapukan plastik sekali pakai adalah sumber utama mikroplastik sekunder.',
      },
      {
        id: 'q-1-3-4',
        question: 'Mengapa mikroplastik di perairan menjadi lebih berbahaya daripada sekadar serpihan fisik biasa?',
        options: [
          'Karena permukaannya mudah menyerap polutan kimia dan logam berat di air lalu masuk ke tubuh ikan',
          'Karena mikroplastik membuat air sungai berubah menjadi es',
          'Karena mikroplastik mempercepat pertumbuhan teratai',
        ],
        correctIndex: 0,
        explanation: 'Mikroplastik bertindak seperti spons bagi polutan kimia hidrofobik di perairan dan membawanya masuk ke rantai makanan.',
      },
      {
        id: 'q-1-3-5',
        question: 'Fakta mana yang benar mengenai puntung rokok yang sering dibuang ke selokan?',
        options: [
          'Terbuat dari 100% kapas organik yang larut dalam 2 hari',
          'Filternya mengandung serat plastik selulosa asetat yang terurai menjadi mikroplastik dan membawa zat racun',
          'Aman bagi ikan sungai karena mengandung nutrisi',
        ],
        correctIndex: 1,
        explanation: 'Filter rokok adalah plastik selulosa asetat yang sangat lambat terurai dan melepaskan nikotin serta logam berat ke air.',
      },
    ],
  },

  // =========================================================================
  // KELAS 2 (MENENGAH): Pengolahan Organik & Gaya Hidup Zero-Waste
  // =========================================================================
  {
    id: 'mod-2-1-kompos-mandiri',
    trackId: 'track-organik-zerowaste',
    trackTitle: 'Pengolahan Organik & Gaya Hidup Zero-Waste',
    trackLevel: 'Menengah',
    moduleOrder: 1,
    title: 'Masterclass Kompos Mandiri: Rasio C:N & Troubleshooting',
    author: 'Tim Edukasi NeuroCycle',
    category: 'Pengolahan Organik',
    excerpt: 'Panduan lengkap mengolah sisa dapur menjadi pupuk kompos matang bebas bau lengkap dengan tabel penanganan masalah.',
    readTime: '14 mnt',
    contentType: 'text',
    isPublished: true,
    createdAt: '2026-01-13T00:00:00.000Z',
    color: 'green',
    icon: 'Leaf',
    heroPhoto: {
      src: '/images/academy/mod_2_1_compost.webp',
      alt: 'Wadah komposter berputar untuk mengolah sampah organik',
      caption: 'Pengomposan aerobik dengan aerasi yang baik mempercepat penguraian sisa dapur tanpa menimbulkan bau busuk.',
      credit: 'AcornToOak via Wikimedia Commons',
      license: 'CC BY-SA 4.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Compost_Rollers.jpg',
    },
    learningObjectives: [
      'Memahami keseimbangan Bahan Hijau (Nitrogen) dan Bahan Cokelat (Karbon) dalam pengomposan aerobik.',
      'Menyiapkan komposter sederhana skala rumah tangga/apartemen (ember tumpuk, pot, atau keranjang Takakura).',
      'Mendiagnosis dan memperbaiki 4 masalah umum kompos (bau busuk, belatung/lalat, terlalu kering, atau lambat matang).',
    ],
    sections: [
      {
        id: 'sec-2-1-sains',
        title: '1. Sains Singkat di Balik Kompos Aerobik',
        paragraphs: [
          'Pengomposan adalah proses penguraian bahan organik oleh mikroorganisme (bakteri, jamur, aktinomisetes) dengan bantuan **oksigen (aerobik)**. Agar mikroorganisme bekerja optimal dan tidak menghasilkan bau busuk, mereka membutuhkan 4 elemen: **Nitrogen (Bahan Hijau)**, **Karbon (Bahan Cokelat)**, **Air**, dan **Udara**.',
          'Aturan praktis termudah di rumah adalah **rasio volume 1 bagian Bahan Hijau : 2 bagian Bahan Cokelat**. Semakin kecil potongan bahan (dicacah 2–3 cm), semakin luas permukaan kerja mikroba sehingga kompos matang lebih cepat (4–8 minggu).',
        ],
      },
      {
        id: 'sec-2-1-bahan',
        title: '2. Daftar Bahan Hijau vs Bahan Cokelat',
        paragraphs: [
          'Keseimbangan kedua bahan ini menentukan apakah kompos Anda akan berbau segar seperti tanah hutan atau berbau menyengat:',
        ],
        bullets: [
          '**Bahan Hijau (Kaya Nitrogen — lembap):** Potongan sayur mentah, kulit buah, ampas kopi, kantong teh tanpa plastik, potongan rumput segar.',
          '**Bahan Cokelat (Kaya Karbon — kering):** Daun kering, potongan kardus cokelat tanpa tinta mengilap, serbuk gergaji kayu alami, sekam padi, sobekan kertas koran.',
          '**Hindari di Komposter Pemula:** Daging, tulang besar, minyak goreng bekas, produk susu kental, dan kotoran hewan peliharaan (mengundang tikus & bau kuat).',
        ],
      },
      {
        id: 'sec-2-1-troubleshoot',
        title: '3. Tabel Troubleshooting Kompos di Rumah',
        paragraphs: [
          'Jangan langsung menyerah jika percobaan kompos pertama bermasalah. Gunakan tabel diagnosis cepat berikut:',
        ],
        table: {
          headers: ['Gejala Masalah', 'Penyebab Utama', 'Solusi Cepat'],
          rows: [
            ['Bau busuk seperti telur busuk/amonia', 'Terlalu basah & kurang oksigen (anaerobik)', 'Tambahkan daun kering/kardus sobek, lalu aduk hingga gembur'],
            ['Banyak lalat buah / belatung', 'Sisa makanan terbuka di lapisan paling atas', 'Tutup permukaan atas dengan lapisan tanah/daun kering tebal 3–5 cm'],
            ['Tumpukan kering & tidak menyusut', 'Kekurangan air atau kurang bahan hijau', 'Percikkan air secukupnya (lembap seperti spons diperas) + tambah sisa sayur'],
            ['Sangat lambat terurai (> 3 bulan)', 'Potongan bahan terlalu besar (mis. bonggol utuh)', 'Cacah bahan 2–3 cm dan aduk rutin 1–2 kali seminggu'],
          ],
        },
        highlight: 'Ciri kompos sudah matang sempurna: berwarna cokelat gelap/hitam, bertekstur remah seperti tanah, suhu sudah dingin (tidak hangat lagi), dan beraroma segar seperti tanah hujan.',
      },
    ],
    caseStudy: {
      title: 'Studi Kasus: Komposter Ember Berbau di Minggu ke-2',
      scenario: 'Siti membuat kompos di ember berlubang di teras belakang. Setiap hari ia memasukkan sisa sayur dan kuah masakan tanpa menambahkan daun kering. Pada hari ke-10, ember mulai mengeluarkan bau menyengat dan air lindi hitam di dasar.',
      analysis: 'Kuah masakan dan sayur basah membuat kadar air > 70%, menutup pori-pori udara sehingga bakteri anaerobik penghasil bau berkembang biak.',
      takeaway: 'Siti meniriskan air berlebih, mencampur 2 genggam penuh sobekan kardus cokelat dan daun kering, lalu mengaduknya. Dalam 3 hari bau hilang dan suhu kompos kembali hangat sehat.',
    },
    dosDonts: {
      dos: [
        'Cacah sisa sayur dan kulit buah menjadi potongan kecil sebelum masuk komposter.',
        'Jaga kelembapan seperti spons yang diperas — lembap saat digenggam, tidak menetes air.',
        'Tutup lapisan paling atas dengan bahan cokelat kering atau tanah kompos jadi.',
      ],
      donts: [
        'Jangan menuangkan minyak goreng atau kuah santan ke dalam ember kompos.',
        'Jangan memadatkan tumpukan kompos hingga rapat karena menghalangi aliran oksigen.',
        'Jangan memasukkan kulit buah yang masih ditempeli stiker plastik kecil.',
      ],
    },
    actionChecklist: [
      'Kumpulkan 1 kantong daun kering atau sobekan kardus polos sebagai stok Bahan Cokelat.',
      'Siapkan wadah komposter sederhana (ember cat bekas berlubang atau pot tanah).',
      'Lakukan pengadukan pertama setelah 7 hari dan cek kelembapannya.',
    ],
    tips: 'Simpan 1 karung kecil daun kering atau sekam padi di dekat komposter — setiap kali Anda membuang sisa sayur, langsung taburkan 2 genggam bahan cokelat di atasnya.',
    references: [
      { title: 'Composting At Home Guide', org: 'US Environmental Protection Agency (EPA)', url: 'https://www.epa.gov/recycle/composting-home' },
      { title: 'Panduan Pengolahan Sampah Organik Rumah Tangga', org: 'Kementerian Pertanian RI', url: 'https://www.pertanian.go.id/' },
    ],
    quiz: [
      {
        id: 'q-2-1-1',
        question: 'Berapa perbandingan volume praktis yang disarankan antara Bahan Hijau (Nitrogen) dan Bahan Cokelat (Karbon) untuk kompos rumahan?',
        options: [
          '1 bagian Bahan Hijau : 2 bagian Bahan Cokelat',
          '5 bagian Bahan Hijau : 0 bagian Bahan Cokelat',
          '1 bagian Bahan Hijau : 10 bagian air',
        ],
        correctIndex: 0,
        explanation: 'Rasio 1:2 (hijau:cokelat) menjaga kelembapan seimbang dan mencegah bau busuk akibat kelebihan nitrogen.',
      },
      {
        id: 'q-2-1-2',
        question: 'Jika kompos di rumah mulai berbau busuk dan terlalu becek, tindakan perbaikan paling tepat adalah...',
        options: [
          'Menambahkan lebih banyak air dan menutup rapat tanpa lubang udara',
          'Menambahkan bahan cokelat kering (daun kering/kardus sobek) lalu mengaduknya untuk aerasi',
          'Menyiramnya dengan deterjen cuci piring',
        ],
        correctIndex: 1,
        explanation: 'Bahan cokelat menyerap kelembapan berlebih dan pengadukan mengembalikan oksigen bagi bakteri aerobik.',
      },
      {
        id: 'q-2-1-3',
        question: 'Bagaimana cara termudah mencegah lalat buah dan belatung muncul di permukaan ember kompos?',
        options: [
          'Membiarkan sisa buah segar terbuka di lapisan paling atas',
          'Menutup lapisan sisa sayur segar dengan daun kering atau tanah tipis setebal 3–5 cm',
          'Menjemur ember kompos di bawah hujan deras',
        ],
        correctIndex: 1,
        explanation: 'Lapisan penutup kering (bio-filter) memutus aroma manis yang menarik lalat buah bertelur.',
      },
      {
        id: 'q-2-1-4',
        question: 'Manakah bahan yang sebaiknya DIHINDARI oleh pemula dalam komposter rumahan terbuka?',
        options: [
          'Ampas kopi, kulit pisang, dan daun kering',
          'Minyak goreng bekas, sisa daging berlemak, dan stiker plastik pada buah',
          'Sobekan kardus cokelat tanpa laminasi',
        ],
        correctIndex: 1,
        explanation: 'Lemak dan daging memicu bau kuat serta mengundang hama, sedangkan stiker plastik tidak bisa terurai.',
      },
      {
        id: 'q-2-1-5',
        question: 'Bagaimana ciri visual dan aroma kompos yang sudah matang sempurna dan siap dipakai untuk tanaman?',
        options: [
          'Masih panas, basah lengket, dan berbau asam menyengat',
          'Berwarna cokelat gelap/hitam, remah seperti tanah, suhu dingin, dan beraroma tanah segar',
          'Berwarna putih pucat dan keras seperti batu',
        ],
        correctIndex: 1,
        explanation: 'Kompos matang stabil pada suhu ruang, bertekstur gembur gelap, dan berbau segar seperti tanah hutan.',
      },
    ],
  },

  {
    id: 'mod-2-2-eco-enzyme',
    trackId: 'track-organik-zerowaste',
    trackTitle: 'Pengolahan Organik & Gaya Hidup Zero-Waste',
    trackLevel: 'Menengah',
    moduleOrder: 2,
    title: 'Produksi Eco-Enzyme (1:3:10) & Mitigasi Gas Metana',
    author: 'Tim Edukasi NeuroCycle',
    category: 'Eco-Enzyme',
    excerpt: 'Mengolah kulit buah segar menjadi cairan fermentasi serbaguna sekaligus menekan emisi gas rumah kaca dari limbah makanan.',
    readTime: '12 mnt',
    contentType: 'text',
    isPublished: true,
    createdAt: '2026-01-14T00:00:00.000Z',
    color: 'emerald',
    icon: 'TrendingDown',
    heroPhoto: {
      src: '/images/academy/mod_2_2_ecoenzyme.webp',
      alt: 'Potongan kulit buah jeruk segar untuk bahan fermentasi Eco-Enzyme',
      caption: 'Kulit buah sitrus dan sisa buah segar adalah bahan terbaik untuk menghasilkan Eco-Enzyme beraroma segar.',
      credit: 'Leslie Seaton via Wikimedia Commons',
      license: 'CC BY 2.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Limequat_marmalade_(8449071197).jpg',
    },
    learningObjectives: [
      'Menjelaskan hubungan antara limbah makanan di TPA, gas metana (CH4), dan perubahan iklim.',
      'Menghitung takaran resep baku Eco-Enzyme 1 : 3 : 10 untuk berbagai ukuran wadah plastik.',
      'Memantau timeline fermentasi 90 hari dan menerapkan takaran pengenceran Eco-Enzyme yang aman di rumah.',
    ],
    sections: [
      {
        id: 'sec-2-2-metana',
        title: '1. Mengapa Sisa Makanan di TPA Memicu Krisis Iklim?',
        paragraphs: [
          'Ketika sisa makanan terkubur padat di TPA tanpa oksigen, pembusukan anaerobik menghasilkan **gas metana (CH4)**. Dalam rentang 100 tahun, daya perangkap panas metana **~25–28 kali lebih kuat dibandingkan CO2**. Laporan UNEP menunjukkan limbah makanan global menyumbang sekitar **8–10% emisi gas rumah kaca dunia**.',
          'Selain kompos, **Eco-Enzyme** (diperkenalkan oleh Dr. Rosukon Poompanvong) menjadi solusi favorit di Indonesia karena sangat cocok untuk rumah tanpa halaman tanah — cukup memakai toples plastik di pojok dapur.',
        ],
      },
      {
        id: 'sec-2-2-resep',
        title: '2. Formula Baku 1 : 3 : 10 & Pemilihan Bahan',
        paragraphs: [
          'Perbandingan berat bahan Eco-Enzyme selalu mengikuti rumus **1 bagian Gula : 3 bagian Kulit Buah/Sayur Segar : 10 bagian Air**. Contoh untuk wadah 2 liter: **100 g gula merah + 300 g kulit buah + 1.000 ml air** (sisakan ruang kosong 30% untuk gas!).',
        ],
        bullets: [
          '**Gula:** Gunakan gula merah, gula aren, gula kelapa, atau molase cair. **Hindari gula pasir putih** karena proses rafinasi kimianya mengurangi mineral fermentasi.',
          '**Bahan Organik:** Kulit jeruk, nanas, pepaya, apel, semangka, dan potongan sayur mentah segar. Hindari bahan yang sudah busuk, berminyak, atau dimasak.',
          '**Wadah:** Wajib **wadah plastik bermulut lebar bertutup rapat**. Jangan memakai toples kaca (bisa meledak oleh tekanan gas) atau wadah logam (bereaksi dengan asam).',
        ],
      },
      {
        id: 'sec-2-2-timeline',
        title: '3. Timeline Fermentasi 90 Hari & Panduan Pengenceran',
        paragraphs: [
          'Catat tanggal pembuatan dan tanggal panen (+3 bulan) di badan wadah agar tidak lupa:',
        ],
        table: {
          headers: ['Tahap / Kegunaan', 'Waktu / Takaran', 'Keterangan Penting'],
          rows: [
            ['Minggu 1–2', 'Buka tutup 1× sehari', 'Lepaskan gas CO2 agar wadah tidak menggelembung; tekan buah yang mengapung'],
            ['Bulan ke-1 s/d ke-3', 'Tutup rapat di tempat teduh', 'Hindari sinar matahari langsung; lapisan putih tipis di permukaan (jamur pitera) normal'],
            ['Panen (Hari ke-90)', 'Saring dengan kain bersih', 'Warna cokelat gelap, bau asam segar khas fermentasi; ampasnya bisa masuk kompos'],
            ['Pembersih Lantai / WC', '1 tutup Eco-Enzyme : 1 ember air', 'Membantu mengurai lemak dan mengurangi bau saluran air secara alami'],
            ['Pupuk Cair Tanaman', '1 ml Eco-Enzyme : 1.000 ml air', 'Jangan terlalu pekat karena sifat asamnya bisa membakar daun tanaman'],
          ],
        },
      },
    ],
    caseStudy: {
      title: 'Studi Kasus: Wadah Kaca Retak di Hari ke-5 Fermentasi',
      scenario: 'Rina membuat Eco-Enzyme memakai toples kaca bekas selai yang diisi hampir penuh sampai leher botol, lalu menutupnya rapat tanpa pernah dibuka.',
      analysis: 'Pada minggu pertama fermentasi, ragi dan bakteri menghasilkan gas dalam jumlah tinggi. Ruang kosong yang kurang dari 20% dan material kaca yang kaku menyebabkan tekanan memuncak hingga toples retak.',
      takeaway: 'Selalu gunakan jeriken/toples plastik, sisakan minimal 25–30% ruang udara di bagian atas, dan buka tutup sebentar setiap hari selama 7–14 hari pertama.',
    },
    dosDonts: {
      dos: [
        'Tempel label tanggal pembuatan dan tanggal panen (90 hari kemudian) pada wadah.',
        'Campur beberapa jenis kulit buah (terutama sitrus seperti jeruk/lemon) agar aroma hasil panen lebih segar.',
        'Encerkan Eco-Enzyme sesuai takaran sebelum digunakan ke tanaman atau lantai.',
      ],
      donts: [
        'Jangan menggunakan botol kaca atau kaleng logam sebagai wadah fermentasi.',
        'Jangan memasukkan kulit buah yang sudah berjamur hitam atau sisa masakan berminyak.',
        'Jangan langsung menyiramkan Eco-Enzyme murni (tanpa air) ke akar tanaman hias.',
      ],
    },
    actionChecklist: [
      'Kumpulkan 300 gram kulit buah segar di kulkas selama 2–3 hari.',
      'Siapkan wadah plastik bertutup 2 liter, 100 g gula merah, dan 1 liter air.',
      'Pasang pengingat di kalender HP untuk hari panen ke-90.',
    ],
    tips: 'Jika kulit buah belum cukup 300 gram dalam sehari, simpan dulu di wadah tertutup dalam kulkas selama 2–3 hari agar tetap segar sebelum mulai fermentasi.',
    references: [
      { title: 'UNEP Food Waste Index Report', org: 'UN Environment Programme', url: 'https://www.unep.org/resources/publication/food-waste-index-report-2024' },
      { title: 'Panduan Pembuatan Eco-Enzyme Rumah Tangga', org: 'Universitas Airlangga / Edukasi Lingkungan', url: 'https://unair.ac.id/' },
    ],
    quiz: [
      {
        id: 'q-2-2-1',
        question: 'Berapa rasio baku pembuatan Eco-Enzyme (Gula Merah : Kulit Buah Segar : Air)?',
        options: [
          '1 : 3 : 10',
          '1 : 1 : 2',
          '3 : 1 : 5',
        ],
        correctIndex: 0,
        explanation: 'Formula standar Eco-Enzyme adalah 1 bagian gula merah/molase, 3 bagian bahan organik segar, dan 10 bagian air.',
      },
      {
        id: 'q-2-2-2',
        question: 'Mengapa wadah plastik bermulut lebar jauh lebih dianjurkan daripada toples kaca untuk fermentasi Eco-Enzyme?',
        options: [
          'Karena wadah plastik lebih lentur menahan tekanan gas fermentasi dan tidak berisiko pecah meledak seperti kaca',
          'Karena kaca membuat gula merah tidak bisa larut',
          'Karena plastik mempercepat panen menjadi 3 hari',
        ],
        correctIndex: 0,
        explanation: 'Gas CO2 yang terbentuk di minggu awal dapat memecahkan kaca jika tekanan menumpuk; wadah plastik jauh lebih aman.',
      },
      {
        id: 'q-2-2-3',
        question: 'Jika Anda memakai 1 liter (1.000 ml) air, berapa gram gula merah dan kulit buah segar yang dibutuhkan?',
        options: [
          '50 g gula merah dan 500 g kulit buah',
          '100 g gula merah dan 300 g kulit buah segar',
          '300 g gula merah dan 100 g kulit buah segar',
        ],
        correctIndex: 1,
        explanation: 'Mengikuti rasio 1:3:10, untuk 1.000 ml air dibutuhkan 100 g gula merah dan 300 g kulit buah segar.',
      },
      {
        id: 'q-2-2-4',
        question: 'Apa fungsi membuka tutup wadah sebentar pada minggu pertama fermentasi?',
        options: [
          'Agar debu luar masuk ke dalam cairan',
          'Melepaskan penumpukan gas fermentasi agar wadah tidak menggelembung atau bocor',
          'Untuk mengeringkan seluruh air di dalam wadah',
        ],
        correctIndex: 1,
        explanation: 'Aktivitas mikroba di 1–2 minggu pertama menghasilkan gas tinggi yang perlu dilepas secara berkala.',
      },
      {
        id: 'q-2-2-5',
        question: 'Berapa lama masa fermentasi ideal Eco-Enzyme di iklim tropis Indonesia sebelum dipanen?',
        options: [
          '7 hari',
          '30 hari (1 bulan)',
          '90 hari (3 bulan)',
        ],
        correctIndex: 2,
        explanation: 'Fermentasi penuh Eco-Enzyme membutuhkan minimal 3 bulan (90 hari) agar enzim dan asam organik terbentuk stabil.',
      },
    ],
  },

  {
    id: 'mod-2-3-zerowaste-upcycling',
    trackId: 'track-organik-zerowaste',
    trackTitle: 'Pengolahan Organik & Gaya Hidup Zero-Waste',
    trackLevel: 'Menengah',
    moduleOrder: 3,
    title: 'Transisi Gaya Hidup 5R & Blueprint Upcycling Kreatif',
    author: 'Tim Edukasi NeuroCycle',
    category: 'Zero-Waste',
    excerpt: 'Strategi realistis menerapkan hirarki 5R tanpa terasa memberatkan serta mengubah barang bekas menjadi produk bernilai tinggi.',
    readTime: '14 mnt',
    contentType: 'text',
    isPublished: true,
    createdAt: '2026-01-15T00:00:00.000Z',
    color: 'indigo',
    icon: 'Sprout',
    heroPhoto: {
      src: '/images/academy/mod_2_3_zerowaste.webp',
      alt: 'Tas belanja kain guna ulang untuk menggantikan kantong plastik sekali pakai',
      caption: 'Kebiasaan sederhana membawa tas belanja kain lipat dapat memangkas ratusan kantong plastik sekali pakai per tahun.',
      credit: 'Kolforn via Wikimedia Commons',
      license: 'CC BY-SA 4.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:-2020-01-16_Continente_Modelo_reusable_shopping_bag,_Trimingham.JPG',
    },
    learningObjectives: [
      'Menerapkan urutan prioritas 5R (Refuse, Reduce, Reuse, Recycle, Rot) secara tepat dalam keputusan belanja harian.',
      'Membedakan konsep Recycling, Downcycling, dan Upcycling beserta contoh nyatanya.',
      'Menyusun starter kit Zero-Waste pribadi yang ringan, murah, dan konsisten dipakai setiap hari.',
    ],
    sections: [
      {
        id: 'sec-2-3-hierarki',
        title: '1. Memahami Urutan Prioritas 5R (Bukan Sekadar Recycle!)',
        paragraphs: [
          'Kesalahan paling umum dalam gerakan lingkungan adalah langsung mengandalkan **Recycle (Daur Ulang)** tanpa mengubah pola konsumsi. Padahal, mendaur ulang tetap membutuhkan energi listrik, air, dan transportasi. Karena itu, **Bea Johnson** mempopulerkan urutan **5R** dari yang dampaknya paling besar:',
        ],
        table: {
          headers: ['Urutan', 'Prinsip', 'Makna Praktis', 'Contoh Aksi Harian'],
          rows: [
            ['1', 'Refuse (Tolak)', 'Tolak barang sekali pakai yang tidak perlu', 'Tolak sedotan plastik, sendok sekali pakai, dan brosur jalanan'],
            ['2', 'Reduce (Kurangi)', 'Beli secukupnya & pilih kemasan minim limbah', 'Beli sabun/minyak kemasan refill besar daripada sachet harian'],
            ['3', 'Reuse (Guna Ulang)', 'Pakai barang berulang kali selama masih layak', 'Bawa tumbler, kotak makan, dan tas kain; perbaiki barang rusak'],
            ['4', 'Recycle (Daur Ulang)', 'Pilah & setor material yang tak bisa ditolak/dipakai ulang', 'Setor botol PET, kardus, dan kaleng bersih ke Bank Sampah'],
            ['5', 'Rot (Komposkan)', 'Kembalikan seluruh sisa organik ke siklus alam', 'Olah sisa sayur/buah menjadi kompos atau Eco-Enzyme'],
          ],
        },
      },
      {
        id: 'sec-2-3-upcycling',
        title: '2. Upcycling vs Recycling vs Downcycling',
        paragraphs: [
          'Tidak semua daur ulang menghasilkan produk dengan kualitas setara. Banyak plastik mengalami **downcycling** (misalnya botol minuman diolah menjadi serat karpet atau pot yang akhirnya sulit didaur ulang lagi).',
          'Sebaliknya, **Upcycling** adalah proses kreatif mengubah barang bekas secara langsung menjadi produk baru dengan **nilai guna, estetika, atau harga jual lebih tinggi** tanpa melalui proses peleburan pabrik:',
        ],
        bullets: [
          '**Kain Perca & Denim Bekas:** Diolah menjadi *tote bag* kanvas, pouch laptop, atau celemek dapur.',
          '**Kardus Paket Tebal:** Dirakit menjadi *desk organizer* bertingkat atau rak buku meja.',
          '**Toples Kaca Selai/Kopi:** Dibersihkan labelnya untuk menjadi wadah bumbu dapur seragam atau gelas es kopi.',
        ],
      },
      {
        id: 'sec-2-3-starter',
        title: '3. Menyusun Starter Kit Zero-Waste Realistis',
        paragraphs: [
          'Anda **tidak perlu membeli perlengkapan mahal** bertema "eco-friendly" jika sudah punya barang serupa di rumah. Prinsip terbaik Zero-Waste adalah **pakai dulu apa yang sudah Anda miliki**.',
        ],
        highlight: 'Barang paling ramah lingkungan di dunia adalah barang yang sudah ada di lemari Anda dan terus Anda pakai bertahun-tahun.',
      },
    ],
    caseStudy: {
      title: 'Studi Kasus: Audit Sampah Belanja Bulanan Anak Kos',
      scenario: 'Andi mencatat sampahnya selama 1 minggu: 14 kantong kresek jajanan, 10 gelas plastik es kopi, 7 sachet sampo, dan 5 kotak makanan sekali pakai.',
      analysis: 'Hampir 85% sampahnya berasal dari kebiasaan jajan impulsif tanpa membawa wadah sendiri dan membeli sampo sachet.',
      takeaway: 'Andi menaruh 1 tas kain lipat dan 1 tumbler di dalam ransel hariannya, serta beralih ke botol sampo 400 ml. Dalam 1 bulan, timbulan sampah plastiknya turun lebih dari 70% sekaligus menghemat pengeluaran Rp95.000.',
    },
    dosDonts: {
      dos: [
        'Mulai dari 1 kebiasaan termudah dulu (mis. selalu simpan tas kain di jok motor/ransel).',
        'Gunakan toples kaca dan wadah makan yang sudah ada di rumah sebelum membeli yang baru.',
        'Perbaiki pakaian atau barang elektronik ringan sebelum memutuskan membeli pengganti.',
      ],
      donts: [
        'Jangan membuang barang plastik lama yang masih berfungsi baik hanya demi membeli versi bambu/kayu baru.',
        'Jangan merasa gagal jika suatu hari terpaksa memakai kemasan sekali pakai — fokus pada konsistensi jangka panjang.',
        'Jangan menimbun barang bekas untuk "rencana upcycling" tanpa pernah dikerjakan (setor saja ke Bank Sampah).',
      ],
    },
    actionChecklist: [
      'Masukkan 1 tas belanja kain lipat ke dalam tas harian atau bagasi motor hari ini.',
      'Lakukan audit 3 hari: catat 3 jenis sampah sekali pakai yang paling sering Anda hasilkan.',
      'Pilih 1 barang bekas di rumah (toples kaca/kardus) untuk dimanfaatkan ulang minggu ini.',
    ],
    tips: 'Simpan 1 tas kain lipat permanen di dalam ransel atau jok motor — 90% kantong kresek tercipta hanya karena kita lupa membawa tas saat mampir ke minimarket.',
    references: [
      { title: 'Zero Waste Hierarchy & 5R Principles', org: 'Zero Waste International Alliance', url: 'https://zwia.org/zwh/' },
      { title: 'Panduan Gaya Hidup Minim Sampah Indonesia', org: 'Zero Waste Indonesia', url: 'https://zerowaste.id/' },
    ],
    quiz: [
      {
        id: 'q-2-3-1',
        question: 'Dalam hirarki 5R, mengapa langkah Refuse (Tolak) dan Reduce (Kurangi) berada di atas Recycle (Daur Ulang)?',
        options: [
          'Karena mencegah terciptanya sampah sejak awal menghemat jauh lebih banyak energi dibanding mendaur ulang setelah sampah tercipta',
          'Karena daur ulang tidak diperbolehkan di Indonesia',
          'Karena urutan 5R disusun secara acak berdasarkan abjad',
        ],
        correctIndex: 0,
        explanation: 'Daur ulang tetap butuh energi, air, dan logistik; menolak dan mengurangi konsumsi sekali pakai langsung memutus masalah di hulu.',
      },
      {
        id: 'q-2-3-2',
        question: 'Apa perbedaan utama antara Upcycling dan Recycling konvensional?',
        options: [
          'Upcycling mengubah barang bekas langsung menjadi produk baru bernilai fungsi/estetika lebih tinggi tanpa peleburan pabrik',
          'Upcycling selalu menurunkan kualitas material menjadi residu',
          'Upcycling hanya bisa dilakukan oleh perusahaan besar',
        ],
        correctIndex: 0,
        explanation: 'Upcycling meningkatkan nilai barang bekas secara kreatif dan hemat energi tanpa melebur ulang bahannya.',
      },
      {
        id: 'q-2-3-3',
        question: 'Manakah sikap yang PALING sesuai dengan prinsip Zero-Waste sejati?',
        options: [
          'Membuang semua kotak makan plastik lama yang masih bagus demi membeli set kotak makan kayu baru yang estetik',
          'Terus memakai wadah yang sudah dimiliki di rumah selama masih layak dan aman digunakan',
          'Membeli 10 tumbler baru berbeda warna setiap bulan',
        ],
        correctIndex: 1,
        explanation: 'Zero-Waste mengutamakan pemanfaatan maksimal barang yang sudah ada agar tidak memicu produksi dan limbah baru.',
      },
      {
        id: 'q-2-3-4',
        question: 'Apa yang dimaksud dengan Downcycling dalam pengelolaan material?',
        options: [
          'Proses daur ulang yang menghasilkan produk berkualitas/nilai lebih rendah dari material asalnya',
          'Menyetorkan sampah ke Bank Sampah dengan sepeda',
          'Mengomposkan daun kering di halaman rumah',
        ],
        correctIndex: 0,
        explanation: 'Pada downcycling, rantai polimer memendek sehingga plastik daur ulang turun kelasnya dan makin sulit didaur ulang lagi.',
      },
      {
        id: 'q-2-3-5',
        question: 'Langkah kecil apa yang terbukti paling efektif memangkas pemakaian kantong kresek mingguan?',
        options: [
          'Menyimpan permanen 1 tas belanja kain lipat di dalam tas harian atau jok motor',
          'Menghafal nama-nama pabrik plastik',
          'Menimbun kantong kresek di kolong kasur tanpa dipakai',
        ],
        correctIndex: 0,
        explanation: 'Ketersediaan tas kain di tas harian/motor langsung menghilangkan kebutuhan menerima kantong kresek saat belanja mendadak.',
      },
    ],
  },

  // =========================================================================
  // KELAS 3 (LANJUTAN): Penanganan Limbah B3 & Ekonomi Sirkular
  // =========================================================================
  {
    id: 'mod-3-1-limbah-b3',
    trackId: 'track-b3-sirkular',
    trackTitle: 'Penanganan Limbah B3 & Ekonomi Sirkular',
    trackLevel: 'Lanjutan',
    moduleOrder: 1,
    title: 'Protokol Aman Limbah B3 & Sampah Elektronik (E-Waste)',
    author: 'Tim Edukasi NeuroCycle',
    category: 'Limbah B3',
    excerpt: 'Memahami risiko logam berat dari baterai, lampu, dan e-waste rumah tangga serta prosedur penyimpanan aman menuju dropbox B3.',
    readTime: '14 mnt',
    contentType: 'text',
    isPublished: true,
    createdAt: '2026-01-16T00:00:00.000Z',
    color: 'red',
    icon: 'AlertTriangle',
    heroPhoto: {
      src: '/images/academy/mod_3_1_ewaste.webp',
      alt: 'Baterai bekas yang dikumpulkan terpisah di stasiun daur ulang khusus B3',
      caption: 'Baterai dan aki bekas wajib dikumpulkan terpisah di wadah aman agar logam berat tidak mencemari tanah dan air.',
      credit: 'W.carter via Wikimedia Commons',
      license: 'CC BY 4.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Motorcycle_batteries_at_a_recycling_station_in_Tuntorp,_Brastad_2.jpg',
    },
    learningObjectives: [
      'Mengidentifikasi jenis limbah B3 rumah tangga & e-waste beserta kandungan zat berbahayanya.',
      'Menerapkan protokol isolasi dan penyimpanan sementara yang aman dari risiko korsleting maupun kebocoran.',
      'Mengetahui alur penyerahan limbah B3/e-waste ke dropbox resmi atau fasilitas berizin.',
    ],
    sections: [
      {
        id: 'sec-3-1-risiko',
        title: '1. Bahaya Tersembunyi Limbah B3 Rumah Tangga',
        paragraphs: [
          '**Limbah B3 (Bahan Berbahaya dan Beracun)** bukan hanya berasal dari pabrik besar — setiap rumah tangga menghasilkannya. Ketika baterai, lampu neon, atau ponsel rusak dibuang ke tempat sampah biasa lalu tergilas truk sampah dan terkubur di TPA, air hujan melarutkan logam beratnya menjadi **air lindi beracun** yang meresap ke sumur warga dan aliran sungai.',
          'Selain itu, baterai litium-ion (dari *power bank*, HP, dan vape sekali pakai) yang tertekan di truk sampah merupakan salah satu penyebab utama **kebakaran truk sampah dan TPA**.',
        ],
      },
      {
        id: 'sec-3-1-peta',
        title: '2. Tabel Limbah B3 Rumah Tangga, Zat Berbahaya & Cara Simpan',
        paragraphs: [
          'Kenali jenis limbah B3 yang paling sering ada di rumah beserta langkah amannya:',
        ],
        table: {
          headers: ['Jenis Limbah B3', 'Kandungan Berbahaya', 'Protokol Simpan Sementara'],
          rows: [
            ['Baterai AA/AAA & Litium / Power Bank', 'Kadmium, timbal, merkuri, litium reaktif', 'Tutup kutub (+) (-) dengan selotip isolasi; simpan di kotak plastik kering'],
            ['Lampu Neon / CFL & LED Rusak', 'Uap merkuri (CFL), komponen timbal', 'Bungkus kardus/koran utuh agar tidak pecah; jangan dibuang ke tong biasa'],
            ['Obat Kedaluwarsa', 'Senyawa farmasi aktif (antibiotik, dll.)', 'Jangan dibuang ke kloset; serahkan ke apotek/puskesmas atau rusak kemasan sesuai panduan BPOM'],
            ['E-Waste (HP, charger, kabel, PCB)', 'Timbal, brominated flame retardants', 'Hapus data pribadi, simpan kering, serahkan ke dropbox e-waste resmi'],
            ['Kaleng Aerosol & Pestisida', 'Gas bertekanan mudah meledak, zat toksik', 'Jangan dilubangi atau dibakar; jauhkan dari sumber panas'],
          ],
        },
        highlight: 'Jangan pernah membuang baterai litium kembung atau power bank rusak ke tong sampah biasa — risikonya adalah korsleting dan kebakaran thermal runaway.',
      },
      {
        id: 'sec-3-1-penyaluran',
        title: '3. Ke Mana Limbah B3 & E-Waste Harus Disalurkan?',
        paragraphs: [
          'Berbeda dengan botol plastik yang bisa dijual ke pelapak biasa, limbah B3 membutuhkan **pengolah berizin khusus**:',
        ],
        bullets: [
          '**Dropbox E-Waste Pemerintah Daerah:** Banyak Dinas Lingkungan Hidup (DLH) kota/kabupaten menyediakan dropbox e-waste di kantor kecamatan, mall, atau halte publik.',
          '**Program Take-Back Produsen/Komunitas:** Beberapa gerai elektronik dan komunitas peduli e-waste (seperti E-WasteRJ) menerima pengumpulan berkala.',
          '**Cek Fitur Peta & Bank Sampah NeuroCycle:** Pastikan terlebih dahulu apakah mitra tujuan menerima kategori B3 sebelum membawa limbah berbahaya.',
        ],
      },
    ],
    caseStudy: {
      title: 'Studi Kasus: Power Bank Kembung di Laci Meja Belajar',
      scenario: 'Fajar menemukan power bank lamanya yang sudah 2 tahun tidak dipakai kini membengkak (kembung). Ia sempat berniat menusuk plastik baterainya agar kempis lalu membuangnya ke tempat sampah umum.',
      analysis: 'Menusuk baterai litium-ion yang kembung dapat langsung memicu reaksi kimia dengan oksigen di udara, menghasilkan percikan api hebat dan asap gas hidrogen fluorida yang sangat beracun.',
      takeaway: 'Fajar memindahkan power bank ke wadah tahan panas/kotak kering jauh dari benda mudah terbakar, tidak menindihnya, lalu menyerahkannya ke dropbox e-waste resmi di kotanya.',
    },
    dosDonts: {
      dos: [
        'Tutup kutub baterai bekas dengan selotip sebelum disimpan bersama baterai lain.',
        'Bungkus lampu neon bekas dengan kardus aslinya agar tabung kacanya tidak pecah.',
        'Hapus data (factory reset) pada ponsel/laptop rusak sebelum diserahkan ke pengelola e-waste.',
      ],
      donts: [
        'Jangan menusuk, membongkar paksa, atau membakar baterai dan power bank kembung.',
        'Jangan membuang obat antibiotik kedaluwarsa ke kloset/wastafel karena memicu resistensi bakteri di perairan.',
        'Jangan menyerahkan e-waste untuk dibakar kabelnya secara ilegal demi mengambil tembaga.',
      ],
    },
    actionChecklist: [
      'Siapkan 1 kotak kering bertutup dan berlabel "KHUSUS B3 / BATERAI" di rak tinggi.',
      'Kumpulkan semua baterai bekas dan kabel rusak yang tercecer di laci rumah, lalu isolasi kutub baterainya.',
      'Cari lokasi dropbox e-waste / B3 terdekat di kota Anda.',
    ],
    tips: 'Jika lampu neon/CFL tidak sengaja pecah di dalam ruangan, segera buka jendela 15 menit, hindari menyapu dengan vacuum cleaner (menyebarkan uap merkuri), dan kumpulkan pecahan memakai karton kaku.',
    references: [
      { title: 'Direktorat Jenderal PSLB3 — Pengelolaan Limbah B3', org: 'KLHK Republik Indonesia', url: 'https://pslb3.menlhk.go.id/' },
      { title: 'Global E-Waste Monitor', org: 'UNITAR / ITU', url: 'https://ewastemonitor.info/' },
    ],
    quiz: [
      {
        id: 'q-3-1-1',
        question: 'Mengapa membuang baterai litium atau power bank rusak ke tong sampah biasa sangat berbahaya?',
        options: [
          'Karena mudah memicu korsleting, kebakaran di truk sampah/TPA, serta mencemari air tanah dengan logam berat',
          'Karena bobotnya terlalu ringan sehingga tertiup angin',
          'Karena tidak disukai oleh tanaman hias',
        ],
        correctIndex: 0,
        explanation: 'Baterai litium yang tertekan bisa mengalami thermal runaway (kebakaran) sekaligus melepaskan logam berat beracun.',
      },
      {
        id: 'q-3-1-2',
        question: 'Langkah penyimpanan sementara paling aman untuk baterai AA/AAA bekas di rumah adalah...',
        options: [
          'Merendamnya di dalam ember air agar dingin',
          'Menempel selotip isolasi pada kutub (+) (-) lalu menyimpannya di kotak kering bertutup',
          'Mencampurnya bersama kaleng minuman di karung anorganik',
        ],
        correctIndex: 1,
        explanation: 'Isolasi kutub mencegah kontak antar-baterai yang bisa menimbulkan panas atau korsleting.',
      },
      {
        id: 'q-3-1-3',
        question: 'Mengapa obat antibiotik kedaluwarsa TIDAK boleh dibuang langsung ke kloset atau wastafel?',
        options: [
          'Karena membuat pipa kloset berkarat seketika',
          'Karena senyawa aktifnya mencemari perairan dan memicu resistensi bakteri di lingkungan',
          'Karena baunya disukai ikan',
        ],
        correctIndex: 1,
        explanation: 'Residu farmasi tidak sepenuhnya hilang di saluran air biasa dan berkontribusi pada resistensi antimikroba (AMR).',
      },
      {
        id: 'q-3-1-4',
        question: 'Tindakan apa yang HARUS dihindari jika menemukan power bank dalam kondisi kembung?',
        options: [
          'Menyimpannya di tempat sejuk dan kering jauh dari bahan mudah terbakar',
          'Menusuk bagian yang kembung agar kempis atau membakarnya',
          'Menyerahkannya ke dropbox e-waste resmi',
        ],
        correctIndex: 1,
        explanation: 'Menusuk sel litium yang kembung memicu reaksi eksotermik instan yang dapat menyebabkan ledakan kecil dan asap beracun.',
      },
      {
        id: 'q-3-1-5',
        question: 'Kandungan berbahaya utama yang terdapat di dalam tabung lampu neon/CFL bekas adalah...',
        options: [
          'Uap merkuri',
          'Garam dapur',
          'Serat selulosa alami',
        ],
        correctIndex: 0,
        explanation: 'Lampu neon/CFL mengandung merkuri dalam jumlah kecil yang beracun jika terhirup atau mencemari air.',
      },
    ],
  },

  {
    id: 'mod-3-2-daur-ulang-kertas',
    trackId: 'track-b3-sirkular',
    trackTitle: 'Penanganan Limbah B3 & Ekonomi Sirkular',
    trackLevel: 'Lanjutan',
    moduleOrder: 2,
    title: 'Daur Ulang Kertas, Kardus & Perhitungan Jejak Karbon',
    author: 'Tim Edukasi NeuroCycle',
    category: 'Daur Ulang Kertas',
    excerpt: 'Memahami siklus serat selulosa kertas, membedakan kertas layak setor vs ditolak, dan dampaknya terhadap penghematan pohon & energi.',
    readTime: '12 mnt',
    contentType: 'text',
    isPublished: true,
    createdAt: '2026-01-17T00:00:00.000Z',
    color: 'emerald',
    icon: 'Trees',
    heroPhoto: {
      src: '/images/academy/mod_3_2_cardboard.webp',
      alt: 'Kardus bekas yang dipadatkan menjadi bal rapi untuk daur ulang kertas',
      caption: 'Kardus kering dan pipih adalah salah satu komoditas daur ulang paling stabil di Bank Sampah mitra.',
      credit: 'Walmart via Wikimedia Commons',
      license: 'CC BY 2.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Box_baler_at_Walmart.jpg',
    },
    video: {
      title: 'The Paper Recycling Process',
      channel: 'Domtar',
      youtubeId: 'jAqVxsEgWIM',
      duration: '3 mnt',
      note: 'Simak visualisasi proses industri bagaimana kertas dan kardus bekas diolah kembali menjadi lembaran baru.',
    },
    learningObjectives: [
      'Menghitung dampak nyata daur ulang kertas terhadap penyelamatan pohon, penghematan air, dan energi.',
      'Membedakan 100% jenis kertas yang diterima Bank Sampah dengan jenis kertas yang tidak dapat didaur ulang.',
      'Memahami batas siklus serat selulosa (5–7 kali daur ulang) dan persiapan kardus sebelum setor.',
    ],
    sections: [
      {
        id: 'sec-3-2-dampak',
        title: '1. Dampak Nyata Setiap Ton Kertas yang Didaur Ulang',
        paragraphs: [
          'Menurut estimasi US EPA, mendaur ulang **1 ton kertas/kardus** dapat menghemat sekitar **17 pohon dewasa**, **26.000 liter air**, dan **4.000 kWh energi listrik** dibandingkan membuat kertas baru dari kayu murni (*virgin pulp*).',
          'Di Indonesia, ledakan belanja *e-commerce* membuat kardus paket menjadi salah satu sumber sampah rumah tangga paling melimpah — sekaligus **paling mudah disetor** ke Bank Sampah mitra NeuroCycle.',
        ],
      },
      {
        id: 'sec-3-2-klasifikasi',
        title: '2. Tabel Kertas Layak Setor vs Ditolak Industri Daur Ulang',
        paragraphs: [
          'Tidak semua benda berbahan kertas bisa masuk mesin *pulping*. Cek tabel berikut sebelum mengikat tumpukan kertas Anda:',
        ],
        table: {
          headers: ['Kategori', 'Contoh Material', 'Alasan Teknis'],
          rows: [
            ['Sangat Layak Setor', 'Kardus paket kering, kertas HVS putih, buku tulis/fotokopi, koran, majalah', 'Serat selulosa panjang, bersih, dan bernilai ekonomis tinggi'],
            ['Perlu Pemisahan Khusus', 'Karton minuman (Tetra Pak / UHT)', 'Berlapis plastik & aluminium; hanya diterima dropbox khusus karton minuman'],
            ['TIDAK Bisa Didaur Ulang', 'Struk kertas termal, tisu bekas, kertas nasi laminasi, kardus berminyak/basah', 'Struk mengandung BPA/BPS; tisu berserat terlalu pendek; minyak & laminasi merusak bubur kertas'],
          ],
        },
        highlight: 'Tahukah Anda? Serat selulosa kertas hanya bisa didaur ulang sekitar 5 hingga 7 kali karena seratnya makin memendek setiap kali dicacah dan dijadikan bubur (pulping).',
      },
      {
        id: 'sec-3-2-proses',
        title: '3. Alur Pulping & Persiapan Kardus di Rumah',
        paragraphs: [
          'Di pabrik daur ulang, kertas disortir → direndam air menjadi bubur (*pulping*) → disaring dari klip/lakban (*screening*) → dibersihkan tintanya (*de-inking*) → digiling dan dikeringkan menjadi gulungan kertas baru.',
        ],
        bullets: [
          '**Lepas Lakban Plastik & Alamat Termal:** Sobek label resi belanja (kertas termal) sekaligus melindungi data pribadi Anda (nama, alamat, nomor HP)!',
          '**Lipat Pipih & Jaga Kering:** Kardus yang terkena air hujan cepat lapuk dan ditolak karena berat air menipu timbangan.',
          '**Pisahkan HVS Putih vs Kardus Cokelat:** Kertas HVS putih tanpa warna biasanya memiliki harga per kg lebih tinggi dari kertas campur/buram.',
        ],
      },
    ],
    caseStudy: {
      title: 'Studi Kasus: Keamanan Data pada Resi Paket Kardus',
      scenario: 'Sebuah kantor kecil rutin menyetorkan 15 kg kardus paket setiap bulan ke Bank Sampah. Namun staf tidak pernah melepas stiker resi belanja yang berisi nama, nomor telepon, dan alamat lengkap.',
      analysis: 'Selain berisiko kebocoran data pribadi, stiker resi umumnya terbuat dari kertas termal berlapis lem plastik yang menjadi pengotor pada proses pulping.',
      takeaway: 'Biasakan melepas atau menghancurkan stiker resi termal sebelum melipat kardus — sekaligus menjaga privasi dan meningkatkan kualitas setoran.',
    },
    dosDonts: {
      dos: [
        'Lepas stiker resi paket (kertas termal) demi keamanan data pribadi & kemurnian kardus.',
        'Simpan tumpukan kertas dan kardus di tempat kering (tidak lembap/kena hujan).',
        'Gunakan kedua sisi kertas HVS (cetak bolak-balik) sebelum menjadikannya kertas setor.',
      ],
      donts: [
        'Jangan memasukkan tisu bekas pakai dan struk belanja minimarket ke tumpukan kertas daur ulang.',
        'Jangan sengaja membasahi kardus agar bobot timbangan terlihat lebih berat (merusak serat & merugikan mitra).',
        'Jangan mencampur kertas nasi berlapis plastik ke dalam kardus bersih.',
      ],
    },
    actionChecklist: [
      'Lipat pipih seluruh kardus paket belanja minggu ini dan lepas label resinya.',
      'Pisahkan kertas HVS bekas dari kardus cokelat agar siap setor.',
      'Tolak cetak struk kertas termal di ATM/kasir jika tidak benar-benar dibutuhkan.',
    ],
    tips: 'Melepas stiker resi dari kardus paket memberi dua manfaat sekaligus: melindungi data alamat/nomor HP Anda dan menyingkirkan kertas termal dari tumpukan daur ulang.',
    references: [
      { title: 'Paper and Paperboard: Material-Specific Data', org: 'US Environmental Protection Agency (EPA)', url: 'https://www.epa.gov/facts-and-figures-about-materials-waste-and-recycling/paper-and-paperboard-material-specific-data' },
      { title: 'How Paper Recycling Works', org: 'Earth911 / Sustainability Guide', url: 'https://earth911.com/recycling-guide/how-to-recycle-paper/' },
    ],
    quiz: [
      {
        id: 'q-3-2-1',
        question: 'Kira-kira berapa banyak pohon dewasa yang dapat diselamatkan dengan mendaur ulang 1 ton kertas?',
        options: [
          'Sekitar 2 pohon',
          'Sekitar 17 pohon dewasa',
          'Sekitar 500 pohon',
        ],
        correctIndex: 1,
        explanation: 'Estimasi EPA menunjukkan setiap 1 ton kertas daur ulang menyelamatkan sekitar 17 pohon dewasa serta menghemat ribuan liter air.',
      },
      {
        id: 'q-3-2-2',
        question: 'Manakah pasangan material berikut yang TIDAK bisa dimasukkan ke tumpukan kertas daur ulang biasa?',
        options: [
          'Kertas HVS putih dan kardus paket kering',
          'Struk belanja kertas termal dan tisu bekas pakai',
          'Buku tulis bekas dan majalah kering',
        ],
        correctIndex: 1,
        explanation: 'Struk termal mengandung bahan kimia pelapis panas (BPA/BPS) dan tisu memiliki serat yang terlalu pendek untuk diolah ulang.',
      },
      {
        id: 'q-3-2-3',
        question: 'Mengapa serat kertas hanya dapat didaur ulang sekitar 5 hingga 7 kali?',
        options: [
          'Karena serat selulosa semakin memendek dan melemah setiap kali melewati proses pulping',
          'Karena warnanya berubah menjadi hijau',
          'Karena dilarang oleh aturan perpustakaan',
        ],
        correctIndex: 0,
        explanation: 'Proses mekanis dan kimia saat pulping memperpendek rantai serat selulosa secara bertahap.',
      },
      {
        id: 'q-3-2-4',
        question: 'Apa dua manfaat langsung melepas stiker resi pada kardus paket sebelum disetor?',
        options: [
          'Menambah bobot kardus dan membuatnya lebih basah',
          'Melindungi data pribadi (nama/alamat/HP) sekaligus menyingkirkan pengotor kertas termal & lem',
          'Membuat kardus bisa digunakan sebagai kompos instan',
        ],
        correctIndex: 1,
        explanation: 'Stiker resi mengandung informasi pribadi dan merupakan kertas termal berlem yang mengganggu proses daur ulang.',
      },
      {
        id: 'q-3-2-5',
        question: 'Mengapa membasahi kardus sebelum ditimbang di Bank Sampah merupakan tindakan yang merugikan?',
        options: [
          'Kardus basah mudah berjamur, rusak seratnya, menipu bobot, dan akan ditolak mitra',
          'Kardus basah harganya 2 kali lebih mahal',
          'Kardus basah mempercepat proses pengangkutan',
        ],
        correctIndex: 0,
        explanation: 'Kelembapan merusak ikatan serat kardus dan memicu jamur sehingga tidak layak masuk pabrik kertas.',
      },
    ],
  },

  {
    id: 'mod-3-3-ekonomi-sirkular',
    trackId: 'track-b3-sirkular',
    trackTitle: 'Penanganan Limbah B3 & Ekonomi Sirkular',
    trackLevel: 'Lanjutan',
    moduleOrder: 3,
    title: 'Ekonomi Sirkular, Bank Sampah & Perputaran UMKM Lokal',
    author: 'Tim Edukasi NeuroCycle',
    category: 'Ekonomi Sirkular',
    excerpt: 'Membedah transformasi dari ekonomi linear ke ekonomi sirkular serta bagaimana kolaborasi warga, Bank Sampah, dan UMKM menciptakan nilai berkelanjutan.',
    readTime: '15 mnt',
    contentType: 'text',
    isPublished: true,
    createdAt: '2026-01-18T00:00:00.000Z',
    color: 'amber',
    icon: 'Lightbulb',
    heroPhoto: {
      src: '/images/academy/mod_3_3_circular.webp',
      alt: 'Pemilahan kaca dan plastik terstruktur dalam ekosistem ekonomi sirkular',
      caption: 'Material yang dikembalikan ke rantai pasok terpilah menjadi fondasi ekonomi sirkular yang menguntungkan warga dan lingkungan.',
      credit: 'Tomasz Sienicki via Wikimedia Commons',
      license: 'CC BY 3.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Glass_and_plastic_recycling_065_ubt.JPG',
    },
    video: {
      title: 'Explaining the Circular Economy and How Society Can Re-think Progress',
      channel: 'Ellen MacArthur Foundation',
      youtubeId: 'zCRKvDyyHmI',
      duration: '4 mnt',
      note: 'Video animasi pengantar Ekonomi Sirkular resmi dari Ellen MacArthur Foundation.',
    },
    learningObjectives: [
      'Membandingkan model Ekonomi Linear vs Ekonomi Sirkular berdasarkan 3 prinsip Ellen MacArthur Foundation.',
      'Memahami peran strategis Bank Sampah Unit (BSU) dan Bank Sampah Induk (BSI) dalam rantai pasok daur ulang di Indonesia.',
      'Menghubungkan aksi pemilahan pribadi dengan perputaran ekonomi UMKM lokal lewat ekosistem NeuroCycle.',
    ],
    sections: [
      {
        id: 'sec-3-3-perbandingan',
        title: '1. Ekonomi Linear vs Ekonomi Sirkular',
        paragraphs: [
          'Sejak Revolusi Industri, dunia berjalan dengan model **Ekonomi Linear**: *ambil bahan baku dari alam → produksi → pakai sebentar → buang ke TPA*. Model ini menguras sumber daya alam yang terbatas sekaligus menciptakan gunung sampah.',
          '**Ekonomi Sirkular** membalik paradigma tersebut dengan meniru alam (di alam tidak ada konsep "sampah", sisa satu organisme menjadi nutrisi bagi yang lain):',
        ],
        table: {
          headers: ['Aspek', 'Ekonomi Linear (Lama)', 'Ekonomi Sirkular (Masa Depan)'],
          rows: [
            ['Pola Alur', 'Ambil → Buat → Buang', 'Desain → Pakai → Perbaiki/Guna Ulang → Daur Ulang'],
            ['Pandangan pada Limbah', 'Beban biaya pembuangan di TPA', 'Bahan baku sekunder yang bernilai ekonomi'],
            ['Desain Produk', 'Sekali pakai / cepat usang', 'Modular, tahan lama, mudah diperbaiki & didaur ulang'],
            ['Dampak Lingkungan', 'Eksploitasi tinggi & emisi karbon besar', 'Menekan ekstraksi alam & meregenerasi ekosistem'],
          ],
        },
      },
      {
        id: 'sec-3-3-banksampah',
        title: '2. Peran Strategis Bank Sampah di Indonesia',
        paragraphs: [
          'Diatur melalui **Permen LHK No. 14 Tahun 2021**, Bank Sampah adalah ujung tombak ekonomi sirkular berbasis komunitas di Indonesia. Alurnya terbagi menjadi dua tingkat:',
        ],
        bullets: [
          '**Bank Sampah Unit (BSU):** Beroperasi di tingkat RT/RW, sekolah, atau kampus. Menerima setoran langsung dari warga, menimbang, dan mencatat tabungan/poin.',
          '**Bank Sampah Induk (BSI) & Pengolah:** Mengumpulkan material skala tonase dari banyak BSU untuk disalurkan langsung ke pabrik daur ulang dengan harga yang lebih adil.',
          '**Efek Berganda Digitalisasi:** Dengan pencatatan transparan seperti di NeuroCycle, warga melihat dampak CO2, air, dan energi yang diselamatkan secara nyata.',
        ],
      },
      {
        id: 'sec-3-3-umkm',
        title: '3. Menghubungkan Poin Daur Ulang dengan UMKM Lokal',
        paragraphs: [
          'Salah satu tantangan terbesar pengelolaan sampah komunitas adalah menjaga **konsistensi warga**. Ketika **NeuroPoints** dari hasil setoran sampah dapat ditukarkan menjadi **E-Voucher UMKM lokal** (kedai kopi, warung makan, toko sembako, kerajinan sekitar), terbentuklah **lingkaran manfaat ganda**:',
        ],
        highlight: 'Warga termotivasi memilah → Bank Sampah mendapat pasokan bersih → Pabrik mengurangi ekstraksi alam → UMKM lokal mendapat transaksi pelanggan baru!',
      },
    ],
    caseStudy: {
      title: 'Studi Kasus: Gerakan Setor Kolektif RT 04',
      scenario: 'Awalnya hanya 3 rumah di RT 04 yang rutin memilah sampah. Tetangga lain merasa jumlah botol di rumahnya terlalu sedikit untuk diantar sendiri ke Bank Sampah.',
      analysis: 'Hambatan utamanya adalah biaya waktu dan jarak antar untuk volume sampah kecil per rumah.',
      takeaway: 'Mereka membuat jadwal "Sabtu Pagi Setor Bareng" tiap 2 minggu: 15 rumah mengumpulkan sampah kering di pos ronda lalu diangkut sekaligus ke mitra Bank Sampah. Dalam 3 bulan, terkumpul 180 kg material bersih dan seluruh warga menikmati poin yang ditukar di warung UMKM kampung sendiri.',
    },
    dosDonts: {
      dos: [
        'Ajak keluarga atau 2–3 tetangga menggabungkan jadwal setor sampah tiap 2 minggu.',
        'Dukung UMKM lokal yang menerapkan kemasan isi ulang atau menerima penukaran E-Voucher hijau.',
        'Pilih produk dengan kemasan yang mudah didaur ulang atau bisa diisi ulang.',
      ],
      donts: [
        'Jangan menganggap kontribusi 1 rumah tangga terlalu kecil — perubahan kolektif selalu dimulai dari kebiasaan mikro.',
        'Jangan membiarkan poin/tabungan sampah mengendap tanpa edukasi ke anggota keluarga lain tentang asal-usulnya.',
        'Jangan membeli barang sekali pakai berlebih hanya demi mengejar poin setoran (ingat hirarki 5R!).',
      ],
    },
    actionChecklist: [
      'Cek daftar Bank Sampah mitra dan UMKM E-Voucher di aplikasi NeuroCycle.',
      'Ajak minimal 1 teman atau anggota keluarga ikut memilah dan menyetor minggu ini.',
      'Selesaikan evaluasi akhir modul ini untuk membuka lencana Duta Ekonomi Sirkular di Profil!',
    ],
    tips: 'Jangan pernah membeli minuman kemasan plastik hanya demi menambah poin setoran — inti ekonomi sirkular tetap mengurangi limbah dari hulu, lalu menyetorkan material yang memang tak terhindarkan.',
    references: [
      { title: 'What is a Circular Economy?', org: 'Ellen MacArthur Foundation', url: 'https://www.ellenmacarthurfoundation.org/topics/circular-economy-introduction/overview' },
      { title: 'Permen LHK No. 14 Tahun 2021 tentang Pengelolaan Sampah pada Bank Sampah', org: 'KLHK Republik Indonesia', url: 'https://sipsn.menlhk.go.id/' },
    ],
    quiz: [
      {
        id: 'q-3-3-1',
        question: 'Apa inti perbedaan model Ekonomi Sirkular dibandingkan Ekonomi Linear tradisional?',
        options: [
          'Ekonomi sirkular menjaga material tetap berputar lewat desain tahan lama, guna ulang, dan daur ulang — bukan sekali pakai lalu dibuang',
          'Ekonomi sirkular hanya berlaku untuk industri otomotif',
          'Ekonomi sirkular bertujuan memperbanyak timbunan sampah di TPA',
        ],
        correctIndex: 0,
        explanation: 'Ekonomi sirkular mengganti pola ambil–buat–buang menjadi siklus tertutup yang mempertahankan nilai material.',
      },
      {
        id: 'q-3-3-2',
        question: 'Apa peran utama Bank Sampah Unit (BSU) dalam ekosistem pengelolaan sampah di Indonesia?',
        options: [
          'Membakar seluruh sampah kampung setiap akhir pekan',
          'Menerima setoran sampah terpilah langsung dari warga tingkat RT/RW/kampus dan mencatat nilai tabungannya',
          'Memproduksi plastik sekali pakai baru',
        ],
        correctIndex: 1,
        explanation: 'BSU adalah garda terdepan di tingkat komunitas yang mengumpulkan dan mencatat setoran terpilah warga.',
      },
      {
        id: 'q-3-3-3',
        question: 'Apa manfaat ganda dari menukarkan NeuroPoints hasil setor sampah menjadi E-Voucher UMKM lokal?',
        options: [
          'Meningkatkan motivasi warga memilah sampah sekaligus menggerakkan perputaran ekonomi pelaku usaha lokal',
          'Membuat warga berhenti berbelanja di pasar tradisional',
          'Mengurangi kualitas material daur ulang',
        ],
        correctIndex: 0,
        explanation: 'Insentif E-Voucher UMKM menghubungkan dampak ekologis langsung dengan manfaat ekonomi nyata bagi usaha mikro sekitar.',
      },
      {
        id: 'q-3-3-4',
        question: 'Mengapa membeli produk berkemasan plastik secara sengaja hanya demi mendapat poin Bank Sampah bertentangan dengan Ekonomi Sirkular?',
        options: [
          'Karena inti ekonomi sirkular tetap mencegah & mengurangi sampah sejak awal (Refuse/Reduce), bukan memperbanyak konsumsi plastik',
          'Karena Bank Sampah tidak menerima botol plastik',
          'Karena poin akan langsung hangus',
        ],
        correctIndex: 0,
        explanation: 'Daur ulang adalah jaring pengaman bagi kemasan yang memang tak terhindarkan, bukan alasan untuk memperbanyak sampah baru.',
      },
      {
        id: 'q-3-3-5',
        question: 'Strategi komunitas apa yang efektif mengatasi rasa malas warga saat volume sampah terpilah di 1 rumah masih sedikit?',
        options: [
          'Mencampur kembali semua sampah ke tong residu',
          'Membuat jadwal setor kolektif (mis. 2 minggu sekali bersama tetangga RT) ke Bank Sampah mitra',
          'Membuang botol ke sungai agar tidak menumpuk di rumah',
        ],
        correctIndex: 1,
        explanation: 'Setor kolektif membuat pengangkutan lebih efisien, hemat waktu, dan membangun budaya gotong royong lingkungan.',
      },
    ],
  },
];
