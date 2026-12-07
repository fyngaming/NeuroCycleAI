import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  PlayCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { AcademyTrack, AcademyTrackLevel, Article, UserAcademyProgress } from '../../types';
import {
  getUserAcademyProgress,
  parseReadMinutes,
  subscribeAcademyTracks,
  syncAcademyProgressFromFirestore,
  toggleModuleBookmark,
} from '../../services/academyService';

interface AcademyHubProps {
  userId?: string;
  isDesktop?: boolean;
  missionBanner?: { title: string; current: number; target: number; minReadMinutes?: number } | null;
  onBack: () => void;
  onOpenModule: (module: Article, track: AcademyTrack, allTracks: AcademyTrack[]) => void;
}

type FilterOption = 'Semua' | AcademyTrackLevel | 'Tersimpan';

const ACCENT_STYLES: Record<
  AcademyTrack['accent'],
  { pill: string; bar: string; border: string; iconBg: string; badgeBg: string }
> = {
  emerald: {
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'from-emerald-500 to-teal-500',
    border: 'hover:border-emerald-300',
    iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    badgeBg: 'bg-emerald-50/90 text-emerald-800 border-emerald-200',
  },
  teal: {
    pill: 'bg-teal-50 text-teal-700 border-teal-200',
    bar: 'from-teal-500 to-cyan-500',
    border: 'hover:border-teal-300',
    iconBg: 'bg-teal-50 text-teal-600 border-teal-100',
    badgeBg: 'bg-teal-50/90 text-teal-800 border-teal-200',
  },
  amber: {
    pill: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'from-amber-500 to-orange-500',
    border: 'hover:border-amber-300',
    iconBg: 'bg-amber-50 text-amber-700 border-amber-100',
    badgeBg: 'bg-amber-50/90 text-amber-900 border-amber-200',
  },
  slate: {
    pill: 'bg-stone-100 text-stone-700 border-stone-200',
    bar: 'from-stone-500 to-stone-600',
    border: 'hover:border-stone-300',
    iconBg: 'bg-stone-100 text-stone-600 border-stone-200',
    badgeBg: 'bg-stone-100 text-stone-700 border-stone-200',
  },
};

export const AcademyHub: React.FC<AcademyHubProps> = ({
  userId = 'guest',
  isDesktop = false,
  missionBanner = null,
  onBack,
  onOpenModule,
}) => {
  const [tracks, setTracks] = useState<AcademyTrack[]>([]);
  const [progress, setProgress] = useState<UserAcademyProgress>(() => getUserAcademyProgress(userId));
  const [activeFilter, setActiveFilter] = useState<FilterOption>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setProgress(getUserAcademyProgress(userId));
    void syncAcademyProgressFromFirestore(userId, (merged) => setProgress(merged));
  }, [userId]);

  useEffect(() => {
    const unsub = subscribeAcademyTracks((loadedTracks) => {
      setTracks(loadedTracks);
    });
    return () => unsub();
  }, []);

  const completedSet = useMemo(() => new Set(progress.completedModuleIds), [progress.completedModuleIds]);
  const bookmarkSet = useMemo(() => new Set(progress.bookmarkedModuleIds), [progress.bookmarkedModuleIds]);

  const totalModules = useMemo(() => tracks.reduce((sum, t) => sum + t.modules.length, 0), [tracks]);
  const totalCompleted = useMemo(
    () => tracks.reduce((sum, t) => sum + t.modules.filter((m) => completedSet.has(m.id)).length, 0),
    [tracks, completedSet]
  );
  const totalBadgesEarned = useMemo(() => Object.keys(progress.earnedBadges).length, [progress.earnedBadges]);
  const totalAvailableBadges = useMemo(() => tracks.filter((t) => Boolean(t.badge)).length, [tracks]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks
      .map((track) => {
        const levelMatch =
          activeFilter === 'Semua' ||
          activeFilter === 'Tersimpan' ||
          track.level === activeFilter;
        if (!levelMatch) return null;

        const matchingModules = track.modules.filter((m) => {
          if (activeFilter === 'Tersimpan' && !bookmarkSet.has(m.id)) return false;
          if (!q) return true;
          return (
            m.title.toLowerCase().includes(q) ||
            m.excerpt.toLowerCase().includes(q) ||
            track.title.toLowerCase().includes(q) ||
            (m.category || '').toLowerCase().includes(q)
          );
        });

        if (matchingModules.length === 0) return null;
        return { ...track, modules: matchingModules };
      })
      .filter((t): t is AcademyTrack => t !== null);
  }, [tracks, activeFilter, searchQuery, bookmarkSet]);

  const handleToggleBookmark = (e: React.MouseEvent, moduleId: string) => {
    e.stopPropagation();
    const updated = toggleModuleBookmark(userId, moduleId);
    setProgress(updated);
  };

  const filters: FilterOption[] = ['Semua', 'Pemula', 'Menengah', 'Lanjutan', 'Tersimpan'];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className={isDesktop ? 'p-6 sm:p-8 pb-32 max-w-6xl mx-auto' : 'p-4 pb-36 max-w-md mx-auto'}
    >
      {/* Header */}
      <header className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-black text-stone-900 flex items-center gap-2">
            <span>Pusat Edukasi</span>
            <GraduationCap size={22} className="text-emerald-600 shrink-0" />
          </h2>
          <p className="text-xs text-stone-500 font-medium mt-0.5">
            Belajar pilah sampah, kompos, dan ekonomi sirkular lewat modul terstruktur
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali"
          className="w-10 h-10 rounded-2xl bg-white hover:bg-stone-100 text-stone-700 flex items-center justify-center shadow-xs border border-stone-200 transition-all cursor-pointer active:scale-95 shrink-0"
        >
          <ArrowLeft size={18} />
        </button>
      </header>

      {/* Mission Mode Banner */}
      {missionBanner && (
        <div className="mb-5 p-4 rounded-3xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <BookOpen size={18} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-emerald-900 truncate">
                Misi Aktif: {missionBanner.title}
              </p>
              <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                Progres {missionBanner.current}/{missionBanner.target} modul • Baca minimal{' '}
                <strong>{missionBanner.minReadMinutes || 2} menit</strong> per modul.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Compact Learning Progress Summary */}
      <div className="mb-5 p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-[#065f46] via-[#047857] to-[#0f766e] text-white shadow-md relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              Progres Belajar Anda
            </p>
            <h3 className="text-lg sm:text-xl font-display font-black mt-0.5">
              {totalCompleted} dari {totalModules} Modul Selesai
            </h3>
            <p className="text-xs text-emerald-100/90 mt-1">
              Selesaikan seluruh modul &amp; evaluasi di setiap kelas untuk membuka Lencana Akademi di Profil.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-xs text-center min-w-[92px]">
              <div className="flex items-center justify-center gap-1 text-amber-300 font-black text-base tabular-nums">
                <Award size={16} /> {totalBadgesEarned}/{totalAvailableBadges}
              </div>
              <div className="text-[10px] font-semibold text-emerald-100 mt-0.5">Lencana Profil</div>
            </div>
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-xs text-center min-w-[82px]">
              <div className="font-black text-base tabular-nums">
                {totalModules > 0 ? Math.round((totalCompleted / totalModules) * 100) : 0}%
              </div>
              <div className="text-[10px] font-semibold text-emerald-100 mt-0.5">Tuntas</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Level Filter Bar */}
      <div className="space-y-3 mb-6">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kelas atau judul modul (mis. kompos, plastik, B3)..."
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-stone-200/90 rounded-2xl text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {filters.map((f) => {
            const active = activeFilter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setActiveFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-300'
                }`}
              >
                {f === 'Tersimpan' && <Bookmark size={12} />}
                <span>{f}</span>
                {f === 'Tersimpan' && bookmarkSet.size > 0 && (
                  <span className={`text-[10px] px-1.5 rounded-full ${active ? 'bg-white/20' : 'bg-stone-100'}`}>
                    {bookmarkSet.size}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Track Cards */}
      {filteredTracks.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-3xl border border-dashed border-stone-200 p-6">
          <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <BookOpen size={24} />
          </div>
          <h4 className="font-bold text-sm text-stone-800">
            {activeFilter === 'Tersimpan' ? 'Belum ada modul tersimpan' : 'Tidak ada modul ditemukan'}
          </h4>
          <p className="text-xs text-stone-400 mt-1">
            {activeFilter === 'Tersimpan'
              ? 'Tekan ikon bookmark pada modul favorit Anda agar mudah dibaca kembali.'
              : 'Coba kata kunci atau filter level yang lain.'}
          </p>
        </div>
      ) : (
        <div className={isDesktop ? 'grid grid-cols-1 lg:grid-cols-2 gap-5' : 'space-y-4'}>
          {filteredTracks.map((track) => {
            const fullTrack = tracks.find((t) => t.id === track.id) || track;
            const accent = ACCENT_STYLES[track.accent] || ACCENT_STYLES.emerald;
            const doneInTrack = fullTrack.modules.filter((m) => completedSet.has(m.id)).length;
            const totalTrackMinutes = fullTrack.modules.reduce((s, m) => s + parseReadMinutes(m.readTime), 0);
            const pct = fullTrack.modules.length > 0 ? Math.round((doneInTrack / fullTrack.modules.length) * 100) : 0;
            const isGraduated = Boolean(track.badge && progress.earnedBadges[track.id]);

            // Next recommended module (first uncompleted, or first module)
            const nextModule =
              fullTrack.modules.find((m) => !completedSet.has(m.id)) || fullTrack.modules[0];

            return (
              <div
                key={track.id}
                className={`bg-white rounded-3xl border border-stone-200/80 ${accent.border} shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden`}
              >
                <div className="p-5 space-y-4">
                  {/* Track Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${accent.pill}`}>
                          {track.level}
                        </span>
                        <span className="text-[11px] font-semibold text-stone-400">
                          {fullTrack.modules.length} Modul • ±{totalTrackMinutes} mnt
                        </span>
                        {isGraduated && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <Sparkles size={10} /> Lulus Kelas
                          </span>
                        )}
                      </div>
                      <h3 className="font-display font-black text-base sm:text-lg text-stone-900 leading-snug">
                        {track.title}
                      </h3>
                      <p className="text-xs text-stone-500 leading-relaxed">
                        {track.description}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-stone-500">
                        Progres Kelas ({doneInTrack}/{fullTrack.modules.length} selesai)
                      </span>
                      <span className="text-emerald-700 tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${accent.bar} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Open Module List (Terbuka Bebas) */}
                  <div className="space-y-1.5 pt-1">
                    {track.modules.map((mod, idx) => {
                      const isDone = completedSet.has(mod.id);
                      const isBookmarked = bookmarkSet.has(mod.id);
                      const isPdf = mod.contentType === 'pdf';
                      return (
                        <div
                          key={mod.id}
                          onClick={() => onOpenModule(mod, fullTrack, tracks)}
                          className="group flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-stone-50/80 hover:bg-emerald-50/70 border border-stone-100 hover:border-emerald-200 transition-all cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                                isDone
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white text-stone-500 border border-stone-200 group-hover:border-emerald-300 group-hover:text-emerald-700'
                              }`}
                            >
                              {isDone ? <CheckCircle2 size={14} /> : mod.moduleOrder || idx + 1}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-stone-800 group-hover:text-emerald-800 truncate">
                                  {mod.title}
                                </span>
                                {isPdf && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-black shrink-0">
                                    PDF
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[10px] text-stone-400 font-medium mt-0.5 flex-wrap">
                                <span className="inline-flex items-center gap-0.5">
                                  <Clock size={10} /> {mod.readTime}
                                </span>
                                {mod.heroPhoto && (
                                  <span className="inline-flex items-center gap-0.5 text-emerald-700">
                                    • <ImageIcon size={10} /> Foto
                                  </span>
                                )}
                                {mod.video && (
                                  <span className="inline-flex items-center gap-0.5 text-rose-600 font-semibold">
                                    • <PlayCircle size={10} /> Video
                                  </span>
                                )}
                                {mod.quiz && mod.quiz.length > 0 && (
                                  <span>• {mod.quiz.length} soal</span>
                                )}
                                {isPdf && (
                                  <span className="inline-flex items-center gap-0.5">
                                    • <FileText size={10} /> Dokumen
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => handleToggleBookmark(e, mod.id)}
                              aria-label={isBookmarked ? 'Hapus dari tersimpan' : 'Simpan modul'}
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                isBookmarked
                                  ? 'text-amber-500 bg-amber-50'
                                  : 'text-stone-300 hover:text-amber-500 hover:bg-white'
                              }`}
                            >
                              <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
                            </button>
                            <ChevronRight
                              size={15}
                              className="text-stone-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Track Footer: Badge Preview + Primary CTA */}
                <div className="px-5 py-3.5 bg-stone-50/80 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2.5">
                  {track.badge ? (
                    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold ${accent.badgeBg}`}>
                      <Award size={13} className="shrink-0" />
                      <span>Badge: {track.badge.title}</span>
                    </div>
                  ) : (
                    <span className="text-[11px] font-medium text-stone-500">Materi tambahan pengelola</span>
                  )}

                  {nextModule && (
                    <button
                      type="button"
                      onClick={() => onOpenModule(nextModule, fullTrack, tracks)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer"
                    >
                      <span>{doneInTrack === 0 ? 'Mulai Belajar' : pct === 100 ? 'Ulas Kelas' : 'Lanjutkan'}</span>
                      <ChevronRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

export default AcademyHub;
