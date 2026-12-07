/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Camera,
  Leaf,
  Trash2,
  User,
  Award,
  Image as ImageIcon,
  Loader2,
  ArrowLeft,
  Info,
  CheckCircle2,
  AlertTriangle,
  Recycle,
  Droplets,
  Zap,
  Flame,
  Sprout,
  TrendingDown,
  ChevronRight,
  BookOpen,
  Plus,
  MapPin,
  Sparkles,
  BarChart3,
  Lightbulb,
  Instagram,
  ShoppingBag,
  Trees,
  Coins,
  Check,
  KeyRound,
  Minus,
  LogOut,
  Eye,
  EyeOff,
  ShieldAlert,
  Ban,
  Clock,
  CheckCircle,
  XCircle,
  MoreVertical,
  Bell,
  X,
  Gift,
  Activity,
  Bug,
  Filter,
  Building2,
  Search,
  Copy,
  Lock,
  Trophy,
  Package,
  FileText,
  Layers,
  Phone,
  PartyPopper,
  ScanLine,
  Scale,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import { auth, db, googleProvider } from './lib/firebase';
import { normalizePhotoUrl } from './lib/photoUrl';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import { analyzeWaste, WasteAnalysis, genAI } from './services/gemini';
import { detectWasteWithONNX, isONNXModelAvailable } from './services/wasteDetection';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { logError } from './lib/errorLogger';
import { EDUCATIONAL_ARTICLES, WASTE_CATEGORIES } from './constants';
import { feedback } from './components/ui/FeedbackProvider';
import { formatQrPayload, useLiveQrToken } from './lib/qrToken';
import { DepositSuccessModal, DepositSuccessData } from './components/ui/DepositSuccessModal';
import { syncMissionStatuses } from './services/missionService';
import type { Mission, MissionProgress, QuizQuestion } from './types';
import { BadgeMedal } from './components/leaderboard/BadgeMedal';
import UserProfileHeader from './components/profile/UserProfileHeader';
import ActiveAchievementsCard from './components/profile/ActiveAchievementsCard';
import { isBadgeActive } from './components/profile/badgeExpiryUtils';
import ViewModeSwitcher, { ViewMode } from './components/navigation/ViewModeSwitcher';
import DesktopSidebar from './components/navigation/DesktopSidebar';
import HomeInfoBanner from './components/home/HomeInfoBanner';
import AppFooter from './components/navigation/AppFooter';
import { EcoLoader } from './components/ui/EcoLoader';
import { VoucherCountdown } from './components/ui/VoucherCountdown';
import { UmkmThumbnail } from './components/umkm/UmkmThumbnail';
import { EVoucherModal, type EVoucherData } from './components/umkm/EVoucherModal';
import { UMKM_CATEGORIES, resolveUmkmCategory, isUmkmVoucher } from './lib/umkmCategories';
import { generateVoucherCode } from './lib/voucherCode';
import type { UserBadge } from './types';

const MapContainer = lazy(() => import('./components/MapContainer').then((m) => ({ default: m.MapContainer })));
const DailyMissions = lazy(() => import('./components/DailyMissions').then((m) => ({ default: m.DailyMissions })));
const UserQR = lazy(() => import('./components/UserQR'));
const PartnerOnboarding = lazy(() => import('./components/PartnerOnboarding'));
const PartnerSelfSubmit = lazy(() => import('./components/PartnerSelfSubmit'));
const InstitutionRegisterModal = lazy(() => import('./components/institution/InstitutionRegisterModal'));
const UmkmRegisterModal = lazy(() => import('./components/UmkmRegisterModal'));
const UmkmDashboard = lazy(() => import('./components/umkm/UmkmDashboard'));
const PartnerDashboard = lazy(() => import('./components/PartnerDashboard'));
const PartnerTransactionSubmit = lazy(() => import('./components/PartnerTransactionSubmit'));
const UserDepositSubmit = lazy(() => import('./components/UserDepositSubmit'));
const RewardManagement = lazy(() => import('./components/RewardManagement'));
const QuizScreen = lazy(() => import('./components/QuizScreen'));
const InstitutionAdminDashboard = lazy(() => import('./components/institution/InstitutionAdminDashboard'));
const LeaderboardView = lazy(() => import('./components/leaderboard/LeaderboardView'));
const AchievementModal = lazy(() => import('./components/leaderboard/AchievementModal'));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'));
const BersihKaliPixelGame = lazy(() => import('./components/games/BersihKaliPixelGame'));

const LazyFallback = () => (
  <EcoLoader label="Memuat modul..." sublabel="Menyiapkan komponen NeuroCycle" />
);

// --- Type Definitions ---
type AppState =
  | 'login' | 'welcome' | 'main' | 'scanning' | 'result'
  | 'user_dashboard' | 'redemption' | 'education_list' | 'education_detail'
  | 'map' | 'about' | 'scan_options' | 'admin_dashboard' | 'super_admin_dashboard' | 'institution_admin_dashboard' | 'partner_dashboard'
  | 'waste_bank_list' | 'waste_bank_calculate' | 'waste_bank_verify'
  | 'daily_missions' | 'welcome'
  | 'quiz' | 'leaderboard' | 'umkm_dashboard' | 'eco_game';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  date: string;
  type: 'success' | 'warning' | 'info';
  isRead: boolean;
  depositId?: string;
  userName?: string;
  depositItems?: { category: string; name?: string; weight: number; points: number }[];
  totalWeight?: number;
  totalPoints?: number;
}

interface ScanHistoryItem {
  id: string;
  name: string;
  category: string;
  date: string;
  timestamp?: number;
  impact: { co2: number; water: number; energy: number };
  image?: string;
  photoUrl?: string;
}

export interface DepositHistoryItem {
  id: string;
  date: string;
  items: { category: string; weight: number; points: number }[];
  totalPoints: number;
  totalWeight: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  image?: string;
  photoUrl?: string;
  proofImage?: string;
  location?: string;
  userEmail?: string;
  userUid?: string;
}

interface ClaimHistoryItem {
  id: string;
  title: string;
  points: number;
  date: string;
  status: 'Pending' | 'Success' | 'Rejected';
  userEmail?: string;
  userUid?: string;
  isUmkmVoucher?: boolean;
  voucherCode?: string;
  rewardId?: string;
  expiredAt?: string;
  issuedAt?: string;
  umkmName?: string;
  umkmPhone?: string;
  umkmInstagram?: string;
  umkmAddress?: string;
  umkmCategory?: string;
  umkmCategoryLabel?: string;
  imageUrl?: string;
  notes?: string;
}

export interface UserData {
  uid?: string;
  email: string;
  displayName: string;
  username?: string;
  avatarUrl?: string;
  photoURL?: string;
  avatarFrame?: string;
  bio?: string;
  role?: string;
  institutionId?: string;
  institutionCode?: string;
  qrToken?: string;
  points: number;
  scans: number;
  level: string;
  streak: number;
  lastLogin: string;
  mascotName: string;
  isBanned?: boolean;
  badges?: UserBadge[];
  claimedLeaderboardRewards?: string[];
  history: { date: string; co2: number; water: number; energy: number }[];
  scanHistory: ScanHistoryItem[];
  claimHistory: ClaimHistoryItem[];
  depositHistory: DepositHistoryItem[];
  notifications: NotificationItem[];
}

// --- About Screen ---
const AboutScreen = ({ onBack }: { onBack: () => void }) => (
  <motion.div
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    className="p-6 pb-40 max-w-4xl mx-auto"
  >
    <header className="flex items-center justify-between mb-8">
      <h2 className="text-2xl font-display font-black text-stone-900">Tentang</h2>
      <button onClick={onBack} className="p-3 bg-white rounded-2xl shadow-sm border border-stone-100 active:scale-95 transition-transform">
        <ArrowLeft size={20} className="text-stone-600" />
      </button>
    </header>
    <div className="bg-white rounded-[40px] p-8 border border-stone-100 shadow-sm space-y-4">
      <div className="w-20 h-20 flex items-center justify-center mx-auto mb-4">
        <img src="/logo_NeuroCycle.webp" alt="NeuroCycle Logo" className="w-full h-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.18)]" />
      </div>
      <h3 className="text-xl font-display font-bold text-stone-900 text-center">NeuroCycle</h3>
      <p className="text-sm text-stone-500 text-center leading-relaxed">
        Aplikasi pengelolaan sampah cerdas berbasis AI untuk membantu masyarakat memilah, mendaur ulang, dan mendapatkan reward dari aktivitas ramah lingkungan.
      </p>
      <div className="pt-4 border-t border-stone-100 text-center">
        <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Versi 1.0.0</p>
      </div>
    </div>
  </motion.div>
);

const RedemptionCenter = ({
  points,
  onBack,
  onClaim,
  onOpenUmkmRegister,
}: {
  points: number;
  onBack: () => void;
  onClaim: (offer: any) => void;
  onOpenUmkmRegister?: () => void;
}) => {
  const [selectedOffer, setSelectedOffer] = useState<any>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [selectedUmkmCategory, setSelectedUmkmCategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'rewards'), where('isActive', '==', true)),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        list.sort((a: any, b: any) => a.points - b.points);
        setOffers(list);
        setLoading(false);
      },
      (err) => {
        console.error("Error loading offers:", err);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const categories = useMemo(() => {
    const base = ['Semua', 'Voucher UMKM', 'E-Wallet', 'Donasi', 'Merchandise'];
    const extras = Array.from(new Set(offers.map((o: any) => o.category).filter(Boolean)))
      .filter((c) => !base.includes(c));
    return [...base, ...extras];
  }, [offers]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return offers.filter((offer: any) => {
      const catMatch =
        selectedCategory === 'Semua' ||
        (offer.category || '').toLowerCase() === selectedCategory.toLowerCase() ||
        (selectedCategory === 'Donasi' && (offer.category || '').toLowerCase().includes('donasi'));
      if (!catMatch) return false;
      if (selectedCategory === 'Voucher UMKM' && selectedUmkmCategory !== 'Semua') {
        const offerCat = resolveUmkmCategory(offer.umkmCategory || offer.umkmCategoryLabel);
        if (offerCat.id !== selectedUmkmCategory) return false;
      }
      if (!q) return true;
      return (
        (offer.title || '').toLowerCase().includes(q) ||
        (offer.category || '').toLowerCase().includes(q) ||
        (offer.umkmName || '').toLowerCase().includes(q) ||
        (offer.umkmCategoryLabel || '').toLowerCase().includes(q)
      );
    });
  }, [offers, selectedCategory, selectedUmkmCategory, searchQuery]);

  const renderOfferIcon = (offer: any) => {
    if (isUmkmVoucher(offer)) {
      return (
        <UmkmThumbnail
          imageUrl={offer.imageUrl}
          category={offer.umkmCategory || offer.umkmCategoryLabel || offer.category}
          title={offer.title}
          className="w-full h-full"
          iconSize={24}
          roundedClassName="rounded-2xl"
        />
      );
    }
    if (offer.imageUrl) {
      return (
        <img
          src={normalizePhotoUrl(offer.imageUrl)}
          alt={offer.title}
          className="w-full h-full object-cover rounded-2xl"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      );
    }
    // Fallback based on category
    switch (offer.category) {
      case 'E-Wallet':
        return <Zap size={24} className="text-blue-500 fill-blue-500" />;
      case 'Donasi':
      case 'Donasi / Lingkungan':
        return <Trees size={24} className="text-emerald-500" />;
      case 'Energi':
        return <Zap size={24} className="text-amber-500 fill-amber-500" />;
      case 'Merchandise':
        return <ShoppingBag size={24} className="text-orange-500" />;
      case 'Telekomunikasi':
        return <Zap size={24} className="text-purple-500 fill-purple-500" />;
      default:
        return <Gift size={24} className="text-emerald-500" />;
    }
  };

  const handleClaim = () => {
    if (selectedOffer) {
      onClaim(selectedOffer);
      setSelectedOffer(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -100 }}
      className="fixed inset-0 bg-stone-50 z-150 overflow-y-auto"
    >
      <div className="p-6 max-w-5xl mx-auto min-h-screen pb-32">
        <header className="flex items-center justify-between mb-8">
          <button onClick={onBack} className="p-3 bg-white rounded-2xl shadow-sm border border-stone-100 active:scale-95 transition-transform">
            <ArrowLeft size={20} className="text-stone-600" />
          </button>
          <div className="bg-emerald-600 px-6 py-2 rounded-2xl text-white font-bold flex items-center gap-2 shadow-lg shadow-emerald-100">
            <Coins size={18} />
            {points.toLocaleString()} <span className="text-[10px] opacity-70">NP</span>
          </div>
        </header>

        <div className="mb-6">
          <h2 className="text-3xl font-display font-black text-stone-900 mb-2">Penukaran Poin</h2>
          <p className="text-sm text-stone-500">Ubah kepedulianmu menjadi manfaat nyata & dukung UMKM lokal.</p>
        </div>

        {/* Search & Category Filter */}
        <div className="mb-6 space-y-3">
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari voucher UMKM, e-wallet, atau merchandise..."
              className="w-full pl-11 pr-4 py-3 bg-white border border-stone-200 rounded-2xl text-sm text-stone-800 placeholder:text-stone-400 outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  if (cat !== 'Voucher UMKM') setSelectedUmkmCategory('Semua');
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${selectedCategory === cat
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-200'
                  : 'bg-white text-stone-600 border border-stone-200 hover:border-emerald-300'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {selectedCategory === 'Voucher UMKM' && (
            <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-stone-400 shrink-0">Jenis usaha</span>
              <button
                type="button"
                onClick={() => setSelectedUmkmCategory('Semua')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${selectedUmkmCategory === 'Semua'
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-white text-stone-600 border-stone-200 hover:border-amber-300'
                  }`}
              >
                Semua
              </button>
              {UMKM_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedUmkmCategory(cat.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${selectedUmkmCategory === cat.id
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-amber-300'
                    }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white p-5 rounded-4xl border border-stone-100 flex items-center gap-4">
                <div className="w-14 h-14 skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-20 skeleton-shimmer" />
                  <div className="h-4 w-3/4 skeleton-shimmer" />
                  <div className="h-3 w-24 skeleton-shimmer" />
                </div>
                <div className="h-10 w-20 skeleton-shimmer shrink-0" />
              </div>
            ))}
          </div>
        ) : filteredOffers.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-[40px] border border-stone-100 p-8 shadow-sm">
            <Gift className="mx-auto text-stone-300 mb-4" size={48} />
            <h3 className="font-bold text-stone-800 mb-1">
              {offers.length === 0 ? 'Belum Ada Hadiah' : 'Hadiah Tidak Ditemukan'}
            </h3>
            <p className="text-stone-500 text-sm mb-4">
              {offers.length === 0
                ? 'Silakan hubungi admin atau kembali lagi nanti untuk melihat penukaran poin terbaru.'
                : 'Coba ubah filter kategori atau kata kunci pencarian.'}
            </p>
            {offers.length > 0 && (
              <button
                type="button"
                onClick={() => { setSelectedCategory('Semua'); setSearchQuery(''); }}
                className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredOffers.map((offer, idx) => {
              const umkm = isUmkmVoucher(offer);
              const umkmCat = resolveUmkmCategory(offer.umkmCategory || offer.umkmCategoryLabel || offer.category);
              return (
                <motion.div
                  key={offer.id || idx}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                  className={
                    umkm
                      ? 'bg-white rounded-[28px] border border-amber-100 shadow-sm overflow-hidden flex flex-col group card-interactive'
                      : 'bg-white p-5 rounded-4xl border border-stone-100 shadow-sm flex items-center gap-4 group card-interactive'
                  }
                >
                  {umkm ? (
                    <>
                      <div className="relative h-32 w-full overflow-hidden bg-stone-50">
                        <UmkmThumbnail
                          imageUrl={offer.imageUrl}
                          category={offer.umkmCategory || offer.umkmCategoryLabel || offer.category}
                          title={offer.title}
                          className="w-full h-full group-hover:scale-105 transition-transform duration-500"
                          iconSize={44}
                          roundedClassName="rounded-none"
                        />
                        <span className="absolute top-2.5 left-2.5 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg bg-white/90 text-amber-700 shadow-sm">
                          Kartu Voucher UMKM
                        </span>
                        <span className={`absolute top-2.5 right-2.5 text-[9px] font-bold px-2 py-1 rounded-lg bg-white/90 ${umkmCat.textClass} shadow-sm`}>
                          {umkmCat.label}
                        </span>
                      </div>
                      <div className="p-4 flex flex-col flex-1 gap-1.5">
                        {offer.umkmName && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md self-start max-w-full truncate">
                            {offer.umkmName}
                          </span>
                        )}
                        <h4 className="font-bold text-stone-800 leading-snug line-clamp-2 min-h-[2.5rem]">{offer.title}</h4>
                        {Number(offer.voucherExpiryDays) > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-stone-400">
                            <Clock size={11} /> Berlaku {Number(offer.voucherExpiryDays)} hari setelah klaim
                          </span>
                        )}
                        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                          <div className="flex items-center gap-1.5">
                            <Coins size={13} className="text-amber-500" />
                            <span className="text-xs font-bold text-amber-600">{offer.points.toLocaleString()} NP</span>
                          </div>
                          <button
                            onClick={() => setSelectedOffer(offer)}
                            disabled={points < offer.points}
                            className={`py-2.5 px-5 rounded-2xl font-bold text-xs shadow-sm transition-all shrink-0 cursor-pointer ${points >= offer.points
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100 active:scale-95'
                              : 'bg-stone-100 text-stone-300 pointer-events-none'
                              }`}
                          >
                            {points >= offer.points ? 'Tukar' : 'Kurang'}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-14 h-14 bg-stone-50 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform overflow-hidden shrink-0 border border-stone-100">
                        {renderOfferIcon(offer)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-[10px] font-black text-emerald-700/70 uppercase tracking-widest truncate">{offer.category}</p>
                        </div>
                        <h4 className="font-bold text-stone-800 truncate">{offer.title}</h4>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Coins size={12} className="text-amber-500" />
                          <span className="text-xs font-bold text-amber-600">{offer.points.toLocaleString()} NP</span>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedOffer(offer)}
                        disabled={points < offer.points}
                        className={`py-3 px-5 rounded-2xl font-bold text-xs shadow-sm transition-all shrink-0 cursor-pointer ${points >= offer.points
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100 active:scale-95'
                          : 'bg-stone-100 text-stone-300 pointer-events-none'
                          }`}
                      >
                        {points >= offer.points ? 'Tukar' : 'Kurang'}
                      </button>
                    </>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        <div className="mt-12 p-7 sm:p-8 bg-linear-to-br from-emerald-100 via-teal-50 to-amber-50 rounded-[40px] text-center border border-emerald-200/60 shadow-sm">
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
            <ShoppingBag size={24} className="text-emerald-600" />
          </div>
          <p className="text-xs font-black text-emerald-800 mb-1.5 uppercase tracking-widest">Kemitraan UMKM Lokal</p>
          <p className="text-stone-700 text-sm font-medium max-w-md mx-auto">
            Punya usaha kopi, kuliner, sembako, atau kerajinan ramah lingkungan? Daftarkan voucher UMKM Anda agar nasabah bisa menukar NeuroPoints!
          </p>
          {onOpenUmkmRegister && (
            <button
              type="button"
              onClick={onOpenUmkmRegister}
              className="mt-5 inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow-md shadow-emerald-600/20 active:scale-95 transition-all cursor-pointer"
            >
              <Plus size={16} />
              <span>Daftarkan UMKM Sekarang</span>
            </button>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {selectedOffer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-900/60 backdrop-blur-md z-200 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-sm rounded-[40px] p-8 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -mr-16 -mt-16 blur-2xl" />

              <div className="w-20 h-20 bg-emerald-50 rounded-4xl flex items-center justify-center mx-auto mb-6 text-emerald-600">
                <CheckCircle2 size={40} />
              </div>

              <div className="text-center mb-8">
                <h3 className="text-2xl font-display font-black text-stone-900 mb-2">Selamat!</h3>
                <p className="text-stone-500 text-sm leading-relaxed">
                  Kamu sudah bisa mendapatkan <span className="font-bold text-emerald-600">"{selectedOffer.title}"</span>. Apakah kamu ingin klaim sekarang?
                </p>
              </div>

              {isUmkmVoucher(selectedOffer) && Number(selectedOffer.voucherExpiryDays) > 0 && (
                <div className="mb-5 flex items-center justify-center gap-2 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5">
                  <Clock size={14} />
                  Voucher berlaku {Number(selectedOffer.voucherExpiryDays)} hari setelah klaim
                </div>
              )}

              <div className="space-y-3">
                <button
                  onClick={handleClaim}
                  className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-emerald-200 active:scale-95 transition-all flex items-center justify-center gap-3"
                >
                  {isUmkmVoucher(selectedOffer) ? <ScanLine size={20} /> : <Instagram size={20} />}
                  {isUmkmVoucher(selectedOffer) ? 'Terbitkan E-Voucher' : 'DM Admin Instagram'}
                </button>
                <button
                  onClick={() => setSelectedOffer(null)}
                  className="w-full py-4 bg-stone-50 text-stone-400 rounded-2xl font-bold text-sm hover:bg-stone-100 transition-colors"
                >
                  Nanti Saja
                </button>
              </div>

              <p className="text-[10px] text-stone-300 text-center mt-6 uppercase font-black tracking-widest leading-relaxed">
                {isUmkmVoucher(selectedOffer)
                  ? <>Kartu Voucher UMKM diterbitkan &<br />poin langsung terpotong</>
                  : <>Poin terpotong otomatis &<br />Instagram DM admin akan terbuka</>}
              </p>
            </motion.div>
          </motion.div>
        )}

      </AnimatePresence>
    </motion.div>
  );
};

// Helper map for dynamic icon rendering
const IconMap: Record<string, React.ElementType> = {
  MapPin: MapPin,
  X: X,
  Trash2: Trash2,
  Camera: Camera,
  Leaf: Leaf,
  User: User,
  Award: Award,
  ImageIcon: ImageIcon,
  Loader2: Loader2,
  ArrowLeft: ArrowLeft,
  Info: Info,
  CheckCircle2: CheckCircle2,
  Recycle: Recycle,
  Droplets: Droplets,
  Zap: Zap,
  Flame: Flame,
  Sprout: Sprout,
  TrendingDown: TrendingDown,
  ChevronRight: ChevronRight,
  BookOpen: BookOpen,
  Plus: Plus,
  Sparkles: Sparkles,
  BarChart3: BarChart3,
  Lightbulb: Lightbulb,
  Instagram: Instagram,
  ShoppingBag: ShoppingBag,
  Trees: Trees,
  Coins: Coins,
  Check: Check,
  Minus: Minus,
  AlertTriangle: AlertTriangle,
};

const EducationList = ({ onBack, onSelectArticle, isDesktop = false }: {
  onBack: () => void,
  onSelectArticle: (article: any) => void,
  isDesktop?: boolean
}) => {
  const [articles, setArticles] = useState<any[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    import('./services/missionService').then(({ getPublishedArticles }) => {
      const unsub = getPublishedArticles((fetched: any[]) => {
        setArticles(fetched.length > 0 ? fetched : EDUCATIONAL_ARTICLES);
        setLoadingArticles(false);
      });
      return unsub;
    });
  }, []);

  const displayArticles = useMemo(() => {
    if (loadingArticles) return [];
    if (!searchQuery.trim()) return articles;
    const q = searchQuery.toLowerCase();
    return articles.filter(a =>
      a.title?.toLowerCase().includes(q) ||
      a.excerpt?.toLowerCase().includes(q) ||
      a.author?.toLowerCase().includes(q)
    );
  }, [loadingArticles, articles, searchQuery]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className={`pb-40 ${isDesktop ? 'p-6 sm:p-8 max-w-5xl mx-auto' : 'p-4 pb-36 max-w-md mx-auto'}`}
    >
      <header className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-black text-stone-900 flex items-center gap-2">
            <span>Pusat Edukasi</span>
            <BookOpen size={20} className="text-emerald-600" />
          </h2>
          <p className="text-[11px] sm:text-xs text-stone-500 font-medium mt-0.5">
            Panduan cerdas pilah sampah & wawasan ramah lingkungan
          </p>
        </div>
        <button
          onClick={onBack}
          aria-label="Kembali"
          className="w-10 h-10 rounded-2xl bg-white hover:bg-stone-100 text-stone-700 flex items-center justify-center shadow-xs border border-stone-200 transition-all cursor-pointer active:scale-95 shrink-0"
          title="Kembali"
        >
          <ArrowLeft size={18} />
        </button>
      </header>

      {/* Search Bar */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari artikel atau topik daur ulang..."
          className="w-full pl-10 pr-9 py-2.5 bg-white border border-stone-200/90 rounded-2xl text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all shadow-xs"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            aria-label="Hapus pencarian artikel"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {loadingArticles ? (
        <div className={isDesktop ? "grid grid-cols-1 md:grid-cols-2 gap-5" : "flex flex-col gap-3.5"}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-3xl border border-stone-200/80 p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-24 skeleton-shimmer" />
                  <div className="h-4 w-2/3 skeleton-shimmer" />
                </div>
              </div>
              <div className="h-3 w-full skeleton-shimmer" />
              <div className="h-3 w-4/5 skeleton-shimmer" />
            </div>
          ))}
        </div>
      ) : displayArticles.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-stone-200 p-6">
          <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <BookOpen size={24} />
          </div>
          <h4 className="font-bold text-sm text-stone-800">Tidak ada artikel ditemukan</h4>
          <p className="text-xs text-stone-400 mt-1">Coba kata kunci pencarian yang lain.</p>
        </div>
      ) : (
        <div className={isDesktop ? "grid grid-cols-1 md:grid-cols-2 gap-5" : "flex flex-col gap-3.5"}>
          {displayArticles.map((article) => {
            const iconComp = IconMap[article.icon] || BookOpen;
            const isPdf = article.contentType === 'pdf';

            return (
              <motion.div
                key={article.id}
                whileHover={isDesktop ? { y: -3, scale: 1.01 } : {}}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectArticle(article)}
                className={`bg-white rounded-3xl border border-stone-200/80 hover:border-emerald-400 shadow-xs hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between ${isDesktop ? 'p-5 min-h-[170px]' : 'p-4 gap-2.5'
                  }`}
              >
                {/* Top Section: Header & Content */}
                <div className="flex flex-col gap-3">
                  {/* Header row: Icon, Category Badges & Chevron */}
                  <div className="flex items-center justify-between gap-3 w-full">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100 group-hover:scale-105 group-hover:bg-emerald-100/60 transition-all">
                        {React.createElement(iconComp, { size: 20, className: `text-${article.color || 'emerald'}-600` })}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        {isPdf && (
                          <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                            PDF
                          </span>
                        )}
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {article.category || 'Lingkungan'}
                        </span>
                        <span className="text-[10px] font-medium text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Clock size={11} className="text-stone-400" />
                          <span>{article.readTime}</span>
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-stone-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>

                  {/* Title & Excerpt */}
                  <div className="min-w-0">
                    <h4 className="font-bold text-stone-900 text-sm sm:text-base leading-snug group-hover:text-emerald-700 transition-colors line-clamp-2">
                      {article.title}
                    </h4>
                    <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed mt-1">
                      {article.excerpt}
                    </p>
                  </div>
                </div>

                {/* Footer: Author & Baca Selengkapnya */}
                <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-400">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1 pr-2">
                    <User size={12} className="text-stone-400 shrink-0" />
                    <span className="font-medium text-stone-600 truncate max-w-[220px]">
                      {article.author || 'Tim Edukasi'}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 group-hover:text-emerald-700 group-hover:underline shrink-0">
                    Baca Selengkapnya →
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
};

// Helper untuk menghilangkan pesan notifikasi duplikat/spam
const deduplicateNotifications = (notifs: NotificationItem[]): NotificationItem[] => {
  if (!notifs || !Array.isArray(notifs)) return [];
  const seen = new Set<string>();
  return notifs.filter(n => {
    // Notifikasi status akun partner cukup 1 pesan saja, tidak boleh berulang
    const key = n.title === 'Akun Terdaftar sebagai Partner'
      ? 'partner_notice'
      : `${n.title.trim()}_${n.message.trim()}_${n.depositId || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// Helper untuk mendapatkan visual kategori sampah jika scan lama tidak menyimpan foto
const getScanVisual = (category?: string, name?: string) => {
  const text = `${category || ''} ${name || ''}`.toLowerCase();
  if (text.includes('organik') || text.includes('banana') || text.includes('pisang') || text.includes('makanan') || text.includes('buah') || text.includes('sayur') || text.includes('daun') || text.includes('sisa')) {
    return {
      bgColor: 'bg-emerald-50 border border-emerald-200/90',
      textColor: 'text-emerald-700',
      badgeBg: 'bg-emerald-100/90 text-emerald-800 border-emerald-200',
      label: 'Organik',
      icon: <Leaf size={22} className="text-emerald-600" />
    };
  }
  if (text.includes('plastik') || text.includes('bucket') || text.includes('pail') || text.includes('botol') || text.includes('gelas') || text.includes('ember') || text.includes('kresek') || text.includes('sedotan')) {
    return {
      bgColor: 'bg-blue-50 border border-blue-200/90',
      textColor: 'text-blue-700',
      badgeBg: 'bg-blue-100/90 text-blue-800 border-blue-200',
      label: 'Plastik',
      icon: <Recycle size={22} className="text-blue-600" />
    };
  }
  if (text.includes('kertas') || text.includes('paper') || text.includes('karton') || text.includes('kardus') || text.includes('buku') || text.includes('dokumen')) {
    return {
      bgColor: 'bg-amber-50 border border-amber-200/90',
      textColor: 'text-amber-700',
      badgeBg: 'bg-amber-100/90 text-amber-800 border-amber-200',
      label: 'Kertas',
      icon: <FileText size={22} className="text-amber-600" />
    };
  }
  if (text.includes('logam') || text.includes('metal') || text.includes('kaleng') || text.includes('besi') || text.includes('aluminium') || text.includes('kawat')) {
    return {
      bgColor: 'bg-slate-100 border border-slate-300/90',
      textColor: 'text-slate-800',
      badgeBg: 'bg-slate-200/90 text-slate-800 border-slate-300',
      label: 'Logam',
      icon: <Package size={22} className="text-slate-700" />
    };
  }
  if (text.includes('kaca') || text.includes('glass') || text.includes('cermin') || text.includes('beling')) {
    return {
      bgColor: 'bg-cyan-50 border border-cyan-200/90',
      textColor: 'text-cyan-700',
      badgeBg: 'bg-cyan-100/90 text-cyan-800 border-cyan-200',
      label: 'Kaca',
      icon: <Sparkles size={22} className="text-cyan-600" />
    };
  }
  if (text.includes('b3') || text.includes('baterai') || text.includes('elektronik') || text.includes('hazard') || text.includes('lampu') || text.includes('aki')) {
    return {
      bgColor: 'bg-rose-50 border border-rose-200/90',
      textColor: 'text-rose-700',
      badgeBg: 'bg-rose-100/90 text-rose-800 border-rose-200',
      label: 'B3',
      icon: <AlertTriangle size={22} className="text-rose-600" />
    };
  }
  return {
    bgColor: 'bg-emerald-50/70 border border-emerald-200/80',
    textColor: 'text-emerald-700',
    badgeBg: 'bg-stone-100 text-stone-700 border-stone-200',
    label: category || 'Sampah',
    icon: <Camera size={22} className="text-emerald-600" />
  };
};

const UserDashboard = ({
  userData,
  onPointsClick,
  onBack,
  onDeleteHistory,
  onClearAllHistory,
  saveUserData,
  onShowQR,
  onShowPartner,
  onShowPartnerTx,
  onShowUserDeposit,
  onOpenLeaderboard,
  onOpenAchievements,
  onOpenEVoucher,
  isDesktop = false
}: {
  userData: UserData;
  onPointsClick: () => void;
  onBack: () => void;
  onDeleteHistory: (id: string) => void;
  onClearAllHistory?: () => void;
  saveUserData: (data: UserData) => void;
  onShowQR: () => void;
  onShowPartner: () => void;
  onShowPartnerTx: () => void;
  onShowUserDeposit?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenAchievements?: () => void;
  onOpenEVoucher?: (
    claim: ClaimHistoryItem,
    meta?: { status: string; usedAt?: string; issuedAt?: string; expiredAt?: string }
  ) => void;
  isDesktop?: boolean;
}) => {
  const [activeTab, setActiveTab] = useState<'scan' | 'deposit' | 'claim' | 'transactions'>('scan');
  const [filterDay, setFilterDay] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [userTransactions, setUserTransactions] = useState<any[]>([]);
  const [txSearch, setTxSearch] = useState('');
  const [txStatusFilter, setTxStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [isPartner, setIsPartner] = useState(false);
  const [partnerDoc, setPartnerDoc] = useState<any>(null);
  const [previewScan, setPreviewScan] = useState<ScanHistoryItem | null>(null);

  useEffect(() => {
    if (!userData.uid) return;
    const checkPartner = async () => {
      const q1 = query(collection(db, 'partners'), where('ownerUid', '==', userData.uid));
      const snap1 = await getDocs(q1);
      if (!snap1.empty) {
        setIsPartner(true);
        setPartnerDoc(snap1.docs[0].data());
        return;
      }
      const q2 = query(collection(db, 'partners'), where('email', '==', userData.email));
      const snap2 = await getDocs(q2);
      if (!snap2.empty) {
        setIsPartner(true);
        setPartnerDoc(snap2.docs[0].data());
      }
    };
    checkPartner();
  }, [userData.uid, userData.email]);

  useEffect(() => {
    if (!isPartner || !partnerDoc || !userData?.email) return;

    const currentNotifs = userData.notifications || [];
    const cleanedNotifs = deduplicateNotifications(currentNotifs);
    const alreadyHasPartnerNotif = cleanedNotifs.some(n => n.title === 'Akun Terdaftar sebagai Partner');
    const hasSpamDuplicates = cleanedNotifs.length !== currentNotifs.length;

    if (!alreadyHasPartnerNotif) {
      const partnerNotification: NotificationItem = {
        id: 'partner_notice_' + (userData.uid || Math.random().toString(36).substr(2, 9)),
        title: 'Akun Terdaftar sebagai Partner',
        message: `Akun Google ini (${userData.email}) sudah terdaftar sebagai Partner: ${partnerDoc.name || 'Bank Sampah'}. Silakan login melalui menu Partner untuk mengakses dashboard partner.`,
        date: new Date().toLocaleString('id-ID'),
        type: 'warning',
        isRead: false
      };
      saveUserData({ ...userData, notifications: [partnerNotification, ...cleanedNotifs] });
    } else if (hasSpamDuplicates) {
      // Otomatis bersihkan spam notifikasi berulang yang menumpuk
      saveUserData({ ...userData, notifications: cleanedNotifs });
    }
  }, [isPartner, partnerDoc?.name, userData?.email]);

  const filteredScanHistory = useMemo(() => {
    const history = userData.scanHistory || [];
    if (!filterDay && !filterMonth && !filterYear) return history;

    return history.filter(item => {
      // item.date format: D/M/YYYY HH.MM.SS or DD/MM/YYYY HH.MM.SS (potentially with a comma before time)
      const datePart = item.date.split(' ')[0]; // Get "D/M/YYYY" or "DD/MM/YYYY,"
      const dateSegments = datePart.split('/'); // Get ['D', 'M', 'YYYY'] or ['DD', 'MM', 'YYYY,']

      const itemDayRaw = dateSegments[0];
      const itemMonthRaw = dateSegments[1];
      const itemYearRaw = dateSegments[2]; // Could be "YYYY" or "YYYY,"

      const itemDay = itemDayRaw.padStart(2, '0'); // Pad to 'DD' format
      const itemMonth = itemMonthRaw.padStart(2, '0'); // Pad to 'MM' format
      const itemYear = itemYearRaw.replace(',', ''); // Remove potential trailing comma

      let match = true;
      if (filterYear) match = match && itemYear === filterYear; // filterYear is already a string like '2024'
      if (filterMonth) match = match && itemMonth === filterMonth.padStart(2, '0'); // filterMonth is 'M' or 'MM'
      if (filterDay) match = match && itemDay === filterDay.padStart(2, '0'); // filterDay is 'D' or 'DD'
      return match;
    });
  }, [userData.scanHistory, filterDay, filterMonth, filterYear]);

  // Otomatis deduplikasi jika userData.badges memiliki duplikat pada kategori yang sama
  useEffect(() => {
    if (!userData.badges || userData.badges.length <= 1) return;
    const catMap = new Map<string, UserBadge>();
    let hasDupes = false;
    userData.badges.forEach((b: UserBadge) => {
      const existing = catMap.get(b.category);
      if (existing) {
        hasDupes = true;
        if (b.rank < existing.rank || (b.rank === existing.rank && (b.awardedTimestamp || 0) >= (existing.awardedTimestamp || 0))) {
          catMap.set(b.category, b);
        }
      } else {
        catMap.set(b.category, b);
      }
    });

    if (hasDupes) {
      const cleanBadges = Array.from(catMap.values()).sort((a, b) => a.rank - b.rank);
      saveUserData({ ...userData, badges: cleanBadges });
    }
  }, [userData.badges]);

  const uniqueActiveBadgesCount = useMemo(() => {
    const catMap = new Map<string, any>();
    (userData.badges || []).filter(isBadgeActive).forEach(b => {
      const existing = catMap.get(b.category);
      if (!existing || b.rank < existing.rank || (b.rank === existing.rank && (b.awardedTimestamp || 0) >= (existing.awardedTimestamp || 0))) {
        catMap.set(b.category, b);
      }
    });
    return catMap.size;
  }, [userData.badges]);

  // Sinkronisasi masa berlaku & status E-Voucher user (untuk menyembunyikan
  // yang sudah kedaluwarsa dan memblokir voucher yang sudah digunakan).
  const [issuedVoucherExpiry, setIssuedVoucherExpiry] = useState<Record<string, string>>({});
  const [issuedVoucherStatus, setIssuedVoucherStatus] = useState<
    Record<string, { status: string; usedAt?: string; issuedAt?: string; expiredAt?: string }>
  >({});
  useEffect(() => {
    if (!userData.uid) return;
    const q = query(collection(db, 'issued_vouchers'), where('userUid', '==', userData.uid));
    const unsub = onSnapshot(q, (snap) => {
      const map: Record<string, string> = {};
      const statusMap: Record<string, { status: string; usedAt?: string; issuedAt?: string; expiredAt?: string }> = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        if (data.code && data.expiredAt) map[data.code] = data.expiredAt;
        if (data.code) {
          statusMap[data.code] = {
            status: data.status || 'issued',
            usedAt: data.usedAt,
            issuedAt: data.issuedAt,
            expiredAt: data.expiredAt,
          };
        }
      });
      setIssuedVoucherExpiry(map);
      setIssuedVoucherStatus(statusMap);
    });
    return () => unsub();
  }, [userData.uid]);

  // Sinkronisasi riwayat klaim hadiah profil
  const displayClaimHistory = useMemo(() => {
    const now = Date.now();
    const rawClaims = [...(userData.claimHistory || [])].filter((c) => {
      // Voucher UMKM yang sudah kedaluwarsa tidak lagi ditampilkan di menu user.
      const expiry = c.expiredAt || (c.voucherCode ? issuedVoucherExpiry[c.voucherCode] : undefined);
      if (c.isUmkmVoucher && expiry) {
        return new Date(expiry).getTime() >= now;
      }
      return true;
    });
    const categoryLabels: Record<string, string> = {
      scanner: 'Scanner Sampah AI',
      collector: 'Pengumpul Sampah',
      quiz: 'Si Paling Kuis'
    };

    // Pastikan setiap medali leaderboard yang dimiliki user masuk ke riwayat klaim hadiah
    (userData.badges || []).forEach((b: any) => {
      const catLabel = categoryLabels[b.category] || b.category;
      const expectedTitle = `Hadiah Juara #${b.rank} (${catLabel})`;
      const hasClaim = rawClaims.some(c =>
        (c.title && c.title.toLowerCase().includes(catLabel.toLowerCase())) ||
        (c.id && c.id.includes(b.category))
      );

      if (!hasClaim) {
        rawClaims.unshift({
          id: `lb_claim_${b.category}_${b.rank}`,
          title: expectedTitle,
          points: b.pointsReward || (b.rank === 1 ? 1000 : b.rank === 2 ? 500 : 250),
          date: b.awardedAt || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
          status: 'Success' as const,
          userEmail: userData.email,
          userUid: userData.uid
        });
      }
    });

    return rawClaims;
  }, [userData.claimHistory, userData.badges, userData.email, userData.uid, issuedVoucherExpiry]);

  useEffect(() => {
    if (!userData.uid) return;
    const q = query(collection(db, 'transactions'), where('userUid', '==', userData.uid));
    const unsub = onSnapshot(q, (snap) => {
      const txs = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((tx: any) => tx.type === 'leaderboard_reward' || (tx.photoUrl && typeof tx.photoUrl === 'string' && tx.photoUrl.trim() !== ''));

      // Backfill / sinkronkan hadiah leaderboard dari userData.badges jika belum ada di koleksi transactions
      const existingLbKeys = new Set(
        txs
          .filter((t: any) => t.type === 'leaderboard_reward')
          .map((t: any) => `${t.category}_${t.rank || (t.partnerName?.includes('#1') ? 1 : t.partnerName?.includes('#2') ? 2 : 3)}`)
      );

      const categoryLabels: Record<string, string> = {
        scanner: 'Scanner Sampah AI',
        collector: 'Pengumpul Sampah',
        quiz: 'Si Paling Kuis'
      };

      const syntheticLbTxs: any[] = [];
      const userBadges = userData.badges || [];

      userBadges.forEach((b: any) => {
        const key = `${b.category}_${b.rank}`;
        if (!existingLbKeys.has(key)) {
          existingLbKeys.add(key);
          const rewardTx = {
            id: `lb_tx_${b.id || key}`,
            userUid: userData.uid,
            userEmail: userData.email || '',
            type: 'leaderboard_reward',
            partnerName: `Hadiah Juara #${b.rank} Leaderboard`,
            category: b.category,
            categoryLabel: categoryLabels[b.category] || 'Pemenang Papan Peringkat',
            totalPoints: b.pointsReward || (b.rank === 1 ? 1000 : b.rank === 2 ? 500 : 250),
            points: b.pointsReward || (b.rank === 1 ? 1000 : b.rank === 2 ? 500 : 250),
            totalWeight: 0,
            weight: 0,
            status: 'approved',
            photoUrl: 'leaderboard_reward_badge',
            createdAt: b.awardedTimestamp ? new Date(b.awardedTimestamp).toISOString() : new Date().toISOString()
          };
          syntheticLbTxs.push(rewardTx);
        }
      });

      const allMerged = [...txs, ...syntheticLbTxs];
      setUserTransactions(allMerged.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    });
    return () => unsub();
  }, [userData.uid, userData.badges, userData.claimedLeaderboardRewards]);

  const totalDepositKg = useMemo(() => {
    const manualKg = (userData.depositHistory || [])
      .filter((d) => d.status === 'Approved')
      .reduce((acc, d) => acc + (Number(d.totalWeight) || 0), 0);
    const partnerKg = userTransactions
      .filter((t: any) => t.status === 'approved' && t.type !== 'leaderboard_reward')
      .reduce((acc, t: any) => acc + (Number(t.totalWeight || t.weight) || 0), 0);
    return manualKg + partnerKg;
  }, [userData.depositHistory, userTransactions]);

  const filteredDeposits = useMemo(() => {
    const list = userData.depositHistory || [];
    const q = txSearch.trim().toLowerCase();
    return list.filter((d) => {
      const st = (d.status || '').toLowerCase();
      if (txStatusFilter !== 'all' && st !== txStatusFilter) return false;
      if (!q) return true;
      return (
        (d.date || '').toLowerCase().includes(q) ||
        (d.location || '').toLowerCase().includes(q) ||
        d.items.some((it) => (it.category || '').toLowerCase().includes(q))
      );
    });
  }, [userData.depositHistory, txSearch, txStatusFilter]);

  const filteredUserTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return userTransactions.filter((tx: any) => {
      const isLb = tx.type === 'leaderboard_reward';
      const st = isLb ? 'approved' : (tx.status || '').toLowerCase();
      if (txStatusFilter !== 'all' && st !== txStatusFilter) return false;
      if (!q) return true;
      return (
        (tx.partnerName || '').toLowerCase().includes(q) ||
        (tx.categoryLabel || tx.category || '').toLowerCase().includes(q) ||
        (tx.createdAt || '').toLowerCase().includes(q)
      );
    });
  }, [userTransactions, txSearch, txStatusFilter]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className={`min-h-screen bg-[#fafaf9] ${isDesktop ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-32' : 'p-4 sm:p-6 pb-48'}`}
    >
      {/* 1. Header Profil Lebar & Mewah (Full-Width Top Header) */}
      <UserProfileHeader
        userData={userData}
        onSaveUserData={saveUserData}
        onShowQR={onShowQR}
        onShowPartnerTx={onShowPartnerTx}
        isPartner={isPartner}
        partnerDoc={partnerDoc}
        isDesktop={isDesktop}
      />

      {/* 2. Quick Stat Cards (Responsive Grid: 4 Columns on Desktop, 2x2 Grid on Mobile) */}
      <div className={isDesktop ? "grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8" : "grid grid-cols-2 gap-3 mb-6"}>
        {/* NeuroPoints Saldo */}
        <div className={`bg-white ${isDesktop ? 'p-5' : 'p-3.5 sm:p-4'} rounded-3xl border border-stone-200/80 shadow-xs relative overflow-hidden group hover:border-amber-300 card-interactive`}>
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#FEF6E6] text-[#f59e0b] flex items-center justify-center">
              <Coins size={18} />
            </div>
            <button
              onClick={onPointsClick}
              className="text-[10px] font-black text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-1 rounded-xl transition-colors cursor-pointer"
            >
              Tukar →
            </button>
          </div>
          <p className="text-[10px] font-black text-stone-400 uppercase tracking-wider truncate">Saldo NeuroPoints</p>
          <h4 className="text-xl sm:text-2xl font-display font-black font-mono tabular-nums text-[#333333] mt-0.5 truncate">
            {(userData.points || 0).toLocaleString('id-ID')}
            <span className="text-xs text-[#f59e0b] ml-1 font-bold font-sans">NP</span>
          </h4>
        </div>

        {/* Total Aktivitas */}
        <div className={`bg-white ${isDesktop ? 'p-5' : 'p-3.5 sm:p-4'} rounded-3xl border border-stone-200/80 shadow-xs relative overflow-hidden group hover:border-emerald-300 card-interactive`}>
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#ECF8F3] text-[#0d9488] flex items-center justify-center">
              <Camera size={18} />
            </div>
            <span className="text-[10px] font-bold text-[#0d9488] bg-[#ECF8F3] px-2 py-0.5 rounded-xl font-mono">
              {totalDepositKg.toFixed(1)} kg
            </span>
          </div>
          <p className="text-[10px] font-black text-stone-400 uppercase tracking-wider truncate">Total Aktivitas</p>
          <h4 className="text-xl sm:text-2xl font-display font-black font-mono tabular-nums text-[#333333] mt-0.5">
            {userData.scans + (userData.depositHistory?.length || 0)}
          </h4>
          <p className="text-[10px] text-stone-500 font-medium mt-1 truncate">
            {userData.scans} scan • {userData.depositHistory?.length || 0} setor
          </p>
        </div>

        {/* Streak Aktivitas */}
        <div className={`bg-white ${isDesktop ? 'p-5' : 'p-3.5 sm:p-4'} rounded-3xl border border-stone-200/80 shadow-xs relative overflow-hidden group hover:border-orange-300 card-interactive`}>
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-orange-50 text-orange-500 flex items-center justify-center">
              <Flame size={18} />
            </div>
            <span className="text-[10px] font-black text-orange-700 bg-orange-50 px-2 py-0.5 rounded-xl">Aktif</span>
          </div>
          <p className="text-[10px] font-black text-stone-400 uppercase tracking-wider truncate">NeuroStreak</p>
          <h4 className="text-xl sm:text-2xl font-display font-black font-mono tabular-nums text-[#333333] mt-0.5">
            {userData.streak || 1}
            <span className="text-xs text-orange-600 ml-1 font-bold font-sans">Hari</span>
          </h4>
          <p className="text-[10px] text-stone-500 font-medium mt-1 truncate">
            Konsistensi pilah
          </p>
        </div>

        {/* Medali & Prestasi */}
        <div className={`bg-white ${isDesktop ? 'p-5' : 'p-3.5 sm:p-4'} rounded-3xl border border-stone-200/80 shadow-xs relative overflow-hidden group hover:border-yellow-300 card-interactive`}>
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-[#FEF6E6] text-amber-600 flex items-center justify-center">
              <Trophy size={18} />
            </div>
            <button
              onClick={onOpenAchievements}
              className="text-[10px] font-black text-amber-800 bg-amber-50 hover:bg-amber-100 px-2 py-1 rounded-xl transition-colors cursor-pointer"
            >
              Rak →
            </button>
          </div>
          <p className="text-[10px] font-black text-stone-400 uppercase tracking-wider truncate">Medali Kehormatan</p>
          <h4 className="text-xl sm:text-2xl font-display font-black font-mono tabular-nums text-[#333333] mt-0.5">
            {uniqueActiveBadgesCount}
            <span className="text-xs text-amber-700 ml-1 font-bold font-sans">Aktif</span>
          </h4>
          <p className="text-[10px] text-stone-500 font-medium mt-1 truncate">
            Masa aktif 1 minggu
          </p>
        </div>
      </div>

      {/* 3. Medali Aktif Profil (Full-Width Showcase) */}
      <ActiveAchievementsCard
        badges={userData.badges || []}
        onOpenAchievements={onOpenAchievements || (() => { })}
        onOpenLeaderboard={onOpenLeaderboard || (() => { })}
        isDesktop={isDesktop}
      />

      {/* 4. Riwayat & Transaksi (Full-Width Modern Card) */}
      <div className="bg-white p-6 sm:p-8 rounded-4xl border border-stone-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-xl font-display font-black text-stone-900">Riwayat & Transaksi</h3>
            <p className="text-xs text-stone-500 font-medium mt-0.5">Catatan lengkap aktivitas pemilahan dan mutasi poin kamu</p>
          </div>
        </div>
        {/* Tabs */}
        <div className="flex bg-stone-100 p-1.5 rounded-3xl mb-8 overflow-x-auto hide-scrollbar border border-stone-200">
          <button
            onClick={() => setActiveTab('scan')}
            className={`flex-1 min-w-20 py-3 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'scan' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}
          >
            Scan
          </button>
          <button
            onClick={() => setActiveTab('deposit')}
            className={`flex-1 min-w-20 py-3 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'deposit' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}
          >
            Setor
          </button>
          <button
            onClick={() => setActiveTab('claim')}
            className={`flex-1 min-w-20 py-3 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'claim' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}
          >
            Klaim
          </button>
          <button
            onClick={() => setActiveTab('transactions')}
            className={`flex-1 min-w-20 py-3 rounded-[20px] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'transactions' ? 'bg-white text-emerald-600 shadow-sm' : 'text-stone-400'}`}
          >
            Transaksi
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'scan' && (
            <motion.div
              key="scan-tab"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-stone-800">Riwayat Scan</h3>
                  {filteredScanHistory.length > 0 && onClearAllHistory && (
                    <button
                      onClick={onClearAllHistory}
                      className="text-[10px] text-red-500 hover:text-red-700 font-bold bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg border border-red-100 transition-colors"
                      title="Hapus semua riwayat scan"
                    >
                      Hapus Semua
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="number" placeholder="DD" value={filterDay}
                    onChange={(e) => setFilterDay(e.target.value)}
                    className="text-[10px] w-10 py-1.5 bg-white border border-stone-200 rounded-lg text-center focus:ring-1 focus:ring-emerald-500 outline-none text-stone-700"
                  />
                  <input
                    type="number" placeholder="MM" value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                    className="text-[10px] w-10 py-1.5 bg-white border border-stone-200 rounded-lg text-center focus:ring-1 focus:ring-emerald-500 outline-none text-stone-700"
                  />
                </div>
              </div>

              <div className="space-y-4">
                {filteredScanHistory.length === 0 ? (
                  <div className="text-center py-14 px-6 bg-white rounded-[40px] border border-dashed border-stone-200">
                    <div className="w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-3 text-emerald-500">
                      <Camera size={26} />
                    </div>
                    <p className="text-stone-500 text-sm font-medium mb-4">Belum ada riwayat scan sampah.</p>
                    <button
                      type="button"
                      onClick={onBack}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow-sm active:scale-95 transition-all cursor-pointer"
                    >
                      <Camera size={14} />
                      <span>Mulai Scan Sampah</span>
                    </button>
                  </div>
                ) : (
                  filteredScanHistory.map((item) => {
                    const itemImg = item.image || (item as any).photoUrl || (item as any).imageUrl || (item as any).thumbnail || (item as any).photo;
                    const visual = getScanVisual(item.category, item.name);

                    return (
                      <motion.div
                        key={item.id}
                        layout
                        onClick={() => setPreviewScan(item)}
                        className="bg-white p-4 rounded-4xl border border-stone-100 shadow-sm flex items-center gap-4 group cursor-pointer hover:border-emerald-200 hover:shadow-md transition-all"
                      >
                        <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 flex items-center justify-center">
                          {itemImg ? (
                            <img
                              src={itemImg}
                              alt={item.name}
                              className="w-full h-full object-cover rounded-2xl border border-stone-200 group-hover:scale-105 transition-transform duration-300"
                              onError={(e) => {
                                // Sembunyikan elemen img jika URL base64 atau link rusak, beralih ke visual fallback
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className={`w-full h-full rounded-2xl flex flex-col items-center justify-center ${visual.bgColor} shadow-inner`}>
                              {visual.icon}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-bold text-stone-800 text-sm truncate group-hover:text-emerald-700 transition-colors">
                              {item.name}
                            </h4>
                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${visual.badgeBg}`}>
                              {item.category || visual.label}
                            </span>
                          </div>
                          <p className="text-[10px] text-stone-400 font-medium mt-0.5">{item.date}</p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteHistory(item.id);
                          }}
                          className="w-9 h-9 rounded-xl bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 transition-all shrink-0 active:scale-95"
                          title="Hapus riwayat ini"
                        >
                          <Trash2 size={15} />
                        </button>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'deposit' && (
            <motion.div
              key="deposit-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
                <h3 className="font-display font-bold text-[#333333]">Riwayat Setor Sampah</h3>
                {(userData.depositHistory?.length || 0) > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        value={txSearch}
                        onChange={(e) => setTxSearch(e.target.value)}
                        placeholder="Cari kategori / tanggal..."
                        className="pl-8 pr-3 py-1.5 bg-[#fafaf9] border border-stone-200 rounded-xl text-xs text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500/30 w-44"
                      />
                    </div>
                    <select
                      value={txStatusFilter}
                      onChange={(e) => setTxStatusFilter(e.target.value as any)}
                      className="px-2.5 py-1.5 bg-[#fafaf9] border border-stone-200 rounded-xl text-xs font-bold text-stone-600 outline-none cursor-pointer"
                    >
                      <option value="all">Semua Status</option>
                      <option value="approved">Disetujui</option>
                      <option value="pending">Menunggu</option>
                      <option value="rejected">Ditolak</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="space-y-4">
                {(!userData.depositHistory || userData.depositHistory.length === 0) ? (
                  <div className="text-center py-14 px-6 bg-white rounded-[40px] border border-dashed border-stone-200">
                    <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-500">
                      <Recycle size={32} />
                    </div>
                    <p className="text-stone-500 text-sm font-medium mb-4">Belum ada setoran sampah.</p>
                    {onShowUserDeposit && (
                      <button
                        type="button"
                        onClick={onShowUserDeposit}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow-sm active:scale-95 transition-all cursor-pointer"
                      >
                        <Recycle size={14} />
                        <span>Setor ke Bank Sampah</span>
                      </button>
                    )}
                  </div>
                ) : filteredDeposits.length === 0 ? (
                  <div className="text-center py-10 bg-stone-50 rounded-3xl border border-dashed border-stone-200">
                    <p className="text-stone-500 text-xs font-medium">Tidak ada setoran yang cocok dengan filter.</p>
                  </div>
                ) : (
                  filteredDeposits.map((deposit) => (
                    <div
                      key={deposit.id}
                      className="bg-white p-5 rounded-4xl border border-stone-100 shadow-sm"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${deposit.status === 'Pending' ? 'text-amber-600' : deposit.status === 'Approved' ? 'text-emerald-600' : 'text-red-600'}`}>
                            {deposit.status === 'Pending' ? 'Pengajuan Menunggu' : deposit.status === 'Approved' ? 'Setoran Disetujui' : 'Setoran Ditolak'}
                          </p>
                          <h4 className="font-bold text-stone-800 text-sm">{deposit.date}</h4>
                        </div>
                        <div className="text-right">
                          {deposit.status === 'Rejected' ? (
                            <>
                              <p className="text-xs text-stone-400 line-through">
                                +{deposit.totalPoints} NP
                              </p>
                              <p className="text-sm font-display font-bold text-rose-500">
                                +0 NP
                              </p>
                            </>
                          ) : (
                            <p className={`text-sm font-display font-bold ${deposit.status === 'Approved' ? 'text-emerald-600' : 'text-amber-600'}`}>
                              +{deposit.totalPoints} NP
                            </p>
                          )}
                          <p className="text-[10px] text-stone-400 font-bold uppercase">{deposit.totalWeight.toFixed(1)} kg</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {deposit.items.map((item, idx) => (
                          <span key={idx} className="px-3 py-1 bg-stone-50 rounded-full text-[10px] font-bold text-stone-500 border border-stone-100">
                            {item.category}: {item.weight}kg
                          </span>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'claim' && (
            <motion.div
              key="claim-tab"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="space-y-6"
            >
              <h3 className="font-display font-bold text-stone-800 px-1">Riwayat Hadiah</h3>
              <div className="space-y-4">
                {(!displayClaimHistory || displayClaimHistory.length === 0) ? (
                  <div className="text-center py-14 px-6 bg-white rounded-[40px] border border-dashed border-stone-200">
                    <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-400">
                      <Award size={32} />
                    </div>
                    <p className="text-stone-500 text-sm font-medium mb-4">Belum ada hadiah diklaim.</p>
                    <button
                      type="button"
                      onClick={onPointsClick}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-2xl text-xs font-bold shadow-sm active:scale-95 transition-all cursor-pointer"
                    >
                      <Gift size={14} />
                      <span>Lihat Katalog Hadiah</span>
                    </button>
                  </div>
                ) : (
                  displayClaimHistory.map((claim) => {
                    const isLeaderboardReward = Boolean(
                      claim.title?.toLowerCase().includes('hadiah juara') ||
                      claim.id?.startsWith('lb_claim')
                    );
                    const claimCode = claim.voucherCode || `NC-${String(claim.id || '').slice(0, 8).toUpperCase()}`;
                    const isEvoucher = Boolean(claim.isUmkmVoucher);
                    const voucherMeta = claim.voucherCode ? issuedVoucherStatus[claim.voucherCode] : undefined;
                    const isVoucherUsed = isEvoucher && voucherMeta?.status === 'used';

                    return (
                      <div
                        key={claim.id}
                        className="bg-white p-5 rounded-4xl border border-stone-100 shadow-sm flex flex-col gap-3 hover:border-stone-200 transition-all"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${isLeaderboardReward
                            ? 'bg-amber-100/90 text-amber-600 ring-2 ring-amber-300/50'
                            : claim.status === 'Success' ? 'bg-emerald-50 text-emerald-500' :
                              claim.status === 'Rejected' ? 'bg-red-50 text-red-400' :
                                'bg-amber-50 text-amber-500'
                            }`}>
                            {isLeaderboardReward ? (
                              <Trophy size={22} className="text-amber-600" />
                            ) : isEvoucher ? (
                              <ScanLine size={22} />
                            ) : (
                              <Sparkles size={24} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="font-bold text-stone-800 text-sm truncate">{claim.title}</h4>
                              {isLeaderboardReward && (
                                <span className="text-[10px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                                  Top 3
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-stone-500 font-medium mt-0.5">{claim.date}</p>
                          </div>
                          <div className="text-right shrink-0">
                            {isLeaderboardReward ? (
                              <p className="text-sm font-black text-emerald-600">
                                +{claim.points.toLocaleString()} NP
                              </p>
                            ) : (
                              <p className={`text-xs font-bold ${claim.status === 'Success' ? 'text-stone-400 line-through' :
                                claim.status === 'Rejected' ? 'text-red-400 line-through' :
                                  'text-amber-600'
                                }`}>
                                {claim.status === 'Pending' ? '-' : ''}{claim.points.toLocaleString()} NP
                              </p>
                            )}
                            <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full mt-1 inline-block ${isVoucherUsed ? 'bg-blue-50 text-blue-600 border border-blue-200' : claim.status === 'Success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' :
                              claim.status === 'Rejected' ? 'bg-red-50 text-red-500 border border-red-200' :
                                'bg-amber-50 text-amber-600 border border-amber-200'
                              }`}>
                              {isVoucherUsed
                                ? 'Sudah Digunakan'
                                : isEvoucher && claim.status === 'Success'
                                  ? 'E-Voucher'
                                  : claim.status === 'Success'
                                    ? 'Diterima'
                                    : claim.status === 'Rejected'
                                      ? 'Ditolak'
                                      : 'Menunggu'}
                            </span>
                          </div>
                        </div>
                        {isEvoucher && (claim.expiredAt || voucherMeta?.expiredAt) && (
                          <div className="flex items-center gap-2">
                            <VoucherCountdown
                              compact
                              expiredAt={(claim.expiredAt || voucherMeta?.expiredAt) as string}
                              issuedAt={claim.issuedAt || voucherMeta?.issuedAt}
                            />
                          </div>
                        )}
                        {!isLeaderboardReward && claim.status !== 'Rejected' && (
                          <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-stone-100">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[10px] font-black uppercase tracking-wider text-stone-400">
                                {isEvoucher ? 'Kode Voucher:' : 'Kode Klaim:'}
                              </span>
                              <code className="px-2.5 py-0.5 bg-stone-100 text-stone-800 rounded-lg font-mono text-xs font-bold border border-stone-200 truncate">
                                {claimCode}
                              </code>
                            </div>
                            {isVoucherUsed ? (
                              <button
                                type="button"
                                onClick={() => feedback.toast.warning('Voucher ini sudah digunakan dan tidak bisa ditukar lagi ke UMKM.')}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 text-blue-500 text-[10px] font-black uppercase tracking-wider border border-blue-200 cursor-not-allowed shrink-0"
                              >
                                <Lock size={12} />
                                <span>Sudah Digunakan</span>
                              </button>
                            ) : isEvoucher && onOpenEVoucher ? (
                              <button
                                type="button"
                                onClick={() => onOpenEVoucher(claim, voucherMeta)}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-wider border border-amber-200 transition-colors cursor-pointer shrink-0"
                              >
                                <ScanLine size={12} />
                                <span>Lihat Voucher</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(claimCode)
                                    .then(() => feedback.toast.success(`Kode ${claimCode} disalin ke clipboard.`))
                                    .catch(() => feedback.toast.error('Gagal menyalin kode klaim.'));
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-wider border border-emerald-200 transition-colors cursor-pointer shrink-0"
                              >
                                <Copy size={12} />
                                <span>Salin Kode</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'transactions' && (
            <motion.div
              key="transactions-tab"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
                <h3 className="font-display font-bold text-[#333333]">Riwayat Transaksi</h3>
                {userTransactions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        value={txSearch}
                        onChange={(e) => setTxSearch(e.target.value)}
                        placeholder="Cari bank sampah / jenis..."
                        className="pl-8 pr-3 py-1.5 bg-[#fafaf9] border border-stone-200 rounded-xl text-xs text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500/30 w-44"
                      />
                    </div>
                    <select
                      value={txStatusFilter}
                      onChange={(e) => setTxStatusFilter(e.target.value as any)}
                      className="px-2.5 py-1.5 bg-[#fafaf9] border border-stone-200 rounded-xl text-xs font-bold text-stone-600 outline-none cursor-pointer"
                    >
                      <option value="all">Semua Status</option>
                      <option value="approved">Diterima</option>
                      <option value="pending">Menunggu</option>
                      <option value="rejected">Ditolak</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="space-y-4">
                {userTransactions.length === 0 ? (
                  <div className="text-center py-14 px-6 bg-white rounded-[40px] border border-dashed border-stone-200">
                    <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-4 text-teal-400">
                      <Activity size={32} />
                    </div>
                    <p className="text-stone-500 text-sm font-medium mb-4">Belum ada transaksi partner.</p>
                    {onShowUserDeposit && (
                      <button
                        type="button"
                        onClick={onShowUserDeposit}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-2xl text-xs font-bold shadow-sm active:scale-95 transition-all cursor-pointer"
                      >
                        <Recycle size={14} />
                        <span>Ajukan Setor Sampah</span>
                      </button>
                    )}
                  </div>
                ) : filteredUserTransactions.length === 0 ? (
                  <div className="text-center py-10 bg-stone-50 rounded-3xl border border-dashed border-stone-200">
                    <p className="text-stone-500 text-xs font-medium">Tidak ada transaksi yang cocok dengan filter.</p>
                  </div>
                ) : (
                  filteredUserTransactions.map((tx: any) => {
                    const isLeaderboardReward = tx.type === 'leaderboard_reward';
                    const isRejected = tx.status === 'rejected';
                    const isApproved = isLeaderboardReward || tx.status === 'approved';
                    const isPending = tx.status === 'pending';

                    return (
                      <div key={tx.id} className="bg-white p-5 rounded-4xl border border-stone-100 shadow-sm flex items-center gap-4 hover:border-stone-200 transition-all">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${isLeaderboardReward ? 'bg-amber-100/90 text-amber-600 ring-2 ring-amber-300/50' :
                          isApproved ? 'bg-emerald-50 text-emerald-500' :
                            isPending ? 'bg-amber-50 text-amber-500' :
                              isRejected ? 'bg-red-50 text-red-500' :
                                'bg-stone-50 text-stone-400'
                          }`}>
                          {isLeaderboardReward ? (
                            <Trophy size={22} className="text-amber-600" />
                          ) : isApproved ? (
                            <CheckCircle2 size={22} className="text-emerald-500" />
                          ) : isRejected ? (
                            <XCircle size={22} className="text-red-500" />
                          ) : isPending ? (
                            <Clock size={22} className="text-amber-500" />
                          ) : (
                            <Activity size={24} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-bold text-stone-800 text-sm truncate">
                              {tx.partnerName || (isLeaderboardReward ? 'Hadiah Papan Peringkat' : 'Bank Sampah')}
                            </h4>
                            {isLeaderboardReward && (
                              <span className="text-[10px] font-black text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                                Top 3
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-stone-500 font-medium mt-0.5 capitalize truncate">
                            {isLeaderboardReward
                              ? (tx.categoryLabel || 'Pemenang Papan Peringkat')
                              : `${tx.category || '-'} • ${tx.totalWeight || tx.weight || 0} kg`}
                          </p>
                          <p className="text-[10px] text-stone-400">
                            {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          {isRejected ? (
                            <>
                              <p className="text-xs font-bold text-stone-400 line-through">
                                +{tx.totalPoints || tx.points || 0} NP
                              </p>
                              <p className="text-[11px] font-black text-rose-500">
                                +0 NP
                              </p>
                            </>
                          ) : isPending ? (
                            <p className="text-xs font-bold text-amber-600">
                              +{tx.totalPoints || tx.points || 0} NP
                            </p>
                          ) : (
                            <p className="text-xs font-bold text-emerald-600">
                              +{tx.totalPoints || tx.points || 0} NP
                            </p>
                          )}
                          <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full mt-1 inline-block ${isApproved ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            isPending ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                              isRejected ? 'bg-red-50 text-red-600 border border-red-200' :
                                'bg-stone-50 text-stone-500'
                            }`}>
                            {isLeaderboardReward ? 'Diterima' :
                              isApproved ? 'Disetujui' :
                                isRejected ? 'Ditolak' :
                                  isPending ? 'Menunggu' :
                                    tx.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modal Detail Riwayat Scan */}
      <AnimatePresence>
        {previewScan && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPreviewScan(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[32px] p-6 max-w-sm w-full shadow-2xl space-y-4 border border-stone-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                  {previewScan.category || 'Hasil Scan AI'}
                </span>
                <button
                  onClick={() => setPreviewScan(null)}
                  className="w-8 h-8 rounded-full bg-stone-100 text-stone-500 flex items-center justify-center hover:bg-stone-200 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="w-full h-52 rounded-2xl overflow-hidden bg-stone-100 border border-stone-200 flex items-center justify-center relative shadow-inner">
                {previewScan.image || (previewScan as any).photoUrl || (previewScan as any).imageUrl ? (
                  <img src={previewScan.image || (previewScan as any).photoUrl || (previewScan as any).imageUrl} alt={previewScan.name} className="w-full h-full object-cover" />
                ) : (
                  <div className={`w-full h-full flex flex-col items-center justify-center p-5 text-center ${getScanVisual(previewScan.category, previewScan.name).bgColor}`}>
                    <div className="w-14 h-14 rounded-2xl bg-white/90 shadow-sm flex items-center justify-center mb-2">
                      {getScanVisual(previewScan.category, previewScan.name).icon}
                    </div>
                    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border mb-1.5 ${getScanVisual(previewScan.category, previewScan.name).badgeBg}`}>
                      Kategori: {previewScan.category || getScanVisual(previewScan.category, previewScan.name).label}
                    </span>
                    <p className="text-xs text-stone-700 font-bold">Hasil Pemindaian AI Terverifikasi</p>
                    <p className="text-[10px] text-stone-400 max-w-xs leading-relaxed mt-0.5">
                      Data pemilahan dan kalkulasi dampak lingkungan tersimpan aman di akun Anda.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-display font-black text-lg text-stone-800 leading-snug">{previewScan.name}</h3>
                <p className="text-xs text-stone-400 mt-1">{previewScan.date}</p>
              </div>

              {previewScan.impact && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-stone-100 text-center">
                  <div className="bg-emerald-50/70 p-2.5 rounded-2xl border border-emerald-100/50">
                    <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">CO2 Hemat</p>
                    <p className="text-xs font-black text-emerald-700 mt-0.5">{previewScan.impact.co2} kg</p>
                  </div>
                  <div className="bg-blue-50/70 p-2.5 rounded-2xl border border-blue-100/50">
                    <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Air Hemat</p>
                    <p className="text-xs font-black text-blue-700 mt-0.5">{previewScan.impact.water} L</p>
                  </div>
                  <div className="bg-amber-50/70 p-2.5 rounded-2xl border border-amber-100/50">
                    <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Energi</p>
                    <p className="text-xs font-black text-amber-700 mt-0.5">{previewScan.impact.energy} kWh</p>
                  </div>
                </div>
              )}

              <button
                onClick={() => setPreviewScan(null)}
                className="w-full py-3 bg-stone-900 text-white text-xs font-black uppercase tracking-wider rounded-2xl hover:bg-stone-800 transition-colors shadow-lg shadow-stone-900/10"
              >
                Tutup
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

type NavTab = {
  id: AppState | 'scan';
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  isSpecial?: boolean;
};

const BottomNav = ({ active, onChange, onScan }: { active: AppState, onChange: (state: AppState) => void, onScan: () => void }) => {
  const tabs: NavTab[] = [
    { id: 'main', icon: Leaf, label: 'Home' },
    { id: 'map', icon: MapPin, label: 'Lokasi' },
    { id: 'scan', icon: Camera, label: 'Pindai', isSpecial: true },
    { id: 'daily_missions', icon: Award, label: 'Misi' },
    { id: 'user_dashboard', icon: User, label: 'Profil' },
  ];

  return (
    <div className="fixed bottom-5 left-0 right-0 max-w-md mx-auto px-4 pointer-events-none z-80">
      <div className="w-full h-20 bg-stone-900/95 backdrop-blur-2xl rounded-4xl border border-white/10 shadow-2xl pointer-events-auto flex items-center justify-between px-2">
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          if (tab.isSpecial) {
            return (
              <button
                key={tab.id}
                onClick={onScan}
                className="relative -top-8 flex flex-col items-center cursor-pointer"
              >
                <div className="w-15 h-15 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/40 border-4 border-stone-900 active:scale-90 transition-transform">
                  <Camera size={26} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 mt-1">Pindai</span>
              </button>
            );
          }
          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id as AppState)}
              className={`flex flex-col items-center justify-center gap-1.5 transition-all duration-300 flex-1 cursor-pointer ${isActive ? 'text-emerald-400' : 'text-stone-500 hover:text-stone-300'
                }`}
            >
              <motion.div
                animate={isActive ? { y: -2, scale: 1.1 } : { y: 0, scale: 1 }}
              >
                <tab.icon size={20} />
              </motion.div>
              <span className={`text-[10px] font-black uppercase tracking-widest ${isActive ? 'opacity-100' : 'opacity-40'}`}>
                {tab.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute -bottom-1 w-1 h-1 bg-emerald-400 rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// --- Components ---

const Mascot = ({ streak, name, onRename }: { streak: number, name?: string, onRename: () => void }) => {
  const getStage = () => {
    if (streak >= 60) return {
      icon: <Sparkles size={40} className="text-white" />,
      aura: true, label: "Galactic Guardian",
      bgColor: "from-violet-600 via-purple-500 to-indigo-600",
      borderColor: "border-violet-300"
    };
    if (streak >= 30) return {
      icon: <Trophy size={38} className="text-white" />,
      aura: true, label: "Supreme Phoenix",
      bgColor: "from-amber-400 via-orange-500 to-red-600",
      borderColor: "border-amber-300"
    };
    if (streak >= 21) return {
      icon: <Flame size={38} className="text-white" />,
      aura: true, label: "Inferno Master",
      bgColor: "from-red-500 via-orange-500 to-yellow-400",
      borderColor: "border-orange-300"
    };
    if (streak >= 14) return {
      icon: <Flame size={36} className="text-white" />,
      aura: true, label: "Flame Knight",
      bgColor: "from-orange-500 to-red-500",
      borderColor: "border-orange-200"
    };
    if (streak >= 7) return {
      icon: <Zap size={34} className="text-white" />,
      aura: false, label: "Thunder Spark",
      bgColor: "from-yellow-400 to-orange-500",
      borderColor: "border-yellow-200"
    };
    if (streak >= 3) return {
      icon: <Zap size={32} className="text-white" />,
      aura: false, label: "Bright Spark",
      bgColor: "from-orange-400 to-orange-600",
      borderColor: "border-orange-100"
    };
    return {
      icon: <Sprout size={32} className="text-white" />,
      aura: false, label: "Little Ember",
      bgColor: "from-orange-300 to-orange-500",
      borderColor: "border-stone-200"
    };
  };

  const stage = getStage();

  return (
    <div className="flex flex-col items-center gap-4 group">
      <div className="relative cursor-pointer" onClick={onRename}>
        <AnimatePresence>
          {stage.aura && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{
                scale: [1, 1.5, 1],
                rotate: [0, 90, 180, 270, 360],
                opacity: [0.1, 0.3, 0.1]
              }}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
              className={`absolute -inset-8 bg-linear-to-tr ${stage.bgColor} rounded-full blur-3xl`}
            />
          )}
        </AnimatePresence>

        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="relative z-10"
        >
          <div className={`w-20 h-20 rounded-4xl bg-linear-to-br ${stage.bgColor} shadow-2xl flex items-center justify-center border-4 ${stage.borderColor} overflow-hidden`}>
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              {stage.icon}
            </motion.div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.1, y: -2 }}
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap bg-stone-900 border-2 border-white px-4 py-1.5 rounded-full shadow-xl z-20 flex items-center gap-2"
        >
          <span className="text-[10px] font-black text-white tracking-widest uppercase">{name || "NeuroFlame"}</span>
          <div className="w-3 h-3 bg-emerald-500 rounded-full flex items-center justify-center">
            <Plus size={8} className="text-white" />
          </div>
        </motion.div>
      </div>

      <div className="text-center pt-2">
        <p className="text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] leading-none mb-1">
          {stage.label}
        </p>
        <div className="flex items-center gap-1.5 justify-center bg-white px-3 py-1 rounded-full shadow-sm border border-stone-100">
          <motion.div
            animate={{ scale: streak >= 7 ? [1, 1.3, 1] : 1 }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <Zap size={12} className={streak >= 14 ? 'text-red-500 fill-red-500' : streak >= 7 ? 'text-orange-500 fill-orange-500' : 'text-amber-400 fill-amber-400'} />
          </motion.div>
          <span className="text-[10px] font-black text-orange-600 uppercase italic tracking-tighter">
            {streak} Day Streak
          </span>
        </div>
      </div>
    </div>
  );
};

const LevelTimeline = ({ currentScans, currentDeposits, totalDepositKg }: {
  currentScans: number;
  currentDeposits: number;
  totalDepositKg: number;
}) => {
  // Skor gabungan: scan + (deposit × 3) + (kg × 0.5)
  const score = currentScans + (currentDeposits * 3) + Math.floor(totalDepositKg * 0.5);

  const milestones = [
    { score: 0, label: "Pemula", icon: <Sprout size={18} />, color: "stone" },
    { score: 10, label: "Penjelajah", icon: <Leaf size={18} />, color: "emerald" },
    { score: 25, label: "Pecinta Hijau", icon: <Recycle size={18} />, color: "green" },
    { score: 50, label: "Pemilah Aktif", icon: <Package size={18} />, color: "blue" },
    { score: 100, label: "Penjaga Alam", icon: <Trees size={18} />, color: "teal" },
    { score: 200, label: "Pahlawan Bumi", icon: <Zap size={18} />, color: "cyan" },
    { score: 350, label: "Eco Warrior", icon: <Flame size={18} />, color: "indigo" },
    { score: 500, label: "Green Master", icon: <Award size={18} />, color: "violet" },
    { score: 750, label: "Eco Legend", icon: <Trophy size={18} />, color: "purple" },
    { score: 1000, label: "NeuroHero", icon: <Sparkles size={18} />, color: "amber" },
  ];

  const currentMilestone = milestones.filter(m => score >= m.score).pop();
  const nextMilestone = milestones.find(m => score < m.score);
  const progress = nextMilestone
    ? ((score - (currentMilestone?.score || 0)) / (nextMilestone.score - (currentMilestone?.score || 0))) * 100
    : 100;

  return (
    <div className="bg-white rounded-4xl p-6 shadow-sm border border-stone-100 mb-8 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
            <Award size={18} />
          </div>
          <h3 className="text-lg font-display font-bold text-stone-800">Linimasa Level</h3>
        </div>
        <div className="px-3 py-1 bg-emerald-100 rounded-full text-[10px] font-bold text-emerald-700">
          Skor: {score} pts
        </div>
      </div>

      {/* Current level & progress */}
      <div className="mb-5 p-4 bg-stone-50 rounded-3xl border border-stone-100">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              {currentMilestone?.icon}
            </div>
            <div>
              <p className="font-black text-stone-800 text-sm">{currentMilestone?.label}</p>
              <p className="text-[10px] text-stone-400 font-bold uppercase tracking-widest">Level Saat Ini</p>
            </div>
          </div>
          {nextMilestone && (
            <div className="text-right">
              <p className="text-[10px] text-stone-400 font-bold">Menuju {nextMilestone.label}</p>
              <p className="text-xs font-black text-emerald-600">{nextMilestone.score - score} pts lagi</p>
            </div>
          )}
        </div>
        {nextMilestone && (
          <div className="h-2 bg-stone-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 1 }}
              className="h-full bg-emerald-500 rounded-full"
            />
          </div>
        )}
        <div className="flex justify-between mt-1">
          <p className="text-[10px] text-stone-400">Scan: {currentScans} · Setor: {currentDeposits}x · {totalDepositKg.toFixed(1)}kg</p>
          <p className="text-[10px] text-stone-400">{Math.round(progress)}%</p>
        </div>
      </div>

      {/* Milestone scroll */}
      <div className="relative overflow-x-auto pb-4 hide-scrollbar">
        <div className="flex gap-6 px-2 items-end min-w-max py-2">
          {milestones.map((m, idx) => {
            const isReached = score >= m.score;
            const isCurrent = m === currentMilestone;
            return (
              <div key={m.score} className="shrink-0 flex flex-col items-center gap-2 relative">
                {idx > 0 && (
                  <div className={`absolute right-full top-5 w-6 h-1 ${isReached ? 'bg-emerald-400' : 'bg-stone-100'}`} />
                )}
                <motion.div
                  animate={isCurrent ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ duration: 2, repeat: Infinity }}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-all duration-500 ${isCurrent ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 ring-2 ring-emerald-300 ring-offset-2' :
                    isReached ? 'bg-emerald-100 text-emerald-700 shadow-sm' :
                      'bg-stone-50 text-stone-300'
                    }`}>
                  {isReached ? m.icon : <Lock size={15} />}
                </motion.div>
                <div className="text-center">
                  <p className={`text-[10px] font-bold uppercase tracking-widest ${isCurrent ? 'text-emerald-600' : isReached ? 'text-stone-600' : 'text-stone-300'
                    }`}>{m.label}</p>
                  <p className="text-[10px] text-stone-400">{m.score} pts</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const generateInstitutionCode = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const InstitutionSetupScreen = ({ onComplete, onSkip }: { onComplete: (institutionId: string) => void, onSkip: () => void }) => {
  const [mode, setMode] = useState<'select' | 'create' | 'join'>('select');
  const [institutionName, setInstitutionName] = useState('');
  const [institutionCode, setInstitutionCode] = useState('');
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const handleCreateInstitution = async () => {
    if (!institutionName.trim()) {
      feedback.toast.warning('Nama institusi harus diisi!');
      return;
    }

    setLoading(true);
    try {
      const code = generateInstitutionCode();
      const instRef = await addDoc(collection(db, 'institutions'), {
        name: institutionName.trim(),
        code: code,
        createdAt: new Date().toISOString(),
        createdBy: auth.currentUser?.uid || ''
      });

      await updateDoc(doc(db, 'users', auth.currentUser?.uid || ''), {
        institutionId: instRef.id,
        role: 'user'
      });

      onComplete(instRef.id);
    } catch (e) {
      console.error('Gagal membuat institusi:', e);
      feedback.toast.error('Gagal membuat institusi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinInstitution = async () => {
    if (!institutionCode.trim()) {
      feedback.toast.warning('Kode institusi harus diisi!');
      return;
    }

    setLoading(true);
    try {
      const instRef = collection(db, 'institutions');
      const q = query(instRef, where('code', '==', institutionCode.trim().toUpperCase()));
      const snap = await getDocs(q);

      if (snap.empty) {
        feedback.toast.error('Kode institusi tidak ditemukan!');
        setLoading(false);
        return;
      }

      const instDoc = snap.docs[0];
      await updateDoc(doc(db, 'users', auth.currentUser?.uid || ''), {
        institutionId: instDoc.id,
        role: 'user'
      });

      onComplete(instDoc.id);
    } catch (e) {
      console.error('Gagal bergabung dengan institusi:', e);
      feedback.toast.error('Gagal bergabung dengan institusi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  if (mode === 'select') {
    return (
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="min-h-screen bg-stone-900 text-white flex flex-col items-center justify-center p-6"
      >
        <div className="w-full max-w-sm">
          <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center shadow-2xl mb-6 mx-auto">
            <Building2 size={40} className="text-white" />
          </div>
          <h1 className="text-3xl font-display font-black text-center mb-3">Pilih Institusi</h1>
          <p className="text-stone-400 text-center text-sm mb-8">
            Bergabung dengan institusi untuk mendapatkan fitur lengkap NeuroCycle
          </p>

          <div className="space-y-3">
            <button
              onClick={() => setMode('create')}
              className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 shadow-lg active:scale-95 transition-all"
            >
              Buat Institusi Baru
            </button>
            <button
              onClick={() => setMode('join')}
              className="w-full bg-stone-800 text-white font-bold py-4 rounded-2xl hover:bg-stone-700 border border-stone-700 active:scale-95 transition-all"
            >
              Bergabung dengan Kode
            </button>
            <button
              onClick={onSkip}
              className="w-full text-stone-500 text-sm font-medium py-3 hover:text-stone-300 transition-colors"
            >
              Lewati untuk saat ini
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  if (mode === 'create') {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
        className="min-h-screen bg-stone-900 text-white flex flex-col items-center justify-center p-6"
      >
        <div className="w-full max-w-sm">
          <button onClick={() => setMode('select')} className="mb-6 text-stone-400 hover:text-white flex items-center gap-2">
            <ArrowLeft size={20} />
            <span className="text-sm font-medium">Kembali</span>
          </button>
          <h2 className="text-2xl font-display font-black mb-2">Buat Institusi Baru</h2>
          <p className="text-stone-400 text-sm mb-6">
            Buat institusi untuk mengelola partner dan transaksi
          </p>

          <div className="space-y-4">
            <input
              type="text"
              placeholder="Nama Institusi"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              className="w-full bg-stone-800 text-white px-5 py-4 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 border border-stone-700"
            />
            <button
              onClick={handleCreateInstitution}
              disabled={loading}
              className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 shadow-lg active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? 'Membuat...' : 'Buat Institusi'}
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
      className="min-h-screen bg-stone-900 text-white flex flex-col items-center justify-center p-6"
    >
      <div className="w-full max-w-sm">
        <button onClick={() => setMode('select')} className="mb-6 text-stone-400 hover:text-white flex items-center gap-2">
          <ArrowLeft size={20} />
          <span className="text-sm font-medium">Kembali</span>
        </button>
        <h2 className="text-2xl font-display font-black mb-2">Bergabung dengan Institusi</h2>
        <p className="text-stone-400 text-sm mb-6">
          Masukkan kode institusi yang diberikan oleh admin
        </p>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Kode Institusi"
            value={institutionCode}
            onChange={(e) => setInstitutionCode(e.target.value.toUpperCase())}
            className="w-full bg-stone-800 text-white px-5 py-4 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 border border-stone-700 uppercase tracking-widest text-center text-lg font-mono"
          />
          <button
            onClick={handleJoinInstitution}
            disabled={loading}
            className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl hover:bg-blue-700 shadow-lg active:scale-95 transition-all disabled:opacity-50"
          >
            {loading ? 'Menggabungkan...' : 'Gabung'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const WelcomeScreen = ({ onStart }: { onStart: () => void }) => {
  const [wasteKey, setWasteKey] = useState<'pet' | 'cardboard' | 'can'>('pet');
  const [weightKg, setWeightKg] = useState<number>(2);
  const [activeStory, setActiveStory] = useState<number>(0);
  const [isStoryPaused, setIsStoryPaused] = useState<boolean>(false);

  useEffect(() => {
    if (isStoryPaused) return;
    const timer = window.setInterval(() => {
      setActiveStory((prev) => (prev + 1) % 3);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isStoryPaused]);

  const wasteCatalog = {
    pet: { label: 'Botol PET', npPerKg: 120, co2PerKg: 1.6, icon: Package },
    cardboard: { label: 'Kardus', npPerKg: 90, co2PerKg: 1.1, icon: Layers },
    can: { label: 'Kaleng', npPerKg: 250, co2PerKg: 4.5, icon: Recycle },
  } as const;

  const activeWaste = wasteCatalog[wasteKey];
  const estimatedPoints = Math.round(weightKg * activeWaste.npPerKg);
  const estimatedCo2 = (weightKg * activeWaste.co2PerKg).toFixed(1);
  const rewardPreview =
    estimatedPoints >= 800
      ? 'Paket Sembako / Saldo E-Wallet'
      : estimatedPoints >= 350
        ? 'Diskon Belanja UMKM 25%'
        : estimatedPoints >= 150
          ? 'Voucher Kopi / Minuman UMKM'
          : 'Langkah Awal Menuju Voucher';

  const stories = [
    {
      tag: 'Komunitas & Pemilahan',
      title: 'Pilah dari rumah bersama ekosistem sekitar',
      desc: 'Mulai kebiasaan memilah botol, kardus, dan kaleng agar tidak tercampur di tempat pembuangan akhir.',
      image: '/images/onboarding/onboarding_1.webp',
      caption: 'Aksi Komunitas & Bank Sampah',
    },
    {
      tag: 'Pemindai Sampah',
      title: 'Arahkan kamera, AI identifikasi jenis sampah',
      desc: 'Dalam hitungan detik, AI membaca material sampahmu dan memberi panduan pengolahan bernilai tinggi.',
      image: '/images/onboarding/onboarding_2.webp',
      caption: 'Klasifikasi Otomatis Material',
    },
    {
      tag: 'Bank Sampah & UMKM',
      title: 'Setor lewat QR, tukar ke Voucher UMKM lokal',
      desc: 'Setiap setoran tercatat transparan oleh mitra Bank Sampah dan menghasilkan NeuroPoints untuk produk lokal.',
      image: '/images/onboarding/onboarding_3.webp',
      caption: 'Ekonomi Sirkular Eco-Station',
    },
  ];

  const currentStory = stories[activeStory];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-[#fafaf9] text-[#333333] z-50 overflow-y-auto"
    >
      {/* Top Soft Navigation Bar (padded right on desktop so it stays clear of ViewModeSwitcher) */}
      <header className="sticky top-0 z-20 bg-[#fafaf9]/90 backdrop-blur-md border-b border-stone-200/80">
        {/* Mobile: ruang atas untuk tombol pengalih mode yang mengambang.
            Desktop/tablet: ruang kanan agar tidak menabrak switcher. */}
        <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-14 pb-3.5 sm:py-3.5 sm:pr-44 lg:pr-52">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-stone-200/80 p-1.5 flex items-center justify-center shadow-xs shrink-0">
                <img
                  src="/logo_NeuroCycle.webp"
                  alt="NeuroCycle"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <span className="font-display font-black text-sm sm:text-base tracking-tight block leading-none truncate">
                  <span className="text-[#333333]">Neuro</span>
                  <span className="text-[#10b981]">Cycle</span>
                </span>
                <span className="hidden sm:block text-[10px] font-semibold text-stone-500 tracking-wide mt-1">
                  AI Waste Bank &amp; Circular Economy
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={onStart}
                className="hidden sm:inline-flex text-xs font-semibold text-stone-500 hover:text-[#333333] px-3 py-2 rounded-full hover:bg-emerald-50/70 transition-colors cursor-pointer"
              >
                Lewati
              </button>
              <button
                type="button"
                onClick={onStart}
                aria-label="Masuk ke aplikasi"
                className="px-3.5 sm:px-4 py-2 rounded-full bg-linear-to-r from-[#10b981] to-[#0d9488] hover:brightness-105 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 cursor-pointer inline-flex items-center gap-1.5"
              >
                <span className="sm:hidden">Masuk</span>
                <span className="hidden sm:inline">Masuk App</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Split + Soft Interactive Curiosity Simulator */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-10 sm:pt-12 sm:pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-5 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ECF8F3] border border-[#CBECE0] text-[#0d9488] text-xs font-semibold">
              <Leaf size={14} className="text-[#10b981]" />
              <span>AI Waste Bank &amp; Circular Economy</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[3.1rem] font-display font-extrabold leading-[1.1] tracking-tight text-[#333333]">
              Rawat Bumi dengan Cara yang{' '}
              <span
                className="italic font-normal text-[#0d9488]"
                style={{ fontFamily: 'var(--font-serif-accent)' }}
              >
                Lebih Bernilai.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
              Pindai sampah rumah tangga lewat AI, setorkan ke Bank Sampah mitra terdekat, dan tukarkan poinnya menjadi voucher UMKM pilihan.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onStart}
                className="px-6 py-3.5 rounded-full bg-linear-to-r from-[#10b981] to-[#0d9488] hover:brightness-105 text-white font-semibold text-sm shadow-sm shadow-emerald-600/15 transition-all cursor-pointer inline-flex items-center gap-2"
              >
                <ScanLine size={16} />
                <span>Mulai Sekarang</span>
              </motion.button>
              <a
                href="#alur-ekosistem"
                className="px-5 py-3.5 rounded-full bg-white hover:bg-[#ECF8F3]/60 border border-stone-200 text-[#333333] font-semibold text-sm transition-colors"
              >
                Lihat Cara Kerja
              </a>
            </div>
          </motion.div>

          {/* Right Interactive Simulator */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
            className="lg:col-span-6 relative"
          >
            <motion.div
              animate={{ scale: [1, 1.06, 1], opacity: [0.45, 0.7, 0.45] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -inset-3 rounded-[40px] bg-linear-to-tr from-[#10b981]/15 via-transparent to-[#f59e0b]/15 blur-2xl"
            />
            <div className="relative rounded-4xl bg-white border border-stone-200/80 p-5 sm:p-6 shadow-[0_18px_40px_-18px_rgba(13,148,136,0.14)] space-y-5">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2">
                  <Scale size={16} className="text-[#0d9488]" />
                  <span className="text-xs font-bold text-[#0d9488] uppercase tracking-wider">
                    Simulasi Nilai Setoran
                  </span>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#FEF6E6] border border-[#FBE3B3] text-[#B45309] inline-flex items-center gap-1.5">
                  <motion.span
                    animate={{ scale: [1, 1.35, 1], opacity: [0.65, 1, 0.65] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]"
                  />
                  <Sparkles size={12} className="text-[#f59e0b]" />
                  <span>Estimasi AI</span>
                </span>
              </div>

              {/* Waste Material Selector */}
              <div className="grid grid-cols-3 gap-2.5">
                {(Object.keys(wasteCatalog) as Array<'pet' | 'cardboard' | 'can'>).map((key) => {
                  const item = wasteCatalog[key];
                  const IconComp = item.icon;
                  const active = wasteKey === key;
                  return (
                    <motion.button
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      key={key}
                      type="button"
                      onClick={() => setWasteKey(key)}
                      className={`p-3 rounded-2xl text-left border transition-colors cursor-pointer ${active
                        ? 'bg-[#ECF8F3] border-[#10b981] text-[#0d9488] shadow-xs'
                        : 'bg-[#fafaf9] border-stone-200 text-stone-600 hover:border-emerald-300'
                        }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <IconComp size={14} className="shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      <p className="text-xs font-mono mt-1 opacity-80">{item.npPerKg} NP/kg</p>
                    </motion.button>
                  );
                })}
              </div>

              {/* Weight Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600 font-medium">Perkiraan berat setoran</span>
                  <span className="font-mono font-bold text-[#0d9488]">{weightKg.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={10}
                  step={0.5}
                  value={weightKg}
                  onChange={(e) => setWeightKg(parseFloat(e.target.value))}
                  aria-label="Perkiraan berat setoran dalam kilogram"
                  className="w-full accent-[#10b981] cursor-pointer"
                />
              </div>

              {/* Output Readout */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#ECF8F3] border border-[#CBECE0] p-3.5">
                  <p className="text-xs text-[#0d9488] font-medium">Estimasi Poin</p>
                  <motion.p
                    key={estimatedPoints}
                    initial={{ scale: 0.94, opacity: 0.7 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    className="text-xl sm:text-2xl font-display font-bold font-mono text-[#0F766E] mt-0.5 tabular-nums"
                  >
                    +{estimatedPoints.toLocaleString('id-ID')} NP
                  </motion.p>
                </div>
                <div className="rounded-2xl bg-[#FEF6E6] border border-[#FBE3B3] p-3.5">
                  <p className="text-xs text-[#B45309] font-medium">CO₂ Dicegah</p>
                  <motion.p
                    key={estimatedCo2}
                    initial={{ scale: 0.94, opacity: 0.7 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    className="text-xl sm:text-2xl font-display font-bold font-mono text-[#92400E] mt-0.5 tabular-nums"
                  >
                    {estimatedCo2} kg
                  </motion.p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#fafaf9] border border-stone-200/80 px-4 py-3 flex items-center justify-between gap-2 text-xs">
                <span className="text-stone-600 inline-flex items-center gap-1.5">
                  <ShoppingBag size={14} className="text-[#f59e0b] shrink-0" />
                  <span>Voucher terbuka:</span>
                </span>
                <span className="font-semibold text-[#0d9488] text-right">{rewardPreview}</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Seamless Infinite Vector Marquee Strip */}
      <div className="border-y border-stone-200/80 bg-[#ECF8F3]/75 py-3 overflow-hidden text-xs font-medium text-[#0d9488] marquee-mask">
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 28, ease: 'linear', repeat: Infinity }}
          className="flex flex-nowrap w-max will-change-transform"
        >
          {[0, 1].map((half) => (
            <div key={half} className="flex shrink-0 items-center gap-10 pr-10 whitespace-nowrap">
              {[0, 1].map((repeat) => (
                <React.Fragment key={repeat}>
                  <span className="inline-flex items-center gap-2">
                    <Zap size={14} className="text-[#f59e0b]" />
                    Deteksi AI di bawah 3 detik
                  </span>
                  <span className="text-emerald-600/30">•</span>
                  <span className="inline-flex items-center gap-2">
                    <Recycle size={14} className="text-[#10b981]" />
                    Bank Sampah QR Terverifikasi
                  </span>
                  <span className="text-emerald-600/30">•</span>
                  <span className="inline-flex items-center gap-2">
                    <ShoppingBag size={14} className="text-[#0d9488]" />
                    Voucher UMKM Lokal
                  </span>
                  <span className="text-emerald-600/30">•</span>
                  <span className="inline-flex items-center gap-2">
                    <Flame size={14} className="text-[#f59e0b]" />
                    NeuroStreak Harian
                  </span>
                  <span className="text-emerald-600/30">•</span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </motion.div>
      </div>

      {/* Real Artwork Story Showcase (Auto-Cycling + Smooth Ken Burns) */}
      <section
        id="alur-ekosistem"
        className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14"
        onMouseEnter={() => setIsStoryPaused(true)}
        onMouseLeave={() => setIsStoryPaused(false)}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-[#0d9488]">
              Alur Ekosistem
            </p>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#333333]">
              Dari Rumah ke Bank Sampah, Hingga UMKM Sekitar
            </h2>
            <div className="space-y-2.5 pt-2">
              {stories.map((st, idx) => {
                const isActive = activeStory === idx;
                return (
                  <button
                    key={st.tag}
                    type="button"
                    onClick={() => setActiveStory(idx)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden ${
                      isActive
                        ? 'bg-white border-[#10b981]/50 shadow-xs'
                        : 'bg-transparent border-transparent hover:bg-white/60'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#0d9488] mb-0.5">{st.tag}</p>
                    <p className="text-sm font-bold text-[#333333]">{st.title}</p>
                    {isActive && (
                      <>
                        <p className="text-xs text-stone-600 mt-1 leading-relaxed">{st.desc}</p>
                        <motion.div
                          key={`progress-${activeStory}-${isStoryPaused ? 'paused' : 'run'}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: isStoryPaused ? 0 : 1 }}
                          transition={{ duration: 5.5, ease: 'linear' }}
                          style={{ transformOrigin: 'left' }}
                          className="absolute bottom-0 left-0 right-0 h-0.5 bg-linear-to-r from-[#10b981] to-[#0d9488]"
                        />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStory.image}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="rounded-4xl overflow-hidden bg-white border border-stone-200/80 shadow-[0_18px_40px_-18px_rgba(13,148,136,0.14)]"
              >
                <div className="aspect-video overflow-hidden bg-[#ECF8F3]">
                  <motion.img
                    src={currentStory.image}
                    alt={currentStory.title}
                    initial={{ scale: 1.05 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 5.5, ease: 'easeOut' }}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="px-5 py-3.5 bg-white border-t border-stone-100 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#333333]">{currentStory.caption}</span>
                  <button
                    type="button"
                    onClick={onStart}
                    className="text-xs font-bold text-[#0d9488] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Masuk sekarang</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    </motion.div>
  );
};

// --- UserQR with Partner Selection ---
const UserQRWithPartner = ({
  uid, qrToken, selectedPartner, onClose
}: {
  uid?: string;
  qrToken?: string;
  selectedPartner?: any;
  onClose: () => void;
}) => {
  const { token: liveToken } = useLiveQrToken(uid, qrToken);
  const qrPayload = liveToken ? formatQrPayload(liveToken) : '';
  const qrSrc = qrPayload
    ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=16&ecc=M&data=${encodeURIComponent(qrPayload)}`
    : '';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
      className="fixed inset-0 bg-stone-900/70 backdrop-blur-md flex items-center justify-center z-60 p-6"
    >
      <div className="bg-white rounded-[40px] p-8 w-full max-w-sm shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-emerald-500 to-teal-400" />

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Setor ke Bank Sampah</p>
            <h3 className="font-display font-bold text-xl text-stone-900">
              {selectedPartner ? selectedPartner.name : 'QR Pengguna'}
            </h3>
          </div>
          <button onClick={onClose} aria-label="Tutup modal QR" className="p-2 bg-stone-100 rounded-xl text-stone-500 hover:bg-stone-200 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        {/* Partner Info */}
        {selectedPartner && (
          <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 mb-5 space-y-1">
            <div className="flex items-center gap-2 text-stone-600 text-xs font-medium">
              <MapPin size={13} className="text-emerald-600 shrink-0" />
              {selectedPartner.address || 'Alamat belum tersedia'}
            </div>
            <div className="flex items-center gap-2 text-stone-600 text-xs font-medium">
              <Phone size={13} className="text-emerald-600 shrink-0" />
              {selectedPartner.phone || 'Telp belum tersedia'}
            </div>
          </div>
        )}

        {/* QR Code */}
        <div className="flex flex-col items-center mb-5">
          <div className="bg-white p-3 rounded-3xl border-2 border-stone-100 shadow-sm">
            {qrSrc ? (
              <img src={qrSrc} alt="QR" className="w-52 h-52" />
            ) : (
              <div className="w-52 h-52 skeleton-shimmer rounded-2xl" />
            )}
          </div>
        </div>

        {/* Instruction */}
        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 mb-5">
          <p className="text-xs font-bold text-amber-700 text-center leading-relaxed">
            Tunjukkan QR ini ke petugas Bank Sampah saat Anda datang menyetorkan sampah.
            Petugas akan memindai QR Anda dan mencatat setoran.
          </p>
        </div>

        {/* Waiting indicator */}
        <div className="flex items-center justify-center gap-2 text-stone-400">
          <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
            <Clock size={14} />
          </motion.div>
          <p className="text-[10px] font-black uppercase tracking-widest">Menunggu pemindaian...</p>
        </div>

        <button onClick={onClose}
          className="w-full mt-4 py-3.5 bg-stone-100 text-stone-600 rounded-2xl font-bold text-sm hover:bg-stone-200 transition-all active:scale-95">
          Tutup
        </button>
      </div>
    </motion.div>
  );
};

// --- Waste Bank Data & Components ---



const WasteBankList = ({
  onNext,
  onBack,
  selectedItems,
  onToggleItem,
  onUpdateWeight
}: {
  onNext: () => void;
  onBack: () => void;
  selectedItems: Record<string, number>;
  onToggleItem: (id: string) => void;
  onUpdateWeight: (id: string, weight: number) => void;
}) => {
  return (
    <div className="flex flex-col min-h-screen bg-stone-50 text-stone-900 p-6">
      <header className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="p-3 bg-white rounded-2xl text-stone-400 shadow-sm border border-stone-100">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold font-display text-emerald-900">Bank Sampah</h1>
      </header>

      <div className="flex-1 space-y-4 mb-24 overflow-y-auto">
        <div className="mb-6">
          <p className="text-stone-500 font-medium">Pilih jenis sampah yang ingin Anda setor:</p>
          <p className="text-xs text-stone-400 mt-2">Ketuk ikon centang untuk memilih sampah. Tombol 'Lanjutkan' akan aktif setelah setidaknya satu item dipilih.</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {WASTE_CATEGORIES.map((category) => {
            const isSelected = selectedItems[category.id] !== undefined;
            return (
              <motion.div
                key={category.id}
                whileTap={{ scale: 0.98 }}
                className={`relative p-5 rounded-4xl border-2 transition-all ${isSelected ? 'bg-emerald-50 border-emerald-500 shadow-md' : 'bg-white border-stone-100 shadow-sm'
                  }`}
              >
                <div className="flex items-center gap-5">
                  <div className="w-20 h-20 rounded-3xl overflow-hidden bg-stone-100 border border-stone-100">
                    <img
                      src={category.image}
                      alt={category.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${category.name}&background=random`;
                      }}
                    />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-stone-800">{category.name}</h3>
                    <p className="text-sm text-stone-400 font-bold uppercase tracking-widest">{category.pointsPerKg} Poin/kg</p>
                  </div>
                  <button
                    onClick={() => onToggleItem(category.id)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isSelected ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200' : 'bg-stone-50 text-stone-300'}`}
                  >
                    <Check size={20} />
                  </button>
                </div>

                {isSelected && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="mt-5 pt-5 border-t border-emerald-100"
                  >
                    <div className="flex items-center justify-between bg-white rounded-2xl p-4 border border-emerald-100">
                      <span className="text-sm font-bold text-stone-500 uppercase tracking-widest">Berat (kg):</span>
                      <div className="flex items-center gap-5">
                        <button
                          onClick={() => onUpdateWeight(category.id, Math.max(0.1, (selectedItems[category.id] || 0) - 0.5))}
                          className="w-10 h-10 rounded-xl bg-stone-50 flex items-center justify-center text-stone-600 hover:bg-emerald-100 hover:text-emerald-600 transition-colors"
                        >
                          <Minus size={18} />
                        </button>
                        <span className="text-xl font-display font-bold w-12 text-center text-emerald-700">
                          {(selectedItems[category.id] || 0).toFixed(1)}
                        </span>
                        <button
                          onClick={() => onUpdateWeight(category.id, (selectedItems[category.id] || 0) + 0.5)}
                          className="w-10 h-10 rounded-xl bg-stone-50 flex items-center justify-center text-stone-600 hover:bg-emerald-100 hover:text-emerald-600 transition-colors"
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 text-right">
                      <span className="text-emerald-600 font-display font-bold text-lg">
                        Est. {((selectedItems[category.id] || 0) * category.pointsPerKg).toLocaleString()} Poin
                      </span>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-6 bg-white/80 backdrop-blur-md border-t border-stone-100 flex gap-4 z-50 max-w-md mx-auto">
        <button
          onClick={onBack}
          className="flex-1 py-4 px-6 rounded-2xl bg-stone-100 text-stone-600 font-bold hover:bg-stone-200 transition-colors"
        >
          Batal
        </button>
        <button
          onClick={onNext}
          disabled={Object.keys(selectedItems).length === 0}
          className="flex-2 py-4 px-6 rounded-2xl bg-emerald-600 text-white font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
        >
          Lanjutkan
        </button>
      </div>
    </div>
  );
};

const WasteBankCalculate = ({
  selectedItems,
  onNext,
  onCancel
}: {
  selectedItems: Record<string, number>;
  onNext: () => void;
  onCancel: () => void;
}) => {
  const totalPoints = WASTE_CATEGORIES.reduce((acc, cat) => {
    const weight = selectedItems[cat.id] || 0;
    return acc + (weight * cat.pointsPerKg);
  }, 0);

  const totalWeight = Object.values(selectedItems).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col min-h-screen bg-stone-50 text-stone-900 p-6">
      <header className="mb-10 text-center">
        <h1 className="text-3xl font-display font-bold text-emerald-900 mb-2">Ringkasan Setoran</h1>
        <p className="text-stone-400 font-medium">Estimasi poin yang akan didapatkan</p>
      </header>

      <div className="flex-1 space-y-8 max-w-md mx-auto w-full">
        <div className="bg-emerald-600 rounded-[40px] p-8 text-center text-white shadow-xl shadow-emerald-200 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
          <p className="text-emerald-100 text-xs uppercase tracking-widest font-bold mb-3 opacity-80">Total Estimasi NeuroPoints</p>
          <div className="flex items-center justify-center gap-4">
            <Award className="text-white" size={40} />
            <span className="text-6xl font-display font-bold">{totalPoints.toLocaleString()}</span>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-black text-stone-400 uppercase tracking-widest px-2">Rincian Per Kategori</h3>
          <div className="space-y-3">
            {WASTE_CATEGORIES.filter(cat => selectedItems[cat.id]).map(cat => (
              <div key={cat.id} className="bg-white border border-stone-100 rounded-[28px] p-4 flex justify-between items-center shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-stone-50 overflow-hidden border border-stone-100">
                    <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <p className="font-bold text-stone-800">{cat.name}</p>
                    <p className="text-[10px] text-stone-400 font-bold uppercase tracking-widest">{selectedItems[cat.id]} kg × {cat.pointsPerKg}</p>
                  </div>
                </div>
                <div className="text-right pr-2">
                  <p className="font-display font-bold text-emerald-600 text-lg">{(selectedItems[cat.id] * cat.pointsPerKg).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-stone-200 flex justify-between items-center px-4">
            <span className="text-stone-400 font-bold uppercase tracking-widest text-[10px]">Total Berat</span>
            <span className="text-2xl font-display font-bold text-stone-800">{totalWeight.toFixed(1)} kg</span>
          </div>
        </div>

        <div className="bg-white rounded-4xl p-6 border border-stone-100 shadow-sm flex gap-5 items-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-500">
            <MapPin size={24} />
          </div>
          <div>
            <p className="font-bold text-stone-800">Unit 01 (Pusat)</p>
            <p className="text-xs text-stone-400 font-medium">Bank Sampah Neuro - Lokasi Terdekat</p>
          </div>
        </div>
      </div>

      <div className="mt-12 space-y-4 max-w-md mx-auto w-full">
        <button
          onClick={onNext}
          className="w-full py-5 rounded-[28px] bg-emerald-600 text-white font-bold text-lg hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200"
        >
          Lanjutkan ke Navigasi
        </button>
        <button
          onClick={onCancel}
          className="w-full py-4 rounded-3xl bg-stone-100 text-stone-500 font-bold hover:bg-stone-200 transition-all"
        >
          Ubah Pilihan
        </button>
      </div>
    </div>
  );
};

const WasteBankVerify = ({
  onSuccess,
  onCancel,
  qrToken,
  selectedItems,
  userUid,
  userData
}: {
  onSuccess: (image: string, location: string) => void;
  onCancel: () => void;
  qrToken?: string;
  selectedItems?: Record<string, number>;
  userUid?: string;
  userData?: any;
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [location, setLocation] = useState('');
  const [institutionList, setInstitutionList] = useState<any[]>([]);
  const [partnerList, setPartnerList] = useState<any[]>([]);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>('manual');
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [showQr, setShowQr] = useState(false);
  const { token: liveToken } = useLiveQrToken(showQr ? userUid : undefined, qrToken);

  useEffect(() => {
    const loadData = async () => {
      try {
        // Load active institutions
        const instSnap = await getDocs(query(collection(db, 'institutions'), where('status', '==', 'active')));
        const insts = instSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setInstitutionList(insts);

        // Load approved partners
        const partnerSnap = await getDocs(query(collection(db, 'partners'), where('status', '==', 'approved')));
        const parts = partnerSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setPartnerList(parts);

        // Auto-select user's institution if available
        if (userData?.institutionId) {
          const userInst = insts.find((i: any) => i.id === userData.institutionId);
          if (userInst) {
            setSelectedInstitutionId(userInst.id);
            const userInstPartners = parts.filter((p: any) => p.institutionId === userInst.id);
            if (userInstPartners.length > 0) {
              setSelectedPartnerId(userInstPartners[0].id);
            }
            return;
          }
        }

        // Default: pick first institution with partners or mandiri
        if (insts.length > 0) {
          const firstWithPartners = insts.find((i: any) => parts.some((p: any) => p.institutionId === i.id)) || insts[0];
          setSelectedInstitutionId(firstWithPartners.id);
          const firstInstPartners = parts.filter((p: any) => p.institutionId === firstWithPartners.id);
          if (firstInstPartners.length > 0) {
            setSelectedPartnerId(firstInstPartners[0].id);
          }
        } else {
          setSelectedInstitutionId('mandiri');
          const mandiriPartners = parts.filter((p: any) => !p.institutionId || p.institutionId === 'none' || p.institutionId === '');
          if (mandiriPartners.length > 0) {
            setSelectedPartnerId(mandiriPartners[0].id);
          }
        }
      } catch (err) {
        console.error('Error loading institutions and partners:', err);
      }
    };
    loadData();
  }, [userData?.institutionId]);

  const handleInstitutionChange = (instId: string) => {
    setSelectedInstitutionId(instId);
    if (instId === 'manual') {
      setSelectedPartnerId('manual');
      return;
    }
    const filtered = instId === 'mandiri'
      ? partnerList.filter((p: any) => !p.institutionId || p.institutionId === 'none' || p.institutionId === '')
      : partnerList.filter((p: any) => p.institutionId === instId);

    if (filtered.length > 0) {
      setSelectedPartnerId(filtered[0].id);
    } else {
      setSelectedPartnerId('');
    }
  };

  const availablePartners = useMemo(() => {
    if (selectedInstitutionId === 'manual') return [];
    if (selectedInstitutionId === 'mandiri') {
      return partnerList.filter((p: any) => !p.institutionId || p.institutionId === 'none' || p.institutionId === '');
    }
    return partnerList.filter((p: any) => p.institutionId === selectedInstitutionId);
  }, [selectedInstitutionId, partnerList]);

  const selectedPartner = partnerList.find(p => p.id === selectedPartnerId);

  const compressForFirestore = (base64: string): Promise<string> =>
    new Promise((resolve) => {
      const img = new Image();
      img.src = base64;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 400;
        const ratio = Math.min(MAX / img.width, MAX / img.height, 1);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;
        canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.5));
      };
      img.onerror = () => resolve(base64);
    });

  const [txCreated, setTxCreated] = useState(false);

  const handleSubmit = async () => {
    // Jika pilih partner terdaftar → langsung tampilkan QR untuk discan petugas bank sampah
    if (selectedInstitutionId !== 'manual' && selectedPartner) {
      setShowQr(true);
      return;
    }
    // Jika manual → flow lama ke admin review
    if (!preview || !location.trim()) {
      feedback.toast.warning('Harap lengkapi foto bukti dan lokasi TPA/TPU!');
      return;
    }
    if (isUploading) return;
    setIsUploading(true);
    try {
      const compressed = await compressForFirestore(preview);
      onSuccess(compressed, location.trim());
    } catch {
      onSuccess(preview || '', location.trim());
    }
  };

  // Modal QR untuk partner terdaftar
  if (showQr && selectedPartner) {
    const qrPayload = liveToken ? formatQrPayload(liveToken) : '';
    const qrSrc = qrPayload
      ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=16&ecc=M&data=${encodeURIComponent(qrPayload)}`
      : '';
    return (
      <div className="flex flex-col min-h-screen bg-stone-50 text-stone-900 items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[40px] p-8 w-full max-w-sm shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-emerald-500 to-teal-400" />

          <div className="text-center mb-5">
            <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Setor ke Bank Sampah</p>
            <h3 className="font-display font-bold text-xl text-stone-900 mt-1">{selectedPartner.name}</h3>
          </div>

          {/* Info partner */}
          <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 mb-5 space-y-1.5">
            <div className="flex items-center gap-2 text-stone-600 text-xs font-medium">
              <MapPin size={13} className="text-emerald-600 shrink-0" />
              {selectedPartner.address || 'Alamat belum tersedia'}
            </div>
            <div className="flex items-center gap-2 text-stone-600 text-xs font-medium">
              <Phone size={13} className="text-emerald-600 shrink-0" />
              {selectedPartner.phone || 'Telp belum tersedia'}
            </div>
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center mb-5">
            <div className="bg-white p-3 rounded-3xl border-2 border-stone-100 shadow-sm">
              {qrSrc ? (
                <img src={qrSrc} alt="QR" className="w-52 h-52" />
              ) : (
                <div className="w-52 h-52 skeleton-shimmer rounded-2xl" />
              )}
            </div>
          </div>

          {/* Instruksi */}
          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 mb-5">
            <p className="text-xs font-bold text-amber-700 text-center leading-relaxed">
              Tunjukkan QR ini ke petugas Bank Sampah saat Anda datang menyetorkan sampah.
              Petugas akan memindai QR Anda dan mencatat setoran.
            </p>
          </div>

          {/* Waiting indicator */}
          <div className="flex items-center justify-center gap-2 text-stone-400 mb-4">
            <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
              <Clock size={14} />
            </motion.div>
            <p className="text-[10px] font-black uppercase tracking-widest">Menunggu pemindaian...</p>
          </div>

          <button
            onClick={() => { setShowQr(false); onCancel(); }}
            className="w-full py-3.5 bg-stone-100 text-stone-600 rounded-2xl font-bold text-sm hover:bg-stone-200 transition-all active:scale-95"
          >
            Tutup
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-stone-50 text-stone-900">
      <div className="flex-1 overflow-y-auto p-6">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-display font-bold text-emerald-900 mb-2">Verifikasi Akhir</h1>
          <p className="text-stone-400 font-medium text-sm">Pilih bank sampah atau upload bukti setoran</p>
        </header>

        <div className="flex flex-col gap-5 max-w-md mx-auto w-full">

          {/* Pilih Institusi dan Unit Bank Sampah Bertingkat */}
          <div className="bg-white p-6 rounded-4xl border border-stone-100 shadow-sm space-y-4">
            {/* 1. Pilih Institusi Naungan */}
            <div>
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                <Building2 size={13} className="text-blue-600" />
                <span>1. Pilih Institusi Naungan</span>
              </label>
              <select
                value={selectedInstitutionId}
                onChange={(e) => handleInstitutionChange(e.target.value)}
                className="w-full px-4 py-3.5 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500 text-sm cursor-pointer"
              >
                {institutionList.map((inst: any) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name} {userData?.institutionId === inst.id ? '(Institusi Anda)' : ''}
                  </option>
                ))}
                <option value="mandiri">Mitra Umum / Mandiri (Tanpa Institusi)</option>
                <option value="manual">Input Manual TPA/TPU (Review Admin)</option>
              </select>
            </div>

            {/* 2. Pilih Unit Bank Sampah (hanya tampil jika bukan manual) */}
            {selectedInstitutionId !== 'manual' && (
              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                  <Recycle size={13} className="text-emerald-600" />
                  <span>2. Pilih Unit Bank Sampah</span>
                </label>
                {availablePartners.length === 0 ? (
                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-center">
                    <p className="text-xs font-bold text-amber-800">Belum ada unit bank sampah aktif di opsi ini.</p>
                    <p className="text-[10px] text-amber-600 mt-0.5">Silakan pilih institusi lain atau gunakan Input Manual.</p>
                  </div>
                ) : (
                  <select
                    value={selectedPartnerId}
                    onChange={(e) => setSelectedPartnerId(e.target.value)}
                    className="w-full px-4 py-3.5 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500 text-sm cursor-pointer"
                  >
                    {availablePartners.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}

                {/* Info partner yang dipilih */}
                {selectedPartner && (
                  <div className="mt-4 p-4 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-emerald-900">{selectedPartner.name}</span>
                      <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-[10px] font-black uppercase">
                        Terverifikasi
                      </span>
                    </div>
                    {selectedPartner.address && (
                      <div className="flex items-center gap-2 text-stone-600 text-xs">
                        <MapPin size={12} className="text-emerald-600 shrink-0" />
                        <span>{selectedPartner.address}</span>
                      </div>
                    )}
                    {selectedPartner.phone && (
                      <div className="flex items-center gap-2 text-stone-600 text-xs">
                        <Phone size={12} className="text-emerald-600 shrink-0" />
                        <span>{selectedPartner.phone}</span>
                      </div>
                    )}
                    <div className="mt-2 p-2 bg-emerald-100/70 rounded-xl">
                      <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest inline-flex items-center gap-1.5">
                        <CheckCircle2 size={12} />
                        <span>Bank Sampah Terverifikasi</span>
                      </p>
                      <p className="text-[10px] text-emerald-700 mt-0.5">
                        Klik "Ajukan Verifikasi" untuk menampilkan QR Code Anda ke petugas.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Form manual — hanya tampil jika pilih manual */}
          {selectedInstitutionId === 'manual' && (
            <>
              <div className="w-full max-w-xs aspect-square rounded-[48px] border-4 border-dashed border-stone-200 flex flex-col items-center justify-center relative overflow-hidden bg-white group hover:border-emerald-300 transition-all shadow-inner mx-auto">
                {preview ? (
                  <div className="relative w-full h-full">
                    <img src={preview} alt="Bukti" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setPreview(null)}
                      className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full backdrop-blur-md"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="w-20 h-20 rounded-3xl bg-emerald-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <Camera className="text-emerald-600" size={40} />
                    </div>
                    <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest px-10 text-center leading-relaxed">Ketuk untuk foto bukti setoran</p>
                    <input
                      type="file" accept="image/*"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = () => setPreview(reader.result as string);
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </>
                )}
              </div>

              <div className="bg-white p-6 rounded-4xl border border-stone-100 shadow-sm">
                <h4 className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-4">Lokasi TPA/TPU (Manual)</h4>
                <div className="flex items-center gap-3 bg-stone-50 p-4 rounded-2xl border border-stone-100 focus-within:border-emerald-500 transition-colors">
                  <MapPin size={20} className="text-stone-400" />
                  <input
                    type="text"
                    placeholder="cth: TPA Benowo, Surabaya"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="bg-transparent border-none outline-none w-full font-bold text-stone-700 placeholder:text-stone-300"
                  />
                </div>
              </div>

              <div className="p-5 bg-amber-50 rounded-4xl border border-amber-100 flex items-start gap-3">
                <div className="p-2 bg-white rounded-xl text-amber-600">
                  <ShieldAlert size={16} />
                </div>
                <div>
                  <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest mb-1">Input Manual → Review Admin</p>
                  <p className="text-[10px] font-medium text-amber-800 leading-relaxed">Setoran akan diverifikasi manual oleh Admin. Poin diberikan setelah Admin menyetujui.</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="p-6 bg-white border-t border-stone-100 flex flex-col gap-3">
        <button
          type="button"
          disabled={
            isUploading ||
            (selectedInstitutionId === 'manual' && (!preview || !location.trim())) ||
            (selectedInstitutionId !== 'manual' && !selectedPartnerId)
          }
          onClick={handleSubmit}
          className="w-full py-5 rounded-[28px] bg-emerald-600 text-white font-bold text-lg hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-3 cursor-pointer"
        >
          {isUploading ? (
            <><Loader2 className="animate-spin" size={24} /><span>Mengirim...</span></>
          ) : selectedInstitutionId !== 'manual' ? (
            <><CheckCircle size={24} /><span>Ajukan Verifikasi</span></>
          ) : (
            <><CheckCircle size={24} /><span>Ajukan ke Admin</span></>
          )}
        </button>
        <button type="button" onClick={onCancel}
          className="w-full py-4 text-stone-400 font-bold text-sm uppercase tracking-widest">
          Kembali
        </button>
      </div>
    </div>
  );
};

const NotificationModal = ({
  notifications = [],
  onClose,
  onMarkAsRead,
  onDeleteNotification,
  onClearAllNotifications
}: {
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAsRead: (id: string) => void;
  onDeleteNotification?: (id: string) => void;
  onClearAllNotifications?: () => void;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed inset-0 bg-stone-50 z-120 overflow-y-auto"
    >
      <div className="p-6 max-w-md mx-auto min-h-screen flex flex-col">
        <header className="flex items-center justify-between mb-6 sticky top-0 bg-stone-50/90 backdrop-blur-md py-4 z-10 border-b border-stone-200/60">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-3 bg-white rounded-2xl text-stone-600 shadow-xs border border-stone-200 active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h2 className="text-xl font-display font-black text-stone-900">Notifikasi</h2>
              <p className="text-[10px] text-stone-500 font-medium">
                {notifications.length} Pesan {notifications.filter(n => !n.isRead).length > 0 && `• ${notifications.filter(n => !n.isRead).length} belum dibaca`}
              </p>
            </div>
          </div>

          {/* Tombol Hapus Semua Notifikasi */}
          {notifications.length > 0 && onClearAllNotifications && (
            <button
              type="button"
              onClick={onClearAllNotifications}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold border border-red-200/80 transition-all cursor-pointer active:scale-95"
              title="Hapus semua riwayat notifikasi"
            >
              <Trash2 size={13} />
              <span>Hapus Semua</span>
            </button>
          )}
        </header>

        <div className="flex-1 space-y-3.5 pb-20">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mb-4">
                <Bell size={36} className="opacity-50" />
              </div>
              <h4 className="font-display font-black text-stone-800 text-base mb-1">Tidak Ada Notifikasi</h4>
              <p className="text-stone-400 text-xs max-w-xs font-medium">Kotak masuk notifikasi Anda bersih. Semua update transaksi dan akun akan muncul di sini.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <motion.div
                key={n.id}
                layout
                onClick={() => onMarkAsRead(n.id)}
                className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer relative group ${n.isRead ? 'bg-white border-stone-200/80 shadow-xs' : 'bg-emerald-50/70 border-emerald-200 shadow-sm'
                  }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${n.type === 'success' ? 'bg-emerald-100 text-emerald-600 border-emerald-200' :
                    n.type === 'warning' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                      'bg-blue-100 text-blue-600 border-blue-200'
                    }`}>
                    {n.type === 'success' ? <CheckCircle size={22} /> : n.type === 'warning' ? <AlertTriangle size={22} /> : <Info size={22} />}
                  </div>

                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center gap-1.5 mb-1">
                      <h4 className="font-display font-black text-stone-900 text-xs sm:text-sm leading-tight truncate">
                        {n.title}
                      </h4>
                      {!n.isRead && (
                        <span className="w-2 h-2 bg-emerald-500 rounded-full shrink-0 animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed font-medium mb-2 break-words">
                      {n.message}
                    </p>
                    <p className="text-[10px] font-mono font-bold text-stone-400 uppercase tracking-wider">
                      {n.date}
                    </p>
                  </div>

                  {/* Tombol Hapus Notifikasi Satuan */}
                  {onDeleteNotification && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteNotification(n.id);
                      }}
                      className="absolute top-4 right-4 w-7 h-7 rounded-lg bg-stone-100 hover:bg-red-50 text-stone-400 hover:text-red-600 flex items-center justify-center transition-all cursor-pointer active:scale-90"
                      title="Hapus notifikasi ini"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
};

const LoginScreen = ({
  onGoogleLogin,
  onStaffLogin,
  onOpenPartnerRegister,
  onOpenInstRegister,
  onOpenUmkmRegister
}: {
  onGoogleLogin: () => void;
  onStaffLogin: (identifier: string, pass: string) => Promise<boolean>;
  onOpenPartnerRegister: () => void;
  onOpenInstRegister: () => void;
  onOpenUmkmRegister?: () => void;
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Modals
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showSetPasswordModal, setShowSetPasswordModal] = useState(false);
  const [setPasswordEmail, setSetPasswordEmail] = useState('');
  const [setPasswordValue, setSetPasswordValue] = useState('');
  const [setPasswordConfirm, setSetPasswordConfirm] = useState('');

  const inputClass =
    'w-full bg-[#fafaf9] text-[#333333] px-4 py-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-[#10b981]/30 focus:border-[#0d9488] border border-stone-200 placeholder:text-stone-400 text-sm transition-all';

  const handleSetPassword = async () => {
    if (!setPasswordEmail.trim() || !setPasswordValue || !setPasswordConfirm) {
      feedback.toast.warning('Semua field harus diisi!');
      return;
    }
    if (setPasswordValue !== setPasswordConfirm) {
      feedback.toast.warning('Password dan konfirmasi password tidak cocok!');
      return;
    }
    if (setPasswordValue.length < 6) {
      feedback.toast.warning('Password minimal 6 karakter!');
      return;
    }
    try {
      const q = query(collection(db, 'partners'), where('email', '==', setPasswordEmail.trim()));
      const snap = await getDocs(q);
      if (snap.empty) {
        feedback.toast.error('Akun partner tidak ditemukan!');
        return;
      }
      const partnerDoc = snap.docs[0];
      if (partnerDoc.data().password) {
        feedback.toast.info('Akun ini sudah memiliki password. Silakan login langsung.');
        setShowSetPasswordModal(false);
        return;
      }
      await updateDoc(doc(db, 'partners', partnerDoc.id), { password: setPasswordValue });
      feedback.toast.success('Password berhasil diatur! Silakan login.');
      setShowSetPasswordModal(false);
      setSetPasswordEmail('');
      setSetPasswordValue('');
      setSetPasswordConfirm('');
    } catch (e) {
      feedback.toast.error('Gagal mengatur password.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      feedback.toast.warning('Silakan masukkan Email / Username dan Password!');
      return;
    }
    setSubmitting(true);
    try {
      await onStaffLogin(identifier.trim(), password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 w-full h-full bg-[#fafaf9] text-[#333333] flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
    >
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch my-auto py-4">
        {/* Left Soft Brand Panel (Desktop) */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="hidden lg:flex lg:col-span-5 rounded-4xl bg-linear-to-br from-[#ECF8F3] via-[#F4FBF8] to-[#FEF8EC] border border-[#CBECE0] p-8 flex-col justify-between"
        >
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-stone-200/80 p-1.5 flex items-center justify-center shadow-xs shrink-0">
                <img
                  src="/logo_NeuroCycle.webp"
                  alt="NeuroCycle Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h2 className="font-display font-black text-lg leading-tight">
                  <span className="text-[#333333]">Neuro</span>
                  <span className="text-[#10b981]">Cycle</span>
                </h2>
                <p className="text-[11px] text-[#0d9488] font-semibold tracking-wide">
                  AI Waste Bank &amp; Circular Economy
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-display font-extrabold text-[#333333] leading-[1.14]">
                Ubah Aksi Kecil Jadi{' '}
                <span className="italic font-normal text-[#0d9488]" style={{ fontFamily: 'var(--font-serif-accent)' }}>
                  Kebiasaan Bermakna.
                </span>
              </h1>
              <p className="text-sm text-stone-600 leading-relaxed">
                Satu pintu masuk untuk Nasabah, Operator Bank Sampah, Admin Institusi, dan Mitra UMKM lokal.
              </p>
            </div>

            <div className="rounded-3xl overflow-hidden border border-[#CBECE0] bg-white shadow-xs">
              <img
                src="/images/onboarding/onboarding_3.webp"
                alt="Ekosistem Bank Sampah Eco-Station NeuroCycle"
                className="w-full aspect-video object-cover"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-6 border-t border-[#CBECE0]">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#0d9488]">
              <Camera size={15} className="shrink-0 text-[#10b981]" />
              <span>Identifikasi sampah instan berbasis AI</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#0d9488]">
              <Recycle size={15} className="shrink-0 text-[#10b981]" />
              <span>Setor terverifikasi QR di Bank Sampah</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#0d9488]">
              <ShoppingBag size={15} className="shrink-0 text-[#f59e0b]" />
              <span>Tukar NeuroPoints menjadi Voucher UMKM</span>
            </div>
          </div>
        </motion.div>

        {/* Right Clean Login Card */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: 'easeOut' }}
          className="lg:col-span-7 bg-white border border-stone-200/80 rounded-4xl p-6 sm:p-9 shadow-[0_18px_40px_-18px_rgba(13,148,136,0.12)] flex flex-col justify-center"
        >
          <div className="w-full max-w-md mx-auto">
            {/* Compact Mobile Logo */}
            <div className="flex lg:hidden items-center justify-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-[#fafaf9] border border-stone-200/80 p-1.5 flex items-center justify-center shadow-xs">
                <img
                  src="/logo_NeuroCycle.webp"
                  alt="NeuroCycle Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-left">
                <h1 className="text-2xl font-display font-black leading-none">
                  <span className="text-[#333333]">Neuro</span>
                  <span className="text-[#10b981]">Cycle</span>
                </h1>
                <p className="text-[11px] text-stone-500 mt-1 font-medium">AI Waste Bank &amp; Circular Economy</p>
              </div>
            </div>

            <div className="text-center lg:text-left mb-6">
              <h2 className="text-2xl font-display font-bold text-[#333333]">Masuk ke Akun Anda</h2>
              <p className="text-stone-500 text-sm mt-1">
                Lanjutkan perjalanan daur ulang atau kelola mitra ekosistem.
              </p>
            </div>

            {/* ── TOMBOL LOGIN DENGAN GOOGLE (USER) ── */}
            <button
              onClick={onGoogleLogin}
              className="w-full bg-[#fafaf9] hover:bg-[#ECF8F3]/70 border border-stone-200 text-[#333333] font-bold py-3.5 px-6 rounded-2xl flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xs mb-3 cursor-pointer"
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
              <span>Lanjutkan dengan Google</span>
            </button>

            <div className="w-full flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-stone-200" />
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider text-center px-1">
                atau masuk dengan akun
              </span>
              <div className="flex-1 h-px bg-stone-200" />
            </div>

            {/* ── FORM LOGIN TUNGGAL PENGELOLA (ADMIN / SUPER ADMIN / PARTNER / INSTITUSI) ── */}
            <form onSubmit={handleSubmit} className="w-full space-y-3.5">
              <div>
                <label className="text-xs font-bold text-stone-600 mb-1.5 block">
                  Email atau Username
                </label>
                <input
                  type="text"
                  placeholder="Admin / Institusi / Partner / UMKM"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className={inputClass}
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-stone-600">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-xs text-stone-500 hover:text-[#0d9488] font-semibold transition-colors cursor-pointer"
                  >
                    Lupa Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan password akun"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-12`}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-linear-to-r from-[#10b981] to-[#0d9488] hover:brightness-105 text-white font-bold py-3.5 rounded-2xl shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Memverifikasi Akun...</span>
                  </>
                ) : (
                    <span>Masuk</span>
                )}
              </button>

              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowSetPasswordModal(true)}
                  className="text-stone-500 text-xs font-semibold hover:text-[#0d9488] transition-colors cursor-pointer"
                >
                  Atur Password Partner Baru?
                </button>
              </div>
            </form>

            {/* ── KEMITRAAN CALLOUT (MODAL TRIGGER) ── */}
            <div className="w-full mt-6 p-4 rounded-2xl bg-[#fafaf9] border border-stone-200/80 text-center">
              <p className="text-xs text-stone-500 mb-2.5 font-medium">Ingin bergabung sebagai mitra ekosistem?</p>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={onOpenPartnerRegister}
                  className="text-[#0d9488] bg-[#ECF8F3] hover:bg-[#DCF3E9] transition-colors py-1.5 px-3 rounded-xl cursor-pointer"
                >
                  Daftar Bank Sampah
                </button>
                <button
                  type="button"
                  onClick={onOpenInstRegister}
                  className="text-teal-700 bg-teal-50 hover:bg-teal-100 transition-colors py-1.5 px-3 rounded-xl cursor-pointer"
                >
                  Daftar Institusi
                </button>
                {onOpenUmkmRegister && (
                  <button
                    type="button"
                    onClick={onOpenUmkmRegister}
                    className="text-[#B45309] bg-[#FEF6E6] hover:bg-[#FDEBC8] transition-colors py-1.5 px-3 rounded-xl cursor-pointer"
                  >
                    Daftar UMKM
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── MODALS ── */}
      {/* Forgot Password */}
      <AnimatePresence>
        {showForgotPassword && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-70 flex items-center justify-center p-6"
            onClick={() => setShowForgotPassword(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-black text-stone-900">Bantuan Password</h3>
                <button
                  onClick={() => setShowForgotPassword(false)}
                  className="p-2 hover:bg-stone-100 rounded-xl"
                >
                  <X size={20} className="text-stone-600" />
                </button>
              </div>
              <p className="text-xs text-stone-500 mb-4">
                Hubungi Super Admin untuk mereset password akun pengelola Anda.
              </p>
              <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100 mb-4">
                <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">
                  Email Super Admin
                </p>
                <p className="text-sm font-bold text-stone-800">superadmin@neurocycle.id</p>
              </div>
              <button
                onClick={() => setShowForgotPassword(false)}
                className="w-full bg-emerald-600 text-white font-bold py-3 rounded-2xl hover:bg-emerald-700 transition-all"
              >
                Mengerti
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Set Password Partner */}
      <AnimatePresence>
        {showSetPasswordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-70 flex items-center justify-center p-6"
            onClick={() => setShowSetPasswordModal(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-black text-stone-900">Atur Password Partner</h3>
                <button
                  onClick={() => setShowSetPasswordModal(false)}
                  className="p-2 hover:bg-stone-100 rounded-xl"
                >
                  <X size={20} className="text-stone-600" />
                </button>
              </div>
              <p className="text-xs text-stone-500 mb-4">Untuk partner yang belum memiliki password.</p>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-stone-700 mb-1.5 block">Email Partner</label>
                  <input
                    type="email"
                    placeholder="email@partnersampah.com"
                    value={setPasswordEmail}
                    onChange={(e) => setSetPasswordEmail(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 text-stone-900 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 mb-1.5 block">Password Baru</label>
                  <input
                    type="password"
                    placeholder="Minimal 6 karakter"
                    value={setPasswordValue}
                    onChange={(e) => setSetPasswordValue(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 text-stone-900 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 mb-1.5 block">Konfirmasi Password Baru</label>
                  <input
                    type="password"
                    placeholder="Ulangi password baru"
                    value={setPasswordConfirm}
                    onChange={(e) => setSetPasswordConfirm(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 text-stone-900 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <button
                  onClick={handleSetPassword}
                  className="w-full bg-teal-600 text-white font-bold py-3.5 rounded-2xl hover:bg-teal-700 transition-all shadow-lg shadow-teal-900/20 active:scale-95"
                >
                  Simpan Password
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// --- NeuroBot Chatbot ---
interface ChatMessage {
  role: 'user' | 'bot';
  text: string;
}

const NeuroBot = ({ userData }: { userData: UserData }) => {
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([{
    role: 'bot',
    text: 'Halo ' + (userData.displayName?.split(' ')[0] || 'Kamu') + '! Saya NeuroBot, asisten NeuroCycle. Ada yang bisa saya bantu?'
  }]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  const QUICK_REPLIES = [
    'Cara setor sampah?',
    'Cara klaim hadiah?',
    'Bagaimana sistem poin?',
    'Jenis sampah apa saja?',
    'Kenapa setoran saya pending?',
    'Apa itu flagged transaction?',
  ];

  const totalDeposits = userData.depositHistory?.length || 0;
  const totalKg = userData.depositHistory?.reduce((a: number, d: any) => a + (d.totalWeight || 0), 0) || 0;
  const score = userData.scans + (totalDeposits * 3) + Math.floor(totalKg * 0.5);

  const getQuickAnswer = (text: string) => {
    const q = text.toLowerCase();

    // 1. Prioritaskan status transaksi (pending / ditolak / review)
    if (q.includes('pending') || q.includes('tertunda') || q.includes('belum masuk') || q.includes('menunggu')) {
      return 'Status setoran pending artinya setoranmu sedang menunggu konfirmasi/verifikasi dari petugas bank sampah mitra. Pastikan foto bukti sudah jelas. Setelah petugas mengklik konfirmasi, NeuroPoints akan otomatis bertambah ke akunmu.';
    }

    // 2. Transaksi Flagged
    if (q.includes('flagged') || q.includes('curiga') || q.includes('tinjau') || q.includes('anomali')) {
      return 'Status Flagged berarti sistem mendeteksi hal yang perlu ditinjau admin (seperti berat tidak wajar atau perbedaan foto). Jangan khawatir, transaksi tetap aman dan akan diproses secara manual oleh admin.';
    }

    // 3. Bank Sampah mana saja / Lokasi / Cara Memilih
    if (q.includes('bank sampah mana') || q.includes('lokasi') || q.includes('mitra mana') || (q.includes('pilih') && q.includes('bank sampah')) || (q.includes('tersedia') && q.includes('bank sampah'))) {
      return 'Untuk melihat daftar Bank Sampah mitra yang tersedia dan memilihnya, buka menu "Lokasi" pada navigasi bawah. Kamu bisa memilih bank sampah terdekat, melihat alamat lengkap, jam operasional, dan nomor kontak pengelolanya.';
    }

    // 4. Waktu & Jadwal ("Kapan bisa setor")
    if (q.includes('kapan') || q.includes('jadwal') || q.includes('jam buka') || q.includes('hari apa') || q.includes('operasional')) {
      return 'Kamu bisa menyetorkan sampah kapan saja sesuai jadwal operasional mitra/bank sampah terdaftar di kotamu (umumnya Senin–Sabtu pukul 08.00–16.00). Cek daftar dan lokasi mitra terdekat di menu "Lokasi" pada navigasi bawah.';
    }

    // 5. Jenis / Apa saja sampah yang bisa disetor
    if (q.includes('apa saja') || q.includes('jenis sampah') || q.includes('bisa disetor') || q.includes('kategori') || q.includes('terima sampah apa')) {
      return 'Sampah yang diterima meliputi: 1) Plastik (botol PET, gelas, emberan), 2) Kertas & Kardus, 3) Logam & Aluminium, 4) Kaca/Botol kaca, 5) Minyak jelantah, dan 6) Limbah elektronik kecil. Pastikan sampah dalam kondisi kering dan sudah dipilah ya!';
    }

    // 6. Cara / Prosedur Setor (dukung variasi kata & typo seperti caraa, setoran, dll)
    if (q.includes('setor') || q.includes('setoran') || q.includes('menyetor') || q.includes('prosedur') || q.includes('langkah')) {
      return 'Cara setor sampah: 1) Pilah sampah di rumah, 2) Kunjungi Bank Sampah terdaftar (lihat menu Lokasi), 3) Tunjukkan QR Token akunmu ke petugas atau scan QR mitra, 4) Timbang dan foto bukti setoran. Petugas akan memvalidasi dan poinmu langsung masuk!';
    }

    // 7. Hadiah / Redeem / Tukar
    if (q.includes('klaim') || q.includes('hadiah') || q.includes('reward') || q.includes('tukar poin') || q.includes('redeem')) {
      return 'Untuk menukar hadiah: Buka menu Tukar Poin / Hadiah, pilih voucher atau merchandise yang kamu inginkan, lalu klik Tukar. Pengajuan penukaran akan diverifikasi oleh admin sebelum voucher dikirimkan.';
    }

    // 8. Poin / Saldo
    if (q.includes('poin') || q.includes('neuropoints') || q.includes('saldo') || q.includes('np')) {
      return `Saldo NeuroPoints kamu saat ini adalah ${userData.points.toLocaleString()} NP. Kamu bisa dapat poin dari: scan deteksi AI sampah, setor sampah ke bank sampah, dan menyelesaikan misi harian!`;
    }

    // 9. Misi Harian / Level
    if (q.includes('misi') || q.includes('level') || q.includes('streak')) {
      return `Level kamu saat ini: "${userData.level}" dengan streak ${userData.streak} hari. Selesaikan misi harian di menu Misi setiap hari untuk mendapatkan bonus NeuroPoints dan menjaga streak apimu tetap menyala!`;
    }

    return '';
  };

  const getGeminiFallbackMessage = (text: string, err: unknown) => {
    console.error('NeuroBot error:', err);
    return getQuickAnswer(text) || 'Halo! Saya NeuroBot siap membantu seputar fitur NeuroCycle. Kamu bisa menanyakan jadwal setor, jenis sampah yang diterima, cara tukar hadiah, atau alasan status setoran pending.';
  };

  const buildPrompt = (text: string) => {
    const recentHistory = [
      ...messages.slice(-6),
      { role: 'user' as const, text },
    ]
      .map(msg => `${msg.role === 'user' ? 'User' : 'NeuroBot'}: ${msg.text}`)
      .join('\n');

    return (
      'Kamu adalah NeuroBot, asisten AI resmi dari aplikasi NeuroCycle (aplikasi pemilahan dan daur ulang sampah cerdas berbasis AI di Indonesia).\n\n' +
      'Pedoman Jawaban:\n' +
      '- Jawablah secara spesifik dan relevan terhadap apa yang ditanyakan user.\n' +
      '- Jika user bertanya tentang waktu/jadwal setor: jelaskan bahwa setoran mengikuti jam operasional mitra bank sampah (Senin-Sabtu 08.00-16.00) dan arahkan cek menu Lokasi.\n' +
      '- Jika user bertanya kenapa pending: jelaskan bahwa petugas mitra sedang memverifikasi fisik setoran dan foto bukti, dan poin akan masuk setelah disetujui.\n' +
      '- Jika user bertanya jenis sampah: sebutkan Plastik, Kertas, Kardus, Logam/Aluminium, Kaca, dan jelaskan harus bersih/kering.\n' +
      '- Jika user bertanya cara setor: jelaskan langkahnya (pilah, bawa ke bank sampah, scan QR/token, timbang, tunggu verifikasi).\n' +
      '- Gunakan Bahasa Indonesia yang ramah, ringkas, padat, dan mudah dipahami (maksimal 3-4 kalimat).\n\n' +
      'Informasi Pengguna:\n' +
      `- Nama: ${userData.displayName || 'Pengguna'}\n` +
      `- Saldo Poin: ${userData.points.toLocaleString()} NeuroPoints\n` +
      `- Level: ${userData.level}\n` +
      `- Streak Aktif: ${userData.streak} hari\n` +
      `- Total Setoran: ${totalDeposits} kali (${totalKg.toFixed(1)} kg)\n\n` +
      'Riwayat Percakapan:\n' +
      `${recentHistory}\n\n` +
      'Pertanyaan Pengguna Saat Ini:\n' +
      text
    );
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    setMessages(prev => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);

    // Model cepat berurutan
    const FALLBACK_MODELS = [
      'gemini-3.5-flash-lite',
      'gemini-flash-latest',
      'gemini-3.5-flash',
      'gemini-3.7-flash',
    ];

    let replySuccess = false;
    let lastError: unknown = null;

    // Timeout helper 4 detik agar tidak menggantung lama
    const withTimeout = <T,>(promise: Promise<T>, ms: number = 4000): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), ms))
      ]);

    for (const modelName of FALLBACK_MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            maxOutputTokens: 250,
            temperature: 0.7,
          }
        });
        const promptText = buildPrompt(text);
        const result = await withTimeout(model.generateContent(promptText), 4500);
        const rawText = result.response.text().trim();
        if (rawText) {
          setMessages(prev => [...prev, { role: 'bot', text: rawText }]);
          replySuccess = true;
          break;
        }
      } catch (err) {
        lastError = err;
        console.warn(`NeuroBot model ${modelName} gagal/timeout, mencoba alternatif...`, err);
      }
    }

    if (!replySuccess) {
      setMessages(prev => [...prev, { role: 'bot', text: getGeminiFallbackMessage(text, lastError) }]);
    }
    setLoading(false);
  };

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  return (
    <>
      {!open && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setOpen(true)}
          className="fixed bottom-28 md:bottom-8 right-4 md:right-8 z-90 w-14 h-14 bg-gradient-to-tr from-emerald-600 to-teal-500 text-white rounded-full shadow-xl shadow-emerald-600/30 border-2 border-white/80 flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-all"
        >
          <Sparkles size={24} />
        </motion.button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed bottom-24 md:bottom-24 right-4 left-4 md:left-auto md:right-8 md:w-[420px] z-90 bg-white rounded-4xl shadow-2xl border border-stone-100 flex flex-col overflow-hidden"
            style={{ maxHeight: '70vh' }}
          >
            <div className="flex items-center justify-between px-5 py-4 bg-emerald-600 text-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-white/20 rounded-2xl flex items-center justify-center">
                  <Sparkles size={18} />
                </div>
                <div>
                  <p className="font-black text-sm">NeuroBot</p>
                  <p className="text-[10px] text-emerald-100 font-bold uppercase tracking-widest">Asisten NeuroCycle</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'bot' && (
                    <div className="w-7 h-7 bg-emerald-100 rounded-xl flex items-center justify-center mr-2 shrink-0 mt-1">
                      <Sparkles size={14} className="text-emerald-600" />
                    </div>
                  )}
                  <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${msg.role === 'user'
                    ? 'bg-emerald-600 text-white rounded-br-sm'
                    : 'bg-stone-100 text-stone-800 rounded-bl-sm'
                    }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="w-7 h-7 bg-emerald-100 rounded-xl flex items-center justify-center mr-2 shrink-0">
                    <Sparkles size={14} className="text-emerald-600" />
                  </div>
                  <div className="bg-stone-100 px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1 items-center">
                    {[0, 1, 2].map(i => (
                      <motion.div key={i} animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                        className="w-1.5 h-1.5 bg-stone-400 rounded-full" />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {messages.length === 1 && (
              <div className="px-4 pb-2 flex flex-wrap gap-2">
                {QUICK_REPLIES.map(q => (
                  <button key={q} onClick={() => sendMessage(q)}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold border border-emerald-100 hover:bg-emerald-100 transition-colors">
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div className="px-4 py-3 border-t border-stone-100 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
                placeholder="Tanya sesuatu..."
                className="flex-1 bg-stone-50 border border-stone-200 rounded-2xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading}
                className="w-10 h-10 bg-emerald-600 text-white rounded-2xl flex items-center justify-center disabled:opacity-30 active:scale-95 transition-all"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
// --- Reading Timer Component ---
const ReadingTimer = ({
  minReadMinutes, missionTitle, progressCurrent, progressTarget, onFinish
}: {
  minReadMinutes: number;
  missionTitle: string;
  progressCurrent: number;
  progressTarget: number;
  onFinish: () => void;
}) => {
  const totalSeconds = minReadMinutes * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) { clearInterval(id); setDone(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [done]);

  const pct = Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100);
  const mm = Math.floor(secondsLeft / 60).toString().padStart(2, '0');
  const ss = (secondsLeft % 60).toString().padStart(2, '0');

  return (
    <div className="fixed bottom-0 left-0 right-0 p-5 bg-white/95 backdrop-blur-md border-t border-stone-100 max-w-md mx-auto">
      <div className="mb-3 p-3 bg-purple-50 rounded-2xl border border-purple-100 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-black text-purple-600 uppercase tracking-widest inline-flex items-center gap-1.5">
            <BookOpen size={12} />
            <span>{missionTitle}</span>
          </p>
          <p className="text-[10px] text-purple-500 mt-0.5">Progress: {progressCurrent}/{progressTarget}</p>
        </div>
        {!done && (
          <div className="text-right">
            <p className="text-lg font-display font-black text-purple-700">{mm}:{ss}</p>
            <p className="text-[10px] text-purple-400 font-bold uppercase tracking-widest">tersisa</p>
          </div>
        )}
      </div>

      {/* Progress bar */}
      {!done && (
        <div className="h-2 bg-purple-100 rounded-full overflow-hidden mb-3">
          <motion.div
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5 }}
            className="h-full bg-purple-500 rounded-full"
          />
        </div>
      )}

      <button
        disabled={!done}
        onClick={onFinish}
        className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all ${done
          ? 'bg-purple-600 text-white shadow-lg shadow-purple-200 active:scale-95'
          : 'bg-stone-100 text-stone-400 cursor-not-allowed'
          }`}
      >
        {done ? (
          <><CheckCircle size={20} /> Selesai Baca — Hitung Progress Misi</>
        ) : (
          <><Clock size={18} /> Baca dulu {mm}:{ss} lagi...</>
        )}
      </button>
    </div>
  );
};

// SuperAdminDashboard & InstitutionAdminDashboard modularized to src/components/


export default function App() {

  const [state, setState] = useState<AppState>('login');
  const stateRef = useRef<AppState>('login');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WasteAnalysis | null>(null);
  const [scannedImage, setScannedImage] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState('');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [partnerData, setPartnerData] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [userData, setUserData] = useState<UserData>({
    email: '',
    displayName: '',
    points: 0,
    scans: 0,
    level: 'Pemula',
    streak: 1,
    lastLogin: new Date().toDateString(),
    mascotName: 'NeuroFlame',
    history: [
      { date: '01/05', co2: 50, water: 20, energy: 5 },
      { date: '02/05', co2: 120, water: 45, energy: 12 },
      { date: '03/05', co2: 80, water: 30, energy: 8 },
      { date: '04/05', co2: 150, water: 60, energy: 15 },
      { date: '05/05', co2: 200, water: 80, energy: 20 },
    ],
    scanHistory: [],
    claimHistory: [],
    depositHistory: [],
    notifications: []
  });
  const [progressMsg, setProgressMsg] = useState('Menganalisis gambar...');
  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  const [showRewardModal, setShowRewardModal] = useState<{ total: number, bonus: number } | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [depositApprovalAlert, setDepositApprovalAlert] = useState<NotificationItem | null>(null);
  const [depositSuccessData, setDepositSuccessData] = useState<DepositSuccessData | null>(null);
  const [showChatbot, setShowChatbot] = useState(false);
  const [missionArticleContext, setMissionArticleContext] = useState<{ mission: Mission; progress: MissionProgress } | null>(null);
  const [quizMissionContext, setQuizMissionContext] = useState<Mission | null>(null);
  const [showUserQR, setShowUserQR] = useState(false);
  const [showPartnerSelfSubmit, setShowPartnerSelfSubmit] = useState(false);
  const [showInstRegisterModal, setShowInstRegisterModal] = useState(false);
  const [showUmkmRegister, setShowUmkmRegister] = useState(false);
  const [issuedEVoucher, setIssuedEVoucher] = useState<EVoucherData | null>(null);
  const [showPartnerOnboard, setShowPartnerOnboard] = useState(false);
  const [showPartnerDashboard, setShowPartnerDashboard] = useState(false);
  const [showPartnerTx, setShowPartnerTx] = useState(false);
  const [showUserDeposit, setShowUserDeposit] = useState(false);
  const [prevState, setPrevState] = useState<AppState | null>(null);
  const [instAdminId, setInstAdminId] = useState<string | null>(null);
  const seenNotificationIdsRef = useRef<Set<string>>(new Set());
  const notificationsBootstrappedRef = useRef(false);
  const authHandledRef = useRef(false);

  // Simpan ID setoran yang popup "Setoran Berhasil" sudah pernah ditampilkan.
  // Disimpan di localStorage supaya popup hanya muncul 1x per setoran,
  // tidak muncul lagi saat user menyelesaikan misi lain atau membuka ulang app.
  const shownDepositPopupRef = useRef<Set<string>>(
    (() => {
      try {
        const stored = JSON.parse(localStorage.getItem('neurocycle_shown_deposit_popups') || '[]');
        return new Set<string>(Array.isArray(stored) ? stored : []);
      } catch {
        return new Set<string>();
      }
    })()
  );

  const showDepositPopupOnce = (payload: DepositSuccessData): boolean => {
    const id = payload.id;
    if (!id || shownDepositPopupRef.current.has(id)) return false;
    shownDepositPopupRef.current.add(id);
    try {
      localStorage.setItem(
        'neurocycle_shown_deposit_popups',
        JSON.stringify(Array.from(shownDepositPopupRef.current).slice(-50))
      );
    } catch {
      /* localStorage tidak tersedia — abaikan */
    }
    setDepositSuccessData(payload);
    return true;
  };

  // View Mode: Desktop vs Mobile
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem('neurocycle_view_mode');
      if (saved === 'desktop' || saved === 'mobile') return saved;
      return window.innerWidth >= 1024 ? 'desktop' : 'mobile';
    } catch {
      return 'desktop';
    }
  });

  const handleToggleViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('neurocycle_view_mode', mode);
    } catch (e) { }
  };

  const isDesktop = viewMode === 'desktop';

  // Leaderboard & Achievement Modals
  const [showAchievementModal, setShowAchievementModal] = useState(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const handleMarkAsRead = async (notificationId: string) => {
    const updatedNotifications = (userData.notifications || []).map(n =>
      n.id === notificationId ? { ...n, isRead: true } : n
    );
    saveUserData({ ...userData, notifications: updatedNotifications });
  };

  const handleDeleteNotification = (notificationId: string) => {
    const updatedNotifications = (userData.notifications || []).filter(n => n.id !== notificationId);
    saveUserData({ ...userData, notifications: updatedNotifications });
  };

  const handleClearAllNotifications = async () => {
    const ok = await feedback.confirm({
      title: 'Hapus Semua Notifikasi',
      message: 'Apakah Anda yakin ingin menghapus semua riwayat notifikasi?',
      confirmLabel: 'Hapus Semua',
      tone: 'danger',
    });
    if (ok) {
      saveUserData({ ...userData, notifications: [] });
      feedback.toast.info('Semua riwayat notifikasi dihapus.');
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const isDepositApprovalNotification = (notification: NotificationItem) => {
    const text = `${notification.title} ${notification.message}`.toLowerCase();
    return (
      notification.type === 'success' &&
      text.includes('setoran') &&
      (text.includes('diterima') || text.includes('disetujui') || text.includes('diverifikasi'))
    );
  };

  const notificationMatchesApprovedDeposit = (notification: NotificationItem) => {
    if (notification.depositId) {
      return (userData.depositHistory || []).some(
        deposit => deposit.id === notification.depositId && deposit.status === 'Approved'
      );
    }

    return (userData.depositHistory || []).some(deposit => deposit.status === 'Approved');
  };

  useEffect(() => {
    const notifications = userData.notifications || [];

    if (!notificationsBootstrappedRef.current) {
      seenNotificationIdsRef.current = new Set(notifications.map((n) => n.id));
      const initLatest = (userData as any).latestApprovedDeposit;
      if (initLatest?.id) {
        seenNotificationIdsRef.current.add(initLatest.id);
      }
      notificationsBootstrappedRef.current = true;
      return;
    }

    // 1. Cek dari latestApprovedDeposit di userData (real-time saat partner kirim/setujui)
    const latestDep = (userData as any).latestApprovedDeposit;
    if (latestDep && latestDep.id && !seenNotificationIdsRef.current.has(latestDep.id)) {
      const isFresh = !latestDep.timestamp || (Date.now() - Number(latestDep.timestamp) < 15 * 60 * 1000);
      if (isFresh) {
        seenNotificationIdsRef.current.add(latestDep.id);
        // Hanya tampilkan popup sekali per setoran. Kalau sudah pernah tampil, jangan ulangi.
        if (!shownDepositPopupRef.current.has(latestDep.id)) {
          setShowUserQR(false);
          setState((prev) => (prev === 'waste_bank_verify' ? 'main' : prev));
          showDepositPopupOnce({
            id: latestDep.id,
            partnerName: latestDep.partnerName || latestDep.location || 'Bank Sampah',
            totalPoints: Number(latestDep.totalPoints || 0),
            totalWeight: Number(latestDep.totalWeight || 0),
            items: latestDep.items || [],
            date: latestDep.date || new Date().toLocaleString('id-ID'),
          });
        }
        return;
      } else {
        seenNotificationIdsRef.current.add(latestDep.id);
      }
    }

    // 2. Fallback: Cek dari notifikasi baru yang masuk
    const newApproval = notifications.find((n) => {
      return (
        !seenNotificationIdsRef.current.has(n.id) &&
        isDepositApprovalNotification(n)
      );
    });

    seenNotificationIdsRef.current = new Set(notifications.map((n) => n.id));

    if (newApproval) {
      const depositId = newApproval.depositId || newApproval.id;
      // Popup setoran berhasil hanya untuk setoran yang belum pernah ditampilkan.
      if (!shownDepositPopupRef.current.has(depositId)) {
        setShowUserQR(false);
        setState((prev) => (prev === 'waste_bank_verify' ? 'main' : prev));
        showDepositPopupOnce({
          id: depositId,
          partnerName: (newApproval as any).partnerName || 'Bank Sampah',
          totalPoints: Number(newApproval.totalPoints || 0),
          totalWeight: Number(newApproval.totalWeight || 0),
          items: newApproval.depositItems || (newApproval as any).items || [],
          date: newApproval.date || new Date().toLocaleString('id-ID'),
        });
      }
      handleMarkAsRead(newApproval.id);
    }
  }, [userData.notifications, (userData as any).latestApprovedDeposit]);

  const sendNotificationToInstitutionAdmins = async (institutionId: string, title: string, message: string, type: 'success' | 'warning' | 'info' = 'info') => {
    try {
      const adminsQuery = query(collection(db, 'users'), where('institutionId', '==', institutionId), where('role', '==', 'institution_admin'));
      const adminsSnap = await getDocs(adminsQuery);

      const promises = adminsSnap.docs.map(adminDoc => {
        const adminData = adminDoc.data() as UserData;
        const newNotification: NotificationItem = {
          id: Math.random().toString(36).substr(2, 9),
          title,
          message,
          date: new Date().toLocaleString('id-ID'),
          type,
          isRead: false
        };
        const updatedNotifications = [newNotification, ...(adminData.notifications || [])];
        return updateDoc(doc(db, 'users', adminDoc.id), { notifications: updatedNotifications });
      });

      await Promise.all(promises);
    } catch (e) {
      console.error('Gagal mengirim notifikasi ke institution admin:', e);
    }
  };

  // --- Waste Bank State & Handlers ---
  const [selectedWaste, setSelectedWaste] = useState<Record<string, number>>({});

  const handleWasteToggle = (id: string) => {
    setSelectedWaste(prev => {
      const newSelected = { ...prev };
      if (newSelected[id] !== undefined) {
        delete newSelected[id];
      } else {
        newSelected[id] = 1.0; // Default 1kg
      }
      return newSelected;
    });
  };

  const handleUpdateWeight = (id: string, weight: number) => {
    setSelectedWaste(prev => ({
      ...prev,
      [id]: weight
    }));
  };

  const handleVerificationSuccess = async (image: string, location: string) => {
    const depositItems = WASTE_CATEGORIES.filter(cat => selectedWaste[cat.id]).map(cat => ({
      category: cat.name,
      weight: selectedWaste[cat.id],
      points: selectedWaste[cat.id] * cat.pointsPerKg
    }));

    const basePoints = depositItems.reduce((acc, item) => acc + item.points, 0);
    const bonus = 150; // Bonus for TPA delivery
    const total = basePoints + bonus;

    const newDeposit: DepositHistoryItem = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toLocaleString('id-ID'),
      items: depositItems,
      totalPoints: total,
      totalWeight: (Object.values(selectedWaste) as number[]).reduce((a, b) => a + b, 0),
      status: 'Pending',
      image,
      location,
      userEmail: userData.email || user?.email || '',
      userUid: user?.uid || userData.uid || ''
    };

    await saveUserData({
      ...userData,
      depositHistory: [newDeposit, ...(userData.depositHistory || [])]
    });

    setSelectedWaste({});
    feedback.toast.success("Pengajuan setoran berhasil dikirim! Mohon tunggu verifikasi dari Admin untuk mendapatkan NeuroPoints.");
    setState('main');
  };

  const initUserData = async (currentUser: any) => {
    if (authHandledRef.current) return;
    authHandledRef.current = true;

    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const snapOnce = await getDoc(userRef);

      if (snapOnce.exists()) {
        const data = snapOnce.data() as UserData;
        if (data.isBanned) {
          feedback.toast.error("Akun Anda telah ditangguhkan oleh Admin karena pelanggaran kebijakan.");
          await signOut(auth);
          authHandledRef.current = false;
          setState('login');
          setIsInitializing(false);
          return;
        }

        let updatedData = { ...data };
        let hasChanges = false;
        if (!data.qrToken) {
          updatedData.qrToken = Math.random().toString(36).substr(2, 9);
          hasChanges = true;
        }
        if (hasChanges) {
          await setDoc(userRef, updatedData, { merge: true });
        }

        setUserData({
          ...updatedData,
          email: currentUser.email || updatedData.email || '',
          uid: currentUser.uid,
          displayName: currentUser.displayName || updatedData.displayName || currentUser.email?.split('@')[0] || 'User',
          notifications: updatedData.notifications || []
        });

        const todayStr = new Date().toDateString();
        const lastLoginStr = updatedData.lastLogin || '';
        const yesterdayStr = new Date(Date.now() - 86400000).toDateString();
        if (lastLoginStr !== todayStr) {
          const newStreak = lastLoginStr === yesterdayStr ? (updatedData.streak || 1) + 1 : 1;
          const userRefStreak = doc(db, 'users', currentUser.uid);
          setDoc(userRefStreak, { streak: newStreak, lastLogin: todayStr }, { merge: true });
        }

        setState('welcome');
        setIsInitializing(false);
      } else {
        const initialData: UserData = {
          ...userData,
          uid: currentUser.uid,
          email: currentUser.email || '',
          displayName: currentUser.displayName || currentUser.email?.split('@')[0] || 'User',
          role: 'user',
          level: 'Pemula',
          qrToken: Math.random().toString(36).substr(2, 9),
          isBanned: false,
          notifications: []
        };
        await setDoc(userRef, initialData);
        setUserData(initialData);
        setState('welcome');
        setIsInitializing(false);
      }
    } catch (err) {
      console.error("initUserData error:", err);
      authHandledRef.current = false;
      setIsInitializing(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      authHandledRef.current = false;
      const res = await signInWithPopup(auth, googleProvider);
      if (res?.user) {
        setUser(res.user);
        await initUserData(res.user);
      }
    } catch (error: any) {
      console.error("Login failed:", error?.code, error?.message);
      feedback.toast.error("Gagal login dengan Google. Error: " + (error?.code || error?.message || 'Unknown'));
    }
  };

  const handleStaffLogin = async (identifier: string, pass: string): Promise<boolean> => {
    const idTrim = identifier.trim();
    const passTrim = pass;
    if (!idTrim || !passTrim) {
      feedback.toast.warning('Silakan masukkan Email / Username dan Password!');
      return false;
    }

    // 1. Cek Admin atau Super Admin -> Keduanya otomatis diarahkan ke Dashboard Admin!
    const adminUser = import.meta.env.VITE_ADMIN_USER || 'adminNeuroCycle';
    const adminPass = import.meta.env.VITE_ADMIN_PASS || 'DaurUlangSampahmu';
    const superAdminEmail = import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'superadmin@neurocycle.id';
    const superAdminPass = import.meta.env.VITE_SUPER_ADMIN_PASS || 'SuperAdmin123!';

    if (
      (idTrim === adminUser && passTrim === adminPass) ||
      (idTrim.toLowerCase() === superAdminEmail.toLowerCase() && passTrim === superAdminPass)
    ) {
      setState('admin_dashboard');
      return true;
    }

    // 2. Cek Partner (Bank Sampah)
    try {
      const qPartner = query(collection(db, 'partners'), where('email', '==', idTrim));
      const snapPartner = await getDocs(qPartner);
      if (!snapPartner.empty) {
        const partnerDoc = snapPartner.docs[0];
        const partnerData = partnerDoc.data();
        if (!partnerData.password) {
          feedback.toast.warning('Akun partner ini belum memiliki password. Silakan gunakan opsi "Atur Password".');
          return false;
        }
        if (partnerData.password !== passTrim) {
          feedback.toast.error('Password partner salah!');
          return false;
        }
        if (partnerData.status !== 'approved') {
          feedback.toast.warning('Akun partner belum disetujui oleh admin institusi/admin pusat.');
          return false;
        }
        setPartnerData({ id: partnerDoc.id, ...partnerData });
        setState('partner_dashboard');
        return true;
      }
    } catch (err) {
      console.warn('Check partner login error:', err);
    }

    // 3. Cek UMKM — login pakai username atau email internal lewat Firebase Auth.
    //    Dilakukan langsung tanpa baca Firestore dulu agar tetap jalan saat belum login.
    const looksLikeUmkm = !idTrim.includes('@') || idTrim.toLowerCase().endsWith('@umkm.neurocycle.app');
    if (looksLikeUmkm) {
      const internalEmail = idTrim.includes('@')
        ? idTrim.toLowerCase()
        : `${idTrim.toLowerCase()}@umkm.neurocycle.app`;
      try {
        const cred = await signInWithEmailAndPassword(auth, internalEmail, passTrim);
        const qUmkm = query(collection(db, 'umkm_partners'), where('ownerUid', '==', cred.user.uid));
        const snapUmkm = await getDocs(qUmkm);
        const umkmData = snapUmkm.docs[0]?.data() as any;
        if (!umkmData || umkmData.status !== 'approved') {
          await signOut(auth);
          feedback.toast.warning('Akun UMKM Anda belum disetujui oleh Admin.');
          return false;
        }
        setState('umkm_dashboard');
        return true;
      } catch (authErr: any) {
        // Bukan akun UMKM atau password salah — lanjut ke pengecekan berikutnya.
        const code = authErr?.code || '';
        if (code && !/user-not-found|invalid-credential|invalid-login-credentials|wrong-password/.test(code)) {
          console.warn('UMKM auth login error:', authErr);
        }
      }
    }

    // 4. Cek Institution Admin
    try {
      const usersRef = collection(db, 'users');
      const qInst = query(usersRef, where('email', '==', idTrim));
      const snapInst = await getDocs(qInst);
      if (!snapInst.empty) {
        const userDoc = snapInst.docs.find((d) => d.data().role === 'institution_admin');
        if (userDoc) {
          const uData = userDoc.data() as any;
          if (uData.password !== passTrim) {
            feedback.toast.error('Password institution admin salah!');
            return false;
          }
          const instId = uData.institutionId;
          if (instId) {
            const instRef = doc(db, 'institutions', instId);
            const instSnap = await getDoc(instRef);
            if (instSnap.exists()) {
              const instData = instSnap.data() as any;
              if (instData.approvalStatus === 'pending') {
                feedback.toast.warning('Institusi Anda belum disetujui oleh Admin. Silakan tunggu proses verifikasi.');
                return false;
              }
              if (instData.approvalStatus === 'rejected') {
                feedback.toast.error('Institusi Anda telah ditolak oleh Admin.');
                return false;
              }
            }
          }
          setInstAdminId(userDoc.id);
          setUserData(uData);
          setState('institution_admin_dashboard');
          return true;
        }
      }
    } catch (err) {
      console.warn('Check institution admin login error:', err);
    }

    feedback.toast.error('Email/Username atau password tidak cocok, atau akun belum terdaftar sebagai pengelola!');
    return false;
  };

  const handleAdminLogin = async (u: string, p: string) => {
    const adminUser = import.meta.env.VITE_ADMIN_USER || 'adminNeuroCycle';
    const adminPass = import.meta.env.VITE_ADMIN_PASS || 'DaurUlangSampahmu';

    if (u !== adminUser || p !== adminPass) {
      feedback.toast.error('Username atau password salah!');
      return;
    }

    setState('admin_dashboard');
  };

  const handleSuperAdminLogin = async (email: string, password: string) => {
    const superAdminEmail = import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'superadmin@neurocycle.id';
    const superAdminPass = import.meta.env.VITE_SUPER_ADMIN_PASS || 'SuperAdmin123!';

    if (email !== superAdminEmail || password !== superAdminPass) {
      feedback.toast.error('Email atau password super admin salah!');
      return;
    }

    setState('super_admin_dashboard');
  };

  const handleInstAdminLogin = async (email: string, password: string) => {
    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', email));
      const snap = await getDocs(q);

      if (snap.empty) {
        feedback.toast.error('Akun institution admin tidak ditemukan.');
        return;
      }

      const userDoc = snap.docs.find((d) => d.data().role === 'institution_admin');
      if (!userDoc) {
        feedback.toast.error('Akun ini bukan institution admin.');
        return;
      }

      const userData = userDoc.data() as any;

      if (userData.password !== password) {
        feedback.toast.error('Password salah!');
        return;
      }

      const instId = userData.institutionId;
      if (instId) {
        const instRef = doc(db, 'institutions', instId);
        const instSnap = await getDoc(instRef);
        if (instSnap.exists()) {
          const instData = instSnap.data() as any;
          if (instData.approvalStatus === 'pending') {
            feedback.toast.warning('Institusi Anda belum disetujui oleh Super Admin. Silakan tunggu proses verifikasi.');
            return;
          }
          if (instData.approvalStatus === 'rejected') {
            feedback.toast.error('Institusi Anda telah ditolak oleh Super Admin. Silakan hubungi Super Admin untuk informasi lebih lanjut.');
            return;
          }
        }
      }

      setInstAdminId(userDoc.id);
      setUserData(userData);
      setState('institution_admin_dashboard');
    } catch (e) {
      console.error('Login institution admin failed:', e);
      feedback.toast.error('Gagal login sebagai institution admin.');
    }
  };

  const handleInstAdminRegister = async (email: string, password: string, name: string, type: string, address: string, phone: string): Promise<boolean> => {
    try {
      if (!email || !password || !name || !address) {
        feedback.toast.warning('Semua field wajib harus diisi!');
        return false;
      }

      const adminUid = auth.currentUser?.uid || '';

      const usersRef = collection(db, 'users');
      const existingQuery = query(usersRef, where('email', '==', email));
      const existingSnap = await getDocs(existingQuery);

      if (!existingSnap.empty) {
        const existingData = existingSnap.docs[0].data() as any;
        if (existingData.role === 'institution_admin') {
          feedback.toast.error('Email ini sudah terdaftar sebagai institution admin!');
          return false;
        }
        await deleteDoc(existingSnap.docs[0].ref);
      }

      const newInstRef = doc(collection(db, 'institutions'));
      await setDoc(newInstRef, {
        name: name.trim(),
        type,
        email,
        phone,
        address,
        code: '',
        status: 'pending',
        approvalStatus: 'pending',
        createdAt: new Date().toISOString(),
        createdBy: adminUid,
        adminUid: ''
      });

      const newUserRef = doc(collection(db, 'users'));
      await setDoc(newUserRef, {
        email,
        password,
        role: 'institution_admin',
        institutionId: newInstRef.id,
        institutionName: name.trim(),
        displayName: email.split('@')[0],
        points: 0,
        scans: 0,
        level: 'Pemula',
        streak: 0,
        lastLogin: new Date().toDateString(),
        mascotName: 'Eco',
        qrToken: Math.random().toString(36).substr(2, 9),
        isBanned: false,
        notifications: [],
        scanHistory: [],
        claimHistory: [],
        depositHistory: [],
        history: []
      });

      await updateDoc(newInstRef, { adminUid: newUserRef.id });

      const superAdminUsers = (await getDocs(query(usersRef, where('role', '==', 'super_admin')))).docs;
      const notifPromises = superAdminUsers.map(async (adminDoc) => {
        const adminData = adminDoc.data() as UserData;
        const notifs = [...(adminData.notifications || [])];
        notifs.unshift({
          id: Math.random().toString(36).substr(2, 9),
          title: 'Institusi Baru Mendaftar',
          message: `Institusi "${name.trim()}" (${type}) mendaftar sebagai Institution Admin. Email: ${email}. Harap verifikasi di dashboard Super Admin.`,
          date: new Date().toLocaleString('id-ID'),
          type: 'info',
          isRead: false
        });
        await updateDoc(doc(db, 'users', adminDoc.id), { notifications: notifs });
      });
      await Promise.all(notifPromises);

      feedback.toast.success('Pendaftaran institusi berhasil! Data Anda akan diverifikasi oleh Super Admin. Setelah disetujui, Anda bisa login.');
      return true;
    } catch (e) {
      console.error('Register institution admin failed:', e);
      feedback.toast.error('Gagal mendaftar sebagai institution admin.');
      return false;
    }
  };

  const handlePartnerLogin = async (email: string, password: string) => {
    try {
      const q = query(collection(db, 'partners'), where('email', '==', email));
      const snap = await getDocs(q);

      if (snap.empty) {
        feedback.toast.error('Akun partner tidak ditemukan.');
        return;
      }

      const partnerDoc = snap.docs[0];
      const partnerData = partnerDoc.data();

      if (!partnerData.password) {
        feedback.toast.warning('Akun partner ini belum memiliki password. Akun ini dibuat sebelum sistem password diaktifkan. Silakan klik "Atur Password" di bawah form login untuk membuat password baru.');
        return;
      }

      if (partnerData.password !== password) {
        feedback.toast.error('Password salah!');
        return;
      }

      if (partnerData.status !== 'approved') {
        feedback.toast.warning('Akun partner belum disetujui oleh admin institusi.');
        return;
      }

      setPartnerData({ id: partnerDoc.id, ...partnerData });
      setState('partner_dashboard');
    } catch (e) {
      console.error('Partner login failed:', e);
      feedback.toast.error('Gagal login sebagai partner.');
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Sign out error", e);
    }
    setUser(null);
    authHandledRef.current = false;
    setInstAdminId(null);
    setState('login');
  };


  useEffect(() => {
    syncMissionStatuses();
  }, []);

  useEffect(() => {
    let unsubscribeSnapshot: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        if (unsubscribeSnapshot) {
          unsubscribeSnapshot();
          unsubscribeSnapshot = null;
        }

        // Deteksi UMKM: jika email mengandung domain internal UMKM
        if (currentUser.email && currentUser.email.endsWith('@umkm.neurocycle.app')) {
          if (stateRef.current === 'login' || !authHandledRef.current) {
            authHandledRef.current = true;
            setState('umkm_dashboard');
            setIsInitializing(false);
          }
          return;
        }

        if (stateRef.current === 'login' || !authHandledRef.current) {
          await initUserData(currentUser);
        }

        const userRef = doc(db, 'users', currentUser.uid);
        unsubscribeSnapshot = onSnapshot(userRef, (docSnap) => {
          if (!docSnap.exists()) return;

          const data = docSnap.data() as UserData;
          let updatedData = { ...data };
          let hasChanges = false;

          if (!data.qrToken) {
            updatedData.qrToken = Math.random().toString(36).substr(2, 9);
            hasChanges = true;
          }

          if (hasChanges) {
            setDoc(userRef, updatedData, { merge: true });
          }

          setUserData({
            ...updatedData,
            email: currentUser.email || updatedData.email || '',
            uid: currentUser.uid,
            displayName: currentUser.displayName || updatedData.displayName || currentUser.email?.split('@')[0] || 'User',
            notifications: updatedData.notifications || []
          });

          const todayStr = new Date().toDateString();
          const lastLoginStr = updatedData.lastLogin || '';
          const yesterdayStr = new Date(Date.now() - 86400000).toDateString();
          if (lastLoginStr !== todayStr) {
            const newStreak = lastLoginStr === yesterdayStr ? (updatedData.streak || 1) + 1 : 1;
            const userRefStreak = doc(db, 'users', currentUser.uid);
            setDoc(userRefStreak, { streak: newStreak, lastLogin: todayStr }, { merge: true });
          }
        }, (error) => {
          console.error("Firestore snapshot error:", error);
        });
      } else {
        if (unsubscribeSnapshot) unsubscribeSnapshot();
        unsubscribeSnapshot = null;
        authHandledRef.current = false;
        setUser(null);
        setState('login');
        setIsInitializing(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSnapshot) unsubscribeSnapshot();
    };
  }, []);

  const saveUserData = async (newData: UserData) => {
    const authUser = auth.currentUser || user;
    const persistedData: UserData = {
      ...newData,
      uid: authUser?.uid || newData.uid,
      email: authUser?.email || newData.email || '',
      displayName: authUser?.displayName || newData.displayName || authUser?.email?.split('@')[0] || 'User',
      notifications: newData.notifications || [],
      scanHistory: newData.scanHistory || [],
      depositHistory: newData.depositHistory || [],
      claimHistory: newData.claimHistory || [],
      history: newData.history || []
    };

    setUserData(persistedData);
    if (authUser?.uid) {
      try {
        const userRef = doc(db, 'users', authUser.uid);
        await setDoc(userRef, persistedData, { merge: true });
      } catch (error: any) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error("Error saving data to Firestore:", error);
        await logError({
          severity: 'ERROR',
          type: 'firebase_user_data_save_failed',
          message: `Failed to save user data: ${errorMsg}`,
          context: 'user_data_sync',
          userId: authUser.uid,
          userEmail: authUser.email || undefined,
          functionName: 'saveUserData',
          stack: error instanceof Error ? error.stack : undefined,
          metadata: { dataSize: JSON.stringify(persistedData).length }
        });
      }
    }
    return persistedData;
  };

  const compressImage = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 640;
        const MAX_HEIGHT = 640;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = Math.round(width);
        canvas.height = Math.round(height);
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.80));
      };
    });
  };

  const createThumbnail = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const SIZE = 160;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > SIZE) {
            height = Math.round((height * SIZE) / width);
            width = SIZE;
          }
        } else {
          if (height > SIZE) {
            width = Math.round((width * SIZE) / height);
            height = SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.70));
      };
      img.onerror = () => resolve(base64Str);
    });
  };

  const handleImageInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setState('scanning');

    try {
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const originalBase64 = await base64Promise;
      setProgressMsg('Mengoptimalkan gambar...');
      const compressedBase64 = await compressImage(originalBase64);
      setScannedImage(compressedBase64);
      const thumbnailBase64 = await createThumbnail(compressedBase64);

      const pureBase64 = compressedBase64.split(',')[1];

      setProgressMsg('Menganalisis jenis sampah dengan AI...');
      let analysis: WasteAnalysis;
      try {
        analysis = await analyzeWaste(pureBase64, user?.uid || userData.uid);
      } catch (e: any) {
        if (e?.message?.includes('BUKAN_SAMPAH')) throw e;
        analysis = {
          name: 'Sampah Campuran',
          category: 'Anorganik',
          composition: [{ material: 'mixed', percentage: 100, description: 'Tidak dapat mengidentifikasi jenis sampah secara pasti.' }],
          disposalGuide: 'Pisahkan sampah berdasarkan jenis: organik, anorganik, plastik, kertas, logam, atau kaca.',
          recyclable: true,
          accuracy: 0.3,
          tips: 'Pastikan gambar sampah terlihat jelas dan pencahayaan cukup.',
          environmentalImpact: 'Mengurangi limbah di TPA.',
          creativeIdeas: ['Daur ulang', 'Kompos'],
          impactStats: { co2Saved: 0.1, waterSaved: 1, energySaved: 0.05 },
        };
      }
      setResult(analysis);

      // Handle non-waste items - don't award points
      if (analysis.isNotWaste || analysis.category === 'Bukan Sampah') {
        feedback.toast.warning(`Item ini bukan sampah: ${analysis.name}. Tidak mendapatkan poin.`);
        setState('main');
        return;
      }

      // Award points & update history
      const newPoints = userData.points + 25;
      const newScans = userData.scans + 1;

      const todayDate = new Date();
      const todayFormatted = todayDate.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' });
      const fullDate = todayDate.toLocaleString('id-ID');

      // Add to Scan History
      const newScanItem: ScanHistoryItem = {
        id: Math.random().toString(36).substr(2, 9),
        name: analysis.name,
        category: analysis.category,
        date: fullDate,
        timestamp: todayDate.getTime(),
        impact: {
          co2: analysis.impactStats.co2Saved,
          water: analysis.impactStats.waterSaved,
          energy: analysis.impactStats.energySaved,
        },
        image: thumbnailBase64 || compressedBase64,
        photoUrl: thumbnailBase64 || compressedBase64
      };

      const existingRecordIdx = userData.history.findIndex(h => h.date === todayFormatted);

      let newHistory = [...userData.history];
      const newImpact = analysis.impactStats;

      if (existingRecordIdx >= 0) {
        newHistory[existingRecordIdx] = {
          ...newHistory[existingRecordIdx],
          co2: newHistory[existingRecordIdx].co2 + newImpact.co2Saved,
          water: newHistory[existingRecordIdx].water + newImpact.waterSaved,
          energy: newHistory[existingRecordIdx].energy + newImpact.energySaved,
        };
      } else {
        newHistory.push({
          date: todayFormatted,
          co2: newImpact.co2Saved,
          water: newImpact.waterSaved,
          energy: newImpact.energySaved,
        });
      }

      if (newHistory.length > 7) newHistory = newHistory.slice(-7);

      let newLevel = userData.level;
      const totalDeposits = userData.depositHistory?.length || 0;
      const totalKg = userData.depositHistory?.reduce((a, d) => a + (d.totalWeight || 0), 0) || 0;
      const score = newScans + (totalDeposits * 3) + Math.floor(totalKg * 0.5);
      if (score >= 1000) newLevel = 'NeuroHero';
      else if (score >= 750) newLevel = 'Eco Legend';
      else if (score >= 500) newLevel = 'Green Master';
      else if (score >= 350) newLevel = 'Eco Warrior';
      else if (score >= 200) newLevel = 'Pahlawan Bumi';
      else if (score >= 100) newLevel = 'Penjaga Alam';
      else if (score >= 50) newLevel = 'Pemilah Aktif';
      else if (score >= 25) newLevel = 'Pecinta Hijau';
      else if (score >= 10) newLevel = 'Penjelajah';
      else newLevel = 'Pemula';

      // Hitung streak harian otomatis
      const today = new Date().toDateString();
      const lastLogin = userData.lastLogin;
      const yesterday = new Date(Date.now() - 86400000).toDateString();
      let newStreak = userData.streak || 1;
      if (lastLogin !== today) {
        newStreak = lastLogin === yesterday ? newStreak + 1 : 1;
      }

      await saveUserData({
        ...userData,
        points: newPoints,
        scans: newScans,
        level: newLevel,
        streak: newStreak,
        lastLogin: today,
        history: newHistory,
        scanHistory: [newScanItem, ...(userData.scanHistory || [])].slice(0, 30)
      });

      setState('result');
    } catch (err: any) {
      console.error("Detail Error Pemindaian:", err);
      const errorMsg = err.message || 'Gagal memproses gambar.';

      if (errorMsg.includes('BUKAN_SAMPAH')) {
        const cleanMsg = errorMsg.replace('BUKAN_SAMPAH:', '').trim();
        feedback.toast.warning(cleanMsg);
        setState('main');
        return;
      }

      // Log error with context
      let errorType = 'scan_analysis_failed';
      if (errorMsg.toLowerCase().includes('timeout')) {
        errorType = 'scan_timeout';
      } else if (errorMsg.toLowerCase().includes('api')) {
        errorType = 'scan_api_error';
      } else if (errorMsg.toLowerCase().includes('image')) {
        errorType = 'scan_invalid_image';
      }

      await logError({
        severity: 'ERROR',
        type: errorType,
        message: errorMsg,
        context: 'waste_scan',
        userId: user?.uid || userData.uid,
        userEmail: user?.email || userData.email || '',
        functionName: 'handleImageInput',
        stack: err instanceof Error ? err.stack : undefined,
        metadata: { fileName: (e.target.files?.[0])?.name }
      });

      const userFriendlyError = errorMsg.toLowerCase().includes('image input')
        ? 'Model gambar sedang tidak dapat digunakan. Coba ambil foto ulang atau pilih gambar lain.'
        : errorMsg;
      feedback.toast.error(`Gagal memindai gambar: ${userFriendlyError}`);
      setState('main');
    } finally {
      setLoading(false);
      // Reset input values so the same image can be picked again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const deleteHistory = (id: string) => {
    const newHistory = (userData.scanHistory || []).filter(item => item.id !== id);
    saveUserData({ ...userData, scanHistory: newHistory });
  };

  const clearAllScanHistory = async () => {
    const ok = await feedback.confirm({
      title: 'Hapus Riwayat Scan',
      message: 'Apakah Anda yakin ingin menghapus semua riwayat scan sampah? Tindakan ini tidak dapat dibatalkan.',
      confirmLabel: 'Hapus Semua',
      tone: 'danger',
    });
    if (!ok) return;
    saveUserData({ ...userData, scanHistory: [] });
    feedback.toast.info('Semua riwayat scan telah dihapus.');
  };

  const resetScanner = () => {
    setResult(null);
    setScannedImage(null);
    const backTo = prevState || 'main';
    setPrevState(null);
    setState(backTo);
  };

  const handleClaimReward = async (offer: any) => {
    if (userData.points < offer.points) return;

    const isUmkm = isUmkmVoucher(offer);
    const voucherCode = isUmkm ? generateVoucherCode(offer.umkmName) : undefined;
    const voucherExpiryDays = Number(offer.voucherExpiryDays) || 7;
    const voucherExpiresAt = new Date(
      Date.now() + voucherExpiryDays * 24 * 60 * 60 * 1000
    ).toISOString();
    const newPoints = userData.points - offer.points;
    const today = new Date().toLocaleString('id-ID');
    const claimId = Math.random().toString(36).substr(2, 9);
    const claimUserUid = user?.uid || userData.uid || '';
    const claimUserEmail = userData.email || user?.email || '';

    const newClaim: ClaimHistoryItem = {
      id: claimId,
      title: offer.title,
      points: offer.points,
      date: today,
      status: isUmkm ? 'Success' : 'Pending',
      userEmail: claimUserEmail,
      userUid: claimUserUid,
      ...(isUmkm
        ? {
            isUmkmVoucher: true,
            voucherCode,
            rewardId: offer.id,
            issuedAt: new Date().toISOString(),
            expiredAt: voucherExpiresAt,
            umkmName: offer.umkmName,
            umkmPhone: offer.umkmPhone,
            umkmInstagram: offer.umkmInstagram,
            umkmAddress: offer.umkmAddress,
            umkmCategory: offer.umkmCategory,
            umkmCategoryLabel: offer.umkmCategoryLabel,
            imageUrl: offer.imageUrl,
            notes: offer.notes,
          }
        : {}),
    };

    const updatedData = {
      ...userData,
      points: newPoints,
      claimHistory: [newClaim, ...(userData.claimHistory || [])]
    };

    try {
      await saveUserData(updatedData);
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'claim_reward_failed',
        message: e?.message || 'Gagal mengajukan klaim hadiah',
        context: 'claim_reward',
        userId: claimUserUid,
        userEmail: claimUserEmail,
        functionName: 'handleClaimReward',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { rewardTitle: offer.title, points: offer.points }
      });
      feedback.toast.error('Gagal mengajukan klaim: ' + e.message);
      return;
    }

    // === Khusus Voucher UMKM: terbitkan E-Voucher otomatis ===
    if (isUmkm) {
      try {
        const issuedAt = new Date();
        const expiredAt = new Date(voucherExpiresAt);
        await addDoc(collection(db, 'issued_vouchers'), {
          code: voucherCode,
          claimId,
          rewardId: offer.id || '',
          title: offer.title,
          points: offer.points,
          userUid: claimUserUid,
          userEmail: claimUserEmail,
          userName: userData.displayName || '',
          umkmId: offer.umkmId || '',
          umkmName: offer.umkmName || '',
          umkmPhone: offer.umkmPhone || '',
          umkmInstagram: offer.umkmInstagram || '',
          umkmAddress: offer.umkmAddress || '',
          umkmCategory: offer.umkmCategory || '',
          umkmCategoryLabel: offer.umkmCategoryLabel || '',
          notes: offer.notes || '',
          imageUrl: offer.imageUrl || '',
          status: 'issued',
          issuedAt: issuedAt.toISOString(),
          expiredAt: expiredAt.toISOString(),
        });
      } catch (err: any) {
        await logError({
          severity: 'ERROR',
          type: 'issue_voucher_failed',
          message: err?.message || 'Gagal mencatat E-Voucher UMKM',
          context: 'issue_voucher',
          userId: claimUserUid,
          userEmail: claimUserEmail,
          functionName: 'handleClaimReward',
          stack: err instanceof Error ? err.stack : undefined,
          metadata: { voucherCode, rewardId: offer.id, title: offer.title }
        });
      }

      setIssuedEVoucher({
        code: voucherCode as string,
        title: offer.title,
        points: offer.points,
        date: today,
        userName: userData.displayName || '',
        status: 'issued',
        issuedAt: new Date().toISOString(),
        expiredAt: voucherExpiresAt,
        umkmName: offer.umkmName,
        umkmPhone: offer.umkmPhone,
        umkmInstagram: offer.umkmInstagram,
        umkmAddress: offer.umkmAddress,
        umkmCategory: offer.umkmCategory,
        umkmCategoryLabel: offer.umkmCategoryLabel,
        imageUrl: offer.imageUrl,
        notes: offer.notes,
      });
      feedback.toast.success(`E-Voucher ${voucherCode} berhasil diterbitkan!`);
      return;
    }

    const adminIG = 'neurocycle.id';
    const dmMessage = encodeURIComponent(
      `Halo Admin NeuroCycle! 👋\n\nSaya ingin menukarkan poin saya:\n\n🎁 Hadiah: ${offer.title}\n💰 Poin: ${offer.points} NP\n🆔 ID Klaim: ${newClaim.id}\n📧 Email: ${userData.email}\n\nMohon konfirmasi dan instruksi selanjutnya. Terima kasih!`
    );
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    const instagramUrl = isMobile
      ? `instagram://user?username=${adminIG}`
      : `https://ig.me/m/${adminIG}`;
    window.open(instagramUrl, '_blank');
    const plainMessage = `Halo Admin NeuroCycle! Saya ingin menukarkan poin saya. Hadiah: ${offer.title} | Poin: ${offer.points} NP | ID Klaim: ${newClaim.id} | Email: ${userData.email}. Mohon konfirmasi. Terima kasih!`;
    navigator.clipboard.writeText(plainMessage).then(() => {
      feedback.toast.success(`Klaim diajukan (ID: ${newClaim.id}) & pesan disalin ke clipboard. Silakan paste di DM Instagram @neurocycle.id.`);
    }).catch(() => {
      feedback.toast.success(`Klaim berhasil diajukan (ID: ${newClaim.id}). Silakan DM Instagram @neurocycle.id.`);
    });
  };

  const chartData = useMemo(() => userData.history, [userData.history]);

  if (isInitializing) {
    return (
      <EcoLoader
        fullScreen
        label="Menyiapkan NeuroCycle..."
        sublabel="AI Waste Bank & Circular Economy"
      />
    );
  }

  const isUserDesktopScreen = isDesktop &&
    state !== 'login' &&
    state !== 'welcome' &&
    state !== 'admin_dashboard' &&
    state !== 'super_admin_dashboard' &&
    state !== 'institution_admin_dashboard' &&
    state !== 'partner_dashboard';

  // Main UI Render
  return (
    <div
      className={`min-h-screen transition-all duration-300 bg-[#fafaf9] ${
        isDesktop
          ? 'w-full flex'
          : 'w-full max-w-md mx-auto pb-32 shadow-2xl relative border-x border-stone-200/60 overflow-x-hidden'
      }`}
    >
      {/* Global View Mode Switcher: hanya tampil sebagai floating pill di Mobile Mode atau halaman login/welcome */}
      {(!isDesktop || state === 'login' || state === 'welcome') && (
        <ViewModeSwitcher currentMode={viewMode} onToggle={handleToggleViewMode} />
      )}

      {/* Desktop Left Sidebar (Hanya tampil di Mode Desktop & Layar Pengguna) */}
      {isUserDesktopScreen && (
        <DesktopSidebar
          activeState={state}
          onNavigate={(nextState) => setState(nextState)}
          onScan={() => setState('scan_options')}
          onShowQR={() => setShowUserQR(true)}
          onShowNotifications={() => setShowNotifications(true)}
          onLogout={async () => {
            const ok = await feedback.confirm({
              title: 'Keluar Aplikasi',
              message: 'Apakah Anda yakin ingin keluar dari aplikasi?',
              confirmLabel: 'Keluar',
              tone: 'danger',
            });
            if (ok) {
              await handleLogout();
            }
          }}
          userData={userData}
          unreadCount={userData.notifications.filter(n => !n.isRead).length}
          viewMode={viewMode}
          onToggleViewMode={handleToggleViewMode}
        />
      )}

      {/* Main Content Area */}
      <div className={isUserDesktopScreen ? "flex-1 min-w-0 min-h-screen flex flex-col overflow-x-hidden" : "w-full min-w-0 overflow-x-hidden"}>
        <AnimatePresence mode="wait">
        {state === 'login' && (
          <LoginScreen
            onGoogleLogin={handleGoogleLogin}
            onStaffLogin={handleStaffLogin}
            onOpenPartnerRegister={() => setShowPartnerSelfSubmit(true)}
            onOpenInstRegister={() => setShowInstRegisterModal(true)}
            onOpenUmkmRegister={() => setShowUmkmRegister(true)}
          />
        )}
        {state === 'admin_dashboard' && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-50">
            <Suspense fallback={<LazyFallback />}>
              <AdminDashboard
              onLogout={async () => {
                const ok = await feedback.confirm({
                  title: 'Logout Admin',
                  message: 'Apakah Anda yakin ingin logout dari panel Admin?',
                  confirmLabel: 'Logout',
                  tone: 'danger',
                });
                if (ok) {
                  await handleLogout();
                }
              }}
            />
            </Suspense>
          </div>
        )}
        {state === 'super_admin_dashboard' && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-50">
            <Suspense fallback={<LazyFallback />}>
              <AdminDashboard
              onLogout={async () => {
                const ok = await feedback.confirm({
                  title: 'Logout Admin',
                  message: 'Apakah Anda yakin ingin logout dari Dashboard Admin?',
                  confirmLabel: 'Logout',
                  tone: 'danger',
                });
                if (ok) {
                  await handleLogout();
                }
              }}
            />
            </Suspense>
          </div>
        )}
        {state === 'institution_admin_dashboard' && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-50">
            <Suspense fallback={<LazyFallback />}>
              <InstitutionAdminDashboard
                adminUserId={instAdminId}
                onLogout={async () => {
                  const ok = await feedback.confirm({
                    title: 'Logout Institution Admin',
                    message: 'Apakah Anda yakin ingin logout dari panel Institution Admin?',
                    confirmLabel: 'Logout',
                    tone: 'danger',
                  });
                  if (ok) {
                    await handleLogout();
                  }
                }}
              />
            </Suspense>
          </div>
        )}
        {state === 'partner_dashboard' && partnerData && (
          <div className="fixed inset-0 z-[100] overflow-y-auto bg-stone-50">
            <Suspense fallback={<LazyFallback />}>
              <PartnerDashboard
                partnerId={partnerData.id}
                onClose={() => {
                  setPartnerData(null);
                  setState('login');
                }}
              />
            </Suspense>
          </div>
        )}
        {state === 'umkm_dashboard' && (
          <div className="fixed inset-0 z-[100] overflow-y-auto bg-stone-50">
            <Suspense fallback={<LazyFallback />}>
              <UmkmDashboard
                onLogout={() => {
                  signOut(auth).catch(() => {});
                  setState('login');
                }}
              />
            </Suspense>
          </div>
        )}
        {state === 'scan_options' && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-900/90 backdrop-blur-sm z-70 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}
              className="w-full max-w-sm bg-white rounded-4xl p-6 shadow-2xl"
            >
              <h2 className="text-2xl font-display font-bold text-stone-900 mb-3">Scan Sampah</h2>
              <p className="text-sm text-stone-500 mb-6">Pilih foto dari kamera atau galeri untuk menganalisis sampahmu.</p>
              <div className="grid gap-4">
                <button
                  type="button"
                  onClick={() => { setState('main'); setTimeout(() => fileInputRef.current?.click(), 100); }}
                  className="w-full py-4 rounded-3xl bg-emerald-600 text-white font-bold shadow-lg shadow-emerald-200/50 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-95"
                >
                  <Camera size={19} />
                  <span>Ambil Foto Kamera</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setState('main'); setTimeout(() => galleryInputRef.current?.click(), 100); }}
                  className="w-full py-4 rounded-3xl bg-stone-900 text-white font-bold shadow-lg shadow-stone-300/30 hover:bg-stone-800 transition-all flex items-center justify-center gap-2.5 cursor-pointer active:scale-95"
                >
                  <ImageIcon size={19} />
                  <span>Unggah dari Galeri</span>
                </button>
                <button
                  type="button"
                  onClick={() => setState('main')}
                  className="w-full py-3.5 rounded-3xl bg-stone-100 text-stone-700 font-semibold hover:bg-stone-200 transition-all cursor-pointer active:scale-95"
                >
                  Batal
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
        {state === 'welcome' && <WelcomeScreen onStart={() => setState('main')} />}
        {state === 'about' && <AboutScreen onBack={() => setState('main')} />}
        {state === 'redemption' && (
          <RedemptionCenter
            points={userData.points}
            onBack={() => setState('main')}
            onClaim={handleClaimReward}
            onOpenUmkmRegister={() => setShowUmkmRegister(true)}
          />
        )}

        {state === 'scanning' && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-white/90 backdrop-blur-sm z-60 flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="relative w-48 h-48 mb-8">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 border-4 border-emerald-500 border-t-transparent rounded-full"
              />
              <div className="absolute inset-4 rounded-full bg-emerald-100 flex items-center justify-center">
                <Loader2 size={48} className="text-emerald-600 animate-pulse" />
              </div>
            </div>
            <h2 className="text-2xl font-display font-bold text-emerald-800 mb-2">Sedang Memindai...</h2>
            <p className="text-stone-500">{progressMsg}</p>
          </motion.div>
        )}

        {state === 'main' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={isDesktop ? "max-w-7xl mx-auto px-6 py-8 pb-32 w-full" : "p-6"}
          >
            {/* Top Greeting & Header */}
            {isDesktop ? (
              <div className="bg-linear-to-r from-[#0d9488] via-[#0F8D7E] to-[#10b981] rounded-4xl p-8 mb-8 text-white relative overflow-hidden shadow-lg shadow-teal-900/10">
                <div className="absolute -top-12 right-0 w-80 h-80 bg-white/12 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-12 left-1/3 w-64 h-64 bg-[#f59e0b]/15 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider bg-white/15 text-white border border-white/25 px-3 py-1 rounded-full">
                        <Leaf size={12} />
                        <span>Level {userData.level || 'Pemilah'}</span>
                      </span>
                    </div>
                    <h2 className="text-3xl font-display font-black tracking-tight text-white">
                      Selamat Datang Kembali, {userData.displayName || 'Pemilah'}!
                    </h2>
                    <p className="text-xs text-white/90 max-w-xl mt-1 leading-relaxed">
                      Setiap sampah yang kamu pilah dan setorkan membawa dampak nyata bagi lingkungan dan menambah NeuroPoints.
                    </p>
                  </div>

                  {/* Dual Stat Cards: NeuroFlame & NeuroPoints */}
                  <div className="flex items-center gap-3 shrink-0 flex-wrap lg:flex-nowrap">
                    {/* NeuroFlame Streak Card */}
                    <div
                      onClick={() => setState('daily_missions')}
                      className="flex items-center gap-3.5 bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/25 hover:border-white/40 rounded-3xl p-4 sm:p-5 cursor-pointer transition-all hover:scale-[1.02] group shadow-md"
                      title="Klik untuk melihat Misi Harian & menjaga NeuroFlame tetap menyala!"
                    >
                      <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#f59e0b] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform overflow-hidden">
                        <Flame size={26} className="text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase tracking-widest text-amber-200">
                            NeuroFlame
                          </span>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
                        </div>
                        <h3 className="text-2xl sm:text-3xl font-display font-black text-white tracking-tight flex items-baseline gap-1">
                          {userData.streak || 1}
                          <span className="text-xs sm:text-sm text-amber-100 font-bold">Hari</span>
                        </h3>
                        <span className="text-[10px] text-amber-100 font-semibold group-hover:underline inline-flex items-center gap-1">
                          <span>{userData.mascotName || 'Api Menyala'}</span>
                          <Flame size={11} />
                        </span>
                      </div>
                    </div>

                    {/* NeuroPoints Showcase Card */}
                    <div
                      onClick={() => setState('redemption')}
                      className="flex items-center gap-3.5 bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/25 hover:border-white/40 rounded-3xl p-4 sm:p-5 cursor-pointer transition-all hover:scale-102 group shrink-0 shadow-lg"
                      title="Klik untuk menukar NeuroPoints"
                    >
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 flex items-center justify-center shadow-md group-hover:rotate-6 transition-transform">
                        <Coins size={28} className="text-amber-950" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                          Saldo NeuroPoints
                        </p>
                        <h3 className="text-2xl sm:text-3xl font-display font-black text-white tracking-tight">
                          {(userData.points || 0).toLocaleString('id-ID')}
                          <span className="text-xs sm:text-sm text-amber-300 ml-1 font-bold">NP</span>
                        </h3>
                        <span className="text-[10px] text-emerald-200 font-semibold group-hover:underline">
                          Tukar Hadiah Menarik →
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Mobile Header — compact & responsive */
              <div className="mb-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-white border border-stone-200/80 p-1.5 flex items-center justify-center shadow-xs shrink-0">
                      <img src="/logo_NeuroCycle.webp" alt="NeuroCycle" className="w-full h-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <h1 className="text-base font-display font-black leading-tight tracking-tight">
                        <span className="text-[#333333]">Neuro</span>
                        <span className="text-[#10b981]">Cycle</span>
                      </h1>
                      <p className="text-[11px] font-medium text-stone-500 truncate mt-0.5">{userData.email || user?.email || 'Pengguna NeuroCycle'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => setShowNotifications(true)}
                      aria-label="Buka notifikasi"
                      className="relative w-10 h-10 bg-white rounded-2xl border border-stone-100 shadow-sm active:scale-95 transition-transform cursor-pointer flex items-center justify-center"
                    >
                      <Bell size={17} className="text-stone-400" />
                      {userData.notifications.filter(n => !n.isRead).length > 0 && (
                        <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
                      )}
                    </button>
                    <button
                      onClick={() => setState('about')}
                      aria-label="Tentang aplikasi"
                      className="w-10 h-10 bg-white rounded-2xl border border-stone-100 shadow-sm active:scale-95 transition-transform flex items-center justify-center"
                    >
                      <Info size={16} className="text-emerald-600" />
                    </button>
                    <button
                      aria-label="Keluar dari aplikasi"
                      onClick={async () => {
                        const ok = await feedback.confirm({
                          title: 'Keluar Aplikasi',
                          message: 'Apakah Anda yakin ingin keluar dari aplikasi?',
                          confirmLabel: 'Keluar',
                          tone: 'danger',
                        });
                        if (ok) {
                          await handleLogout();
                        }
                      }}
                      className="w-10 h-10 bg-red-50 rounded-2xl border border-red-100 shadow-sm active:scale-95 transition-transform flex items-center justify-center text-red-600"
                    >
                      <LogOut size={16} />
                    </button>
                  </div>
                </div>

                {/* Ringkasan NeuroFlame & NeuroPoints (mobile) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => setState('daily_missions')}
                    className="flex items-center gap-2.5 bg-white rounded-2xl border border-amber-200/70 p-3 text-left shadow-xs active:scale-[0.98] transition-transform"
                    title="Buka Misi Harian"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <Flame size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black uppercase tracking-widest text-stone-400">NeuroFlame</p>
                      <p className="text-sm font-display font-black text-stone-800 leading-tight">
                        {userData.streak || 1} <span className="text-[10px] text-stone-500 font-bold">Hari</span>
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => setState('redemption')}
                    className="flex items-center gap-2.5 bg-white rounded-2xl border border-emerald-200/70 p-3 text-left shadow-xs active:scale-[0.98] transition-transform"
                    title="Tukar NeuroPoints"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Coins size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black uppercase tracking-widest text-stone-400">NeuroPoints</p>
                      <p className="text-sm font-display font-black text-stone-800 leading-tight truncate">
                        {(userData.points || 0).toLocaleString('id-ID')} <span className="text-[10px] text-emerald-600 font-bold">NP</span>
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Auto-Slide Information Banner (NeuroCycle Intro, Bank Sampah, Reward Marketplace, & Kemitraan) */}
            <HomeInfoBanner
              onScan={() => setState('scan_options')}
              onGoToDeposit={() => setState('waste_bank_list')}
              onGoToRedemption={() => setState('redemption')}
              onGoToEducation={() => setState('education_list')}
              onOpenPartnerRegister={() => setShowPartnerSelfSubmit(true)}
              onOpenInstRegister={() => setShowInstRegisterModal(true)}
              userPoints={userData.points || 0}
              isDesktop={isDesktop}
            />

            {/* Quick Actions Row (3-Column Action Grid on Desktop, 1-Column on Mobile) */}
            <div className={isDesktop ? "grid grid-cols-3 gap-4 mb-8" : "grid grid-cols-1 gap-3 mb-6"}>
              {/* Card 1: Bank Sampah */}
              <motion.div
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setState('waste_bank_list')}
                className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition-all shrink-0">
                  <Recycle size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-black text-sm text-stone-900 group-hover:text-emerald-700 transition-colors">
                    Bank Sampah
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium truncate mt-0.5">
                    Setor sampah & raih poin
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 group-hover:bg-emerald-100 group-hover:text-emerald-700 transition-colors">
                  <ChevronRight size={14} />
                </div>
              </motion.div>

              {/* Card 2: Misi Harian & Quiz */}
              <motion.div
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setState('daily_missions')}
                className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs hover:border-amber-300 hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-white transition-all shrink-0">
                  <Award size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-black text-sm text-stone-900 group-hover:text-amber-700 transition-colors">
                    Misi & Quiz
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium truncate mt-0.5">
                    Tantangan harian & bonus
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 group-hover:bg-amber-100 group-hover:text-amber-700 transition-colors">
                  <ChevronRight size={14} />
                </div>
              </motion.div>

              {/* Card 3: Papan Peringkat Top 3 */}
              <motion.div
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setState('leaderboard')}
                className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs hover:border-yellow-300 hover:shadow-md transition-all cursor-pointer flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-2xl bg-yellow-50 text-yellow-600 flex items-center justify-center group-hover:scale-110 group-hover:bg-yellow-500 group-hover:text-white transition-all shrink-0">
                  <Trophy size={24} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-display font-black text-sm text-stone-900 group-hover:text-yellow-700 transition-colors">
                    Peringkat Juara
                  </h4>
                  <p className="text-[11px] text-stone-500 font-medium truncate mt-0.5">
                    Top 3 medali & reward
                  </p>
                </div>
                <div className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 group-hover:bg-yellow-100 group-hover:text-yellow-700 transition-colors">
                  <ChevronRight size={14} />
                </div>
              </motion.div>
            </div>

            {/* Eco-Play Pixel Mini Game Card (Khusus User Login Google) */}
            {user && (
              <motion.div
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => setState('eco_game')}
                className="mb-8 rounded-3xl overflow-hidden border border-emerald-200/90 bg-gradient-to-r from-[#ECF8F3] via-[#fafaf9] to-[#FEF6E6] shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row items-stretch group"
              >
                <div className="sm:w-52 h-36 sm:h-auto shrink-0 relative overflow-hidden">
                  <img
                    src="/images/games/bersih_kali_pixel_cover.webp"
                    alt="Bersih Kali Nusantara Pixel"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                    Mini Game 16-bit
                  </span>
                </div>
                <div className="p-5 flex-1 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-black uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                        Eco-Play Nusantara
                      </span>
                      <span className="text-[11px] font-bold text-amber-700">3 Stage • Pilah 3 Bak</span>
                    </div>
                    <h4 className="font-display font-black text-base sm:text-lg text-stone-900 group-hover:text-emerald-700 transition-colors">
                      Bersih Kali Nusantara (Pixel Action)
                    </h4>
                    <p className="text-xs text-stone-600 font-medium mt-1 leading-relaxed">
                      Turun ke danau kampung, angkut &amp; pilah sampah ke 3 bak warna, lalu pulihkan air dengan Eco-Enzyme &amp; teratai!
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#10b981] to-[#0d9488] text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-110 transition-transform">
                    <ChevronRight size={18} />
                  </div>
                </div>
              </motion.div>
            )}


            {/* Level Timeline */}
            <LevelTimeline
              currentScans={userData.scans}
              currentDeposits={userData.depositHistory?.length || 0}
              totalDepositKg={userData.depositHistory?.reduce((a, d) => a + (d.totalWeight || 0), 0) || 0}
            />

            {/* Points & Level Card */}
            <div className="bg-emerald-600 rounded-4xl p-8 text-white mb-8 shadow-xl shadow-emerald-200 relative overflow-hidden">
              <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
              <div className="flex justify-between items-start mb-6">
                <div>
                  <p className="text-emerald-100 text-xs uppercase tracking-widest font-bold mb-1 opacity-80">NeuroPoints</p>
                  <h2 className="text-5xl font-display font-bold">{userData.points}</h2>
                </div>
                <div className="p-4 bg-white/10 rounded-2xl backdrop-blur-md">
                  <Award size={32} />
                </div>
              </div>
              <div className="space-y-4">
                {(() => {
                  const totalDeposits = userData.depositHistory?.length || 0;
                  const totalKg = userData.depositHistory?.reduce((a, d) => a + (d.totalWeight || 0), 0) || 0;
                  const score = userData.scans + (totalDeposits * 3) + Math.floor(totalKg * 0.5);
                  const levels = [
                    { score: 0,    label: 'Pemula' },
                    { score: 10,   label: 'Penjelajah' },
                    { score: 25,   label: 'Pecinta Hijau' },
                    { score: 50,   label: 'Pemilah Aktif' },
                    { score: 100,  label: 'Penjaga Alam' },
                    { score: 200,  label: 'Pahlawan Bumi' },
                    { score: 350,  label: 'Eco Warrior' },
                    { score: 500,  label: 'Green Master' },
                    { score: 750,  label: 'Eco Legend' },
                    { score: 1000, label: 'NeuroHero' },
                  ];
                  const currentIdx = levels.filter(l => score >= l.score).length - 1;
                  const current = levels[currentIdx];
                  const next = levels[currentIdx + 1];
                  const progress = next
                    ? ((score - current.score) / (next.score - current.score)) * 100
                    : 100;
                  return (
                    <>
                      <div className="flex justify-between text-[10px] text-emerald-100 font-bold uppercase tracking-widest">
                        <span>Level: {current.label}</span>
                        <span>{next ? `${next.score - score} pts menuju ${next.label}` : 'MAX LEVEL 🌟'}</span>
                      </div>
                      <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          className="h-full bg-white shadow-[0_0_15px_rgba(255,255,255,0.6)]"
                        />
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-emerald-100 bg-white/10 p-2 rounded-xl">
                        <Info size={12} />
                        <span>Skor: {score} pts · Scan {userData.scans}x · Setor {totalDeposits}x · {totalKg.toFixed(1)}kg</span>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Deposit Status Summary */}
            <div className="bg-white rounded-4xl p-6 shadow-sm border border-stone-100 mb-8">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-display font-bold text-stone-800">Riwayat Setoran</h3>
                  <p className="text-xs text-stone-400">Lihat status pengajuan setoran sampahmu.</p>
                </div>
                <button
                  onClick={() => setState('user_dashboard')}
                  className="text-emerald-600 text-xs font-bold uppercase tracking-widest"
                >
                  Lihat Semua
                </button>
              </div>
              {userData.depositHistory && userData.depositHistory.length > 0 ? (
                <div className="space-y-3">
                  {userData.depositHistory.slice(0, 2).map((deposit) => (
                    <div key={deposit.id} className="rounded-3xl border border-stone-100 p-4 bg-stone-50">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-bold text-stone-800">{deposit.date}</p>
                          <p className="text-[11px] text-stone-500 mt-1">{deposit.totalWeight.toFixed(1)} kg — {deposit.items.length} jenis</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black ${deposit.status === 'Pending' ? 'bg-amber-100 text-amber-700' : deposit.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                          {deposit.status}
                        </span>
                      </div>
                    </div>
                  ))}
                  {userData.depositHistory.length > 2 && (
                    <p className="text-[10px] text-stone-400 text-right">Menampilkan 2 entri terbaru.</p>
                  )}
                </div>
              ) : (
                <div className="text-center py-10 rounded-3xl border border-dashed border-stone-200 bg-stone-50">
                  <p className="text-sm text-stone-400">Belum ada pengajuan setoran. Ayo mulai setor sampah!</p>
                </div>
              )}
            </div>

            {/* Jejak Hijau Chart */}
            <div className="bg-white rounded-4xl p-6 shadow-sm border border-stone-100 mb-8 overflow-hidden">
              <div className="flex items-center justify-between mb-6 px-2">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-50 rounded-xl text-emerald-600">
                    <BarChart3 size={18} />
                  </div>
                  <h3 className="text-lg font-display font-bold text-stone-800">Jejak Hijau</h3>
                </div>
                <TrendingDown size={18} className="text-emerald-500" />
              </div>

              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorCo2" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" hide />
                    <YAxis hide />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 20px -5px rgba(0,0,0,0.1)' }}
                      itemStyle={{ color: '#047857', fontWeight: 'bold' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="co2"
                      stroke="#10b981"
                      strokeWidth={3}
                      fillOpacity={1}
                      fill="url(#colorCo2)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                <div className="p-3 bg-emerald-50 rounded-2xl">
                  <p className="text-[10px] text-stone-400 uppercase font-bold mb-1">CO2 Reduksi</p>
                  <p className="font-display font-bold text-emerald-700">
                    {(() => {
                      const total = userData.history.reduce((a, b) => a + b.co2, 0);
                      return total >= 1000 
                        ? `${(total / 1000).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} kg` 
                        : `${Number(total.toFixed(1)).toLocaleString('id-ID')} g`;
                    })()}
                  </p>
                </div>
                <div className="p-3 bg-blue-50 rounded-2xl">
                  <p className="text-[10px] text-stone-400 uppercase font-bold mb-1">Air Bersih</p>
                  <p className="font-display font-bold text-blue-700">
                    {Number(userData.history.reduce((a, b) => a + b.water, 0).toFixed(1)).toLocaleString('id-ID')} L
                  </p>
                </div>
                <div className="p-3 bg-amber-50 rounded-2xl">
                  <p className="text-[10px] text-stone-400 uppercase font-bold mb-1">Energi Terkonservasi</p>
                  <p className="font-display font-bold text-amber-700">
                    {Number(userData.history.reduce((a, b) => a + b.energy, 0).toFixed(1)).toLocaleString('id-ID')} kWh
                  </p>
                </div>
              </div>
            </div>

            {/* Featured Articles */}
            <div className="flex items-center justify-between mb-4 px-2">
              <h3 className="text-lg font-display font-bold text-stone-800">Edukasi Hari Ini</h3>
              <button
                className="text-emerald-600 text-xs font-bold uppercase tracking-wider"
                onClick={() => setState('education_list')}
              >
                Lainnya
              </button>
            </div>
            <div className="grid gap-3">
              {EDUCATIONAL_ARTICLES.slice(0, 3).map((article) => (
                <div
                  key={article.id}
                  className="bg-white p-4 rounded-3xl shadow-sm border border-stone-100 flex items-center gap-4 cursor-pointer hover:bg-stone-50 transition-colors"
                  onClick={() => {
                    setSelectedArticle(article);
                    setState('education_detail');
                  }}
                >
                  <div className={`w-12 h-12 bg-stone-50 rounded-2xl flex items-center justify-center shrink-0`}>
                    {IconMap[article.icon] && React.createElement(IconMap[article.icon], { className: `text-${article.color}-500` })}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-stone-800 text-sm mb-0.5">{article.title}</h4>
                    <p className="text-[10px] text-stone-400 line-clamp-1">{article.excerpt}</p>
                  </div>
                  <ChevronRight size={16} className="text-stone-300" />
                </div>
              ))}
            </div>

            {/* Modern App Footer */}
            <AppFooter
              onNavigate={(nextState) => setState(nextState)}
              onScan={() => setState('scan_options')}
              isDesktop={isDesktop}
            />

          </motion.div>
        )}

        {state === 'map' && (
          <Suspense fallback={<LazyFallback />}>
            <MapContainer onClose={() => setState('main')} />
          </Suspense>
        )}

        {state === 'education_list' && (
          <EducationList
            isDesktop={isDesktop}
            onBack={() => {
              // Jika dari misi, kembali ke misi
              if (missionArticleContext) {
                setState('daily_missions');
              } else {
                setState('main');
              }
            }}
            onSelectArticle={(article) => {
              setSelectedArticle(article);
              setState('education_detail');
            }}
          />
        )}

        {state === 'education_detail' && selectedArticle && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="fixed inset-0 bg-stone-50 z-70 overflow-y-auto"
          >
            <div className="bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-stone-100">
              <div className="max-w-4xl mx-auto p-4 sm:p-6 flex items-center justify-between">
                <button
                  onClick={() => {
                    setState('education_list');
                  }}
                  className="p-3 bg-stone-100 rounded-2xl text-stone-600 hover:bg-stone-200 transition-colors cursor-pointer"
                >
                  <ArrowLeft size={20} />
                </button>
                <h2 className="text-lg font-display font-bold text-stone-800">Detail Edukasi</h2>
                {/* Badge misi jika dari misi */}
                {missionArticleContext ? (
                  <div className="px-3 py-1.5 bg-purple-100 rounded-xl">
                    <p className="text-[10px] font-black text-purple-600 uppercase tracking-widest">Misi Aktif</p>
                  </div>
                ) : <div className="w-10" />}
              </div>
            </div>

            <div className="max-w-4xl mx-auto p-4 sm:p-6 pb-32">
              <div className="flex items-center gap-4 mb-8">
                <div className="w-16 h-16 bg-white rounded-3xl shadow-sm flex items-center justify-center border border-stone-100">
                  {IconMap[selectedArticle.icon] && React.createElement(IconMap[selectedArticle.icon], { size: 32, className: `text-${selectedArticle.color}-500` })}
                </div>
                <div>
                  <h1 className="text-2xl font-display font-bold text-stone-800 leading-tight">{selectedArticle.title}</h1>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">{selectedArticle.author}</span>
                    <span className="w-1 h-1 bg-stone-300 rounded-full" />
                    <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">{selectedArticle.readTime} Baca</span>
                  </div>
                </div>
              </div>

              {/* PDF viewer atau konten teks */}
              {selectedArticle.contentType === 'pdf' && selectedArticle.pdfUrl ? (
                <div className="space-y-4">
                  {selectedArticle.thumbnailUrl && (
                    <div className="rounded-4xl overflow-hidden border border-stone-100 shadow-sm">
                      <img src={selectedArticle.thumbnailUrl} alt={selectedArticle.title} className="w-full object-cover max-h-48" />
                    </div>
                  )}
                  {selectedArticle.excerpt && (
                    <div className="bg-white rounded-3xl p-5 border border-stone-100 shadow-sm">
                      <p className="text-stone-600 text-sm leading-relaxed italic">{selectedArticle.excerpt}</p>
                    </div>
                  )}
                  <div className="bg-white rounded-4xl border border-stone-100 shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-stone-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-red-100 rounded-xl flex items-center justify-center">
                          <BookOpen size={16} className="text-red-600" />
                        </div>
                        <span className="text-sm font-bold text-stone-700">Dokumen PDF</span>
                      </div>
                      <a href={selectedArticle.pdfUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors">
                        <ChevronRight size={14} /> Buka PDF
                      </a>
                    </div>
                    <iframe src={`${selectedArticle.pdfUrl}#toolbar=0`} className="w-full"
                      style={{ height: '60vh' }} title={selectedArticle.title} />
                  </div>
                </div>
              ) : (
                <>
                  <div className="bg-white rounded-4xl p-8 shadow-sm border border-stone-100 mb-8">
                    <div className="prose prose-stone max-w-none">
                      {(selectedArticle.content || '').split('\n').map((para: string, i: number) => (
                        <p key={i} className="text-stone-600 leading-relaxed mb-4">
                          {para.startsWith('**') ? <strong>{para.replace(/\*\*/g, '')}</strong> : para}
                        </p>
                      ))}
                    </div>
                  </div>
                  <div className="bg-emerald-600 rounded-4xl p-6 text-white shadow-xl shadow-emerald-200 flex items-start gap-4 mb-4">
                    <div className="p-3 bg-white/20 rounded-2xl"><BookOpen size={24} /></div>
                    <div>
                      <h4 className="font-bold mb-1">Aksi Nyata</h4>
                      <p className="text-xs text-emerald-100 leading-relaxed">Bagikan informasi ini ke teman-temanmu untuk memberikan dampak yang lebih luas!</p>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Tombol Selesai Baca — muncul jika dari misi, dengan countdown timer */}
            {missionArticleContext && (
              <ReadingTimer
                minReadMinutes={missionArticleContext.mission.minReadMinutes || 2}
                missionTitle={missionArticleContext.mission.title}
                progressCurrent={missionArticleContext.progress.current}
                progressTarget={missionArticleContext.progress.target}
                onFinish={async () => {
                  const { updateMissionProgress } = await import('./services/missionService');
                  const p = missionArticleContext.progress;
                  const m = missionArticleContext.mission;
                  const newCurrent = Math.min(p.current + 1, m.target);
                  const completed = newCurrent >= m.target;
                  if (user) {
                    await updateMissionProgress(user.uid, m.id, {
                      current: newCurrent,
                      completed,
                      articlesRead: [...(p.articlesRead || []), selectedArticle.id],
                    });
                  }
                  setMissionArticleContext(null);
                  setState('daily_missions');
                }}
              />
            )}
          </motion.div>
        )}

        {state === 'user_dashboard' && (
          <UserDashboard
            userData={userData}
            onDeleteHistory={deleteHistory}
            onClearAllHistory={clearAllScanHistory}
            onPointsClick={() => setState('redemption')}
            onBack={() => setState('main')}
            saveUserData={saveUserData}
            onShowQR={() => setShowUserQR(true)}
            onShowPartner={() => {
              if (userData.role === 'partner') setShowPartnerDashboard(true);
              else setShowPartnerOnboard(true);
            }}
            onShowPartnerTx={() => setShowPartnerTx(true)}
            onShowUserDeposit={() => setShowUserDeposit(true)}
            onOpenLeaderboard={() => setState('leaderboard')}
            onOpenAchievements={() => setShowAchievementModal(true)}
            onOpenEVoucher={(claim, meta) => {
              if (meta?.status === 'used') {
                feedback.toast.warning('Voucher ini sudah digunakan dan tidak bisa ditukar lagi ke UMKM.');
                return;
              }
              setIssuedEVoucher({
                code: claim.voucherCode || `NC-${String(claim.id || '').slice(0, 8).toUpperCase()}`,
                title: claim.title,
                points: claim.points,
                date: claim.date,
                userName: userData.displayName || '',
                status: meta?.status,
                usedAt: meta?.usedAt,
                issuedAt: claim.issuedAt || meta?.issuedAt,
                expiredAt: claim.expiredAt || meta?.expiredAt,
                umkmName: claim.umkmName,
                umkmPhone: claim.umkmPhone,
                umkmInstagram: claim.umkmInstagram,
                umkmAddress: claim.umkmAddress,
                umkmCategory: claim.umkmCategory,
                umkmCategoryLabel: claim.umkmCategoryLabel,
                imageUrl: claim.imageUrl,
                notes: claim.notes,
              });
            }}
            isDesktop={isDesktop}
          />
        )}
        {state === 'leaderboard' && (
          <Suspense fallback={<LazyFallback />}>
            <LeaderboardView
              currentUser={userData}
              onBack={() => setState('main')}
              onOpenAchievements={() => setShowAchievementModal(true)}
              onUpdateUserData={(updated) => saveUserData(updated)}
            />
          </Suspense>
        )}
        {state === 'result' && result && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className={`w-full pb-20 ${isDesktop ? 'max-w-6xl mx-auto px-6 py-6' : 'max-w-md mx-auto px-4 pb-24'}`}
          >
            {/* Header Bar */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-stone-200/70">
              <button
                onClick={resetScanner}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white rounded-2xl text-stone-700 hover:bg-stone-100 border border-stone-200 text-xs sm:text-sm font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                <ArrowLeft size={16} />
                <span>Kembali</span>
              </button>
              <div className="text-center">
                <span className="text-[10px] font-black tracking-wider uppercase text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  AI Computer Vision
                </span>
                <h2 className="text-base sm:text-xl font-display font-bold text-stone-900">Hasil Analisis Sampah</h2>
              </div>
              <div className="w-16 flex justify-end">
                <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 flex items-center gap-1 shadow-xs">
                  <Sparkles size={12} />
                  {Math.round(result.accuracy * 100)}%
                </span>
              </div>
            </div>

            {/* Layout Grid: 2 Kolom pada Desktop, 1 Kolom pada Mobile */}
            <div className={`grid gap-6 ${isDesktop ? 'grid-cols-1 lg:grid-cols-12 items-start' : 'grid-cols-1'}`}>
              
              {/* Kolom Kiri: Visual Sampah, Kategori, Dampak, & Tombol Selesai */}
              <div className={isDesktop ? 'lg:col-span-5 space-y-5 lg:sticky lg:top-6' : 'space-y-4'}>
                {/* Photo Display dengan ukuran proporsional terkontrol */}
                <div className="relative rounded-3xl overflow-hidden shadow-xl border-4 border-white bg-stone-950 aspect-[4/3] sm:aspect-square max-h-[380px] w-full">
                  <img src={scannedImage!} alt="Scanned" className="w-full h-full object-cover" />
                  
                  {/* Badge Confidence di pojok kanan atas foto */}
                  <div className="absolute top-3 right-3 bg-stone-900/80 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
                    <Sparkles size={12} className="text-emerald-400" />
                    <span>Akurasi: {Math.round(result.accuracy * 100)}%</span>
                  </div>

                  {/* Glassmorphic Caption Terdeteksi di bagian bawah foto */}
                  <div className="absolute inset-x-3 bottom-3 bg-stone-950/85 backdrop-blur-md rounded-2xl p-3 border border-white/15 text-white">
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400 mb-0.5">Objek Terdeteksi</p>
                    <p className="text-base sm:text-lg font-display font-bold text-white leading-tight drop-shadow-sm">{result.name}</p>
                  </div>
                </div>

                {/* Identity & Badges */}
                <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-stone-500">Kategori:</span>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                      result.category === 'Organik' ? 'bg-green-100 text-green-700' :
                      result.category === 'Residu' ? 'bg-amber-100 text-amber-700' :
                      result.category === 'Anorganik' ? 'bg-blue-100 text-blue-700' :
                      result.category === 'B3' ? 'bg-red-100 text-red-700' :
                      result.category === 'Kaca' ? 'bg-cyan-100 text-cyan-700' :
                      result.category === 'Plastik' ? 'bg-purple-100 text-purple-700' :
                      result.category === 'Kertas' ? 'bg-amber-50 text-amber-900' :
                      result.category === 'Logam' ? 'bg-gray-200 text-gray-800' :
                      'bg-stone-100 text-stone-700'
                    }`}>
                      {result.category}
                    </span>
                  </div>
                  {result.recyclable && (
                    <span className="bg-emerald-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow-xs">
                      <Recycle size={12} /> Bisa Didaur Ulang
                    </span>
                  )}
                </div>

                {/* Estimasi Dampak Positif */}
                <div className="p-4 bg-emerald-50/90 rounded-2xl border border-emerald-200/80">
                  <p className="text-[11px] font-black text-emerald-800 uppercase tracking-wider mb-3">Estimasi Dampak Positif Lingkungan</p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-100">
                      <p className="text-base sm:text-lg font-display font-bold text-emerald-700">-{result.impactStats.co2Saved}g</p>
                      <p className="text-[10px] text-stone-500 font-medium">Emisi CO2</p>
                    </div>
                    <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-100">
                      <p className="text-base sm:text-lg font-display font-bold text-blue-700">{result.impactStats.waterSaved}L</p>
                      <p className="text-[10px] text-stone-500 font-medium">Air Hemat</p>
                    </div>
                    <div className="bg-white/80 rounded-xl p-2.5 border border-emerald-100">
                      <p className="text-base sm:text-lg font-display font-bold text-amber-700">{result.impactStats.energySaved}kW</p>
                      <p className="text-[10px] text-stone-500 font-medium">Energi Hemat</p>
                    </div>
                  </div>
                </div>

                {/* Action Selesai Button */}
                <button
                  onClick={resetScanner}
                  className="w-full py-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl font-bold text-base shadow-lg shadow-emerald-700/20 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle size={18} />
                  <span>Selesai & Dapatkan +25 NP</span>
                </button>
              </div>

              {/* Kolom Kanan: Detail Analisis, Ide Kreasi, & Panduan Pembuangan */}
              <div className={isDesktop ? 'lg:col-span-7 space-y-5' : 'space-y-4'}>
                {/* Komposisi Detail */}
                <div className="bg-white rounded-3xl p-6 shadow-xs border border-stone-200/80">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-black uppercase tracking-wider text-stone-500 flex items-center gap-2">
                      <Layers size={15} className="text-emerald-600" />
                      Komposisi Detail Material
                    </h3>
                    <span className="text-[10px] font-bold text-stone-400">Total 100%</span>
                  </div>
                  <div className="space-y-4">
                    {result.composition.map((item, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between items-center mb-1.5">
                          <span className="font-bold text-stone-800 text-sm">{item.material}</span>
                          <span className="text-emerald-700 font-display font-bold text-sm">{item.percentage}%</span>
                        </div>
                        <div className="h-2.5 bg-stone-100 rounded-full overflow-hidden p-0.5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${item.percentage}%` }}
                            transition={{ delay: 0.2 + idx * 0.1, duration: 0.8 }}
                            className="h-full bg-emerald-500 rounded-full"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ide Kreasi (Upcycle) */}
                <div className="bg-amber-50/70 rounded-3xl p-6 border border-amber-200/80">
                  <h3 className="text-xs font-black uppercase tracking-wider text-amber-900 mb-4 flex items-center gap-2">
                    <Lightbulb size={16} className="text-amber-600" />
                    Ide Kreasi & Nilai Tambah (Upcycle)
                  </h3>
                  <div className="space-y-3">
                    {result.creativeIdeas.map((idea, idx) => (
                      <div key={idx} className="flex gap-3 bg-white/70 rounded-2xl p-3.5 border border-amber-100/80">
                        <div className="w-6 h-6 bg-amber-500 text-white rounded-lg flex items-center justify-center font-bold shrink-0 text-xs">
                          {idx + 1}
                        </div>
                        <p className="text-stone-800 text-xs sm:text-sm font-medium leading-relaxed">
                          {idea}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Instruksi Pembuangan & Setor ke Mitra Bank Sampah */}
                <div className="bg-emerald-50/60 rounded-3xl p-6 border border-emerald-200/80">
                  <h3 className="text-xs font-black uppercase tracking-wider text-emerald-900 mb-3 flex items-center gap-2">
                    <BookOpen size={16} className="text-emerald-600" />
                    Instruksi Pembuangan yang Tepat
                  </h3>
                  <p className="text-stone-700 text-xs sm:text-sm leading-relaxed mb-5 bg-white/70 p-3.5 rounded-2xl border border-emerald-100">
                    {result.disposalGuide}
                  </p>

                  <div className="p-4 bg-white rounded-2xl border border-emerald-200/90 shadow-xs flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center shrink-0">
                      <MapPin size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-stone-700 font-medium leading-snug">
                        Setorkan sampah ini ke <b>Bank Sampah Mitra NeuroCycle</b> melalui NeuroMap untuk mendapatkan <b>BONUS ekstra (+50 NP)</b>!
                      </p>
                    </div>
                    <button
                      onClick={() => setState('map')}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap active:scale-95"
                    >
                      <MapPin size={13} />
                      <span>Cari Lokasi</span>
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        {state === 'waste_bank_list' && (
          <WasteBankList
            onNext={() => setState('waste_bank_calculate')}
            onBack={() => setState('main')}
            selectedItems={selectedWaste}
            onToggleItem={handleWasteToggle}
            onUpdateWeight={handleUpdateWeight}
          />
        )}

        {state === 'waste_bank_calculate' && (
          <WasteBankCalculate
            selectedItems={selectedWaste}
            onNext={() => {
              window.open('https://www.google.com/maps/search/bank+sampah+terdekat/', '_blank');
              setState('waste_bank_verify');
            }}
            onCancel={() => setState('waste_bank_list')}
          />
        )}

        {state === 'waste_bank_verify' && (
          <WasteBankVerify
            qrToken={userData.qrToken}
            selectedItems={selectedWaste}
            userUid={user?.uid || userData.uid}
            userData={userData}
            onSuccess={handleVerificationSuccess}
            onCancel={() => setState('waste_bank_calculate')}
          />
        )}

        {state === 'daily_missions' && user && (
          <Suspense fallback={<LazyFallback />}>
            <DailyMissions
              userId={user.uid}
              userEmail={userData.email || user.email || ''}
              displayName={userData.displayName || user.displayName || 'User'}
              userPoints={userData.points}
              scanCountToday={(() => {
                const now = new Date();
                const day = now.getDate();
                const month = now.getMonth() + 1;
                const year = now.getFullYear();
                return userData.scanHistory?.filter(s => {
                  // format date: "D/M/YYYY" atau "DD/MM/YYYY"
                  const parts = s.date.split(' ')[0].replace(',','').split('/');
                  return parseInt(parts[0]) === day &&
                         parseInt(parts[1]) === month &&
                         parseInt(parts[2]) === year;
                }).length || 0;
              })()}
              hasLoggedInToday={userData.lastLogin === new Date().toDateString()}
              depositApprovedToday={(() => {
                const now = new Date();
                const day = now.getDate();
                const month = now.getMonth() + 1;
                const year = now.getFullYear();
                return userData.depositHistory?.some(d => {
                  if (d.status !== 'Approved') return false;
                  // format date: "D/M/YYYY, HH.MM.SS" atau "DD/MM/YYYY HH.MM.SS"
                  const parts = d.date.split(' ')[0].replace(',', '').split('/');
                  return parseInt(parts[0]) === day &&
                         parseInt(parts[1]) === month &&
                         parseInt(parts[2]) === year;
                }) || false;
              })()}
              onBack={() => setState('main')}
              onGoToArticles={(mission, progress) => {
                setMissionArticleContext({ mission, progress });
                setState('education_list');
              }}
              onGoToDeposit={() => setState('waste_bank_list')}
              onGoToQuiz={(mission) => {
                setQuizMissionContext(mission);
                setState('quiz');
              }}
              onScanCamera={() => {
                setPrevState('daily_missions');
                fileInputRef.current?.click();
              }}
              onScanGallery={() => {
                setPrevState('daily_missions');
                galleryInputRef.current?.click();
              }}
              onPointsUpdated={(newPoints) => saveUserData({ ...userData, points: newPoints })}
              isDesktop={isDesktop}
            />
          </Suspense>
        )}

        {state === 'quiz' && quizMissionContext && user && (
          <Suspense fallback={<LazyFallback />}>
            <QuizScreen
              mission={quizMissionContext}
              userId={user.uid}
              userPoints={userData.points}
              onBack={() => setState('daily_missions')}
              onHome={() => setState('main')}
              onPointsUpdated={(newPoints) => saveUserData({ ...userData, points: newPoints })}
            />
          </Suspense>
        )}

        {state === 'eco_game' && user && (
          <Suspense fallback={<LazyFallback />}>
            <BersihKaliPixelGame
              userId={user.uid}
              userName={userData.displayName}
              onBack={() => setState('main')}
            />
          </Suspense>
        )}
      </AnimatePresence>

      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={fileInputRef}
        className="hidden"
        onChange={handleImageInput}
      />
      <input
        type="file"
        accept="image/*"
        ref={galleryInputRef}
        className="hidden"
        onChange={handleImageInput}
      />

      {/* BottomNav hanya aktif di mobile mode dan halaman yang sesuai */}
      {!isDesktop && (state !== 'login' && 
        state !== 'welcome' && 
        state !== 'admin_dashboard' && 
        state !== 'super_admin_dashboard' && 
        state !== 'institution_admin_dashboard' && 
        state !== 'partner_dashboard' && 
        state !== 'education_detail' && 
        state !== 'scan_options' && 
        state !== 'waste_bank_list' && 
        state !== 'waste_bank_calculate' && 
        state !== 'waste_bank_verify' && 
        state !== 'daily_missions' && 
        state !== 'quiz' && 
        state !== 'leaderboard' &&
        state !== 'eco_game' &&
        !showPartnerDashboard && 
        !showPartnerOnboard && 
        !showPartnerTx && 
        !partnerData && 
        userData?.role !== 'partner') && (
        <BottomNav
          active={state}
          onChange={(nextState) => setState(nextState)}
          onScan={() => setState('scan_options')}
        />
      )}
      </div> {/* Penutup Main Content Area dari line 6920 */}

      <AnimatePresence>
        {isRenaming && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-100 flex items-center justify-center p-6">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[40px] p-8 w-full max-w-sm shadow-2xl"
            >
              <div className="w-16 h-16 bg-emerald-100 rounded-3xl flex items-center justify-center text-emerald-600 mb-6 mx-auto">
                <Sparkles size={32} />
              </div>
              <h3 className="text-xl font-display font-bold text-center text-stone-800 mb-2">Beri Nama Temanmu</h3>
              <p className="text-center text-stone-500 text-sm mb-8">Pilih nama keren untuk mascot NeuroFlame milikmu!</p>

              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="cth: Pyro / Vulcan"
                className="w-full p-5 bg-stone-100 rounded-3xl font-bold text-lg mb-6 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                autoFocus
              />

              <div className="flex gap-4">
                <button
                  onClick={() => setIsRenaming(false)}
                  className="flex-1 py-4 bg-stone-100 text-stone-600 rounded-2xl font-bold"
                >
                  Batal
                </button>
                <button
                  onClick={() => {
                    saveUserData({ ...userData, mascotName: newName });
                    setIsRenaming(false);
                  }}
                  className="flex-1 py-4 bg-emerald-500 text-white rounded-2xl font-bold shadow-lg shadow-emerald-200"
                >
                  Simpan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reward Success Modal */}
      <AnimatePresence>
        {showRewardModal && (
          <div className="fixed inset-0 z-110 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-stone-900/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-[48px] p-10 text-center shadow-2xl overflow-hidden"
            >
              {/* Confetti Background Simulation */}
              <div className="absolute top-0 left-0 right-0 h-2 bg-linear-to-r from-emerald-400 via-amber-400 to-emerald-400" />

              <div className="w-24 h-24 bg-emerald-100 rounded-[36px] flex items-center justify-center text-emerald-600 mb-8 mx-auto relative">
                <motion.div
                  animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <Award size={56} />
                </motion.div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-amber-400 rounded-full flex items-center justify-center text-white shadow-lg">
                  <Sparkles size={16} />
                </div>
              </div>

              <h2 className="text-3xl font-display font-bold text-stone-800 mb-2">Luar Biasa!</h2>
              <p className="text-stone-500 text-sm mb-10">Terima kasih telah berkontribusi langsung ke Bank Sampah.</p>

              <div className="bg-stone-50 rounded-4xl p-6 mb-10 border border-stone-100">
                <div className="flex justify-between items-center mb-4 pb-4 border-b border-stone-200/50">
                  <span className="text-xs font-bold text-stone-400 uppercase tracking-widest">Poin Setoran</span>
                  <span className="font-display font-bold text-stone-800">+{showRewardModal.total - showRewardModal.bonus}</span>
                </div>
                <div className="flex justify-between items-center mb-6">
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Bonus TPA/Map</span>
                  <span className="font-display font-bold text-emerald-600">+{showRewardModal.bonus}</span>
                </div>
                <div className="pt-4 flex justify-between items-center">
                  <span className="text-sm font-black text-stone-800 uppercase tracking-widest">Total Diterima</span>
                  <div className="flex items-center gap-2">
                    <Coins size={20} className="text-amber-500" />
                    <span className="text-3xl font-display font-bold text-emerald-600">{showRewardModal.total}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowRewardModal(null)}
                className="w-full py-5 bg-stone-900 text-white rounded-[28px] font-bold text-lg shadow-xl shadow-black/20 active:scale-95 transition-all"
              >
                Mantap!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Suspense fallback={null}>
        <AnimatePresence>
          {showUserQR && (
            <UserQR
              uid={user?.uid}
              qrToken={userData.qrToken}
              onClose={() => setShowUserQR(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showPartnerOnboard && (
            <PartnerOnboarding
              uid={user?.uid}
              onClose={() => setShowPartnerOnboard(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showPartnerDashboard && (
            <PartnerDashboard
              uid={user?.uid}
              onClose={() => setShowPartnerDashboard(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showPartnerTx && (
            <PartnerTransactionSubmit
              partnerUid={user?.uid}
              onClose={() => setShowPartnerTx(false)}
              onDone={() => { setShowPartnerTx(false); setState('user_dashboard'); }}
            />
          )}
          {showUserDeposit && (
            <UserDepositSubmit
              currentUserQr={userData.qrToken}
              userUid={user?.uid}
              userData={userData}
              onClose={() => setShowUserDeposit(false)}
            />
          )}
        </AnimatePresence>

        {/* Partner Self-Submit Modal */}
        <AnimatePresence>
          {showPartnerSelfSubmit && (
            <PartnerSelfSubmit
              onClose={() => setShowPartnerSelfSubmit(false)}
              onSuccess={() => setShowPartnerSelfSubmit(false)}
            />
          )}
        </AnimatePresence>

        {/* Institution Register Modal */}
        <AnimatePresence>
          {showInstRegisterModal && (
            <InstitutionRegisterModal
              onClose={() => setShowInstRegisterModal(false)}
              onRegister={handleInstAdminRegister}
              onSuccess={() => setShowInstRegisterModal(false)}
            />
          )}
        </AnimatePresence>

        {/* UMKM Register Modal */}
        <AnimatePresence>
          {showUmkmRegister && (
            <UmkmRegisterModal
              onClose={() => setShowUmkmRegister(false)}
            />
          )}
        </AnimatePresence>

        {/* E-Voucher UMKM otomatis setelah klaim */}
        <AnimatePresence>
          {issuedEVoucher && (
            <EVoucherModal
              voucher={issuedEVoucher}
              onClose={() => setIssuedEVoucher(null)}
            />
          )}
        </AnimatePresence>
      </Suspense>

      <AnimatePresence>
        {showNotifications && (
          <NotificationModal
            notifications={deduplicateNotifications(userData.notifications || [])}
            onClose={() => setShowNotifications(false)}
            onMarkAsRead={handleMarkAsRead}
            onDeleteNotification={handleDeleteNotification}
            onClearAllNotifications={handleClearAllNotifications}
          />
        )}
      </AnimatePresence>

      <DepositSuccessModal
        data={depositSuccessData}
        onClose={() => setDepositSuccessData(null)}
        onViewBalance={() => {
          setDepositSuccessData(null);
          setState('user_dashboard');
        }}
      />

      <AnimatePresence>
        {depositApprovalAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-900/60 backdrop-blur-md z-200 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-sm rounded-[40px] p-8 shadow-2xl relative overflow-hidden text-center"
            >
              <button
                onClick={() => setDepositApprovalAlert(null)}
                className="absolute top-4 right-4 p-2 bg-stone-50 text-stone-400 rounded-2xl hover:text-stone-600"
              >
                <X size={18} />
              </button>
              <div className="absolute top-0 left-0 right-0 h-2 bg-linear-to-r from-emerald-500 to-teal-500" />
              <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5">
                <CheckCircle2 size={42} />
              </div>
              <h3 className="text-2xl font-display font-black text-stone-900 mb-2">Selamat!</h3>
              <p className="text-stone-500 text-sm leading-relaxed mb-5">
                {depositApprovalAlert.message}
              </p>

              {depositApprovalAlert.depositItems && depositApprovalAlert.depositItems.length > 0 && (
                <div className="bg-stone-50 border border-stone-100 rounded-3xl p-4 mb-5 text-left space-y-2">
                  {depositApprovalAlert.depositItems.map((item, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <div>
                        <p className="text-sm font-bold text-stone-800 capitalize">{item.category || item.name}</p>
                        <p className="text-[10px] text-stone-400 font-medium">{item.weight} kg</p>
                      </div>
                      <span className="text-sm font-black text-amber-600">+{item.points.toLocaleString()} NP</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-stone-200 flex justify-between items-center">
                    <span className="text-xs font-black text-stone-500 uppercase tracking-wide">Total Berat</span>
                    <span className="text-sm font-black text-stone-800">{depositApprovalAlert.totalWeight?.toFixed(1) || '0'} kg</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black text-stone-500 uppercase tracking-wide">Total NeuroPoints</span>
                    <span className="text-lg font-black text-emerald-600">{(depositApprovalAlert.totalPoints || 0).toLocaleString()} NP</span>
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  handleMarkAsRead(depositApprovalAlert.id);
                  setDepositApprovalAlert(null);
                }}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-base hover:bg-emerald-700 active:scale-95 transition-all shadow-lg shadow-emerald-100"
              >
                Selesai
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Leaderboard Achievement Showcase Modal */}
      <Suspense fallback={null}>
        <AchievementModal
          isOpen={showAchievementModal}
          onClose={() => setShowAchievementModal(false)}
          userBadges={userData.badges || []}
          userName={userData.displayName || 'Pemilah'}
          onOpenLeaderboard={() => {
            setShowAchievementModal(false);
            setState('leaderboard');
          }}
        />
      </Suspense>

      {/* NeuroBot Chatbot */}
      {state !== 'login' && 
       state !== 'welcome' && 
       state !== 'admin_dashboard' && 
       state !== 'super_admin_dashboard' && 
       state !== 'institution_admin_dashboard' && 
       state !== 'partner_dashboard' && 
       state !== 'quiz' && 
       !showPartnerDashboard && 
       !showPartnerOnboard && 
       !showPartnerTx && 
       !partnerData && 
       userData?.role !== 'partner' && (
        <NeuroBot userData={userData} />
      )}
    </div>
  );
}