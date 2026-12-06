import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, Variants } from 'motion/react';
import {
  Sparkles,
  Recycle,
  Gift,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Camera,
  Coins,
  ShieldCheck,
  TrendingUp,
  MapPin,
  Clock,
  Award,
  Building2
} from 'lucide-react';

interface HomeInfoBannerProps {
  onScan: () => void;
  onGoToDeposit: () => void;
  onGoToRedemption: () => void;
  onGoToEducation: () => void;
  onOpenPartnerRegister?: () => void;
  onOpenInstRegister?: () => void;
  userPoints?: number;
  isDesktop?: boolean;
}

interface BannerSlide {
  id: string;
  badge: string;
  badgeColor: string;
  badgeBg: string;
  badgeBorder: string;
  title: string;
  titleHighlight: string;
  description: string;
  primaryBtnText: string;
  primaryBtnAction: () => void;
  primaryBtnColor: string;
  secondaryBtnText?: string;
  secondaryBtnAction?: () => void;
  bgGradient: string;
  accentGlow: string;
  imageSrc: string;
  imageAlt: string;
  statBadge?: {
    icon: React.ElementType;
    label: string;
    value: string;
  };
}

export const HomeInfoBanner: React.FC<HomeInfoBannerProps> = ({
  onScan,
  onGoToDeposit,
  onGoToRedemption,
  onGoToEducation,
  onOpenPartnerRegister,
  onOpenInstRegister,
  userPoints = 0,
  isDesktop = true
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState<'left' | 'right'>('right');
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const slides: BannerSlide[] = [
    // ── Slide 1: Pengenalan NeuroCycle & AI Detection ──
    {
      id: 'neurocycle-intro',
      badge: 'PROJEK INOVASI BERKELANJUTAN',
      badgeColor: 'text-[#0d9488]',
      badgeBg: 'bg-[#ECF8F3]',
      badgeBorder: 'border-[#CBECE0]',
      title: 'Selamat Datang di',
      titleHighlight: 'NeuroCycle Portal',
      description:
        'Platform pemilahan sampah cerdas berbasis Artificial Intelligence. Deteksi kategori sampah instan dengan kamera AI, pahami panduan daur ulang yang tepat, dan mulailah langkah nyata melestarikan bumi!',
      primaryBtnText: 'Pindai Sampah AI',
      primaryBtnAction: onScan,
      primaryBtnColor: 'from-[#10b981] to-[#0d9488] hover:brightness-105 shadow-emerald-600/15 text-white',
      secondaryBtnText: 'Pelajari Fitur',
      secondaryBtnAction: onGoToEducation,
      bgGradient: 'from-[#ECF8F3] via-white to-[#FEF6E6]',
      accentGlow: 'bg-[#10b981]/15',
      imageSrc: '/images/onboarding/onboarding_1.webp',
      imageAlt: 'AI Waste Scanning Illustration',
      statBadge: {
        icon: Sparkles,
        label: 'Akurasi Deteksi AI',
        value: '98.5% Cerdas'
      }
    },

    // ── Slide 2: Ajakan Menyetorkan Sampah ke Bank Sampah ──
    {
      id: 'waste-deposit',
      badge: 'BANK SAMPAH MITRA TERDEKAT',
      badgeColor: 'text-[#0d9488]',
      badgeBg: 'bg-[#EAF4F6]',
      badgeBorder: 'border-teal-200',
      title: 'Ubah Sampah Jadi Berkah,',
      titleHighlight: 'Setor Sekarang!',
      description:
        'Jangan buang botol plastik, kertas, kardus, atau logam ke tempat sampah biasa. Setorkan ke Bank Sampah mitra NeuroCycle terdekat dan dapatkan konversi ribuan NeuroPoints untuk setiap kilogram sampahmu!',
      primaryBtnText: 'Setor Sekarang',
      primaryBtnAction: onGoToDeposit,
      primaryBtnColor: 'from-[#0d9488] to-[#10b981] hover:brightness-105 shadow-teal-600/15 text-white',
      secondaryBtnText: 'Lihat Lokasi Bank',
      secondaryBtnAction: onGoToDeposit,
      bgGradient: 'from-[#EAF4F6] via-white to-[#ECF8F3]',
      accentGlow: 'bg-[#0d9488]/15',
      imageSrc: '/images/onboarding/onboarding_2.webp',
      imageAlt: 'Bank Sampah Collection Illustration',
      statBadge: {
        icon: Recycle,
        label: 'Nilai Tukar Sampah',
        value: '+Ratusan NP/kg'
      }
    },

    // ── Slide 3: Penukaran Poin & Hadiah Eksklusif ──
    {
      id: 'point-redemption',
      badge: 'REWARD & NEUROPOINTS MARKET',
      badgeColor: 'text-[#B45309]',
      badgeBg: 'bg-[#FEF6E6]',
      badgeBorder: 'border-[#FBE3B3]',
      title: 'Tukarkan Poin Jadi',
      titleHighlight: 'Hadiah & Saldo Nyata!',
      description:
        'Kumpulkan NeuroPoints dari setiap aktivitas memilah dan menyetor sampah. Tukarkan poinmu dengan saldo e-wallet (GoPay, OVO, DANA), voucher UMKM lokal, token listrik, hingga merchandise ramah lingkungan!',
      primaryBtnText: 'Tukarkan Hadiah',
      primaryBtnAction: onGoToRedemption,
      primaryBtnColor: 'from-[#f59e0b] to-amber-600 hover:brightness-105 shadow-amber-500/20 text-white font-black',
      secondaryBtnText: 'Cek Katalog Reward',
      secondaryBtnAction: onGoToRedemption,
      bgGradient: 'from-[#FEF6E6] via-white to-[#ECF8F3]',
      accentGlow: 'bg-[#f59e0b]/15',
      imageSrc: '/images/onboarding/onboarding_3.webp',
      imageAlt: 'Rewards & Points Redemption Illustration',
      statBadge: {
        icon: Coins,
        label: 'Saldo Poin Kamu',
        value: `${userPoints.toLocaleString('id-ID')} NP`
      }
    },

    // ── Slide 4: Ajakan Kemitraan Bank Sampah & Institusi ──
    {
      id: 'partnership-network',
      badge: 'KEMITRAAN & ADIWIYATA DIGITAL',
      badgeColor: 'text-sky-800',
      badgeBg: 'bg-sky-50',
      badgeBorder: 'border-sky-200',
      title: 'Kelola Bank Sampah atau',
      titleHighlight: 'Daftarkan Sekolahmu!',
      description:
        'Kelola bank sampah di RT/RW-mu secara digital tanpa pembukuan manual, atau daftarkan sekolahmu untuk integrasi data neraca sampah & audit Adiwiyata otomatis!',
      primaryBtnText: 'Daftar Bank Sampah',
      primaryBtnAction: onOpenPartnerRegister || onGoToDeposit,
      primaryBtnColor: 'from-[#0d9488] to-teal-700 hover:brightness-105 shadow-teal-600/15 text-white font-bold',
      secondaryBtnText: 'Daftar Sekolah / Institusi',
      secondaryBtnAction: onOpenInstRegister || onGoToEducation,
      bgGradient: 'from-[#EAF4F6] via-white to-[#fafaf9]',
      accentGlow: 'bg-sky-400/15',
      imageSrc: '/images/onboarding/onboarding_2.webp',
      imageAlt: 'Partnership Illustration',
      statBadge: {
        icon: Building2,
        label: 'Jaringan Kolaborasi',
        value: 'Mitra & Adiwiyata'
      }
    }
  ];

  // Auto-slide effect (every 5.5 seconds)
  useEffect(() => {
    if (isPaused) return;

    timerRef.current = setInterval(() => {
      setDirection('right');
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 5500);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPaused, slides.length]);

  const handlePrev = () => {
    setDirection('left');
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setDirection('right');
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const handleSelectSlide = (idx: number) => {
    setDirection(idx > currentIndex ? 'right' : 'left');
    setCurrentIndex(idx);
  };

  const currentSlide = slides[currentIndex];

  // Animation variants
  const slideVariants: Variants = {
    enter: (dir: 'left' | 'right') => ({
      x: dir === 'right' ? 80 : -80,
      opacity: 0,
      scale: 0.98
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.45,
        ease: 'easeOut'
      }
    },
    exit: (dir: 'left' | 'right') => ({
      x: dir === 'right' ? -80 : 80,
      opacity: 0,
      scale: 0.98,
      transition: {
        duration: 0.35,
        ease: 'easeInOut'
      }
    })
  };

  return (
    <div
      className="relative w-full mb-8 group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Outer Banner Card Container */}
      <div className="relative overflow-hidden rounded-4xl border border-stone-200/80 shadow-[0_16px_38px_-18px_rgba(13,148,136,0.16)] bg-white">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentSlide.id}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className={`relative w-full bg-linear-to-br ${currentSlide.bgGradient} ${
              isDesktop ? 'p-8 md:p-10 min-h-[320px]' : 'p-5 min-h-[310px]'
            } text-[#333333] flex flex-col justify-between overflow-hidden`}
          >
            {/* ── Aesthetic Background Artwork with Soft Translucent Scrim ── */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
              <img
                src={currentSlide.imageSrc}
                alt={currentSlide.imageAlt}
                className={`w-full h-full object-cover object-right ${
                  isDesktop ? 'opacity-100' : 'opacity-60'
                } scale-105 group-hover:scale-100 transition-transform duration-1000 ease-out`}
              />
              {/* Directional Scrim: kiri tetap terang agar teks terbaca, kanan dibiarkan jelas agar ilustrasi terlihat */}
              {isDesktop ? (
                <>
                  <div className="absolute inset-0 bg-linear-to-r from-[#fafaf9] via-[#fafaf9]/85 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-[#fafaf9]/80 to-transparent" />
                </>
              ) : (
                <>
                  <div className="absolute inset-0 bg-linear-to-r from-[#fafaf9]/95 via-[#fafaf9]/80 to-[#fafaf9]/40" />
                  <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-[#fafaf9]/90 to-transparent" />
                </>
              )}

              {/* Ambient Soft Accents */}
              <div className={`absolute top-0 right-1/4 w-96 h-96 ${currentSlide.accentGlow} rounded-full blur-3xl`} />
            </div>

            {/* Inner Content: Desktop Layout vs Mobile Single-Column */}
            {isDesktop ? (
              /* ── DESKTOP LAYOUT (Expansive Text + Floating Soft Card Stat Highlight) ── */
              <div className="relative z-10 grid grid-cols-12 gap-8 items-center">
                {/* Left Column: Headline, Descriptions & CTA Buttons (8 Cols) */}
                <div className="col-span-8 space-y-4 text-left">
                  {/* Top Badge */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider ${currentSlide.badgeColor} ${currentSlide.badgeBg} border ${currentSlide.badgeBorder} px-3 py-1 rounded-full shadow-2xs`}
                    >
                      <Sparkles size={12} />
                      <span>{currentSlide.badge}</span>
                    </span>

                    <span className="text-[10px] text-stone-500 font-mono font-bold bg-white/80 border border-stone-200/80 px-2.5 py-0.5 rounded-full">
                      {currentIndex + 1} / {slides.length}
                    </span>
                  </div>

                  {/* Headline */}
                  <h3 className="text-3xl lg:text-4xl font-display font-black tracking-tight leading-tight text-[#333333]">
                    {currentSlide.title}{' '}
                    <span className="text-[#0d9488]">
                      {currentSlide.titleHighlight}
                    </span>
                  </h3>

                  {/* Description */}
                  <p className="text-sm text-stone-600 leading-relaxed max-w-2xl font-medium">
                    {currentSlide.description}
                  </p>

                  {/* Call-to-action Buttons */}
                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      type="button"
                      onClick={currentSlide.primaryBtnAction}
                      className={`px-5 py-3 rounded-2xl bg-linear-to-r ${currentSlide.primaryBtnColor} font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-sm cursor-pointer transition-all`}
                    >
                      <span>{currentSlide.primaryBtnText}</span>
                      <ArrowRight size={15} />
                    </motion.button>

                    {currentSlide.secondaryBtnText && (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={currentSlide.secondaryBtnAction}
                        className="px-4 py-3 rounded-2xl bg-white/90 hover:bg-white border border-stone-200 text-[#333333] font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                      >
                        <span>{currentSlide.secondaryBtnText}</span>
                      </motion.button>
                    )}
                  </div>
                </div>

                {/* Right Column: Soft Tactile Stat Highlight (4 Cols) */}
                <div className="col-span-4 flex justify-end items-center relative">
                  {currentSlide.statBadge && (
                    <motion.div
                      whileHover={{ y: -3, scale: 1.02 }}
                      className="w-full max-w-[260px] bg-white/95 backdrop-blur-md rounded-3xl p-5 border border-stone-200/90 shadow-lg text-left transition-all group/stat relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 w-28 h-28 bg-[#ECF8F3] rounded-full blur-2xl pointer-events-none" />

                      <div className="flex items-center gap-3 mb-3 relative z-10">
                        <div className="w-11 h-11 rounded-2xl bg-[#ECF8F3] text-[#0d9488] flex items-center justify-center border border-[#CBECE0] shrink-0">
                          {React.createElement(currentSlide.statBadge.icon, { size: 22 })}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-stone-500 uppercase tracking-wider truncate">
                            {currentSlide.statBadge.label}
                          </p>
                          <p className="text-lg font-display font-black text-[#333333] truncate">
                            {currentSlide.statBadge.value}
                          </p>
                        </div>
                      </div>

                      <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden mt-1 relative z-10">
                        <div className="w-3/4 h-full bg-linear-to-r from-[#10b981] to-[#0d9488] rounded-full" />
                      </div>
                      <p className="text-[10px] text-stone-500 font-medium mt-2 relative z-10">
                        Fitur unggulan platform NeuroCycle
                      </p>
                    </motion.div>
                  )}
                </div>
              </div>
            ) : (
              /* ── MOBILE LAYOUT (Clean, Native & Focused) ── */
              <div className="relative z-10 space-y-3 text-left">
                {/* Top Badge & Counter */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider ${currentSlide.badgeColor} ${currentSlide.badgeBg} border ${currentSlide.badgeBorder} px-2.5 py-0.5 rounded-full shadow-2xs truncate max-w-[80%]`}
                  >
                    <Sparkles size={11} className="shrink-0" />
                    <span className="truncate">{currentSlide.badge}</span>
                  </span>

                  <span className="text-[10px] text-stone-600 font-mono font-bold bg-white/85 border border-stone-200/80 px-2 py-0.5 rounded-full shrink-0">
                    {currentIndex + 1}/{slides.length}
                  </span>
                </div>

                {/* Headline */}
                <h3 className="text-xl font-display font-black tracking-tight leading-snug text-[#333333]">
                  {currentSlide.title}{' '}
                  <span className="text-[#0d9488]">
                    {currentSlide.titleHighlight}
                  </span>
                </h3>

                {/* Description */}
                <p className="text-xs text-stone-600 leading-relaxed font-medium line-clamp-3">
                  {currentSlide.description}
                </p>

                {/* Action Buttons */}
                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={currentSlide.primaryBtnAction}
                    className={`w-full py-3 rounded-2xl bg-linear-to-r ${currentSlide.primaryBtnColor} font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all active:scale-95`}
                  >
                    <span>{currentSlide.primaryBtnText}</span>
                    <ArrowRight size={14} />
                  </button>

                  {currentSlide.secondaryBtnText && (
                    <button
                      type="button"
                      onClick={currentSlide.secondaryBtnAction}
                      className="w-full py-2.5 rounded-2xl bg-white/90 hover:bg-white border border-stone-200 text-[#333333] font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
                    >
                      <span>{currentSlide.secondaryBtnText}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Row: Navigation Dots & Auto-slide Controls */}
            <div className="relative z-10 pt-4 flex items-center justify-between border-t border-stone-200/70 mt-4">
              {/* Dots Indicator */}
              <div className="flex items-center gap-2">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => handleSelectSlide(idx)}
                    className={`transition-all duration-300 rounded-full cursor-pointer ${
                      idx === currentIndex
                        ? 'w-7 h-1.5 bg-linear-to-r from-[#10b981] to-[#0d9488]'
                        : 'w-1.5 h-1.5 bg-stone-300 hover:bg-stone-400'
                    }`}
                    title={`Lompat ke Slide ${idx + 1}`}
                  />
                ))}
              </div>

              {/* Prev / Next Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="w-7 h-7 rounded-lg bg-white hover:bg-stone-50 border border-stone-200 text-stone-600 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                  title="Slide Sebelumnya"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="w-7 h-7 rounded-lg bg-white hover:bg-stone-50 border border-stone-200 text-stone-600 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                  title="Slide Selanjutnya"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default HomeInfoBanner;
