# DB Integration Handoff — Mini Game *Bersih Kali Nusantara*

Dokumen ini disiapkan agar **Lead Project** dapat menyambungkan fitur Mini Game *Bersih Kali Nusantara* ke **Cloud Firestore** & **Cloud Functions** tanpa perlu mengubah komponen UI React (`src/components/games/BersihKaliPixelGame.tsx`).

---

## 1. File Adapter yang Perlu Disambungkan

Seluruh akses data Mini Game terisolasi di satu file:
- **`src/services/miniGameService.ts`**
  1. `getMiniGameStats(uid: string): Promise<MiniGameStats>`
  2. `savePreferredOutfit(uid: string, outfit: VolunteerOutfitId): Promise<MiniGameStats>`
  3. `purchaseMiniGameUpgrade(uid: string, upgradeKey, cost)`
  4. `recordMiniGameSession(uid: string, result: MiniGameSessionResult): Promise<RecordedSessionOutcome>`

Saat ini ketiga fungsi tersebut berjalan menggunakan `localStorage` (`neurocycle_bersih_kali_v1_<uid>`) sehingga game sudah 100% bisa dimainkan dan diuji tanpa menyentuh `firestore.rules` atau `functions/`.

---

## 2. Skema Data Usulan di Firestore

Field tambahan pada dokumen user yang sudah ada (`users/{uid}`):

```ts
// users/{uid}.miniGameStats
interface MiniGameStats {
  bestScore: number;
  highestStageCleared: number;          // 0..3
  totalBagsDropped: number;
  totalTrashCleaned: number;
  preferredOutfit: 'green' | 'blue' | 'orange' | 'yellow';
  stageStars: Record<number, number>;   // { 1: 3, 2: 2, 3: 3 }
  dailyDate?: string;                   // "YYYY-MM-DD" (WIB/UTC)
  dailyPointsEarned?: number;           // Maks. 50 NP / hari
  updatedAt?: string;                   // ISO timestamp
}
```

---

## 3. Catatan Keamanan (`firestore.rules` & Cloud Functions)

1. **Penyimpanan Statistik & Preferensi (`users/{uid}.miniGameStats`):**
   - Pada `firestore.rules` saat ini (baris 80–84), pemilik akun (`isOwner(userId)`) **sudah diizinkan** memperbarui field non-sensitif pada `users/{uid}` (di luar `role`, `points`, `level`, `isBanned`, `scanHistory`, `depositHistory`, `claimHistory`, `notifications`).
   - Artinya `miniGameStats` dapat langsung disimpan via `updateDoc(doc(db, 'users', uid), { miniGameStats: next })`.
2. **Pemberian Poin Reward Anti-Cheat (`users/{uid}.points`):**
   - Karena `firestore.rules` memblokir client mengubah `points` secara langsung (bagus untuk keamanan!), disarankan menambahkan **1 Cloud Function (`claimMiniGameReward`)** di `functions/index.js` yang:
     - Memverifikasi `context.auth.uid` (login Google),
     - Mengecek `dailyDate` & `dailyPointsEarned < 50`,
     - Menambahkan `points` secara atomik (`FieldValue.increment(grantedReward)`) di server.
