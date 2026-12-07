import type { MiniGameSessionResult, MiniGameStats, MiniGameUpgrades, VolunteerOutfitId } from '../types';

/**
 * Frontend-First Adapter untuk Mini Game "Bersih Kali Nusantara".
 *
 * Saat ini menyimpan progres di `localStorage` per `uid` agar fitur dapat langsung
 * dimainkan & diuji tanpa mengubah `firestore.rules` atau `functions/` milik Lead Project.
 *
 * Lihat `docs/MINIGAME_DB_HANDOFF.md` untuk kontrak penyambungan ke Firestore & Cloud Functions.
 */

export const DAILY_MINIGAME_NP_CAP = 50;

const STORAGE_PREFIX = 'neurocycle_bersih_kali_v1_';

const getTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const DEFAULT_UPGRADES: MiniGameUpgrades = {
  bagLevel: 1,
  bootsLevel: 1,
  energyLevel: 1,
};

export const createDefaultMiniGameStats = (): MiniGameStats => ({
  bestScore: 0,
  highestStageCleared: 0,
  totalBagsDropped: 0,
  totalTrashCleaned: 0,
  preferredOutfit: 'green',
  stageStars: {},
  ecoCoins: 0,
  upgrades: { ...DEFAULT_UPGRADES },
  journalCounts: {},
  dailyDate: getTodayKey(),
  dailyPointsEarned: 0,
  updatedAt: new Date().toISOString(),
});

const persistStats = (uid: string, stats: MiniGameStats) => {
  if (!uid) return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
};

// TODO(DB-Lead): Ganti pembacaan lokal ini dengan `getDoc(doc(db, 'users', uid))` -> `data.miniGameStats`.
export async function getMiniGameStats(uid: string): Promise<MiniGameStats> {
  if (!uid) return createDefaultMiniGameStats();
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return createDefaultMiniGameStats();
    const parsed = JSON.parse(raw) as Partial<MiniGameStats>;
    const today = getTodayKey();
    const sameDay = parsed.dailyDate === today;
    return {
      ...createDefaultMiniGameStats(),
      ...parsed,
      stageStars: parsed.stageStars || {},
      ecoCoins: Number(parsed.ecoCoins || 0),
      upgrades: {
        ...DEFAULT_UPGRADES,
        ...(parsed.upgrades || {}),
      },
      journalCounts: parsed.journalCounts || {},
      dailyDate: today,
      dailyPointsEarned: sameDay ? Number(parsed.dailyPointsEarned || 0) : 0,
    };
  } catch {
    return createDefaultMiniGameStats();
  }
}

// TODO(DB-Lead): Sinkronkan preferensi warna rompi ke `users/{uid}.miniGameStats.preferredOutfit`.
export async function savePreferredOutfit(uid: string, outfit: VolunteerOutfitId): Promise<MiniGameStats> {
  const current = await getMiniGameStats(uid);
  const next: MiniGameStats = {
    ...current,
    preferredOutfit: outfit,
    updatedAt: new Date().toISOString(),
  };
  persistStats(uid, next);
  return next;
}

// TODO(DB-Lead): Sinkronkan pembelian upgrade Pos Alat ke `users/{uid}.miniGameStats`.
export async function purchaseMiniGameUpgrade(
  uid: string,
  upgradeKey: keyof MiniGameUpgrades,
  cost: number
): Promise<{ success: boolean; stats: MiniGameStats; message: string }> {
  const current = await getMiniGameStats(uid);
  const currLevel = current.upgrades[upgradeKey];
  if (currLevel >= 3) {
    return { success: false, stats: current, message: 'Level alat sudah maksimal!' };
  }
  if (current.ecoCoins < cost) {
    return { success: false, stats: current, message: 'Koin Aksi belum cukup. Selesaikan stage untuk mengumpulkan Koin!' };
  }
  const nextLevel = (currLevel + 1) as 1 | 2 | 3;
  const next: MiniGameStats = {
    ...current,
    ecoCoins: current.ecoCoins - cost,
    upgrades: {
      ...current.upgrades,
      [upgradeKey]: nextLevel,
    },
    updatedAt: new Date().toISOString(),
  };
  persistStats(uid, next);
  return { success: true, stats: next, message: `Upgrade berhasil ke Lv.${nextLevel}!` };
}

export interface RecordedSessionOutcome {
  stats: MiniGameStats;
  estimatedRewardPoints: number;
  coinsEarned: number;
  remainingDailyCap: number;
  isNewBestScore: boolean;
}

/**
 * Mencatat hasil penyelesaian 1 stage Mini Game.
 *
 * TODO(DB-Lead):
 * 1. Simpan `stats` ke `users/{uid}.miniGameStats` (diizinkan oleh `firestore.rules` baris 80-84).
 * 2. Untuk penambahan `users/{uid}.points` yang anti-cheat, panggil Cloud Function callable
 *    (mis. `claimMiniGameReward`) yang memvalidasi `dailyPointsEarned <= 50`.
 */
export async function recordMiniGameSession(
  uid: string,
  result: MiniGameSessionResult
): Promise<RecordedSessionOutcome> {
  const current = await getMiniGameStats(uid);
  const today = getTodayKey();
  const earnedToday = current.dailyDate === today ? Number(current.dailyPointsEarned || 0) : 0;

  const rawReward = result.stars === 3 ? 20 : result.stars === 2 ? 15 : 10;
  const remainingBefore = Math.max(0, DAILY_MINIGAME_NP_CAP - earnedToday);
  const grantedReward = Math.min(rawReward, remainingBefore);
  const coinsEarned = Math.max(80, Math.round(result.score * 0.45) + result.stars * 25);

  const prevStageStars = current.stageStars[result.stageNum] || 0;
  const isNewBestScore = result.score > current.bestScore;

  const mergedJournal: Record<string, number> = { ...current.journalCounts };
  if (result.collectedCounts) {
    Object.entries(result.collectedCounts).forEach(([k, v]) => {
      mergedJournal[k] = (mergedJournal[k] || 0) + v;
    });
  }

  const next: MiniGameStats = {
    bestScore: Math.max(current.bestScore, result.score),
    highestStageCleared: Math.max(current.highestStageCleared, result.stageNum),
    totalBagsDropped: current.totalBagsDropped + result.bagsDropped,
    totalTrashCleaned: current.totalTrashCleaned + result.trashCleaned,
    preferredOutfit: result.outfit,
    stageStars: {
      ...current.stageStars,
      [result.stageNum]: Math.max(prevStageStars, result.stars),
    },
    ecoCoins: current.ecoCoins + coinsEarned,
    upgrades: current.upgrades,
    journalCounts: mergedJournal,
    dailyDate: today,
    dailyPointsEarned: earnedToday + grantedReward,
    updatedAt: new Date().toISOString(),
  };

  persistStats(uid, next);

  return {
    stats: next,
    estimatedRewardPoints: grantedReward,
    coinsEarned,
    remainingDailyCap: Math.max(0, DAILY_MINIGAME_NP_CAP - (next.dailyPointsEarned || 0)),
    isNewBestScore,
  };
}
