# Changelog — NeuroCycle

Catatan seluruh perubahan yang disertakan pada branch **`v1.2-update-by-diaby`** (dibandingkan commit dasar `f3812d2` pada `main`).

---

## [v1.2-update-by-diaby] — 2026-12-03

**Ringkasan Commit:**
- `3ec9740` — `feat(ui): v1.2 update by diaby - Soft Biophilic redesign, WebP assets & dashboard polish`
- `066f1b1` — `chore(assets): update web logo and PWA icons with clean transparent crop`
- **Cakupan:** 50 file berubah (`+7.044 / -5.433` baris)

### 1. Identitas Brand & Sistem Desain *Soft Biophilic*
- **Tipografi Baru ([`index.html`](index.html), [`src/index.css`](src/index.css)):** Memuat `Plus Jakarta Sans` (UI utama), `Instrument Serif` (aksen editorial), `Space Grotesk` (display), dan `JetBrains Mono` (`tabular-nums`).
- **Token Warna & Utilitas CSS ([`src/index.css`](src/index.css)):** Penetapan palet Soft Biophilic (`#10b981` Emerald, `#0d9488` Teal, `#f59e0b` Amber, `#fafaf9` Linen, `#ecf8f3` Sage Mist, `#eaf4f6` Sky Mist, `#333333` Charcoal) serta utilitas `skeleton-shimmer`, `card-interactive`, `marquee-mask`, dan `marquee-track`.
- **Wordmark & Navigasi Konsisten ([`DesktopNav.tsx`](src/components/navigation/DesktopNav.tsx), [`DesktopSidebar.tsx`](src/components/navigation/DesktopSidebar.tsx), [`AppFooter.tsx`](src/components/navigation/AppFooter.tsx)):** Wordmark dua warna **NeuroCycle** (`#333333` + `#10b981`), bingkai logo `#fafaf9`, dan penyederhanaan teks penutup footer.

### 2. Logo Transparan Crop Bersih & Optimasi Aset WebP
- **Logo Web & Ikon PWA Baru (`public/`, [`index.html`](index.html)):** Mengganti `public/logo_NeuroCycle.png` (371.190 byte) ke [`public/logo_NeuroCycle.webp`](public/logo_NeuroCycle.webp) (26.148 byte, hemat ~93%) dengan crop transparan bersih (`512×512 RGBA`), disertai pembaruan [`public/favicon.png`](public/favicon.png), [`public/icons/icon-192.png`](public/icons/icon-192.png), dan penambahan [`public/icons/icon-512.png`](public/icons/icon-512.png).
- **Konversi Gambar ke `.webp`:**
  - 6 aset kategori sampah (`kaca`, `kardus`, `kertas`, `logam`, `plastik`, `residu`) dikonversi dari `.jpg` ke `.webp`.
  - 3 ilustrasi onboarding (`onboarding_1..3`) dikonversi dari `.jpg` (2.267.166 byte / ~2,27 MB) menjadi `.webp` (317.536 byte / ~318 KB — **hemat ~86%**).

### 3. Pengalaman Awal Pengguna (*Entry Experience*) & Simulator Interaktif
- **Layar Muat Baru ([`EcoLoader.tsx`](src/components/ui/EcoLoader.tsx)):** Layar inisialisasi berkanvas `#fafaf9` dengan animasi lembut dan logo baru.
- **Interactive Waste-to-Reward Simulator ([`src/App.tsx`](src/App.tsx)):** Pengunjung `WelcomeScreen` dapat memilih jenis sampah dan menggeser berat untuk melihat estimasi `NeuroPoints`, `CO₂` dicegah, serta tier voucher UMKM secara langsung.
- **Seamless Marquee & Onboarding Showcase ([`src/App.tsx`](src/App.tsx)):** Marquee fitur berbasis `motion/react` dan etalase 3 langkah berbasis aset `.webp`, terhubung mulus dengan split layout `LoginScreen` (autentikasi Google & Staff/Partner tetap utuh).

### 4. Kemitraan UMKM Lokal
- **Modal Registrasi UMKM ([`UmkmRegisterModal.tsx`](src/components/UmkmRegisterModal.tsx)):** Menambahkan form pendaftaran mandiri pelaku UMKM lengkap dengan kategori usaha (`Kuliner & Minuman`, `Produk Ramah Lingkungan`, `Fashion & Kerajinan`, `Jasa & Retail Lokal`), kontak WhatsApp, Instagram, alamat, judul voucher, dan nilai minimal poin (`>= 50 NP`) beserta alur persetujuan admin.

### 5. Polish Dashboard & Fitur Pencarian / Ekspor
- **Home Banner & Mobile Header ([`HomeInfoBanner.tsx`](src/components/home/HomeInfoBanner.tsx), [`src/App.tsx`](src/App.tsx)):** Konversi 4 slide dan kontainer banner dari tema gelap `bg-stone-900` ke permukaan terang Soft Biophilic (`#fafaf9`, `#ECF8F3`, `#EAF4F6`, `#FEF6E6`) serta pembaruan mobile header.
- **Profil & `UserDashboard` ([`UserProfileHeader.tsx`](src/components/profile/UserProfileHeader.tsx), [`src/App.tsx`](src/App.tsx)):** Ikon vektor `<Check />`, toast salin email (`feedback.toast.success`), gradasi CTA `My QR Code` (`#10b981` → `#0d9488`), badge `totalDepositKg`, `card-interactive`, `tabular-nums`, serta search bar & filter status pada tab `deposit` (`filteredDeposits`) dan `transactions` (`filteredUserTransactions`).
- **`PartnerDashboard` ([`PartnerDashboard.tsx`](src/components/PartnerDashboard.tsx)):** Penambahan ringkasan statistik `partnerStats` (`totalCount`, `totalWeightKg`, `totalPoints`, `pendingCount`), filter pencarian & status (`filteredTxs`), serta ekspor CSV transaksi nasabah (`exportPartnerCsv`).
- **`AdminDashboard` ([`AdminDashboard.tsx`](src/components/admin/AdminDashboard.tsx)):** Diekstrak dari `src/App.tsx` ke komponen modular dengan header `#fafaf9` + badge `Admin` dan 4 KPI card interaktif (`Total Pengguna`, `Setoran Menunggu`, `Klaim Hadiah`, `Mitra & UMKM Pending`) yang langsung menuju tab terkait.
- **`InstitutionAdminDashboard` & `SuperAdminDashboard` ([`InstitutionAdminDashboard.tsx`](src/components/institution/InstitutionAdminDashboard.tsx), [`SuperAdminDashboard.tsx`](src/components/superAdmin/SuperAdminDashboard.tsx)):** Header terang `bg-white` + `/logo_NeuroCycle.webp`, ikon vektor `lucide-react` pada kartu KPI, serta penyeragaman label Bahasa Indonesia.

### 6. Standarisasi Ikon, Animasi & Modularisasi Bundling
- **Migrasi Emoji UI ke Ikon Vektor (`lucide-react`):** Penggantian emoji dekoratif OS pada JSX UI dan dropdown di `App.tsx`, `DailyMissions.tsx`, `ArticleComponents.tsx`, `PartnerDashboard.tsx`, `PartnerOnboarding.tsx`, `PartnerTransactionSubmit.tsx`, `QuizScreen.tsx`, `RewardManagement.tsx`, `LeaderboardView.tsx`, `AchievementModal.tsx`, `LeaderboardRewardSettings.tsx`, dan `ActiveAchievementsCard.tsx`.
- **Konsolidasi Motion:** Memigrasikan impor `framer-motion` ke `motion/react` (termasuk di [`DepositSuccessModal.tsx`](src/components/ui/DepositSuccessModal.tsx)).
- **Optimasi Bundle ([`vite.config.ts`](vite.config.ts), [`src/constants.ts`](src/constants.ts)):** Ekstraksi `WASTE_CATEGORIES` ke `src/constants.ts` dan konfigurasi `manualChunks` Rollup (`vendor-firebase`, `vendor-tfjs`, `vendor-onnx`, `vendor-charts`, `vendor-motion`, `vendor-icons`).
