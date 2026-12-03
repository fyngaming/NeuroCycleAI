<div align="center">

<a href="https://github.com/fyngaming/NeuroCycleAI">
  <img src="docs/neurocycle-banner.png" alt="NeuroCycle — Smart Circular Waste Ecosystem" width="100%" />
</a>

<br />
<br />

# NeuroCycle

**Platform Manajemen, Edukasi & Daur Ulang Sampah Cerdas Berbasis Hybrid AI**

Pindai sampah secara real-time di browser, temukan bank sampah terdekat lewat **NeuroMap**, verifikasi setoran dengan **QR Dinamis 60 detik**, kumpulkan **NeuroPoints**, dan tukarkan dengan voucher **UMKM lokal**.

<p>
  <img src="https://img.shields.io/badge/React-19-0d9488?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-10b981?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-059669?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-0d9488?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Firebase-Auth_%26_Firestore-f59e0b?style=for-the-badge&logo=firebase&logoColor=white" alt="Firebase" />
  <img src="https://img.shields.io/badge/ONNX_%2B_TF.js-Edge_AI-047857?style=for-the-badge&logo=onnx&logoColor=white" alt="ONNX & TF.js" />
  <img src="https://img.shields.io/badge/Gemini_AI-Vision-0284c7?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/PWA-Ready-10b981?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA Ready" />
</p>

<p>
  <a href="#ringkasan-ekosistem">Ringkasan</a> •
  <a href="#fitur--ekosistem-multi-role">Fitur &amp; Peran</a> •
  <a href="#hybrid-ai-pipeline">Hybrid AI</a> •
  <a href="#menjalankan-secara-lokal">Quick Start</a> •
  <a href="#struktur-proyek">Struktur</a> •
  <a href="#deployment">Deployment</a>
</p>

</div>

---

## Ringkasan Ekosistem

**NeuroCycle** menjembatani masyarakat, institusi/komunitas, bank sampah, dan mitra UMKM dalam satu ekosistem sirkular yang terukur. Pengguna tidak hanya mengenali jenis sampah melalui AI, tetapi juga dapat melacak jejak setornya secara transparan hingga menjadi insentif nyata.

```mermaid
flowchart LR
  A["Scan Sampah<br/>(Kamera / Upload Foto)"] --> B["Hybrid AI Vision<br/>(ONNX + TF.js + Gemini)"]
  B --> C["Rekomendasi Pilah &<br/>Lokasi NeuroMap"]
  C --> D["Setor ke Mitra<br/>(QR Dinamis 60 Detik)"]
  D --> E["NeuroPoints, Streak<br/>& Voucher UMKM"]
```

---

## Fitur & Ekosistem Multi-Role

NeuroCycle mendukung pemisahan dashboard dan alur kerja lintas peran secara real-time di atas **Firebase Auth & Cloud Firestore**:

| Peran | Fokus Utama | Kapabilitas Kunci |
| :--- | :--- | :--- |
| **Pengguna (`User`)** | Edukasi, pilah sampah & setor | AI Waste Scanner, peta lokasi **NeuroMap**, generator **QR Dinamis 60s**, Misi Harian & Kuis Edukasi, **NeuroStreak**, Leaderboard Musiman, dan penukaran **NeuroPoints** ke voucher mitra/UMKM. |
| **Mitra (`Bank Sampah & UMKM`)** | Validasi setoran & katalog hadiah | Onboarding mandiri, pemindai QR transaksi (`html5-qrcode`), pencatatan berat & bukti foto setoran, serta manajemen katalog hadiah/voucher. |
| **Institution Admin** | Pengelolaan mitra & komunitas | Persetujuan mitra di bawah naungan institusi, pemantauan pengguna, serta audit transaksi terkelola. |
| **Admin & Super Admin** | Tata kelola & analitik dampak | Moderasi setoran dan klaim hadiah, persetujuan mitra/UMKM/institusi, pengaturan hadiah leaderboard musiman, grafik analitik **Recharts**, dan audit log (`errorLogger`). |

---

## Hybrid AI Pipeline

Klasifikasi sampah di NeuroCycle menggabungkan inferensi **client-side (edge)** yang cepat di browser dengan verifikasi **cloud LLM**:

| Lapisan | Teknologi | Fungsi di Aplikasi |
| :--- | :--- | :--- |
| **Object Detection (Edge)** | `onnxruntime-web` (`/models/trash_detector.onnx`) | Mendeteksi objek sampah ke dalam 6 kelas utama: **Plastik (`plastic`)**, **Kaca (`glass`)**, **Kertas (`paper`)**, **Kardus (`cardboard`)**, **Logam (`metal`)**, dan **Residu (`trash`)**. |
| **Classification & Fallback** | `@tensorflow/tfjs` (`mobilenet`, `coco-ssd`) | Klasifikasi visual tambahan langsung di browser menggunakan backend WebGL/CPU. |
| **Vision Refinement & Guide** | `@google/generative-ai` / `@google/genai` | Verifikasi nama kategori sampah dalam Bahasa Indonesia serta panduan pemilahan dan daur ulang kontekstual. |

---

## Tech Stack Inti

| Kategori | Paket & Layanan |
| :--- | :--- |
| **Frontend** | `react` 19, `react-dom` 19, `typescript` ~5.8, `vite` 6, `@tailwindcss/vite` v4 |
| **UI & Visualisasi** | `lucide-react`, `motion`, `recharts` |
| **AI & Computer Vision** | `onnxruntime-web`, `@tensorflow/tfjs`, `@tensorflow-models/mobilenet`, `@tensorflow-models/coco-ssd`, `@google/generative-ai`, `@google/genai` |
| **Peta & QR** | `@vis.gl/react-google-maps`, `html5-qrcode` |
| **Backend & Storage** | `firebase` (Authentication, Cloud Firestore, Storage), `express`, ImgBB Upload API |

---

## Menjalankan Secara Lokal

### Prasyarat
- **Node.js** versi 18+ (disarankan Node.js 20 LTS) dan **npm**
- Project **Firebase** (Auth, Firestore, Storage)
- **Gemini API Key** (Google AI Studio) & **ImgBB API Key** (opsional untuk unggah bukti foto setoran)

### 1. Clone & Instalasi Dependensi

```bash
git clone https://github.com/fyngaming/NeuroCycleAI.git
cd NeuroCycleAI
npm install
```

### 2. Konfigurasi Environment (`.env`)

Salin `.env.example` menjadi `.env` di root proyek, lalu isi konfigurasi Anda (jangan pernah melakukan commit file `.env` berisi kredensial asli):

```bash
cp .env.example .env
```

<details>
<summary><strong>Daftar Variabel Environment yang Digunakan</strong></summary>

| Variabel | Sumber / Keterangan |
| :--- | :--- |
| `VITE_GEMINI_API_KEY` | API key Google Gemini untuk verifikasi & edukasi AI |
| `VITE_IMGBB_API_KEY` | API key ImgBB untuk unggah foto bukti transaksi mitra & setoran |
| `VITE_APP_URL` | URL publik aplikasi (mis. `https://neurocycle.vercel.app`) |
| `VITE_FIREBASE_API_KEY` | Web API key dari Firebase Console |
| `VITE_FIREBASE_AUTH_DOMAIN` | Auth domain project Firebase |
| `VITE_FIREBASE_PROJECT_ID` | Project ID Firebase |
| `VITE_FIREBASE_STORAGE_BUCKET` | Storage bucket Firebase |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Messaging sender ID Firebase |
| `VITE_FIREBASE_APP_ID` | App ID Firebase |

</details>

### 3. Perintah Pengembangan (`package.json`)

```bash
# Jalankan dev server (http://localhost:3000)
npm run dev

# Cek tipe TypeScript (tanpa emit)
npm run lint

# Build produksi ke folder dist/
npm run build

# Pratinjau hasil build produksi
npm run preview
```

---

## Struktur Proyek

<details>
<summary><strong>Lihat Peta Direktori Utama</strong></summary>

```text
NeuroCycleAI/
├── docs/
│   └── neurocycle-banner.png        # Banner visual README NeuroCycle
├── public/
│   ├── icons/                       # Ikon PWA (192x192, 512x512)
│   ├── images/                      # Ilustrasi kategori sampah & onboarding
│   ├── models/trash_detector.onnx   # Model deteksi sampah ONNX client-side
│   └── manifest.json                # Konfigurasi Progressive Web App
├── src/
│   ├── components/
│   │   ├── admin/                   # Pengaturan reward musiman & moderasi
│   │   ├── home/                    # Banner informasi & ringkasan beranda
│   │   ├── institution/             # Dashboard & registrasi admin institusi
│   │   ├── leaderboard/             # Peringkat musiman, medali & klaim hadiah
│   │   ├── navigation/              # Navigasi desktop, sidebar & footer
│   │   ├── profile/                 # Header profil, frame avatar & achievement
│   │   ├── superAdmin/              # Dashboard pemantauan Super Admin
│   │   └── ui/                      # Modal sukses setoran, feedback & QR timer
│   ├── lib/                         # Firebase init, token QR 60s, error logger
│   ├── services/                    # Hybrid AI (gemini, wasteDetection) & misi
│   ├── utils/                       # Utilitas musim leaderboard & perhitungan
│   ├── App.tsx                      # Entry alur aplikasi & state utama
│   ├── constants.ts                 # Konstanta kategori & konfigurasi aplikasi
│   └── types.ts                     # Definisi tipe TypeScript lintas modul
├── .env.example                     # Template environment variable
├── firestore.rules                  # Aturan keamanan Cloud Firestore
├── vercel.json                      # Konfigurasi rewrite & cache SPA di Vercel
├── Dockerfile / cloudbuild.yaml     # Konfigurasi container & Google Cloud Build
└── vite.config.ts                   # Konfigurasi Vite & manualChunks bundling
```

</details>

---

## Deployment

Repository ini telah dilengkapi konfigurasi siap pakai untuk dua opsi deployment:

- **Vercel (SPA Static Hosting):** Gunakan [`vercel.json`](vercel.json) dengan output build `dist/` (`npm run build`) dan daftarkan seluruh variabel `VITE_*` di Environment Variables Vercel.
- **Docker / Nginx / Google Cloud Run:** Gunakan [`Dockerfile`](Dockerfile), [`Dockerfile.deploy`](Dockerfile.deploy), [`nginx.conf`](nginx.conf), serta [`cloudbuild.yaml`](cloudbuild.yaml) untuk build dan deployment container.

---

<div align="center">

<sub>Dikembangkan untuk kolaborasi ekosistem daur ulang digital <strong>NeuroCycle</strong> (`fyngaming/NeuroCycleAI`).</sub>

</div>
