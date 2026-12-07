import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileText,
  HelpCircle,
  Lightbulb,
  List,
  Play,
  PlayCircle,
  Share2,
  Sparkles,
  Target,
  ThumbsDown,
  ThumbsUp,
  User,
} from 'lucide-react';
import type { AcademyBadge, AcademyTrack, Article, UserAcademyProgress } from '../../types';
import {
  getUserAcademyProgress,
  markModuleCompleted,
  syncAcademyProgressFromFirestore,
  toggleModuleBookmark,
} from '../../services/academyService';

interface ModuleClassroomProps {
  userId?: string;
  isDesktop?: boolean;
  initialModule: Article;
  track: AcademyTrack;
  allTracks: AcademyTrack[];
  onBack: () => void;
  onSelectModule: (module: Article) => void;
  missionFooter?: React.ReactNode;
  missionBadge?: boolean;
}

const renderInlineFormatted = (text: string) => {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-stone-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

export const ModuleClassroom: React.FC<ModuleClassroomProps> = ({
  userId = 'guest',
  isDesktop = true,
  initialModule,
  track,
  allTracks,
  onBack,
  onSelectModule,
  missionFooter,
  missionBadge = false,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [currentModule, setCurrentModule] = useState<Article>(initialModule);
  const [progress, setProgress] = useState<UserAcademyProgress>(() => getUserAcademyProgress(userId));
  const [scrollPct, setScrollPct] = useState(0);
  const [mobileSyllabusOpen, setMobileSyllabusOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  // Multimedia & interactive states
  const [playVideo, setPlayVideo] = useState(false);
  const [checkedActions, setCheckedActions] = useState<Record<number, boolean>>({});

  // Evaluation quiz state (80% passing threshold)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [unlockedBadge, setUnlockedBadge] = useState<AcademyBadge | null>(null);

  useEffect(() => {
    setCurrentModule(initialModule);
    setPlayVideo(false);
    setCheckedActions({});
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setUnlockedBadge(null);
    setScrollPct(0);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [initialModule.id]);

  useEffect(() => {
    setProgress(getUserAcademyProgress(userId));
    void syncAcademyProgressFromFirestore(userId, (merged) => setProgress(merged));
  }, [userId]);

  const completedSet = useMemo(() => new Set(progress.completedModuleIds), [progress.completedModuleIds]);
  const isCompleted = completedSet.has(currentModule.id);
  const isBookmarked = progress.bookmarkedModuleIds.includes(currentModule.id);

  const currentIdx = track.modules.findIndex((m) => m.id === currentModule.id);
  const prevModule = currentIdx > 0 ? track.modules[currentIdx - 1] : null;
  const nextModule = currentIdx >= 0 && currentIdx < track.modules.length - 1 ? track.modules[currentIdx + 1] : null;

  const trackDoneCount = track.modules.filter((m) => completedSet.has(m.id)).length;
  const trackPct = track.modules.length > 0 ? Math.round((trackDoneCount / track.modules.length) * 100) : 0;

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setScrollPct(100);
      return;
    }
    setScrollPct(Math.min(100, Math.round((el.scrollTop / maxScroll) * 100)));
  };

  const handleSwitchModule = (mod: Article) => {
    setCurrentModule(mod);
    onSelectModule(mod);
    setMobileSyllabusOpen(false);
  };

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleBookmark = () => {
    setProgress(toggleModuleBookmark(userId, currentModule.id));
  };

  const handleShare = async () => {
    const shareText = `${currentModule.title} — ${currentModule.excerpt} (Pusat Edukasi NeuroCycle)`;
    try {
      if (navigator.share) {
        await navigator.share({ title: currentModule.title, text: shareText });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2000);
      }
    } catch {
      // user cancelled native share
    }
  };

  const quizList = currentModule.quiz || [];
  const allQuestionsAnswered =
    quizList.length > 0 && quizList.every((q) => typeof selectedAnswers[q.id] === 'number');
  const correctCount = quizList.filter((q) => selectedAnswers[q.id] === q.correctIndex).length;
  const scorePct = quizList.length > 0 ? Math.round((correctCount / quizList.length) * 100) : 0;
  const passedEvaluation = quizList.length > 0 && scorePct >= 80;

  const handleSubmitQuiz = () => {
    if (!allQuestionsAnswered) return;
    setQuizSubmitted(true);
    if (passedEvaluation) {
      const res = markModuleCompleted(userId, currentModule.id, allTracks, true);
      setProgress(res.progress);
      if (res.newlyEarnedBadge) {
        setUnlockedBadge(res.newlyEarnedBadge);
      }
    }
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
  };

  const handleMarkDoneNoQuiz = () => {
    const res = markModuleCompleted(userId, currentModule.id, allTracks, false);
    setProgress(res.progress);
    if (res.newlyEarnedBadge) {
      setUnlockedBadge(res.newlyEarnedBadge);
    }
  };

  // Fallback parser for simple admin text articles without `sections`
  const fallbackBlocks = useMemo(() => {
    const raw = (currentModule.content || '').trim();
    if (!raw) return [];
    return raw.split(/\n\n+/).map((block) => block.trim()).filter(Boolean);
  }, [currentModule.content]);

  const sections = currentModule.sections || [];

  return (
    <motion.div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -16 }}
      className={
        isDesktop
          ? 'w-full h-screen bg-[#fafaf8] overflow-y-auto'
          : 'fixed inset-0 bg-[#fafaf8] z-70 overflow-y-auto'
      }
    >
      <div className={isDesktop ? 'w-full min-h-full' : 'w-full max-w-md mx-auto min-h-full bg-[#fafaf8] shadow-2xl border-x border-stone-200/70'}>
      {/* Top Sticky Classroom Bar */}
      <div className="bg-white/95 backdrop-blur-md sticky top-0 z-20 border-b border-stone-200/80">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="p-2 sm:p-2.5 bg-stone-100 hover:bg-stone-200 rounded-xl text-stone-700 transition-colors cursor-pointer shrink-0"
              aria-label="Kembali ke katalog kelas"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 truncate">
                {track.title}
              </p>
              <h2 className="text-xs sm:text-sm font-display font-black text-stone-900 truncate">
                {currentModule.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {missionBadge && (
              <span className="px-2.5 py-1 rounded-xl bg-purple-100 text-purple-700 text-[10px] font-black uppercase tracking-wider">
                Misi Aktif
              </span>
            )}
            <button
              type="button"
              onClick={handleToggleBookmark}
              className={`p-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isBookmarked
                  ? 'bg-amber-50 border-amber-200 text-amber-600'
                  : 'bg-white border-stone-200 text-stone-500 hover:text-amber-600'
              }`}
              title={isBookmarked ? 'Hapus dari tersimpan' : 'Simpan modul'}
            >
              <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="px-2.5 py-2 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-stone-600 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Bagikan ringkasan modul"
            >
              <Share2 size={14} />
              <span className="hidden sm:inline">{shareCopied ? 'Tersalin!' : 'Bagikan'}</span>
            </button>
          </div>
        </div>

        {/* Reading Scroll Progress Bar */}
        <div className="h-1 bg-stone-100 w-full">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-150"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      </div>

      {/* Mobile Collapsible Syllabus Drawer */}
      <div className={isDesktop ? 'lg:hidden max-w-4xl mx-auto px-3 pt-3' : 'px-3 pt-3'}>
        <button
          type="button"
          onClick={() => setMobileSyllabusOpen((o) => !o)}
          className="w-full px-4 py-3 rounded-2xl bg-white border border-stone-200 shadow-xs flex items-center justify-between text-xs font-bold text-stone-800 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <List size={15} className="text-emerald-600" />
            <span>
              Daftar Modul ({trackDoneCount}/{track.modules.length} selesai)
            </span>
          </span>
          {mobileSyllabusOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {mobileSyllabusOpen && (
          <div className="mt-2 p-2.5 rounded-2xl bg-white border border-stone-200 shadow-sm space-y-1.5">
            {track.modules.map((mod, idx) => {
              const active = mod.id === currentModule.id;
              const done = completedSet.has(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => handleSwitchModule(mod)}
                  className={`w-full text-left p-2.5 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : 'bg-stone-50/70 border-stone-100 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0 ${
                      done
                        ? 'bg-emerald-600 text-white'
                        : active
                        ? 'bg-emerald-200 text-emerald-900'
                        : 'bg-white border border-stone-200 text-stone-500'
                    }`}
                  >
                    {done ? <CheckCircle2 size={13} /> : mod.moduleOrder || idx + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">{mod.title}</div>
                    <div className="text-[10px] text-stone-400">{mod.readTime}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main 2-Column Dicoding Classroom Body */}
      <div
        className={
          isDesktop
            ? 'max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-7 pb-32 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
            : 'px-3 py-4 pb-28 space-y-4'
        }
      >
        {/* Left Sidebar Syllabus (Desktop) */}
        <aside className={isDesktop ? 'hidden lg:block lg:col-span-4 sticky top-22' : 'hidden'}>
          <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-stone-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {track.level}
                </span>
                <span className="text-xs font-black text-emerald-700 tabular-nums">{trackPct}%</span>
              </div>
              <h3 className="font-display font-black text-base text-stone-900 leading-snug">
                {track.title}
              </h3>
              <div className="h-2 bg-stone-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
                  style={{ width: `${trackPct}%` }}
                />
              </div>
              <p className="text-[11px] text-stone-500 font-medium">
                {trackDoneCount} dari {track.modules.length} modul tuntas • Bebas pilih modul
              </p>
            </div>

            <div className="p-3 space-y-1.5 max-h-[58vh] overflow-y-auto">
              {track.modules.map((mod, idx) => {
                const active = mod.id === currentModule.id;
                const done = completedSet.has(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleSwitchModule(mod)}
                    className={`w-full text-left p-3 rounded-2xl border flex items-start gap-3 transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-50/90 border-emerald-300 shadow-2xs'
                        : 'bg-white border-transparent hover:bg-stone-50 hover:border-stone-200'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 mt-0.5 ${
                        done
                          ? 'bg-emerald-600 text-white'
                          : active
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {done ? <CheckCircle2 size={14} /> : mod.moduleOrder || idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-xs font-bold leading-snug ${active ? 'text-emerald-900' : 'text-stone-800'}`}>
                        {mod.title}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-stone-400 font-medium mt-1">
                        <span className="inline-flex items-center gap-0.5">
                          <Clock size={10} /> {mod.readTime}
                        </span>
                        {mod.video && <span className="text-rose-600 font-bold">Video</span>}
                        {mod.contentType === 'pdf' && <span className="text-rose-600 font-bold">PDF</span>}
                        {done && <span className="text-emerald-600 font-bold">Selesai</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {track.badge && (
              <div className="px-4 py-3 bg-stone-50 border-t border-stone-100 flex items-center gap-2.5 text-xs">
                <Award
                  size={16}
                  className={progress.earnedBadges[track.id] ? 'text-amber-500 shrink-0' : 'text-stone-400 shrink-0'}
                />
                <span className="font-bold text-stone-700 truncate">
                  {progress.earnedBadges[track.id]
                    ? `Badge Diraih: ${track.badge.title}`
                    : `Target Badge: ${track.badge.title}`}
                </span>
              </div>
            )}
          </div>
        </aside>

        {/* Right Intensive Multimedia Reader */}
        <main className={isDesktop ? 'lg:col-span-8 space-y-5 min-w-0' : 'space-y-4 min-w-0'}>
          {/* Newly Unlocked Graduation Badge Celebration */}
          {unlockedBadge && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-5 rounded-3xl bg-gradient-to-r from-amber-50 via-emerald-50 to-teal-50 border-2 border-emerald-300 shadow-sm flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <Award size={24} />
              </div>
              <div>
                <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700">
                  <Sparkles size={11} /> Selamat! Kelas Tuntas 100%
                </div>
                <h4 className="font-display font-black text-base text-stone-900 mt-0.5">
                  Badge &ldquo;{unlockedBadge.title}&rdquo; Terbuka di Profil!
                </h4>
                <p className="text-xs text-stone-600 mt-0.5">
                  Lencana kelulusan ini kini otomatis terpajang di halaman Profil Anda.
                </p>
              </div>
            </motion.div>
          )}

          {/* Main Article Container */}
          <article className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-5 sm:p-8 space-y-6">
            {/* Title & Meta */}
            <div className="space-y-3 border-b border-stone-100 pb-5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Modul {currentModule.moduleOrder || currentIdx + 1}
                </span>
                {currentModule.category && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600">
                    {currentModule.category}
                  </span>
                )}
                {isCompleted && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                    <CheckCircle2 size={11} /> Sudah Selesai
                  </span>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl font-display font-black text-stone-900 leading-tight">
                {currentModule.title}
              </h1>

              <div className="flex items-center gap-3 text-xs text-stone-500 font-medium flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <User size={13} className="text-stone-400" />
                  {currentModule.author || 'Tim Edukasi NeuroCycle'}
                </span>
                <span className="w-1 h-1 rounded-full bg-stone-300" />
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <Clock size={13} /> Estimasi {currentModule.readTime}
                </span>
              </div>
            </div>

            {/* Real Open-License Educational Photo + Attribution */}
            {currentModule.heroPhoto && (
              <figure className="rounded-2xl overflow-hidden border border-stone-200 bg-stone-50">
                <img
                  src={currentModule.heroPhoto.src}
                  alt={currentModule.heroPhoto.alt}
                  loading="lazy"
                  className="w-full max-h-[340px] object-cover"
                />
                <figcaption className="px-4 py-3 text-xs text-stone-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-stone-50 border-t border-stone-200/70">
                  <span className="leading-snug">{currentModule.heroPhoto.caption}</span>
                  <span className="text-[10.5px] text-stone-400 shrink-0">
                    Foto:{' '}
                    {currentModule.heroPhoto.sourceUrl ? (
                      <a
                        href={currentModule.heroPhoto.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-emerald-700"
                      >
                        {currentModule.heroPhoto.credit}
                      </a>
                    ) : (
                      currentModule.heroPhoto.credit
                    )}{' '}
                    ({currentModule.heroPhoto.license})
                  </span>
                </figcaption>
              </figure>
            )}

            {/* Learning Objectives Card */}
            {currentModule.learningObjectives && currentModule.learningObjectives.length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-800">
                  <Target size={15} />
                  <span>Tujuan Pembelajaran</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950/90">
                  {currentModule.learningObjectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Quick Jump Sub-Bab Pills */}
            {sections.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-stone-400 mr-1">
                  Loncat ke:
                </span>
                {sections.map((sec, idx) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-emerald-50 hover:text-emerald-800 text-[11px] font-bold text-stone-600 transition-colors cursor-pointer"
                  >
                    Bagian {idx + 1}
                  </button>
                ))}
                {currentModule.video && (
                  <button
                    type="button"
                    onClick={() => scrollToSection('sec-video')}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-[11px] font-bold text-rose-700 transition-colors cursor-pointer inline-flex items-center gap-1"
                  >
                    <PlayCircle size={11} /> Video
                  </button>
                )}
                {currentModule.caseStudy && (
                  <button
                    type="button"
                    onClick={() => scrollToSection('sec-casestudy')}
                    className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-[11px] font-bold text-teal-800 transition-colors cursor-pointer"
                  >
                    Studi Kasus
                  </button>
                )}
                {quizList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => scrollToSection('sec-quiz')}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-[11px] font-bold text-amber-800 transition-colors cursor-pointer"
                  >
                    Evaluasi ({quizList.length} Soal)
                  </button>
                )}
              </div>
            )}

            {/* Verified YouTube Educational Video (Lazy Click-to-Play) */}
            {currentModule.video && (
              <div id="sec-video" className="scroll-mt-24 rounded-2xl border border-stone-200 overflow-hidden bg-stone-900">
                <div className="px-4 py-2.5 bg-stone-900 text-white flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <PlayCircle size={16} className="text-rose-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{currentModule.video.title}</p>
                      <p className="text-[10px] text-stone-400">
                        {currentModule.video.channel} • {currentModule.video.duration}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`https://www.youtube.com/watch?v=${currentModule.video.youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-white inline-flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <span>YouTube</span>
                    <ExternalLink size={11} />
                  </a>
                </div>

                {playVideo ? (
                  <div className="aspect-video w-full bg-black">
                    <iframe
                      src={`https://www.youtube.com/embed/${currentModule.video.youtubeId}?autoplay=1&rel=0`}
                      title={currentModule.video.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlayVideo(true)}
                    className="relative aspect-video w-full group cursor-pointer block overflow-hidden bg-stone-950"
                  >
                    <img
                      src={`https://i.ytimg.com/vi/${currentModule.video.youtubeId}/hqdefault.jpg`}
                      alt={currentModule.video.title}
                      loading="lazy"
                      className="w-full h-full object-cover opacity-80 group-hover:opacity-95 group-hover:scale-105 transition-all duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex flex-col items-center justify-center gap-2">
                      <div className="w-14 h-14 rounded-full bg-rose-600 group-hover:bg-rose-500 text-white flex items-center justify-center shadow-xl transition-transform group-hover:scale-110">
                        <Play size={24} fill="currentColor" className="ml-0.5" />
                      </div>
                      <span className="px-3 py-1 rounded-full bg-black/60 text-white text-xs font-bold">
                        Klik untuk memutar video edukasi
                      </span>
                    </div>
                  </button>
                )}

                {currentModule.video.note && (
                  <div className="px-4 py-2.5 bg-stone-50 text-[11px] text-stone-600 border-t border-stone-200">
                    {currentModule.video.note}
                  </div>
                )}
              </div>
            )}

            {/* PDF Viewer OR Rich Multi-Section Intensive Content OR Fallback Simple Content */}
            {currentModule.contentType === 'pdf' && currentModule.pdfUrl ? (
              <div className="space-y-4">
                {currentModule.excerpt && (
                  <p className="text-sm text-stone-600 leading-relaxed bg-stone-50 p-4 rounded-2xl border border-stone-100">
                    {currentModule.excerpt}
                  </p>
                )}
                <div className="rounded-2xl border border-stone-200 overflow-hidden">
                  <div className="px-4 py-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-stone-700">
                      <FileText size={15} className="text-rose-600" />
                      <span>Dokumen PDF</span>
                    </div>
                    <a
                      href={currentModule.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                    >
                      Buka di Tab Baru
                    </a>
                  </div>
                  <iframe
                    src={`${currentModule.pdfUrl}#toolbar=0`}
                    className="w-full"
                    style={{ height: '58vh' }}
                    title={currentModule.title}
                  />
                </div>
              </div>
            ) : sections.length > 0 ? (
              <div className="space-y-7">
                {sections.map((sec) => (
                  <section key={sec.id} id={sec.id} className="scroll-mt-24 space-y-3.5">
                    <h2 className="text-base sm:text-lg font-display font-black text-stone-900">
                      {sec.title}
                    </h2>

                    <div className="space-y-3 text-sm sm:text-[15px] text-stone-700 leading-relaxed">
                      {sec.paragraphs.map((p, idx) => (
                        <p key={idx}>{renderInlineFormatted(p)}</p>
                      ))}
                    </div>

                    {sec.bullets && sec.bullets.length > 0 && (
                      <ul className="space-y-2 pl-5 list-disc marker:text-emerald-600 text-sm sm:text-[15px] text-stone-700 leading-relaxed">
                        {sec.bullets.map((b, idx) => (
                          <li key={idx}>{renderInlineFormatted(b)}</li>
                        ))}
                      </ul>
                    )}

                    {sec.table && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-end sm:hidden text-[10px] font-bold text-stone-400">
                          ← Geser tabel ke samping →
                        </div>
                        <div className="overflow-x-auto rounded-2xl border border-stone-200">
                          <table className="w-full text-left border-collapse text-[11.5px] sm:text-[13px]">
                            <thead>
                              <tr className="bg-stone-100/90 text-stone-800 border-b border-stone-200">
                                {sec.table.headers.map((h, idx) => (
                                  <th key={idx} className="py-2 px-2.5 sm:py-2.5 sm:px-3.5 font-black whitespace-normal sm:whitespace-nowrap">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-100">
                              {sec.table.rows.map((row, rIdx) => (
                                <tr key={rIdx} className="hover:bg-emerald-50/40">
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={`py-2 px-2.5 sm:py-2.5 sm:px-3.5 align-top leading-snug ${
                                        cIdx === 0 ? 'font-bold text-stone-900' : 'text-stone-700'
                                      }`}
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {sec.highlight && (
                      <div className="p-4 rounded-2xl bg-teal-50/80 border-l-4 border-teal-500 text-xs sm:text-sm text-teal-950 font-medium leading-relaxed">
                        {sec.highlight}
                      </div>
                    )}
                  </section>
                ))}
              </div>
            ) : (
              <div className="space-y-4 text-sm sm:text-[15px] text-stone-700 leading-relaxed">
                {fallbackBlocks.map((block, bIdx) => {
                  const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
                  const isBulletList = lines.every((l) => l.startsWith('- '));
                  const isNumberedList = lines.every((l) => /^\d+\.\s/.test(l));

                  if (lines.length === 1 && lines[0].startsWith('**') && lines[0].endsWith('**')) {
                    return (
                      <h3 key={bIdx} className="text-base font-display font-black text-stone-900 pt-2">
                        {lines[0].slice(2, -2)}
                      </h3>
                    );
                  }
                  if (isBulletList) {
                    return (
                      <ul key={bIdx} className="space-y-2 pl-5 list-disc marker:text-emerald-600">
                        {lines.map((line, lIdx) => (
                          <li key={lIdx}>{renderInlineFormatted(line.slice(2))}</li>
                        ))}
                      </ul>
                    );
                  }
                  if (isNumberedList) {
                    return (
                      <ol key={bIdx} className="space-y-2 pl-5 list-decimal marker:font-bold marker:text-emerald-700">
                        {lines.map((line, lIdx) => (
                          <li key={lIdx}>{renderInlineFormatted(line.replace(/^\d+\.\s/, ''))}</li>
                        ))}
                      </ol>
                    );
                  }
                  return (
                    <div key={bIdx} className="space-y-1.5">
                      {lines.map((line, lIdx) => (
                        <p key={lIdx}>{renderInlineFormatted(line)}</p>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Real-World Indonesian Case Study Card */}
            {currentModule.caseStudy && (
              <div
                id="sec-casestudy"
                className="scroll-mt-24 p-5 rounded-2xl bg-gradient-to-br from-stone-50 to-teal-50/50 border border-teal-200/80 space-y-3"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-teal-100 text-teal-800">
                  Studi Kasus Nyata
                </span>
                <h3 className="font-display font-black text-base text-stone-900">
                  {currentModule.caseStudy.title}
                </h3>
                <div className="space-y-2 text-xs sm:text-sm text-stone-700 leading-relaxed">
                  <p>
                    <strong className="text-stone-900">Skenario:</strong> {currentModule.caseStudy.scenario}
                  </p>
                  <p>
                    <strong className="text-stone-900">Analisis:</strong> {currentModule.caseStudy.analysis}
                  </p>
                  <p className="p-3 rounded-xl bg-white border border-teal-200/70 text-teal-950 font-semibold">
                    <strong>Pelajaran Kunci:</strong> {currentModule.caseStudy.takeaway}
                  </p>
                </div>
              </div>
            )}

            {/* Do's & Don'ts 2-Column Card */}
            {currentModule.dosDonts && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-800">
                    <ThumbsUp size={14} /> Lakukan (Do&apos;s)
                  </div>
                  <ul className="space-y-2 text-xs text-emerald-950 leading-snug">
                    {currentModule.dosDonts.dos.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check size={13} className="text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-rose-800">
                    <ThumbsDown size={14} /> Hindari (Don&apos;ts)
                  </div>
                  <ul className="space-y-2 text-xs text-rose-950 leading-snug">
                    {currentModule.dosDonts.donts.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-rose-500 font-black shrink-0">×</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Interactive Action Checklist */}
            {currentModule.actionChecklist && currentModule.actionChecklist.length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-stone-700">
                  Checklist Aksi Praktis Minggu Ini
                </h4>
                <div className="space-y-2">
                  {currentModule.actionChecklist.map((item, idx) => {
                    const checked = Boolean(checkedActions[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCheckedActions((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                        className={`w-full text-left p-3 rounded-xl border text-xs sm:text-[13px] flex items-start gap-2.5 transition-all cursor-pointer ${
                          checked
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 line-through opacity-80'
                            : 'bg-white border-stone-200 text-stone-700 hover:border-emerald-300'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                            checked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-stone-300 bg-white'
                          }`}
                        >
                          {checked && <Check size={11} />}
                        </span>
                        <span className="leading-snug">{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Practical Tip Callout */}
            {currentModule.tips && (
              <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200/90 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Lightbulb size={18} />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider text-amber-900">
                    Tips Praktis di Rumah
                  </h4>
                  <p className="text-xs sm:text-sm text-amber-900/90 leading-relaxed mt-1">
                    {currentModule.tips}
                  </p>
                </div>
              </div>
            )}

            {/* Official Institutional References */}
            {currentModule.references && currentModule.references.length > 0 && (
              <div className="pt-4 border-t border-stone-100 space-y-2">
                <h4 className="text-[11px] font-black uppercase tracking-wider text-stone-400">
                  Sumber &amp; Referensi Resmi
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {currentModule.references.map((ref, idx) => (
                    <a
                      key={idx}
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-xl bg-stone-50 hover:bg-emerald-50/70 border border-stone-200/80 hover:border-emerald-300 flex items-center justify-between gap-2 transition-colors group"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-800 group-hover:text-emerald-800 truncate">
                          {ref.title}
                        </p>
                        <p className="text-[10.5px] text-stone-500 truncate">{ref.org}</p>
                      </div>
                      <ExternalLink size={13} className="text-stone-400 group-hover:text-emerald-600 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </article>

          {/* 5-Question Evaluation Quiz Section (Passing Score >= 80%) */}
          {quizList.length > 0 ? (
            <section
              id="sec-quiz"
              className="scroll-mt-24 bg-white rounded-3xl border border-stone-200/80 shadow-xs p-5 sm:p-7 space-y-5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                    <HelpCircle size={18} />
                  </div>
                  <div>
                    <h3 className="font-display font-black text-base text-stone-900">
                      Evaluasi Pemahaman Modul ({quizList.length} Soal)
                    </h3>
                    <p className="text-xs text-stone-500">
                      Capai skor minimal <strong>80%</strong> ({Math.ceil(quizList.length * 0.8)} dari {quizList.length} benar) untuk menyelesaikan modul.
                    </p>
                  </div>
                </div>
                {isCompleted && (
                  <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-[11px] font-black shrink-0">
                    Lulus ✓
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {quizList.map((q, qIdx) => {
                  const chosen = selectedAnswers[q.id];
                  const isCorrect = chosen === q.correctIndex;
                  return (
                    <div key={q.id} className="p-4 rounded-2xl bg-stone-50/80 border border-stone-200/80 space-y-3">
                      <p className="text-xs sm:text-sm font-bold text-stone-900 leading-snug">
                        {qIdx + 1}. {q.question}
                      </p>
                      <div className="space-y-2">
                        {q.options.map((opt, oIdx) => {
                          const selected = chosen === oIdx;
                          let style = 'bg-white border-stone-200 text-stone-700 hover:border-emerald-300';
                          if (quizSubmitted) {
                            if (oIdx === q.correctIndex) {
                              style = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold';
                            } else if (selected && oIdx !== q.correctIndex) {
                              style = 'bg-rose-50 border-rose-300 text-rose-800';
                            }
                          } else if (selected) {
                            style = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold';
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => {
                                setSelectedAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
                                if (quizSubmitted) setQuizSubmitted(false);
                              }}
                              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-[13px] transition-all cursor-pointer flex items-start gap-2.5 ${style}`}
                            >
                              <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5">
                                {String.fromCharCode(65 + oIdx)}
                              </span>
                              <span className="leading-snug">{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {quizSubmitted && (
                        <div
                          className={`p-3 rounded-xl text-xs leading-relaxed ${
                            isCorrect
                              ? 'bg-emerald-100/70 text-emerald-900 border border-emerald-200'
                              : 'bg-rose-100/70 text-rose-900 border border-rose-200'
                          }`}
                        >
                          <strong>{isCorrect ? 'Benar!' : 'Belum tepat.'}</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
                {quizSubmitted ? (
                  passedEvaluation ? (
                    <p className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
                      <CheckCircle2 size={15} />
                      Skor {correctCount}/{quizList.length} ({scorePct}%) — Lulus! Modul ditandai selesai.
                    </p>
                  ) : (
                    <p className="text-xs font-bold text-rose-600">
                      Skor {correctCount}/{quizList.length} ({scorePct}%) — Belum mencapai 80%. Pelajari pembahasan lalu coba lagi.
                    </p>
                  )
                ) : (
                  <p className="text-xs text-stone-400">
                    Terjawab {Object.keys(selectedAnswers).length}/{quizList.length} soal.
                  </p>
                )}

                <div className="flex items-center gap-2">
                  {quizSubmitted && !passedEvaluation && (
                    <button
                      type="button"
                      onClick={handleResetQuiz}
                      className="px-4 py-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
                    >
                      Coba Lagi
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!allQuestionsAnswered}
                    onClick={handleSubmitQuiz}
                    className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-black transition-all cursor-pointer shadow-xs"
                  >
                    {isCompleted ? 'Cek Ulang Jawaban' : 'Periksa Jawaban & Selesaikan'}
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <div className="bg-white rounded-3xl border border-stone-200/80 p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <BookOpen size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-stone-900">Selesai membaca modul ini?</h4>
                  <p className="text-xs text-stone-500">Tandai selesai untuk mencatat progres kelas Anda.</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isCompleted}
                onClick={handleMarkDoneNoQuiz}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  isCompleted
                    ? 'bg-emerald-100 text-emerald-800 cursor-default'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <CheckCircle2 size={15} />
                <span>{isCompleted ? 'Sudah Selesai' : 'Tandai Selesai'}</span>
              </button>
            </div>
          )}

          {/* Previous / Next Module Navigation */}
          <div className="flex items-center justify-between gap-2.5 pt-1">
            {prevModule ? (
              <button
                type="button"
                onClick={() => handleSwitchModule(prevModule)}
                className="px-3.5 sm:px-4 py-3 rounded-2xl bg-white hover:bg-stone-50 border border-stone-200 text-xs font-bold text-stone-700 inline-flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer max-w-[48%]"
              >
                <ArrowLeft size={15} className="shrink-0" />
                <span className={isDesktop ? 'hidden sm:inline truncate' : 'hidden'}>{prevModule.title}</span>
                <span className={isDesktop ? 'sm:hidden' : ''}>Sebelumnya</span>
              </button>
            ) : (
              <div />
            )}

            {nextModule ? (
              <button
                type="button"
                onClick={() => handleSwitchModule(nextModule)}
                className="px-3.5 sm:px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 sm:gap-2 shadow-xs transition-all cursor-pointer max-w-[48%]"
              >
                <span className={isDesktop ? 'hidden sm:inline truncate' : 'hidden'}>Lanjut: {nextModule.title}</span>
                <span className={isDesktop ? 'sm:hidden' : ''}>Modul Berikutnya</span>
                <ArrowRight size={15} className="shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onBack}
                className="px-3.5 sm:px-4 py-3 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-black inline-flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer"
              >
                <span>Kembali ke Katalog</span>
                <ArrowRight size={15} className="shrink-0" />
              </button>
            )}
          </div>
        </main>
      </div>

      {/* Optional Mission Reading Timer */}
      {missionFooter}
      </div>
    </motion.div>
  );
};

export default ModuleClassroom;
