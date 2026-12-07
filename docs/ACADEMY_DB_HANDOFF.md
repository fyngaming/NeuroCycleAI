# Handoff Integrasi Database — NeuroCycle Academy (Pusat Edukasi)

Dokumen ini disiapkan untuk **Lead Project** agar integrasi Firestore untuk fitur **Pusat Edukasi (Modul Pembelajaran ala Dicoding)** dapat disambungkan secara bertahap tanpa mengubah komponen UI React.

> **Status saat ini:** Seluruh UI (`AcademyHub`, `ModuleClassroom`, `AcademyBadgesCard`, dan CMS `AdminDashboard`) sudah berjalan penuh secara **Frontend-First** lewat adapter `src/services/academyService.ts` dengan *read-only* merge ke koleksi `articles` eksisting dan **0 perubahan pada `firestore.rules` maupun `functions/`**.

---

## 1. Field Opsional Tambahan pada Koleksi `articles`

Artikel PDF/teks lama di koleksi `articles` tetap 100% kompatibel. Field opsional baru yang dikirim dari Admin CMS:

```ts
{
  // Field eksisting
  title: string,
  excerpt: string,
  content: string,
  contentType: 'text' | 'pdf',
  pdfUrl?: string,
  author: string,
  readTime: string,
  icon: string,
  color: string,
  isPublished: boolean,
  createdAt: string,

  // Field opsional baru untuk pengelompokan Modul ala Dicoding & Multimedia
  trackId?: 'track-dasar-pilah' | 'track-organik-zerowaste' | 'track-b3-sirkular' | 'track-komunitas-pdf',
  trackLevel?: 'Pemula' | 'Menengah' | 'Lanjutan',
  moduleOrder?: number,
  tips?: string,
  video?: {
    title: string,
    channel: string,
    youtubeId: string,
    duration: string,
  },
}
```

---

## 2. Usulan Koleksi Progres Belajar & Badge Akademi

Saat ini progres belajar dan badge kelulusan kelas disimpan per pengguna di `localStorage` (`neurocycle_academy_v1_<uid>`). Untuk sinkronisasi lintas perangkat di Firestore, disarankan struktur berikut:

- **Path:** `users/{uid}/academy_progress/summary`
- **Struktur Dokumen:**
```ts
{
  completedModuleIds: string[],
  passedQuizModuleIds: string[],
  bookmarkedModuleIds: string[],
  earnedBadges: {
    [trackId: string]: string // ISO timestamp kelulusan kelas
  },
  lastModuleId?: string,
  updatedAt: string
}
```

---

## 3. Daftar Fungsi Adapter yang Tinggal Disambungkan

Semua akses data terisolasi di `src/services/academyService.ts` dengan penanda `// TODO(DB-Lead)`:
1. `getUserAcademyProgress(uid)` → baca dari `users/{uid}/academy_progress/summary`.
2. `saveUserAcademyProgress(uid, progress)` → `setDoc(..., { merge: true })`.
3. `subscribeAcademyTracks(cb)` → sudah membaca `getPublishedArticles` dari Firestore `articles` (*read-only*).

---

## 4. Usulan Aturan `firestore.rules` (Untuk Lead Project)

```firestore
match /users/{userId}/academy_progress/{docId} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

---

## 5. Checklist Singkat untuk Lead Project

- [ ] Tambahkan rule `users/{userId}/academy_progress/{docId}` di `firestore.rules` dan deploy rules.
- [ ] Sambungkan `getUserAcademyProgress` & `saveUserAcademyProgress` di `src/services/academyService.ts` ke Firestore (`doc(db, 'users', uid, 'academy_progress', 'summary')`).
- [ ] Verifikasi artikel/modul baru dari tab **Admin → Modul Edukasi** (Teks, PDF, maupun URL YouTube) tersimpan di koleksi `articles` dan langsung muncul di **Pusat Edukasi**.
