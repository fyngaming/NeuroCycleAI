import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  AcademyBadge,
  AcademyTrack,
  AcademyTrackLevel,
  Article,
  UserAcademyProgress,
} from '../types';
import { getPublishedArticles } from './missionService';
import { INTENSIVE_ACADEMY_MODULES } from '../data/academyCurriculum';

const STORAGE_PREFIX = 'neurocycle_academy_v1_';

export const ACADEMY_TRACK_META: Record<
  string,
  {
    id: string;
    title: string;
    subtitle: string;
    description: string;
    level: AcademyTrackLevel;
    accent: 'emerald' | 'teal' | 'amber' | 'slate';
    badge?: AcademyBadge;
  }
> = {
  'track-dasar-pilah': {
    id: 'track-dasar-pilah',
    title: 'Dasar Pilah Sampah & Kode Plastik',
    subtitle: 'Langkah awal memilah dari rumah hingga siap setor ke Bank Sampah',
    description:
      'Pelajari cara membedakan 3 kelompok sampah rumah tangga, membaca kode plastik 1–7, serta memahami bahaya mikroplastik bagi perairan.',
    level: 'Pemula',
    accent: 'emerald',
    badge: {
      id: 'badge-dasar-pilah',
      trackId: 'track-dasar-pilah',
      title: 'Pejuang Pilah Dasar',
      subtitle: 'Lulus Kelas Dasar Pilah Sampah & Kode Plastik',
      level: 'Pemula',
      accent: 'emerald',
    },
  },
  'track-organik-zerowaste': {
    id: 'track-organik-zerowaste',
    title: 'Pengolahan Organik & Gaya Hidup Zero-Waste',
    subtitle: 'Kurangi limbah dapur dengan kompos, Eco-Enzyme, dan prinsip 5R',
    description:
      'Ubah sisa organik dapur menjadi pupuk kompos serta cairan Eco-Enzyme, lalu terapkan gaya hidup 5R dan upcycling kreatif di rumah.',
    level: 'Menengah',
    accent: 'teal',
    badge: {
      id: 'badge-organik-zerowaste',
      trackId: 'track-organik-zerowaste',
      title: 'Praktisi Zero-Waste',
      subtitle: 'Lulus Kelas Pengolahan Organik & Zero-Waste',
      level: 'Menengah',
      accent: 'teal',
    },
  },
  'track-b3-sirkular': {
    id: 'track-b3-sirkular',
    title: 'Penanganan Limbah B3 & Ekonomi Sirkular',
    subtitle: 'Kelola limbah berbahaya secara aman dan gerakkan ekonomi warga',
    description:
      'Kenali bahaya limbah B3 rumah tangga & e-waste, maksimalkan daur ulang kertas/kardus, dan pahami ekosistem ekonomi sirkular bersama Bank Sampah & UMKM.',
    level: 'Lanjutan',
    accent: 'amber',
    badge: {
      id: 'badge-b3-sirkular',
      trackId: 'track-b3-sirkular',
      title: 'Duta Ekonomi Sirkular',
      subtitle: 'Lulus Kelas Penanganan Limbah B3 & Ekonomi Sirkular',
      level: 'Lanjutan',
      accent: 'amber',
    },
  },
  'track-komunitas-pdf': {
    id: 'track-komunitas-pdf',
    title: 'Materi Tambahan & Dokumen PDF',
    subtitle: 'Panduan tambahan dan dokumen edukasi dari pengelola NeuroCycle',
    description:
      'Kumpulan artikel tambahan, buletin, serta dokumen PDF edukasi lingkungan yang diterbitkan langsung oleh tim pengelola.',
    level: 'Pemula',
    accent: 'slate',
  },
};

export const ACADEMY_TRACK_ORDER = [
  'track-dasar-pilah',
  'track-organik-zerowaste',
  'track-b3-sirkular',
  'track-komunitas-pdf',
];

export const SEED_ACADEMY_MODULES: Article[] = INTENSIVE_ACADEMY_MODULES;

const defaultProgress = (): UserAcademyProgress => ({
  completedModuleIds: [],
  passedQuizModuleIds: [],
  bookmarkedModuleIds: [],
  earnedBadges: {},
  updatedAt: new Date().toISOString(),
});

const getStorageKey = (uid: string) => `${STORAGE_PREFIX}${uid || 'guest'}`;

// TODO(DB-Lead): Ganti pembacaan localStorage dengan Firestore doc `users/{uid}/academy_progress/summary`.
export const getUserAcademyProgress = (uid: string): UserAcademyProgress => {
  try {
    const raw = localStorage.getItem(getStorageKey(uid));
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw);
    return {
      completedModuleIds: Array.isArray(parsed.completedModuleIds) ? parsed.completedModuleIds : [],
      passedQuizModuleIds: Array.isArray(parsed.passedQuizModuleIds) ? parsed.passedQuizModuleIds : [],
      bookmarkedModuleIds: Array.isArray(parsed.bookmarkedModuleIds) ? parsed.bookmarkedModuleIds : [],
      earnedBadges: parsed.earnedBadges && typeof parsed.earnedBadges === 'object' ? parsed.earnedBadges : {},
      lastModuleId: typeof parsed.lastModuleId === 'string' ? parsed.lastModuleId : undefined,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return defaultProgress();
  }
};

const saveUserAcademyProgress = (uid: string, progress: UserAcademyProgress): UserAcademyProgress => {
  const next: UserAcademyProgress = { ...progress, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(getStorageKey(uid), JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  if (uid && uid !== 'guest') {
    setDoc(doc(db, 'users', uid, 'academy_progress', 'summary'), next, { merge: true }).catch((err) => {
      console.warn('Gagal menyinkronkan progres academy ke Firestore:', err);
    });
  }
  return next;
};

export const syncAcademyProgressFromFirestore = async (
  uid?: string,
  onUpdate?: (progress: UserAcademyProgress) => void
): Promise<UserAcademyProgress> => {
  const local = getUserAcademyProgress(uid || 'guest');
  if (!uid || uid === 'guest') return local;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'academy_progress', 'summary'));
    if (!snap.exists()) {
      if (local.completedModuleIds.length > 0 || local.bookmarkedModuleIds.length > 0) {
        await setDoc(doc(db, 'users', uid, 'academy_progress', 'summary'), local, { merge: true });
      }
      return local;
    }
    const remote = snap.data() as Partial<UserAcademyProgress>;
    const merged: UserAcademyProgress = {
      completedModuleIds: Array.from(new Set([...(local.completedModuleIds || []), ...(remote.completedModuleIds || [])])),
      passedQuizModuleIds: Array.from(new Set([...(local.passedQuizModuleIds || []), ...(remote.passedQuizModuleIds || [])])),
      bookmarkedModuleIds: Array.from(new Set([...(local.bookmarkedModuleIds || []), ...(remote.bookmarkedModuleIds || [])])),
      earnedBadges: { ...(remote.earnedBadges || {}), ...(local.earnedBadges || {}) },
      lastModuleId: local.lastModuleId || remote.lastModuleId,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(getStorageKey(uid), JSON.stringify(merged));
    } catch {
      // ignore storage quota errors
    }
    if (onUpdate) onUpdate(merged);
    return merged;
  } catch (err) {
    console.warn('Gagal mengambil progres academy dari Firestore:', err);
    return local;
  }
};

export const buildAcademyTracks = (firestoreArticles: Article[] = []): AcademyTrack[] => {
  const publishedRemote = firestoreArticles.filter((a) => a && a.isPublished !== false);
  const remoteIds = new Set(publishedRemote.map((a) => a.id));

  const mergedModules: Article[] = [
    ...SEED_ACADEMY_MODULES.filter((m) => !remoteIds.has(m.id)),
    ...publishedRemote.map((a) => ({
      ...a,
      trackId: a.trackId && ACADEMY_TRACK_META[a.trackId] ? a.trackId : 'track-komunitas-pdf',
      trackLevel: a.trackLevel || 'Pemula',
      moduleOrder: typeof a.moduleOrder === 'number' ? a.moduleOrder : 99,
    })),
  ];

  const grouped = new Map<string, Article[]>();
  for (const mod of mergedModules) {
    const tid = mod.trackId || 'track-komunitas-pdf';
    if (!grouped.has(tid)) grouped.set(tid, []);
    grouped.get(tid)!.push(mod);
  }

  const tracks: AcademyTrack[] = [];
  for (const tid of ACADEMY_TRACK_ORDER) {
    const mods = grouped.get(tid);
    if (!mods || mods.length === 0) continue;
    const meta = ACADEMY_TRACK_META[tid];
    mods.sort((a, b) => (a.moduleOrder ?? 99) - (b.moduleOrder ?? 99));
    tracks.push({
      id: meta.id,
      title: meta.title,
      subtitle: meta.subtitle,
      description: meta.description,
      level: meta.level,
      accent: meta.accent,
      badge: meta.badge,
      modules: mods,
    });
  }

  return tracks;
};

export const parseReadMinutes = (readTime?: string): number => {
  const match = String(readTime || '').match(/\d+/);
  return match ? Number(match[0]) : 5;
};

// TODO(DB-Lead): Setelah koleksi `articles` memiliki field trackId/moduleOrder secara resmi,
// adapter ini langsung meneruskan data tanpa mengubah komponen UI.
export const subscribeAcademyTracks = (
  callback: (tracks: AcademyTrack[], allModules: Article[]) => void
): (() => void) => {
  const seedTracks = buildAcademyTracks([]);
  callback(seedTracks, seedTracks.flatMap((t) => t.modules));

  try {
    const unsub = getPublishedArticles((remoteArticles) => {
      const tracks = buildAcademyTracks(remoteArticles);
      callback(tracks, tracks.flatMap((t) => t.modules));
    });
    return unsub;
  } catch {
    return () => {};
  }
};

export const markModuleCompleted = (
  uid: string,
  moduleId: string,
  tracks: AcademyTrack[],
  passedQuiz = false
): { progress: UserAcademyProgress; newlyEarnedBadge: AcademyBadge | null } => {
  const prev = getUserAcademyProgress(uid);
  const completedSet = new Set(prev.completedModuleIds);
  completedSet.add(moduleId);

  const quizSet = new Set(prev.passedQuizModuleIds);
  if (passedQuiz) quizSet.add(moduleId);

  const earnedBadges: Record<string, string> = { ...prev.earnedBadges };
  let newlyEarnedBadge: AcademyBadge | null = null;

  for (const track of tracks) {
    if (!track.badge) continue;
    const allDone = track.modules.length > 0 && track.modules.every((m) => completedSet.has(m.id));
    if (allDone && !earnedBadges[track.id]) {
      const now = new Date().toISOString();
      earnedBadges[track.id] = now;
      newlyEarnedBadge = { ...track.badge, earnedAt: now };
    }
  }

  const next = saveUserAcademyProgress(uid, {
    ...prev,
    completedModuleIds: Array.from(completedSet),
    passedQuizModuleIds: Array.from(quizSet),
    earnedBadges,
    lastModuleId: moduleId,
  });

  return { progress: next, newlyEarnedBadge };
};

export const toggleModuleBookmark = (uid: string, moduleId: string): UserAcademyProgress => {
  const prev = getUserAcademyProgress(uid);
  const exists = prev.bookmarkedModuleIds.includes(moduleId);
  const nextIds = exists
    ? prev.bookmarkedModuleIds.filter((id) => id !== moduleId)
    : [...prev.bookmarkedModuleIds, moduleId];
  return saveUserAcademyProgress(uid, { ...prev, bookmarkedModuleIds: nextIds });
};

export const getAcademyBadgeSummaries = (
  uid: string
): { badge: AcademyBadge; earned: boolean; earnedAt?: string; completedCount: number; totalCount: number }[] => {
  const progress = getUserAcademyProgress(uid);
  const tracks = buildAcademyTracks([]);
  const completedSet = new Set(progress.completedModuleIds);

  return tracks
    .filter((t) => Boolean(t.badge))
    .map((t) => {
      const completedCount = t.modules.filter((m) => completedSet.has(m.id)).length;
      const earnedAt = progress.earnedBadges[t.id];
      return {
        badge: { ...t.badge!, earnedAt },
        earned: Boolean(earnedAt),
        earnedAt,
        completedCount,
        totalCount: t.modules.length,
      };
    });
};
