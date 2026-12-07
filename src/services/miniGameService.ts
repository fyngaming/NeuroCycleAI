import { doc, getDoc, increment, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { MiniGameSessionResult, MiniGameStats, MiniGameUpgrades, VolunteerOutfitId } from '../types';

/**
 * Adapter Firestore + localStorage untuk Mini Game "Bersih Kali Nusantara".
 * Menyimpan statistik ke `users/{uid}.miniGameStats` dan menambah `users/{uid}.points`
 * secara atomik menggunakan `increment()` dengan batas maksimal 50 NP per hari.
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

const readLocalStats = (uid: string): MiniGameStats => {
  const today = getTodayKey();
  if (!uid) return createDefaultMiniGameStats();
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return createDefaultMiniGameStats();
    const parsed = JSON.parse(raw) as Partial<MiniGameStats>;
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
};

const persistLocalStats = (uid: string, stats: MiniGameStats) => {
  if (!uid) return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
};

const normalizeStats = (raw: Partial<MiniGameStats> | undefined): MiniGameStats => {
  const today = getTodayKey();
  const base = createDefaultMiniGameStats();
  if (!raw) return base;
  const sameDay = raw.dailyDate === today;
  return {
    ...base,
    ...raw,
    stageStars: raw.stageStars || {},
    ecoCoins: Number(raw.ecoCoins || 0),
    upgrades: {
      ...DEFAULT_UPGRADES,
      ...(raw.upgrades || {}),
    },
    journalCounts: raw.journalCounts || {},
    dailyDate: today,
    dailyPointsEarned: sameDay ? Number(raw.dailyPointsEarned || 0) : 0,
  };
};

export async function getMiniGameStats(uid: string): Promise<MiniGameStats> {
  const local = readLocalStats(uid);
  if (!uid || uid === 'guest') return local;

  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      const remoteRaw = snap.data()?.miniGameStats as Partial<MiniGameStats> | undefined;
      if (remoteRaw) {
        const remote = normalizeStats(remoteRaw);
        const mergedStars: Record<number, number> = { ...remote.stageStars };
        Object.entries(local.stageStars).forEach(([k, v]) => {
          const stageNum = Number(k);
          mergedStars[stageNum] = Math.max(mergedStars[stageNum] || 0, Number(v || 0));
        });
        const mergedJournal: Record<string, number> = { ...remote.journalCounts };
        Object.entries(local.journalCounts).forEach(([k, v]) => {
          mergedJournal[k] = Math.max(mergedJournal[k] || 0, Number(v || 0));
        });
        const merged: MiniGameStats = {
          bestScore: Math.max(remote.bestScore, local.bestScore),
          highestStageCleared: Math.max(remote.highestStageCleared, local.highestStageCleared),
          totalBagsDropped: Math.max(remote.totalBagsDropped, local.totalBagsDropped),
          totalTrashCleaned: Math.max(remote.totalTrashCleaned, local.totalTrashCleaned),
          preferredOutfit: remote.preferredOutfit || local.preferredOutfit,
          stageStars: mergedStars,
          ecoCoins: Math.max(remote.ecoCoins, local.ecoCoins),
          upgrades: {
            bagLevel: Math.max(remote.upgrades.bagLevel, local.upgrades.bagLevel) as 1 | 2 | 3,
            bootsLevel: Math.max(remote.upgrades.bootsLevel, local.upgrades.bootsLevel) as 1 | 2 | 3,
            energyLevel: Math.max(remote.upgrades.energyLevel, local.upgrades.energyLevel) as 1 | 2 | 3,
          },
          journalCounts: mergedJournal,
          dailyDate: getTodayKey(),
          dailyPointsEarned: Math.min(
            DAILY_MINIGAME_NP_CAP,
            Math.max(remote.dailyPointsEarned || 0, local.dailyPointsEarned || 0)
          ),
          updatedAt: remote.updatedAt || local.updatedAt,
        };
        persistLocalStats(uid, merged);
        return merged;
      }
    }
  } catch (err) {
    console.warn('Gagal membaca miniGameStats dari Firestore, memakai cache lokal:', err);
  }

  return local;
}

export async function savePreferredOutfit(uid: string, outfit: VolunteerOutfitId): Promise<MiniGameStats> {
  const current = await getMiniGameStats(uid);
  const next: MiniGameStats = {
    ...current,
    preferredOutfit: outfit,
    updatedAt: new Date().toISOString(),
  };
  persistLocalStats(uid, next);
  if (uid && uid !== 'guest') {
    setDoc(doc(db, 'users', uid), { miniGameStats: next }, { merge: true }).catch((err) => {
      console.warn('Gagal menyimpan preferredOutfit ke Firestore:', err);
    });
  }
  return next;
}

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
  persistLocalStats(uid, next);
  if (uid && uid !== 'guest') {
    try {
      await setDoc(doc(db, 'users', uid), { miniGameStats: next }, { merge: true });
    } catch (err) {
      console.warn('Gagal menyimpan upgrade miniGameStats ke Firestore:', err);
    }
  }
  return { success: true, stats: next, message: `Upgrade berhasil ke Lv.${nextLevel}!` };
}

export interface RecordedSessionOutcome {
  stats: MiniGameStats;
  estimatedRewardPoints: number;
  coinsEarned: number;
  remainingDailyCap: number;
  isNewBestScore: boolean;
}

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

  persistLocalStats(uid, next);

  if (uid && uid !== 'guest') {
    try {
      const payload: Record<string, any> = { miniGameStats: next };
      if (grantedReward > 0) {
        payload.points = increment(grantedReward);
      }
      await setDoc(doc(db, 'users', uid), payload, { merge: true });
    } catch (err) {
      console.warn('Gagal menyinkronkan reward miniGame ke Firestore:', err);
    }
  }

  return {
    stats: next,
    estimatedRewardPoints: grantedReward,
    coinsEarned,
    remainingDailyCap: Math.max(0, DAILY_MINIGAME_NP_CAP - (next.dailyPointsEarned || 0)),
    isNewBestScore,
  };
}
