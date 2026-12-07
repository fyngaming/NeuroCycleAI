// ─── Article & Academy Module Types ──────────────────────────────
export type AcademyTrackLevel = 'Pemula' | 'Menengah' | 'Lanjutan';

export interface AcademyQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AcademyMediaPhoto {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  license: string;
  sourceUrl?: string;
}

export interface AcademyVideo {
  title: string;
  channel: string;
  youtubeId: string;
  duration: string;
  note?: string;
}

export interface AcademyReference {
  title: string;
  org: string;
  url: string;
}

export interface AcademyModuleSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  table?: { headers: string[]; rows: string[][] };
  highlight?: string;
}

export interface AcademyCaseStudy {
  title: string;
  scenario: string;
  analysis: string;
  takeaway: string;
}

export interface Article {
  id: string;
  title: string;
  author: string;
  source?: string;
  category?: string;
  excerpt: string;
  readTime: string;
  contentType: 'text' | 'pdf';
  content?: string;
  pdfUrl?: string;
  thumbnailUrl?: string;
  isPublished: boolean;
  createdAt: string;
  color: string;
  icon: string;
  // Optional NeuroCycle Academy (Dicoding-style) intensive module fields
  trackId?: string;
  trackTitle?: string;
  trackLevel?: AcademyTrackLevel;
  moduleOrder?: number;
  tips?: string;
  quiz?: AcademyQuizQuestion[];
  heroPhoto?: AcademyMediaPhoto;
  video?: AcademyVideo;
  references?: AcademyReference[];
  learningObjectives?: string[];
  sections?: AcademyModuleSection[];
  caseStudy?: AcademyCaseStudy;
  dosDonts?: { dos: string[]; donts: string[] };
  actionChecklist?: string[];
}

export interface AcademyBadge {
  id: string;
  trackId: string;
  title: string;
  subtitle: string;
  level: AcademyTrackLevel;
  accent: 'emerald' | 'teal' | 'amber';
  earnedAt?: string;
}

export interface AcademyTrack {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  level: AcademyTrackLevel;
  accent: 'emerald' | 'teal' | 'amber' | 'slate';
  badge?: AcademyBadge;
  modules: Article[];
}

export interface UserAcademyProgress {
  completedModuleIds: string[];
  passedQuizModuleIds: string[];
  bookmarkedModuleIds: string[];
  earnedBadges: Record<string, string>; // trackId -> ISO earnedAt
  lastModuleId?: string;
  updatedAt: string;
}

// ─── Mission Types ────────────────────────────────────────────────
export type MissionType = 'login' | 'scan' | 'read_article' | 'photo_proof' | 'deposit' | 'quiz';
export type MissionStatus = 'scheduled' | 'active' | 'expired';
export type ProofStatus = 'pending_review' | 'approved' | 'rejected';

export interface QuizQuestion {
  id: string;
  question: string;
  options: { a: string; b: string; c: string; d: string };
  correctAnswer: 'a' | 'b' | 'c' | 'd';
}

export interface MissionProof {
  id: string;
  userId: string;
  userEmail: string;
  displayName: string;
  missionId: string;
  imageUrl: string;
  submittedAt: string;
  status: ProofStatus;
  rejectedReason?: string;
  progressIndex: number;    // which step this proof is for (0-based)
}

export interface MissionProgress {
  missionId: string;
  userId: string;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  claimedAt?: string;
  articlesRead: string[];
  proofs: MissionProof[];
  proofImages: string[];        // base64 foto bukti yang sudah approved
  pendingProofImage?: string;   // foto bukti menunggu review admin
  proofStatus?: 'pending_review' | 'approved' | 'rejected'; // status review terkini
  startedAt: string;
  updatedAt?: string;           // waktu perubahan terakhir (untuk filter leaderboard mingguan)
  completedAt?: string;         // waktu misi pertama kali selesai
  quizScore?: number;           // untuk tipe quiz
  quizAnswers?: Record<string, string>; // questionId -> selected answer
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  type: MissionType;
  target: number;           // e.g. 3 (times) or 1 for quiz completion
  rewardPoints: number;
  minReadMinutes?: number;  // for read_article type (default 2)
  status: MissionStatus;
  launchAt: string;         // ISO string — when to go live
  expiresAt: string;        // ISO string — 24h after launchAt
  createdAt: string;
  icon: string;             // emoji
  // Quiz-specific fields
  questions?: QuizQuestion[];
  timeLimitSeconds?: number;
}

// ─── User & Activity Types ─────────────────────────────────────────
export interface NotificationItem {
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

export interface ScanHistoryItem {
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

export interface ClaimHistoryItem {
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

export interface UserBadge {
  id: string;
  category: 'scanner' | 'collector' | 'quiz';
  rank: 1 | 2 | 3;
  title: string;
  description: string;
  awardedAt: string;
  awardedTimestamp?: number;
  pointsReward: number;
  season?: string;
  seasonLabel?: string;
}

export interface LeaderboardRewardConfig {
  scanner: { rank1: number; rank2: number; rank3: number };
  collector: { rank1: number; rank2: number; rank3: number };
  quiz: { rank1: number; rank2: number; rank3: number };
}

export interface UserData {
  uid?: string;
  email: string;
  displayName: string;
  username?: string;
  photoURL?: string;
  avatarUrl?: string;
  avatarFrame?: string;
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
  history: { date: string; co2: number; water: number; energy: number }[];
  scanHistory: ScanHistoryItem[];
  claimHistory: ClaimHistoryItem[];
  depositHistory: DepositHistoryItem[];
  notifications: NotificationItem[];
  badges?: UserBadge[];
  claimedLeaderboardRewards?: string[];
  miniGameStats?: MiniGameStats;
}

// ─── Mini Game Types (Bersih Kali Nusantara — Frontend-First Adapter) ───
export type VolunteerOutfitId = 'green' | 'blue' | 'orange' | 'yellow';

export interface MiniGameUpgrades {
  bagLevel: 1 | 2 | 3;    // Lv1=2 slot, Lv2=4 slot, Lv3=6 slot
  bootsLevel: 1 | 2 | 3;  // Lv1=standard, Lv2=tahan arus, Lv3=bebas hambatan air
  energyLevel: 1 | 2 | 3; // Lv1=standard, Lv2=-25% drain, Lv3=-45% drain
}

export interface MiniGameStats {
  bestScore: number;
  highestStageCleared: number;
  totalBagsDropped: number;
  totalTrashCleaned: number;
  preferredOutfit: VolunteerOutfitId;
  stageStars: Record<number, number>; // stageNum (1..3) -> 1..3 stars
  ecoCoins: number;                   // koin khusus mini-game untuk Pos Alat
  upgrades: MiniGameUpgrades;
  journalCounts: Record<string, number>; // item/fauna id -> total count discovered
  dailyDate?: string;                 // YYYY-MM-DD
  dailyPointsEarned?: number;         // capped at 50 NP/day
  updatedAt?: string;
}

export interface MiniGameSessionResult {
  stageNum: number;
  score: number;
  trashCleaned: number;
  bagsDropped: number;
  stars: 1 | 2 | 3;
  outfit: VolunteerOutfitId;
  collectedCounts?: Record<string, number>;
}