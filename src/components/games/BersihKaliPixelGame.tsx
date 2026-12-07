import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  Star,
  Sparkles,
  Trophy,
  RotateCcw,
  Play,
  ShieldCheck,
  Volume2,
  VolumeX,
  Zap,
  Wrench,
  BookOpen,
  Coins,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import type { MiniGameStats, MiniGameUpgrades, VolunteerOutfitId } from '../../types';
import {
  DAILY_MINIGAME_NP_CAP,
  createDefaultMiniGameStats,
  getMiniGameStats,
  purchaseMiniGameUpgrade,
  recordMiniGameSession,
  savePreferredOutfit,
} from '../../services/miniGameService';
import {
  getBinSprite,
  getItemSprite,
  getPortraitDataUrl,
  getSpriteDataUrl,
  getVolunteerSprite,
  type AnimPose,
  type FacingDir,
} from './stardewPixelSprites';
import { retroAudio } from './retroAudio';

interface BersihKaliPixelGameProps {
  userId: string;
  userName?: string;
  isDesktop?: boolean;
  onBack: () => void;
  onPointsEarned?: (grantedNp: number) => void;
}

type BinCategory = 'green' | 'yellow' | 'red';
type TrashKey = 'banana' | 'leaves' | 'bottle' | 'can' | 'styro' | 'battery';
type CareStepKey = 'ecoenzyme' | 'lotus' | 'fish';
type PowerUpKey = 'boots' | 'net' | 'npc';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BinSpot {
  id: BinCategory;
  label: string;
  x: number;
  y: number;
  color: string;
}

interface TrashSpec {
  key: TrashKey;
  label: string;
  bin: BinCategory;
  pts: number;
  spriteKey: string;
  tip: string;
}

interface TrashEntity {
  id: number;
  spec: TrashSpec;
  x: number;
  y: number;
  bob: number;
}

interface PowerUpEntity {
  id: number;
  key: PowerUpKey;
  label: string;
  x: number;
  y: number;
  ttl: number;
}

interface CareSpot {
  step: CareStepKey;
  label: string;
  spriteKey: string;
  x: number;
  y: number;
  eduText: string;
  done: boolean;
}

interface DropArc {
  spriteKey: string;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  duration: number;
}

interface StageConfig {
  num: 1 | 2 | 3;
  name: string;
  subtitle: string;
  mapKey: 'stage1' | 'stage2' | 'stage3';
  mapUrl: string;
  atmosphere: 'morning' | 'sunset' | 'rain';
  trashCount: number;
  flowVx: number; // Horizontal river current speed (px/s in 480x270)
  spawnPos: { x: number; y: number };
  restSpot: { x: number; y: number; label: string };
  bins: BinSpot[];
  colliders: Rect[];
  bridgeBand?: { minX: number; maxX: number; minY: number; maxY: number; topExitY: number; bottomExitY: number; centerX: number };
  isWater: (x: number, y: number) => boolean;
  waterBounds: Rect;
  waterMaskBand: { minY: number; maxY: number };
  careCoords: { ecoenzyme: { x: number; y: number }; lotus: { x: number; y: number }; fish: { x: number; y: number } };
  greeting: string;
  outro: string;
}

// Canonical Stardew Valley 16:9 Native Viewport: 480 x 270 px (30 x ~17 tiles of 16x16 px)
const CANVAS_W = 480;
const CANVAS_H = 270;

const TRASH_SPECS: TrashSpec[] = [
  {
    key: 'banana',
    label: 'Kulit Pisang',
    bin: 'green',
    pts: 20,
    spriteKey: 'trash_banana',
    tip: 'Sisa buah & sayur masuk Bak Hijau (Organik) untuk diolah menjadi kompos atau Eco-Enzyme.',
  },
  {
    key: 'leaves',
    label: 'Daun Basah',
    bin: 'green',
    pts: 20,
    spriteKey: 'trash_leaves',
    tip: 'Tumpukan daun dan ranting organik menyumbat aliran air, tetapi sangat berguna untuk pupuk kompos.',
  },
  {
    key: 'bottle',
    label: 'Botol PET',
    bin: 'yellow',
    pts: 25,
    spriteKey: 'trash_bottle',
    tip: 'Botol plastik PET masuk Bak Kuning (Daur Ulang) dan bernilai poin tinggi di Bank Sampah!',
  },
  {
    key: 'can',
    label: 'Kaleng Bekas',
    bin: 'yellow',
    pts: 30,
    spriteKey: 'trash_can',
    tip: 'Kaleng aluminium dapat didaur ulang berulang kali tanpa menurunkan kualitas logamnya.',
  },
  {
    key: 'styro',
    label: 'Styrofoam & Kresek',
    bin: 'red',
    pts: 25,
    spriteKey: 'trash_styro',
    tip: 'Styrofoam sulit terurai alami—pisahkan ke Bak Merah (Residu) agar tidak pecah menjadi mikroplastik.',
  },
  {
    key: 'battery',
    label: 'Baterai B3',
    bin: 'red',
    pts: 40,
    spriteKey: 'trash_battery',
    tip: 'Baterai bekas adalah limbah B3! Pisahkan ke Bak Merah agar logam berat tidak mencemari air.',
  },
];

const STAGES: StageConfig[] = [
  {
    num: 1,
    name: 'Danau Kampung Joglo',
    subtitle: 'Pagi Cerah • Air Tenang • 3 Bak Terpencar',
    mapKey: 'stage1',
    mapUrl: '/images/games/map_danau_jateng.webp',
    atmosphere: 'morning',
    trashCount: 9,
    flowVx: 0,
    spawnPos: { x: 240, y: 98 },
    restSpot: { x: 356, y: 94, label: 'Pos Minum Gardu' },
    bins: [
      { id: 'green', label: 'Bak Hijau (Organik)', x: 96, y: 158, color: '#16a34a' },
      { id: 'yellow', label: 'Bak Kuning (Daur Ulang)', x: 240, y: 66, color: '#eab308' },
      { id: 'red', label: 'Bak Merah (Residu & B3)', x: 382, y: 158, color: '#dc2626' },
    ],
    colliders: [
      { x: 0, y: 0, w: 72, h: 270 },
      { x: 408, y: 0, w: 72, h: 270 },
      { x: 86, y: 10, w: 96, h: 76 },
      { x: 202, y: 0, w: 28, h: 46 },
      { x: 250, y: 0, w: 28, h: 46 },
      { x: 332, y: 14, w: 70, h: 66 },
      { x: 296, y: 110, w: 38, h: 22 },
      { x: 0, y: 248, w: 480, h: 22 },
    ],
    isWater: (x, y) => {
      if (x >= 224 && x <= 256 && y >= 86 && y <= 122) return false; // Wooden pier
      const nx = (x - 240) / 110;
      const ny = (y - 172) / 62;
      return nx * nx + ny * ny <= 1;
    },
    waterBounds: { x: 132, y: 112, w: 216, h: 120 },
    waterMaskBand: { minY: 96, maxY: 242 },
    careCoords: {
      ecoenzyme: { x: 192, y: 162 },
      lotus: { x: 286, y: 168 },
      fish: { x: 240, y: 204 },
    },
    greeting: 'Selamat pagi, Relawan! Pilah sampah danau ke 3 bak warna yang tersebar di sisi Barat, Utara, dan Timur!',
    outro: 'Terima kasih, Relawan! Air Danau Kampung Joglo kembali jernih dan ikan-ikan mulai berenang lagi.',
  },
  {
    num: 2,
    name: 'Kali Kota Nusantara',
    subtitle: 'Senja Emas • Arus Kali Pelan • Jembatan Kota',
    mapKey: 'stage2',
    mapUrl: '/images/games/map_kali_kota.webp',
    atmosphere: 'sunset',
    trashCount: 12,
    flowVx: 10,
    spawnPos: { x: 240, y: 84 },
    restSpot: { x: 158, y: 80, label: 'Pos Minum Warung' },
    bins: [
      { id: 'green', label: 'Bak Hijau (Organik)', x: 64, y: 84, color: '#16a34a' },
      { id: 'yellow', label: 'Bak Kuning (Daur Ulang)', x: 320, y: 84, color: '#eab308' },
      { id: 'red', label: 'Bak Merah (Residu & B3)', x: 344, y: 232, color: '#dc2626' },
    ],
    colliders: [
      { x: 104, y: 0, w: 106, h: 66 },
      { x: 374, y: 0, w: 98, h: 66 },
      { x: 214, y: 94, w: 13, h: 110 },
      { x: 253, y: 94, w: 13, h: 110 },
      { x: 0, y: 222, w: 202, h: 48 },
      { x: 432, y: 202, w: 48, h: 68 },
      { x: 0, y: 0, w: 14, h: 270 },
      { x: 466, y: 0, w: 14, h: 270 },
    ],
    bridgeBand: { minX: 210, maxX: 270, minY: 90, maxY: 208, topExitY: 84, bottomExitY: 214, centerX: 240 },
    isWater: (x, y) => {
      if (x >= 214 && x <= 266) return false; // City footbridge
      return y >= 116 && y <= 194 && x >= 18 && x <= 462;
    },
    waterBounds: { x: 28, y: 122, w: 424, h: 66 },
    waterMaskBand: { minY: 104, maxY: 204 },
    careCoords: {
      ecoenzyme: { x: 126, y: 154 },
      lotus: { x: 356, y: 156 },
      fish: { x: 174, y: 174 },
    },
    greeting: 'Selamat sore! Kali Kota punya arus pelan ke kanan—kejar sampah hanyut dan mampir ke Warung jika energimu menipis!',
    outro: 'Luar biasa! Di bawah cahaya senja, Kali Kota Nusantara kini bersih, lancar, dan bebas bau.',
  },
  {
    num: 3,
    name: 'Sungai Alam Jawa',
    subtitle: 'Gerimis → Cerah • Arus Sungai Deras • Jembatan Bambu',
    mapKey: 'stage3',
    mapUrl: '/images/games/map_sungai_nusantara.webp',
    atmosphere: 'rain',
    trashCount: 15,
    flowVx: 14,
    spawnPos: { x: 240, y: 86 },
    restSpot: { x: 382, y: 94, label: 'Pos Minum Saung' },
    bins: [
      { id: 'green', label: 'Bak Hijau (Organik)', x: 152, y: 96, color: '#16a34a' },
      { id: 'yellow', label: 'Bak Kuning (Daur Ulang)', x: 296, y: 88, color: '#eab308' },
      { id: 'red', label: 'Bak Merah (Residu & B3)', x: 354, y: 228, color: '#dc2626' },
    ],
    colliders: [
      { x: 0, y: 0, w: 184, h: 84 },
      { x: 344, y: 0, w: 136, h: 78 },
      { x: 54, y: 114, w: 26, h: 18 },
      { x: 436, y: 114, w: 28, h: 18 },
      { x: 148, y: 186, w: 20, h: 14 },
      { x: 222, y: 94, w: 8, h: 108 },
      { x: 250, y: 94, w: 8, h: 108 },
      { x: 0, y: 194, w: 108, h: 76 },
      { x: 416, y: 184, w: 64, h: 86 },
      { x: 0, y: 0, w: 14, h: 270 },
      { x: 466, y: 0, w: 14, h: 270 },
    ],
    bridgeBand: { minX: 218, maxX: 262, minY: 90, maxY: 206, topExitY: 84, bottomExitY: 214, centerX: 240 },
    isWater: (x, y) => {
      if (x >= 220 && x <= 260) return false; // Bamboo footbridge
      return y >= 112 && y <= 190 && x >= 18 && x <= 462;
    },
    waterBounds: { x: 28, y: 120, w: 424, h: 64 },
    waterMaskBand: { minY: 102, maxY: 202 },
    careCoords: {
      ecoenzyme: { x: 122, y: 152 },
      lotus: { x: 356, y: 152 },
      fish: { x: 312, y: 170 },
    },
    greeting: 'Hujan gerimis dan arus sungai cukup kuat! Gunakan Power-Up Komunitas & Pos Minum Saung untuk menuntaskan aksi!',
    outro: 'Misi tuntas 100%! Hujan reda, matahari bersinar, dan kupu-kupu kembali menghiasi Sungai Alam Jawa.',
  },
];

const OUTFITS: { id: VolunteerOutfitId; label: string }[] = [
  { id: 'green', label: 'Hijau' },
  { id: 'blue', label: 'Biru' },
  { id: 'orange', label: 'Oranye' },
  { id: 'yellow', label: 'Kuning' },
];

const UPGRADE_CATALOG: {
  key: keyof MiniGameUpgrades;
  name: string;
  spriteKey: string;
  costs: number[]; // Lv1->2, Lv2->3
  descByLevel: string[];
}[] = [
  {
    key: 'bagLevel',
    name: 'Karung Pilah',
    spriteKey: 'pu_net',
    costs: [250, 550],
    descByLevel: ['Kapasitas 2 slot (Bawaan)', 'Kapasitas 4 slot angkut', 'Kapasitas 6 slot Jumbo!'],
  },
  {
    key: 'bootsLevel',
    name: 'Boots Anti-Arus',
    spriteKey: 'pu_boots',
    costs: [200, 450],
    descByLevel: ['Kecepatan air standar', 'Lebih lincah & tahan arus', 'Bebas hambatan di air!'],
  },
  {
    key: 'energyLevel',
    name: 'Tumbler Hemat Energi',
    spriteKey: 'rest_drink',
    costs: [200, 450],
    descByLevel: ['Konsumsi energi standar', 'Hemat energi 25%', 'Hemat energi 45%!'],
  },
];

const JOURNAL_ENTRIES: { id: string; name: string; category: string; spriteKey: string; fact: string }[] = [
  { id: 'trash_banana', name: 'Kulit Pisang', category: 'Bak Hijau • Organik', spriteKey: 'trash_banana', fact: 'Sisa buah & dapur dapat difermentasi menjadi kompos atau cairan Eco-Enzyme.' },
  { id: 'trash_leaves', name: 'Daun Basah', category: 'Bak Hijau • Organik', spriteKey: 'trash_leaves', fact: 'Tumpukan daun menyumbat arus sungai, namun kaya karbon untuk pupuk alami.' },
  { id: 'trash_bottle', name: 'Botol PET', category: 'Bak Kuning • Daur Ulang', spriteKey: 'trash_bottle', fact: 'Botol PET bersih bisa didaur ulang menjadi serat kain dan bernilai tinggi di Bank Sampah.' },
  { id: 'trash_can', name: 'Kaleng Bekas', category: 'Bak Kuning • Daur Ulang', spriteKey: 'trash_can', fact: 'Aluminium dapat didaur ulang berkali-kali dengan hemat energi hingga 95%.' },
  { id: 'trash_styro', name: 'Styrofoam & Kresek', category: 'Bak Merah • Residu', spriteKey: 'trash_styro', fact: 'Styrofoam sangat sulit terurai dan mudah pecah menjadi mikroplastik berbahaya.' },
  { id: 'trash_battery', name: 'Baterai B3', category: 'Bak Merah • Limbah B3', spriteKey: 'trash_battery', fact: 'Satu baterai bekas dapat mencemari ribuan liter air tanah bila dibuang ke sungai.' },
  { id: 'care_ecoenzyme', name: 'Eco-Enzyme', category: 'Perawatan Air', spriteKey: 'care_ecoenzyme', fact: 'Cairan fermentasi kulit buah membantu mengurai residu organik dan bau lumpur alami.' },
  { id: 'care_lotus', name: 'Teratai Fitoremediasi', category: 'Perawatan Air', spriteKey: 'care_lotus', fact: 'Akar teratai menyaring polutan mikro dan membantu menambah oksigen terlarut di air.' },
  { id: 'care_fish_bucket', name: 'Bibit Ikan Wader', category: 'Pemulihan Fauna', spriteKey: 'care_fish_bucket', fact: 'Penebaran benih ikan lokal menjaga rantai makanan dan mengendalikan jentik nyamuk.' },
  { id: 'fauna_fish', name: 'Ikan Wader Nusantara', category: 'Ekosistem Pulih', spriteKey: 'fauna_fish', fact: 'Ikan wader adalah bio-indikator alami: hanya hidup subur di perairan yang bersih.' },
  { id: 'fauna_butterfly', name: 'Kupu-Kupu Kampung', category: 'Ekosistem Pulih', spriteKey: 'fauna_butterfly', fact: 'Kembalinya kupu-kupu menandakan tepian sungai dan vegetasi lokal kembali sehat.' },
  { id: 'rest_drink', name: 'Pos Minum Warga', category: 'Aksi Komunitas', spriteKey: 'rest_drink', fact: 'Semangat gotong royong dan hidrasi menjaga relawan tetap bugar saat kerja bakti.' },
];

function buildWaterMaskCanvas(img: HTMLImageElement, minY: number, maxY: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = CANVAS_W;
  c.height = CANVAS_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
  const imgData = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  const data = imgData.data;

  for (let y = 0; y < CANVAS_H; y++) {
    const inBand = y >= minY && y <= maxY;
    for (let x = 0; x < CANVAS_W; x++) {
      const i = (y * CANVAS_W + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Exact turquoise/blue water pixels on our Stardew maps (excludes warm bridges, sand, rocks & grass)
      const isWaterPixel = inBand && b > r + 14 && g > r + 8 && b > 105;
      if (isWaterPixel) {
        data[i] = 114;
        data[i + 1] = 90;
        data[i + 2] = 46;
        data[i + 3] = 255;
      } else {
        data[i + 3] = 0;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return c;
}

const bagCapacityForLevel = (lvl: 1 | 2 | 3) => (lvl === 3 ? 6 : lvl === 2 ? 4 : 2);

const rectsOverlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const createCareSpotsForStage = (st: StageConfig): CareSpot[] => [
  {
    step: 'ecoenzyme',
    label: 'Tuang Eco-Enzyme',
    spriteKey: 'care_ecoenzyme',
    x: st.careCoords.ecoenzyme.x,
    y: st.careCoords.ecoenzyme.y,
    eduText: 'Eco-Enzyme dari fermentasi kulit buah membantu mengurai lumpur organik dan menghilangkan bau air secara alami.',
    done: false,
  },
  {
    step: 'lotus',
    label: 'Tanam Teratai',
    spriteKey: 'care_lotus',
    x: st.careCoords.lotus.x,
    y: st.careCoords.lotus.y,
    eduText: 'Akar tanaman air seperti teratai melakukan fitoremediasi—menyaring polutan mikro dan menambah oksigen terlarut.',
    done: false,
  },
  {
    step: 'fish',
    label: 'Tebar Bibit Ikan',
    spriteKey: 'care_fish_bucket',
    x: st.careCoords.fish.x,
    y: st.careCoords.fish.y,
    eduText: 'Kembalinya ikan wader lokal menandakan kualitas ekosistem perairan sudah pulih dan seimbang kembali!',
    done: false,
  },
];

export const BersihKaliPixelGame: React.FC<BersihKaliPixelGameProps> = ({
  userId,
  userName,
  isDesktop = true,
  onBack,
  onPointsEarned,
}) => {
  const gameContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const joystickRef = useRef<HTMLDivElement | null>(null);
  const joyActiveRef = useRef(false);
  const isPointerDraggingRef = useRef(false);
  const mapImgsRef = useRef<Record<string, HTMLImageElement>>({});
  const waterMasksRef = useRef<Record<string, HTMLCanvasElement>>({});
  const [mapsReady, setMapsReady] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isNarrowScreen, setIsNarrowScreen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const isCompactMobile = !isDesktop || isNarrowScreen;

  const [stats, setStats] = useState<MiniGameStats>(createDefaultMiniGameStats);
  const [selectedOutfit, setSelectedOutfit] = useState<VolunteerOutfitId>('green');
  const [selectedStageNum, setSelectedStageNum] = useState<1 | 2 | 3>(1);
  const [startTab, setStartTab] = useState<'play' | 'workshop' | 'journal'>('play');
  const [selectedJournalId, setSelectedJournalId] = useState<string>('trash_bottle');
  const [upgradeNotice, setUpgradeNotice] = useState<string>('');
  const [muted, setMuted] = useState(false);

  const [screen, setScreen] = useState<'start' | 'playing' | 'win'>('start');
  const [phase, setPhase] = useState<1 | 2>(1);
  const [hudScore, setHudScore] = useState(0);
  const [hudCombo, setHudCombo] = useState(1);
  const [hudTrashLeft, setHudTrashLeft] = useState(0);
  const [hudClarity, setHudClarity] = useState(0);
  const [hudEnergy, setHudEnergy] = useState(100);
  const [hudBag, setHudBag] = useState<TrashSpec[]>([]);
  const [hudMaxBag, setHudMaxBag] = useState(2);
  const [activePowerUps, setActivePowerUps] = useState<{ boots: number; net: number; npc: number }>({
    boots: 0,
    net: 0,
    npc: 0,
  });
  const [eduBanner, setEduBanner] = useState<{ title: string; text: string } | null>(null);
  const [winSummary, setWinSummary] = useState<{
    stage: StageConfig;
    score: number;
    stars: 1 | 2 | 3;
    trashCleaned: number;
    estimatedNp: number;
    coinsEarned: number;
    remainingCap: number;
    isNewBest: boolean;
  } | null>(null);

  const outfitPreviewUrls = useMemo(
    () => ({
      green: getSpriteDataUrl('volunteer', 'green', 3),
      blue: getSpriteDataUrl('volunteer', 'blue', 3),
      orange: getSpriteDataUrl('volunteer', 'orange', 3),
      yellow: getSpriteDataUrl('volunteer', 'yellow', 3),
    }),
    []
  );

  const portraitUrl = useMemo(() => getPortraitDataUrl(selectedOutfit), [selectedOutfit]);

  const gameRef = useRef({
    running: false,
    stageIdx: 0,
    phase: 1 as 1 | 2,
    score: 0,
    combo: 1,
    wrongDrops: 0,
    elapsedSec: 0,
    totalInitialTrash: 9,
    droppedTrash: 0,
    bagsDropped: 0,
    energy: 100,
    outfit: 'green' as VolunteerOutfitId,
    upgrades: { bagLevel: 1 as 1 | 2 | 3, bootsLevel: 1 as 1 | 2 | 3, energyLevel: 1 as 1 | 2 | 3 },
    collectedCounts: {} as Record<string, number>,
    player: {
      x: 240,
      y: 98,
      dir: 'down' as FacingDir,
      walkPhase: 0,
      moving: false,
      pickupTimer: 0,
      liftedSpriteKey: '' as string,
      bag: [] as TrashSpec[],
      maxBag: 2,
      target: null as { x: number; y: number } | null,
    },
    keys: { up: false, down: false, left: false, right: false },
    joyVec: { vx: 0, vy: 0 },
    trash: [] as TrashEntity[],
    careSpots: [] as CareSpot[],
    powerUps: [] as PowerUpEntity[],
    powerUpSpawnTimer: 6,
    activeTimers: { boots: 0, net: 0, npc: 0 },
    npc: {
      active: false,
      x: 240,
      y: 58,
      dir: 'down' as FacingDir,
      walkPhase: 0,
      carrying: null as TrashSpec | null,
      stuckTimer: 0,
      lastX: 240,
      lastY: 58,
      detourTimer: 0,
      detourX: 240,
      detourY: 84,
    },
    fish: [] as { x: number; y: number; vx: number }[],
    butterflies: [] as { x: number; y: number; vx: number; vy: number; color: string; wing: number }[],
    rain: [] as { x: number; y: number; speed: number }[],
    smoke: [] as { x: number; y: number; alpha: number; size: number }[],
    particles: [] as { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number }[],
    dropArcs: [] as DropArc[],
    pops: [] as { x: number; y: number; text: string; life: number; color: string }[],
    lastWrongToastAt: 0,
    lastSplashAt: 0,
    lastRestAt: 0,
    tickTime: 0,
  });

  useEffect(() => {
    let active = true;
    getMiniGameStats(userId).then((loaded) => {
      if (!active) return;
      setStats(loaded);
      setSelectedOutfit(loaded.preferredOutfit || 'green');
      gameRef.current.outfit = loaded.preferredOutfit || 'green';
      gameRef.current.upgrades = loaded.upgrades;
      setHudMaxBag(bagCapacityForLevel(loaded.upgrades.bagLevel));
    });
    return () => {
      active = false;
    };
  }, [userId]);

  // Preload all 3 native 480x270 stage maps
  useEffect(() => {
    let cancelled = false;
    let done = 0;
    STAGES.forEach((st) => {
      const img = new Image();
      img.src = st.mapUrl;
      img.onload = () => {
        if (cancelled) return;
        mapImgsRef.current[st.mapKey] = img;
        waterMasksRef.current[st.mapKey] = buildWaterMaskCanvas(
          img,
          st.waterMaskBand.minY,
          st.waterMaskBand.maxY
        );
        done += 1;
        if (done >= STAGES.length) setMapsReady(true);
      };
      img.onerror = () => {
        if (cancelled) return;
        done += 1;
        if (done >= STAGES.length) setMapsReady(true);
      };
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const showEdu = useCallback((title: string, text: string) => {
    setEduBanner({ title, text });
  }, []);

  const syncHudFromRef = useCallback(() => {
    const g = gameRef.current;
    const phase1Pct = g.totalInitialTrash > 0 ? (g.droppedTrash / g.totalInitialTrash) * 70 : 70;
    const doneCare = g.careSpots.filter((c) => c.done).length;
    const phase2Pct = g.careSpots.length > 0 ? (doneCare / g.careSpots.length) * 30 : 0;
    setPhase(g.phase);
    setHudScore(g.score);
    setHudCombo(g.combo);
    setHudTrashLeft(g.trash.length);
    setHudClarity(Math.min(100, Math.round(phase1Pct + phase2Pct)));
    setHudEnergy(Math.round(g.energy));
    setHudBag([...g.player.bag]);
    setActivePowerUps({
      boots: Math.ceil(g.activeTimers.boots),
      net: Math.ceil(g.activeTimers.net),
      npc: Math.ceil(g.activeTimers.npc),
    });
  }, []);

  const finishStage = useCallback(async () => {
    const g = gameRef.current;
    g.running = false;
    retroAudio.playStageWin();
    const st = STAGES[g.stageIdx];
    const stars: 1 | 2 | 3 =
      g.wrongDrops <= 1 && g.elapsedSec <= 105 ? 3 : g.wrongDrops <= 4 ? 2 : 1;

    const sessionCounts: Record<string, number> = {
      ...g.collectedCounts,
      fauna_fish: (g.collectedCounts.fauna_fish || 0) + 1,
      fauna_butterfly: (g.collectedCounts.fauna_butterfly || 0) + 1,
    };

    const outcome = await recordMiniGameSession(userId, {
      stageNum: st.num,
      score: g.score,
      trashCleaned: g.totalInitialTrash,
      bagsDropped: Math.max(1, g.bagsDropped),
      stars,
      outfit: g.outfit,
      collectedCounts: sessionCounts,
    });
    setStats(outcome.stats);
    if (outcome.estimatedRewardPoints > 0 && onPointsEarned) {
      onPointsEarned(outcome.estimatedRewardPoints);
    }
    setWinSummary({
      stage: st,
      score: g.score,
      stars,
      trashCleaned: g.totalInitialTrash,
      estimatedNp: outcome.estimatedRewardPoints,
      coinsEarned: outcome.coinsEarned,
      remainingCap: outcome.remainingDailyCap,
      isNewBest: outcome.isNewBestScore,
    });
    setScreen('win');
  }, [userId, onPointsEarned]);

  const startStage = useCallback(
    (stageNum: 1 | 2 | 3) => {
      const st = STAGES[stageNum - 1];
      const g = gameRef.current;
      g.stageIdx = stageNum - 1;
      g.phase = 1;
      g.score = 0;
      g.combo = 1;
      g.wrongDrops = 0;
      g.elapsedSec = 0;
      g.totalInitialTrash = st.trashCount;
      g.droppedTrash = 0;
      g.bagsDropped = 0;
      g.energy = 100;
      g.outfit = selectedOutfit;
      g.upgrades = stats.upgrades;
      g.collectedCounts = {};
      const cap = bagCapacityForLevel(stats.upgrades.bagLevel);
      setHudMaxBag(cap);
      g.player = {
        x: st.spawnPos.x,
        y: st.spawnPos.y,
        dir: 'down',
        walkPhase: 0,
        moving: false,
        pickupTimer: 0,
        liftedSpriteKey: '',
        bag: [],
        maxBag: cap,
        target: null,
      };
      g.activeTimers = { boots: 0, net: 0, npc: 0 };
      g.joyVec = { vx: 0, vy: 0 };
      setJoyKnob({ x: 0, y: 0 });
      g.npc = {
        active: false,
        x: st.spawnPos.x,
        y: st.spawnPos.y - 12,
        dir: 'down',
        walkPhase: 0,
        carrying: null,
        stuckTimer: 0,
        lastX: st.spawnPos.x,
        lastY: st.spawnPos.y - 12,
        detourTimer: 0,
        detourX: st.spawnPos.x,
        detourY: st.spawnPos.y,
      };
      g.powerUps = [];
      g.powerUpSpawnTimer = 5.5;
      g.particles = [];
      g.dropArcs = [];
      g.pops = [];
      g.careSpots = createCareSpotsForStage(st);

      // Spawn trash inside stage's water area avoiding colliders
      const piles: TrashEntity[] = [];
      const wb = st.waterBounds;
      for (let i = 0; i < st.trashCount; i++) {
        let tx = wb.x + wb.w / 2;
        let ty = wb.y + wb.h / 2;
        let tries = 0;
        do {
          tx = wb.x + 12 + Math.random() * Math.max(20, wb.w - 24);
          ty = wb.y + 8 + Math.random() * Math.max(20, wb.h - 16);
          tries += 1;
        } while (
          tries < 60 &&
          (!st.isWater(tx, ty) ||
            st.colliders.some((c) => rectsOverlap({ x: tx - 8, y: ty - 8, w: 16, h: 16 }, c)) ||
            piles.some((p) => Math.hypot(p.x - tx, p.y - ty) < 22))
        );
        piles.push({
          id: i + 1,
          spec: TRASH_SPECS[i % TRASH_SPECS.length],
          x: Math.round(tx),
          y: Math.round(ty),
          bob: Math.random() * Math.PI * 2,
        });
      }
      g.trash = piles;

      // Fish inside stage's water
      g.fish = Array.from({ length: 7 }, (_, i) => {
        const fx = wb.x + 28 + ((i * 57) % Math.max(40, wb.w - 56));
        const fy = wb.y + 14 + ((i * 19) % Math.max(20, wb.h - 28));
        return { x: fx, y: fy, vx: (i % 2 === 0 ? 1 : -1) * (12 + Math.random() * 10) };
      });

      g.butterflies = Array.from({ length: 5 }, (_, i) => ({
        x: 70 + i * 80,
        y: 60 + (i % 3) * 65,
        vx: (i % 2 === 0 ? 1 : -1) * 16,
        vy: (i % 2 === 0 ? -1 : 1) * 10,
        color: ['#f472b6', '#fde047', '#38bdf8', '#fb923c', '#a78bfa'][i],
        wing: Math.random() * 6,
      }));

      g.rain = Array.from({ length: 52 }, () => ({
        x: Math.random() * CANVAS_W,
        y: Math.random() * CANVAS_H,
        speed: 145 + Math.random() * 65,
      }));

      g.smoke = Array.from({ length: 4 }, (_, i) => ({
        x: 132 + (i % 2) * 2,
        y: 22 - i * 5,
        alpha: 0.5 - i * 0.1,
        size: 2 + i,
      }));

      g.running = true;
      setSelectedStageNum(stageNum);
      setWinSummary(null);
      setScreen('playing');
      showEdu(`Stage ${st.num}: ${st.name}`, st.greeting);
      syncHudFromRef();
    },
    [selectedOutfit, showEdu, stats.upgrades, syncHudFromRef]
  );

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!gameRef.current.running) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        gameRef.current.player.target = null;
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') gameRef.current.keys.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') gameRef.current.keys.down = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') gameRef.current.keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') gameRef.current.keys.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') gameRef.current.keys.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') gameRef.current.keys.down = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') gameRef.current.keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') gameRef.current.keys.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main 60fps Pixel-Perfect Engine
  useEffect(() => {
    let rafId = 0;
    let lastTs = 0;
    let hudTimer = 0;

    const spawnParticles = (x: number, y: number, color: string, count = 6) => {
      const g = gameRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const sp = 18 + Math.random() * 28;
        g.particles.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          life: 0.4 + Math.random() * 0.2,
          color,
          size: 2,
        });
      }
    };

    const getSolidColliders = (st: StageConfig): Rect[] => {
      const binRects = st.bins.map((b) => ({ x: b.x - 6, y: b.y - 10, w: 12, h: 10 }));
      return [...st.colliders, ...binRects];
    };

    // Axis-separated Stardew-style sliding collision using 10x6 foot hitbox
    const moveWithCollisions = (
      currX: number,
      currY: number,
      dx: number,
      dy: number,
      solids: Rect[]
    ): { x: number; y: number; blocked: boolean } => {
      let nx = Math.max(16, Math.min(CANVAS_W - 16, currX + dx));
      let blocked = false;
      const boxX: Rect = { x: nx - 5, y: currY - 5, w: 10, h: 6 };
      if (solids.some((r) => rectsOverlap(boxX, r))) {
        nx = currX;
        blocked = true;
      }

      let ny = Math.max(24, Math.min(CANVAS_H - 12, currY + dy));
      const boxY: Rect = { x: nx - 5, y: ny - 5, w: 10, h: 6 };
      if (solids.some((r) => rectsOverlap(boxY, r))) {
        ny = currY;
        blocked = true;
      }
      return { x: nx, y: ny, blocked };
    };

    const tick = (ts: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
      lastTs = ts;
      const g = gameRef.current;
      const st = STAGES[g.stageIdx];
      g.tickTime += dt;

      if (g.running) {
        g.elapsedSec += dt;
        const solids = getSolidColliders(st);

        if (g.player.pickupTimer > 0) g.player.pickupTimer = Math.max(0, g.player.pickupTimer - dt);
        if (g.activeTimers.boots > 0) g.activeTimers.boots = Math.max(0, g.activeTimers.boots - dt);
        if (g.activeTimers.net > 0) g.activeTimers.net = Math.max(0, g.activeTimers.net - dt);
        if (g.activeTimers.npc > 0) {
          g.activeTimers.npc = Math.max(0, g.activeTimers.npc - dt);
          if (g.activeTimers.npc === 0) {
            if (g.npc.carrying) {
              const carried = g.npc.carrying;
              const targetBin = st.bins.find((b) => b.id === carried.bin) || st.bins[0];
              g.score += carried.pts;
              g.droppedTrash += 1;
              g.bagsDropped += 1;
              g.dropArcs.push({
                spriteKey: carried.spriteKey,
                sx: g.npc.x,
                sy: g.npc.y - 14,
                tx: targetBin.x,
                ty: targetBin.y - 14,
                t: 0,
                duration: 0.3,
              });
              spawnParticles(targetBin.x, targetBin.y - 6, targetBin.color, 7);
              g.pops.push({ x: targetBin.x, y: targetBin.y - 16, text: `+${carried.pts}`, life: 0.85, color: '#bbf7d0' });
              g.npc.carrying = null;
            }
            g.npc.active = false;
            syncHudFromRef();
          }
        }

        // Player movement + river current drift + energy stamina
        let vx = 0;
        let vy = 0;
        if (g.keys.left) vx -= 1;
        if (g.keys.right) vx += 1;
        if (g.keys.up) vy -= 1;
        if (g.keys.down) vy += 1;

        if (vx === 0 && vy === 0 && (g.joyVec.vx !== 0 || g.joyVec.vy !== 0)) {
          vx = g.joyVec.vx;
          vy = g.joyVec.vy;
        }

        if (vx === 0 && vy === 0 && g.player.target) {
          const dx = g.player.target.x - g.player.x;
          const dy = g.player.target.y - g.player.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 3) {
            vx = dx / dist;
            vy = dy / dist;
          } else {
            g.player.target = null;
          }
        }

        const inWaterNow = st.isWater(g.player.x, g.player.y);
        g.player.moving = (vx !== 0 || vy !== 0) && g.player.pickupTimer <= 0.05;

        if (g.player.moving) {
          if (Math.abs(vx) > Math.abs(vy)) g.player.dir = vx < 0 ? 'left' : 'right';
          else g.player.dir = vy < 0 ? 'up' : 'down';

          const mag = Math.hypot(vx, vy) || 1;
          const bootsWaterFactor =
            g.upgrades.bootsLevel === 3 ? 1.04 : g.upgrades.bootsLevel === 2 ? 0.92 : 0.8;
          const waterFactor = inWaterNow && g.activeTimers.boots <= 0 ? bootsWaterFactor : 1.04;
          const bagFactor = 1 - g.player.bag.length * 0.035;
          const fatigueFactor = g.energy < 20 ? 0.72 : 1;
          const speed = (g.activeTimers.boots > 0 ? 116 : 94) * waterFactor * bagFactor * fatigueFactor;
          const bootsCurrentFactor =
            g.upgrades.bootsLevel === 3 ? 0 : g.upgrades.bootsLevel === 2 ? 0.2 : 0.45;
          const currentPush = inWaterNow && g.activeTimers.boots <= 0 ? st.flowVx * bootsCurrentFactor : 0;

          const moved = moveWithCollisions(
            g.player.x,
            g.player.y,
            ((vx / mag) * speed + currentPush) * dt,
            (vy / mag) * speed * dt,
            solids
          );
          if (moved.blocked && Math.hypot(moved.x - g.player.x, moved.y - g.player.y) < 0.2) {
            g.player.target = null;
          }
          g.player.x = moved.x;
          g.player.y = moved.y;
          g.player.walkPhase += dt * 9;

          // Gentle stamina drain (reduced by Tumbler Hemat Energi upgrade!)
          const energyMult =
            g.upgrades.energyLevel === 3 ? 0.55 : g.upgrades.energyLevel === 2 ? 0.75 : 1;
          const drain = ((inWaterNow ? 1.8 : 0.7) + g.player.bag.length * 0.3) * energyMult;
          g.energy = Math.max(8, g.energy - drain * dt);

          if (inWaterNow) {
            if (g.tickTime - g.lastSplashAt > 0.36) {
              g.lastSplashAt = g.tickTime;
              retroAudio.playSplash();
            }
            if (Math.random() < 0.3) {
              g.particles.push({
                x: g.player.x + (Math.random() - 0.5) * 8,
                y: g.player.y,
                vx: (Math.random() - 0.5) * 10,
                vy: -6 - Math.random() * 8,
                life: 0.3,
                color: 'rgba(255,255,255,0.85)',
                size: 1.5,
              });
            }
          }
        } else {
          // Slight passive energy recovery when standing still on land
          if (!inWaterNow) g.energy = Math.min(100, g.energy + 3.5 * dt);
        }

        // Pos Minum (Rest Spot) instant Energy Refill!
        if (Math.hypot(st.restSpot.x - g.player.x, st.restSpot.y - g.player.y) < 18) {
          if (g.energy < 96 && g.tickTime - g.lastRestAt > 1.5) {
            g.lastRestAt = g.tickTime;
            g.energy = 100;
            g.collectedCounts.rest_drink = (g.collectedCounts.rest_drink || 0) + 1;
            retroAudio.playEnergyRefill();
            spawnParticles(st.restSpot.x, st.restSpot.y - 4, '#38bdf8', 9);
            g.pops.push({ x: st.restSpot.x, y: st.restSpot.y - 12, text: 'ENERGI 100%!', life: 0.9, color: '#bae6fd' });
            showEdu(st.restSpot.label, 'Segar kembali! Istirahat dan hidrasi penting saat kerja bakti membersihkan sungai.');
            syncHudFromRef();
          }
        }

        if (g.phase === 1) {
          // Drift trash gently with stage river current (Stage 2 & 3)
          if (st.flowVx > 0) {
            g.trash.forEach((tr) => {
              const nextX = tr.x + st.flowVx * dt;
              const hitSolid = solids.some((r) => rectsOverlap({ x: nextX - 6, y: tr.y - 6, w: 12, h: 12 }, r));
              if (nextX < st.waterBounds.x + st.waterBounds.w - 10 && !hitSolid && st.isWater(nextX, tr.y)) {
                tr.x = nextX;
              } else if (nextX >= st.waterBounds.x + st.waterBounds.w - 12) {
                // Loop softly back upstream so trash never gets trapped/lost
                const wrapX = st.waterBounds.x + 12;
                if (st.isWater(wrapX, tr.y)) tr.x = wrapX;
              }
            });
          }

          // Spawn community power-ups
          g.powerUpSpawnTimer -= dt;
          if (g.powerUpSpawnTimer <= 0 && g.powerUps.length === 0 && g.trash.length >= 3) {
            g.powerUpSpawnTimer = 14;
            const pool: { key: PowerUpKey; label: string }[] = [
              { key: 'boots', label: 'Boots Cepat' },
              { key: 'net', label: 'Jaring Magnet' },
              { key: 'npc', label: 'Relawan NPC' },
            ];
            const pick = pool[Math.floor(Math.random() * pool.length)];
            const px = st.waterBounds.x + 28 + Math.random() * Math.max(40, st.waterBounds.w - 56);
            const py = st.waterBounds.y + 14 + Math.random() * Math.max(24, st.waterBounds.h - 28);
            if (!solids.some((r) => rectsOverlap({ x: px - 8, y: py - 8, w: 16, h: 16 }, r))) {
              g.powerUps.push({ id: Date.now(), key: pick.key, label: pick.label, x: Math.round(px), y: Math.round(py), ttl: 12 });
            }
          }

          // Power-up collision
          for (let i = g.powerUps.length - 1; i >= 0; i--) {
            const pu = g.powerUps[i];
            pu.ttl -= dt;
            if (pu.ttl <= 0) {
              g.powerUps.splice(i, 1);
              continue;
            }
            if (Math.hypot(pu.x - g.player.x, pu.y - g.player.y) < 18) {
              g.powerUps.splice(i, 1);
              retroAudio.playPowerUp();
              spawnParticles(pu.x, pu.y, '#fde047', 10);
              if (pu.key === 'boots') {
                g.activeTimers.boots = 10;
                g.pops.push({ x: pu.x, y: pu.y - 10, text: 'BOOTS 10s!', life: 0.9, color: '#fef08a' });
                showEdu('Power-Up: Boots Cepat', 'Langkahmu di dalam air bebas hambatan dan tidak terdorong arus selama 10 detik!');
              } else if (pu.key === 'net') {
                g.activeTimers.net = 8;
                g.pops.push({ x: pu.x, y: pu.y - 10, text: 'MAGNET 8s!', life: 0.9, color: '#bae6fd' });
                showEdu('Power-Up: Jaring Tarik', 'Sampah di sekitar otomatis tertarik mendekat ke arahmu selama 8 detik!');
              } else {
                g.activeTimers.npc = 12;
                g.npc = {
                  active: true,
                  x: st.spawnPos.x,
                  y: st.spawnPos.y,
                  dir: 'down',
                  walkPhase: 0,
                  carrying: null,
                  stuckTimer: 0,
                  lastX: st.spawnPos.x,
                  lastY: st.spawnPos.y,
                  detourTimer: 0,
                  detourX: st.spawnPos.x,
                  detourY: st.spawnPos.y,
                };
                g.pops.push({ x: pu.x, y: pu.y - 10, text: 'RELAWAN NPC!', life: 1.0, color: '#a7f3d0' });
                showEdu('Aksi Komunitas!', 'Teman relawan ikut turun ke sungai membantu mengangkut dan memilah sampah!');
              }
              syncHudFromRef();
            }
          }

          // Magnet net attraction
          if (g.activeTimers.net > 0 && g.player.bag.length < g.player.maxBag) {
            g.trash.forEach((tr) => {
              const dx = g.player.x - tr.x;
              const dy = g.player.y - tr.y;
              const d = Math.hypot(dx, dy);
              if (d < 85 && d > 5) {
                tr.x += (dx / d) * 76 * dt;
                tr.y += (dy / d) * 76 * dt;
              }
            });
          }

          // Player pickup trash (triggers Stardew overhead pickup pose!)
          for (let i = g.trash.length - 1; i >= 0; i--) {
            const tr = g.trash[i];
            if (Math.hypot(tr.x - g.player.x, tr.y - g.player.y) < 17) {
              if (g.player.bag.length < g.player.maxBag) {
                g.player.bag.push(tr.spec);
                g.collectedCounts[tr.spec.spriteKey] = (g.collectedCounts[tr.spec.spriteKey] || 0) + 1;
                g.player.pickupTimer = 0.24;
                g.player.liftedSpriteKey = tr.spec.spriteKey;
                g.trash.splice(i, 1);
                retroAudio.playPickup();
                spawnParticles(tr.x, tr.y, '#ffffff', 5);
                g.pops.push({ x: tr.x, y: tr.y - 8, text: '+1', life: 0.7, color: '#fef9c3' });
                if (g.player.bag.length === g.player.maxBag) {
                  showEdu(
                    `Karung Penuh (${g.player.maxBag}/${g.player.maxBag})!`,
                    'Bawa ke Bak Hijau, Kuning, atau Merah yang tersebar di peta sesuai titik warna slot!'
                  );
                }
                syncHudFromRef();
              } else if (g.tickTime - g.lastWrongToastAt > 2.2) {
                g.lastWrongToastAt = g.tickTime;
                showEdu('Karung Penuh!', 'Setor dulu sampah di karungmu ke Bak Hijau, Kuning, atau Merah yang sesuai.');
              }
            }
          }

          // Player drop at 3 Scattered Bins (with curved item drop arc!)
          if (g.player.bag.length > 0) {
            for (const bin of st.bins) {
              if (Math.hypot(bin.x - g.player.x, bin.y - g.player.y) < 25) {
                const matching = g.player.bag.filter((item) => item.bin === bin.id);
                if (matching.length > 0) {
                  g.player.bag = g.player.bag.filter((item) => item.bin !== bin.id);
                  g.droppedTrash += matching.length;
                  g.bagsDropped += 1;
                  const basePts = matching.reduce((s, it) => s + it.pts, 0);
                  const gain = basePts * g.combo;
                  g.score += gain;
                  g.combo = Math.min(5, g.combo + 1);
                  retroAudio.playDropSuccess(g.combo);
                  matching.forEach((it, idx) => {
                    g.dropArcs.push({
                      spriteKey: it.spriteKey,
                      sx: g.player.x,
                      sy: g.player.y - 16,
                      tx: bin.x,
                      ty: bin.y - 14,
                      t: -idx * 0.06,
                      duration: 0.28,
                    });
                  });
                  spawnParticles(bin.x, bin.y - 8, bin.color, 9);
                  g.pops.push({ x: bin.x, y: bin.y - 18, text: `+${gain}`, life: 0.9, color: '#a7f3d0' });
                  showEdu(`Tersetor ke ${bin.label}`, matching[0].tip);
                  syncHudFromRef();
                } else if (g.tickTime - g.lastWrongToastAt > 1.8) {
                  g.lastWrongToastAt = g.tickTime;
                  g.wrongDrops += 1;
                  g.combo = 1;
                  retroAudio.playDropWrong();
                  g.pops.push({ x: bin.x, y: bin.y - 16, text: 'Beda Bak!', life: 0.8, color: '#fca5a5' });
                  const neededBin = st.bins.find((b) => b.id === g.player.bag[0].bin);
                  showEdu(
                    'Periksa Warna Bak!',
                    `Item "${g.player.bag[0].label}" seharusnya masuk ke ${neededBin?.label || 'bak yang sesuai'}.`
                  );
                  syncHudFromRef();
                }
              }
            }
          }

          // NPC Volunteer Helper AI (bridge-aware waypoint routing + unstuck fallback)
          if (g.npc.active) {
            g.npc.walkPhase += dt * 9;

            const getNpcWaypoint = (tx: number, ty: number): { x: number; y: number } => {
              const b = st.bridgeBand;
              if (!b) return { x: tx, y: ty };

              const inBridgeX = g.npc.x >= b.minX && g.npc.x <= b.maxX;
              const targetOutsideX = tx < b.minX || tx > b.maxX;
              const onBridgeY = g.npc.y >= b.minY - 2 && g.npc.y <= b.maxY + 2;

              // Case 1: NPC is in the bridge X-column and target is to the left or right of the bridge.
              // Exit vertically if inside bridge Y, then walk purely horizontally along the bank until clear of the bridge posts!
              if (inBridgeX && targetOutsideX) {
                const topCost = Math.abs(g.npc.y - b.topExitY) + Math.abs(ty - b.topExitY);
                const botCost = Math.abs(g.npc.y - b.bottomExitY) + Math.abs(ty - b.bottomExitY);
                const exitY = topCost <= botCost ? b.topExitY : b.bottomExitY;
                if (onBridgeY) {
                  return { x: b.centerX, y: exitY };
                }
                // Already on north or south bank: clear the bridge X-column horizontally first (prevents diagonal clipping/ping-pong!)
                const clearX = tx < b.centerX ? b.minX - 10 : b.maxX + 10;
                const bankY = g.npc.y < (b.minY + b.maxY) * 0.5 ? b.topExitY : b.bottomExitY;
                return { x: clearX, y: bankY };
              }

              // Case 2: NPC is on one side of the bridge and target is on the opposite side.
              const crossesBridgeX =
                (g.npc.x < b.minX && tx > b.maxX) || (g.npc.x > b.maxX && tx < b.minX);
              const midY = (g.npc.y + ty) * 0.5;
              const hitsBridgeY =
                (g.npc.y >= b.minY - 4 && g.npc.y <= b.maxY + 4) ||
                (ty >= b.minY - 4 && ty <= b.maxY + 4) ||
                (midY >= b.minY - 4 && midY <= b.maxY + 4);
              if (crossesBridgeX && hitsBridgeY) {
                const topCost = Math.abs(g.npc.y - b.topExitY) + Math.abs(ty - b.topExitY);
                const botCost = Math.abs(g.npc.y - b.bottomExitY) + Math.abs(ty - b.bottomExitY);
                const exitY = topCost <= botCost ? b.topExitY : b.bottomExitY;
                if (Math.abs(g.npc.y - exitY) > 6) {
                  return { x: g.npc.x, y: exitY };
                }
                const clearX = tx < b.centerX ? b.minX - 10 : b.maxX + 10;
                return { x: clearX, y: exitY };
              }

              return { x: tx, y: ty };
            };

            const steerNpcToward = (tx: number, ty: number, speed: number) => {
              let wp = getNpcWaypoint(tx, ty);
              if (g.npc.detourTimer > 0) {
                g.npc.detourTimer = Math.max(0, g.npc.detourTimer - dt);
                wp = { x: g.npc.detourX, y: g.npc.detourY };
              }
              const sdx = wp.x - g.npc.x;
              const sdy = wp.y - g.npc.y;
              const sd = Math.hypot(sdx, sdy);
              if (sd > 1) {
                g.npc.dir = Math.abs(sdx) > Math.abs(sdy) ? (sdx < 0 ? 'left' : 'right') : sdy < 0 ? 'up' : 'down';
                const m = moveWithCollisions(g.npc.x, g.npc.y, (sdx / sd) * speed * dt, (sdy / sd) * speed * dt, st.colliders);
                g.npc.x = m.x;
                g.npc.y = m.y;
              }
              g.npc.stuckTimer += dt;
              if (g.npc.stuckTimer >= 0.35) {
                const moved = Math.hypot(g.npc.x - g.npc.lastX, g.npc.y - g.npc.lastY);
                if (moved < 2.5) {
                  const b = st.bridgeBand;
                  const escapeY = g.npc.y < 150 ? (b ? b.topExitY : 84) : (b ? b.bottomExitY : 214);
                  const escapeX =
                    b && g.npc.x >= b.minX && g.npc.x <= b.maxX
                      ? b.centerX
                      : g.npc.x < 240
                        ? Math.max(36, g.npc.x - 18)
                        : Math.min(CANVAS_W - 36, g.npc.x + 18);
                  g.npc.detourX = escapeX;
                  g.npc.detourY = escapeY;
                  g.npc.detourTimer = 0.6;
                }
                g.npc.lastX = g.npc.x;
                g.npc.lastY = g.npc.y;
                g.npc.stuckTimer = 0;
              }
            };

            if (!g.npc.carrying) {
              if (g.trash.length > 0) {
                let nearest = g.trash[0];
                let minD = Math.hypot(nearest.x - g.npc.x, nearest.y - g.npc.y);
                for (const tr of g.trash) {
                  const d = Math.hypot(tr.x - g.npc.x, tr.y - g.npc.y);
                  if (d < minD) {
                    minD = d;
                    nearest = tr;
                  }
                }
                if (minD > 12) {
                  steerNpcToward(nearest.x, nearest.y, 78);
                } else {
                  g.npc.carrying = nearest.spec;
                  g.collectedCounts[nearest.spec.spriteKey] = (g.collectedCounts[nearest.spec.spriteKey] || 0) + 1;
                  g.trash = g.trash.filter((t) => t.id !== nearest.id);
                  spawnParticles(nearest.x, nearest.y, '#a7f3d0', 5);
                  syncHudFromRef();
                }
              }
            } else {
              const targetBin = st.bins.find((b) => b.id === g.npc.carrying?.bin) || st.bins[0];
              const dist = Math.hypot(targetBin.x - g.npc.x, targetBin.y - g.npc.y);
              if (dist > 18) {
                steerNpcToward(targetBin.x, targetBin.y, 82);
              } else {
                const gain = g.npc.carrying.pts;
                g.score += gain;
                g.droppedTrash += 1;
                g.bagsDropped += 1;
                retroAudio.playDropSuccess(1);
                spawnParticles(targetBin.x, targetBin.y - 6, targetBin.color, 7);
                g.pops.push({ x: targetBin.x, y: targetBin.y - 16, text: `+${gain}`, life: 0.85, color: '#bbf7d0' });
                g.npc.carrying = null;
                syncHudFromRef();
              }
            }
          }

          // Defensive invariant: an inactive NPC can never hold orphaned trash that blocks Phase 2
          if (!g.npc.active && g.npc.carrying) {
            g.droppedTrash += 1;
            g.npc.carrying = null;
          }

          // Transition to Phase 2
          if (g.trash.length === 0 && g.player.bag.length === 0 && !g.npc.carrying) {
            g.phase = 2;
            g.npc.active = false;
            g.activeTimers.npc = 0;
            g.powerUps = [];
            retroAudio.playCareStep();
            showEdu(
              'Fase 2: Perawatan Ekosistem Perairan!',
              'Semua sampah fisik sudah terangkat! Kini jalan ke 3 titik kilau di air untuk menuang Eco-Enzyme, menanam teratai, dan menebar bibit ikan.'
            );
            syncHudFromRef();
          }
        } else {
          // Phase 2 Ecosystem Care
          const nextCare = g.careSpots.find((c) => !c.done);
          if (nextCare && Math.hypot(nextCare.x - g.player.x, nextCare.y - g.player.y) < 22) {
            nextCare.done = true;
            g.collectedCounts[nextCare.spriteKey] = (g.collectedCounts[nextCare.spriteKey] || 0) + 1;
            g.player.pickupTimer = 0.3;
            g.player.liftedSpriteKey = nextCare.spriteKey;
            g.score += 60;
            retroAudio.playCareStep();
            spawnParticles(nextCare.x, nextCare.y, '#34d399', 12);
            g.pops.push({ x: nextCare.x, y: nextCare.y - 12, text: '+60', life: 1.0, color: '#a7f3d0' });
            showEdu(`Edukasi Singkat: ${nextCare.label}`, nextCare.eduText);
            syncHudFromRef();

            if (g.careSpots.every((c) => c.done)) {
              setTimeout(() => {
                finishStage();
              }, 750);
            }
          }
        }

        // Ambient life & drop arcs
        g.fish.forEach((f) => {
          f.x += f.vx * dt;
          if (!st.isWater(f.x + Math.sign(f.vx) * 14, f.y)) f.vx *= -1;
        });

        g.butterflies.forEach((b) => {
          b.x += b.vx * dt;
          b.y += b.vy * dt + Math.sin(g.tickTime * 5 + b.wing) * 9 * dt;
          b.wing += dt * 14;
          if (b.x < 30 || b.x > CANVAS_W - 30) b.vx *= -1;
          if (b.y < 30 || b.y > CANVAS_H - 30) b.vy *= -1;
        });

        g.rain.forEach((r) => {
          r.x -= r.speed * 0.25 * dt;
          r.y += r.speed * dt;
          if (r.y > CANVAS_H) {
            r.y = -8;
            r.x = Math.random() * (CANVAS_W + 60);
          }
        });

        g.smoke.forEach((s) => {
          s.y -= 8 * dt;
          s.x += Math.sin(g.tickTime * 2 + s.y * 0.2) * 3 * dt;
          s.alpha -= 0.14 * dt;
          if (s.alpha <= 0) {
            s.x = 132 + (Math.random() - 0.5) * 3;
            s.y = 22;
            s.alpha = 0.5;
            s.size = 2;
          } else {
            s.size += 1.2 * dt;
          }
        });

        for (let i = g.dropArcs.length - 1; i >= 0; i--) {
          g.dropArcs[i].t += dt;
          if (g.dropArcs[i].t >= g.dropArcs[i].duration) g.dropArcs.splice(i, 1);
        }

        for (let i = g.particles.length - 1; i >= 0; i--) {
          const p = g.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.life <= 0) g.particles.splice(i, 1);
        }

        for (let i = g.pops.length - 1; i >= 0; i--) {
          const po = g.pops[i];
          po.y -= 18 * dt;
          po.life -= dt;
          if (po.life <= 0) g.pops.splice(i, 1);
        }

        hudTimer += dt;
        if (hudTimer >= 0.3) {
          hudTimer = 0;
          setHudEnergy(Math.round(g.energy));
          setActivePowerUps({
            boots: Math.ceil(g.activeTimers.boots),
            net: Math.ceil(g.activeTimers.net),
            npc: Math.ceil(g.activeTimers.npc),
          });
        }
      }

      // ─── PIXEL-PERFECT 480x270 RENDER (1:1 PPU) ───
      ctx.imageSmoothingEnabled = false;
      const phase1Ratio = g.totalInitialTrash > 0 ? g.droppedTrash / g.totalInitialTrash : 1;
      const careRatio = g.careSpots.length > 0 ? g.careSpots.filter((c) => c.done).length / g.careSpots.length : 0;
      const clarity = Math.min(1, phase1Ratio * 0.7 + careRatio * 0.3);

      // 1. Stage-specific Native 480x270 Pixel Map
      const mapImg = mapImgsRef.current[st.mapKey];
      if (mapImg) {
        ctx.drawImage(mapImg, 0, 0, CANVAS_W, CANVAS_H);
      } else {
        ctx.fillStyle = '#5ca23a';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      // 2. Pixel-Exact Water Pollution Mask (never overlaps bridges, rocks, or sandy banks!)
      const mudAlpha = Math.max(0, (1 - clarity) * 0.62);
      const waterMask = waterMasksRef.current[st.mapKey];
      if (mudAlpha > 0.01 && waterMask) {
        ctx.save();
        ctx.globalAlpha = mudAlpha;
        ctx.drawImage(waterMask, 0, 0, CANVAS_W, CANVAS_H);
        ctx.restore();
      }

      // Animated pixel water current shimmer streaks
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.18 + clarity * 0.25).toFixed(2)})`;
      const shimmerSpeed = st.flowVx > 0 ? st.flowVx * 1.4 : 10;
      for (let i = 0; i < 14; i++) {
        const wx = st.waterBounds.x + ((i * 43 + Math.floor(g.tickTime * shimmerSpeed)) % Math.max(20, st.waterBounds.w));
        const wy = st.waterBounds.y + ((i * 23) % Math.max(20, st.waterBounds.h));
        if (st.isWater(wx, wy)) ctx.fillRect(Math.round(wx), Math.round(wy), st.flowVx > 0 ? 8 : 6, 1);
      }

      // 3. Chimney smoke on Stage 1 Joglo
      if (st.num === 1) {
        g.smoke.forEach((s) => {
          ctx.fillStyle = `rgba(255, 250, 240, ${Math.max(0, s.alpha).toFixed(2)})`;
          const sz = Math.max(2, Math.round(s.size));
          ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
        });
      }

      // 4. Swimming Pixel Fish (8x4 px)
      if (clarity >= 0.35) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (clarity - 0.35) * 1.6);
        g.fish.forEach((f) => {
          const fx = Math.round(f.x);
          const fy = Math.round(f.y);
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(fx - 3, fy - 1, 6, 3);
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(f.vx > 0 ? fx - 5 : fx + 3, fy - 2, 2, 4);
          ctx.fillStyle = '#1c1917';
          ctx.fillRect(f.vx > 0 ? fx + 1 : fx - 2, fy - 1, 1, 1);
        });
        ctx.restore();
      }

      // 5. Planted 16x16 Lotus from Phase 2
      g.careSpots.forEach((spot) => {
        if (spot.done && spot.step === 'lotus') {
          const spr = getItemSprite('care_lotus');
          if (spr) ctx.drawImage(spr, Math.round(spot.x - 8), Math.round(spot.y - 8));
        }
      });

      // 6. Pos Minum Energi (16x16 Coconut Drink at Gardu/Warung/Saung!)
      const drinkSpr = getItemSprite('rest_drink');
      const rBob = Math.round(Math.sin(g.tickTime * 4) * 1);
      ctx.fillStyle = g.energy < 45 ? 'rgba(56, 189, 248, 0.38)' : 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(Math.round(st.restSpot.x - 9), Math.round(st.restSpot.y - 9), 18, 18);
      if (drinkSpr) ctx.drawImage(drinkSpr, Math.round(st.restSpot.x - 8), Math.round(st.restSpot.y - 8 + rBob));

      // 7. 3 Scattered Native 16x24 Sorting Bins
      st.bins.forEach((bin) => {
        const spr = getBinSprite(bin.id);
        const bx = Math.round(bin.x - 8);
        const by = Math.round(bin.y - 20);
        ctx.fillStyle = 'rgba(40, 25, 10, 0.32)';
        ctx.fillRect(bx + 2, by + 20, 12, 3);
        ctx.drawImage(spr, bx, by);

        const hasMatch = g.player.bag.some((it) => it.bin === bin.id);
        if (hasMatch && g.phase === 1) {
          const bounce = Math.round(Math.sin(g.tickTime * 8) * 2);
          const ax = Math.round(bin.x);
          const ay = by - 5 + bounce;
          ctx.fillStyle = '#3b2010';
          ctx.fillRect(ax - 4, ay - 3, 8, 2);
          ctx.fillRect(ax - 3, ay - 1, 6, 2);
          ctx.fillRect(ax - 1, ay + 1, 2, 2);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ax - 3, ay - 2, 6, 1);
          ctx.fillRect(ax - 2, ay - 1, 4, 1);
          ctx.fillRect(ax - 1, ay, 2, 1);
        }
      });

      // 8. Native 16x16 Trash Sprites
      g.trash.forEach((tr) => {
        const by = Math.round(Math.sin(g.tickTime * 3.2 + tr.bob) * 1.2);
        const tx = Math.round(tr.x - 8);
        const ty = Math.round(tr.y - 8 + by);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(tx + 2, ty + 14, 12, 1);

        const spr = getItemSprite(tr.spec.spriteKey);
        if (spr) ctx.drawImage(spr, tx, ty);

        const dotColor = tr.spec.bin === 'green' ? '#22c55e' : tr.spec.bin === 'yellow' ? '#facc15' : '#ef4444';
        ctx.fillStyle = '#3b2010';
        ctx.fillRect(tx + 12, ty - 1, 5, 5);
        ctx.fillStyle = dotColor;
        ctx.fillRect(tx + 13, ty, 3, 3);
      });

      // 9. Native 16x16 Power-Up Sprites
      g.powerUps.forEach((pu) => {
        const by = Math.round(Math.sin(g.tickTime * 5) * 1.5);
        const px = Math.round(pu.x - 8);
        const py = Math.round(pu.y - 8 + by);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
        ctx.fillRect(px - 2, py - 2, 20, 20);
        const spr = getItemSprite(`pu_${pu.key}`);
        if (spr) ctx.drawImage(spr, px, py);
      });

      // 10. Phase 2 Glowing Care Hotspot
      if (g.phase === 2) {
        const nextCare = g.careSpots.find((c) => !c.done);
        if (nextCare) {
          const pulse = 12 + Math.round(Math.sin(g.tickTime * 6) * 2);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1;
          ctx.strokeRect(
            Math.round(nextCare.x - pulse),
            Math.round(nextCare.y - pulse),
            pulse * 2,
            pulse * 2
          );
          const spr = getItemSprite(nextCare.spriteKey);
          const by = Math.round(Math.sin(g.tickTime * 4) * 1.5);
          if (spr) ctx.drawImage(spr, Math.round(nextCare.x - 8), Math.round(nextCare.y - 8 + by));
        }
      }

      // 11. Draw Characters (16x32 Stardew Proportions + Wading Waves + Overhead Pickup Lift!)
      const drawCharacter = (
        x: number,
        y: number,
        outfit: VolunteerOutfitId,
        dir: FacingDir,
        walkPhase: number,
        moving: boolean,
        pickupTimer: number,
        liftedKey: string,
        showMagnet: boolean
      ) => {
        const pose: AnimPose =
          pickupTimer > 0 ? 'pickup' : !moving ? 'idle' : Math.floor(walkPhase) % 2 === 0 ? 'walk1' : 'walk2';
        const spr = getVolunteerSprite(outfit, dir, pose);
        const cx = Math.round(x);
        const cy = Math.round(y);
        const inWater = st.isWater(cx, cy);

        if (inWater) {
          // Animated 2-frame wading foam waves around knees
          const waveShift = Math.floor(g.tickTime * 6) % 2 === 0 ? 0 : 1;
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.fillRect(cx - 8 + waveShift, cy - 2, 16 - waveShift * 2, 2);
          ctx.fillStyle = 'rgba(186,230,253,0.6)';
          ctx.fillRect(cx - 6 - waveShift, cy, 12 + waveShift * 2, 1);
        } else {
          ctx.fillStyle = 'rgba(40, 25, 10, 0.32)';
          ctx.fillRect(cx - 6, cy - 1, 12, 3);
        }

        if (showMagnet) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy - 12, 34, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(cx, cy);
        if (dir === 'left' && pose !== 'pickup') ctx.scale(-1, 1);
        if (inWater) {
          ctx.drawImage(spr, 0, 0, 16, 26, -8, -27, 16, 26);
        } else {
          ctx.drawImage(spr, -8, -31);
        }
        ctx.restore();

        // Stardew-style overhead lifted item during pickup/care animation!
        if (pickupTimer > 0 && liftedKey) {
          const itemSpr = getItemSprite(liftedKey);
          if (itemSpr) {
            ctx.drawImage(itemSpr, cx - 8, cy - 44);
          }
        }
      };

      const chars: { y: number; draw: () => void }[] = [
        {
          y: g.player.y,
          draw: () =>
            drawCharacter(
              g.player.x,
              g.player.y,
              g.outfit,
              g.player.dir,
              g.player.walkPhase,
              g.player.moving,
              g.player.pickupTimer,
              g.player.liftedSpriteKey,
              g.activeTimers.net > 0
            ),
        },
      ];
      if (g.npc.active) {
        const npcOutfit: VolunteerOutfitId = g.outfit === 'orange' ? 'blue' : 'orange';
        chars.push({
          y: g.npc.y,
          draw: () => drawCharacter(g.npc.x, g.npc.y, npcOutfit, g.npc.dir, g.npc.walkPhase, true, 0, '', false),
        });
      }
      chars.sort((a, b) => a.y - b.y).forEach((c) => c.draw());

      // 12. Curved Item Drop Arcs into Sorting Bins
      g.dropArcs.forEach((arc) => {
        if (arc.t < 0) return;
        const p = Math.min(1, arc.t / arc.duration);
        const ax = arc.sx + (arc.tx - arc.sx) * p;
        const ay = arc.sy + (arc.ty - arc.sy) * p - Math.sin(p * Math.PI) * 18;
        const spr = getItemSprite(arc.spriteKey);
        if (spr) ctx.drawImage(spr, Math.round(ax - 8), Math.round(ay - 8));
      });

      // 13. Particles & Butterflies
      g.particles.forEach((p) => {
        ctx.fillStyle = p.color;
        const sz = Math.max(1, Math.round(p.size));
        ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
      });

      if (clarity >= 0.65) {
        g.butterflies.forEach((b) => {
          const flap = Math.round(Math.abs(Math.sin(b.wing)) * 2);
          ctx.fillStyle = b.color;
          ctx.fillRect(Math.round(b.x - flap - 1), Math.round(b.y - 1), flap + 1, 2);
          ctx.fillRect(Math.round(b.x + 1), Math.round(b.y - 1), flap + 1, 2);
        });
      }

      // 14. Stage Atmosphere & Weather
      if (st.atmosphere === 'morning') {
        const grad = ctx.createLinearGradient(0, 0, CANVAS_W * 0.55, CANVAS_H * 0.5);
        grad.addColorStop(0, 'rgba(254, 243, 199, 0.14)');
        grad.addColorStop(1, 'rgba(254, 243, 199, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      } else if (st.atmosphere === 'sunset') {
        ctx.fillStyle = 'rgba(234, 88, 12, 0.13)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      } else if (st.atmosphere === 'rain' && clarity < 0.65) {
        ctx.fillStyle = 'rgba(30, 58, 138, 0.14)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
        g.rain.forEach((r) => {
          ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, 5);
        });
      }

      // 15. Compact Pixel Popups
      g.pops.forEach((po) => {
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#3b2010';
        ctx.fillText(po.text, Math.round(po.x) + 1, Math.round(po.y) + 1);
        ctx.fillStyle = po.color;
        ctx.fillText(po.text, Math.round(po.x), Math.round(po.y));
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [finishStage, showEdu, syncHudFromRef]);

  const updatePointerTarget = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    gameRef.current.player.target = {
      x: Math.max(18, Math.min(CANVAS_W - 18, x)),
      y: Math.max(26, Math.min(CANVAS_H - 14, y)),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!gameRef.current.running) return;
    isPointerDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unsupported
    }
    updatePointerTarget(e);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDraggingRef.current || !gameRef.current.running) return;
    updatePointerTarget(e);
  };

  const handleCanvasPointerUp = () => {
    isPointerDraggingRef.current = false;
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onResize = () => setIsNarrowScreen(window.innerWidth < 640);
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joystickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setJoyKnob({ x: kx, y: ky });

    if (dist > 6) {
      gameRef.current.player.target = null;
      gameRef.current.joyVec = { vx: Math.cos(angle), vy: Math.sin(angle) };
    } else {
      gameRef.current.joyVec = { vx: 0, vy: 0 };
    }
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!gameRef.current.running) return;
    joyActiveRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyActiveRef.current || !gameRef.current.running) return;
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = () => {
    joyActiveRef.current = false;
    gameRef.current.joyVec = { vx: 0, vy: 0 };
    setJoyKnob({ x: 0, y: 0 });
  };

  const toggleFullscreen = async () => {
    const el = gameContainerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen();
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Gracefully ignore on browsers without Fullscreen API (e.g., iOS Safari)
    }
  };

  const setDir = (dir: 'up' | 'down' | 'left' | 'right', active: boolean) => {
    gameRef.current.keys[dir] = active;
    if (active) gameRef.current.player.target = null;
  };

  const handleSelectOutfit = async (outfit: VolunteerOutfitId) => {
    setSelectedOutfit(outfit);
    gameRef.current.outfit = outfit;
    const updated = await savePreferredOutfit(userId, outfit);
    setStats(updated);
  };

  const handleBuyUpgrade = async (key: keyof MiniGameUpgrades, cost: number) => {
    const res = await purchaseMiniGameUpgrade(userId, key, cost);
    setStats(res.stats);
    setUpgradeNotice(res.message);
    if (res.success) {
      retroAudio.playPowerUp();
      gameRef.current.upgrades = res.stats.upgrades;
      setHudMaxBag(bagCapacityForLevel(res.stats.upgrades.bagLevel));
    } else {
      retroAudio.playDropWrong();
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    retroAudio.setMuted(next);
  };

  const dailyEarned = stats.dailyPointsEarned || 0;

  const renderKarungSlots = () =>
    Array.from({ length: hudMaxBag }, (_, slotIdx) => {
      const item = hudBag[slotIdx];
      const dotColor =
        item?.bin === 'green'
          ? '#16a34a'
          : item?.bin === 'yellow'
          ? '#eab308'
          : item?.bin === 'red'
          ? '#dc2626'
          : undefined;
      return (
        <div
          key={slotIdx}
          className={`w-9 h-9 sm:w-10 sm:h-10 rounded border-2 flex items-center justify-center relative shrink-0 ${
            item ? 'bg-[#ecfdf5] border-[#059669]' : 'bg-[#f8e5be] border-[#8c4a1c]'
          }`}
        >
          <span className="absolute top-0.5 left-1 text-[8px] font-black text-[#8c4a1c]">
            {slotIdx + 1}
          </span>
          {item && (
            <>
              <img
                src={getSpriteDataUrl('item', item.spriteKey, 3)}
                alt={item.label}
                className="w-7 h-7 object-contain"
                style={{ imageRendering: 'pixelated' }}
              />
              <span
                className="w-2.5 h-2.5 rounded-full border border-[#3b2412] absolute bottom-0.5 right-0.5"
                style={{ backgroundColor: dotColor }}
              />
            </>
          )}
        </div>
      );
    });

  return (
    <div className="min-h-screen bg-[#f5efe2] py-2 px-2 sm:py-4 sm:px-6 pb-24 sm:pb-20">
      <div className="max-w-5xl mx-auto">
        <div
          ref={gameContainerRef}
          className={`rounded-2xl overflow-hidden bg-[#f8e5be] border-[3px] sm:border-[4px] border-[#6b3714] shadow-2xl ${
            isFullscreen ? 'min-h-screen flex flex-col justify-between rounded-none border-0' : ''
          }`}
          style={{ boxShadow: 'inset 0 0 0 3px #d9944a, 0 20px 44px rgba(59,36,18,0.22)' }}
        >
          {/* Wooden Header */}
          <div className="bg-gradient-to-b from-[#e7a960] to-[#c98038] border-b-[3px] border-[#6b3714] px-2.5 py-2 sm:px-4 sm:py-3 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 text-[#3b1d08]">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onBack}
                className="px-2.5 py-1.5 rounded-lg bg-[#fff6e0] border-2 border-[#6b3714] text-[11px] sm:text-xs font-extrabold flex items-center gap-1 hover:bg-[#fef3c7] active:translate-y-0.5 cursor-pointer shrink-0"
              >
                <ArrowLeft size={14} /> <span className="hidden xs:inline sm:inline">Beranda</span>
              </button>
              <div className="min-w-0">
                <h2 className="font-display font-black text-xs sm:text-base leading-tight truncate">
                  Bersih Kali Nusantara
                </h2>
                <p className="text-[10px] sm:text-[11px] font-bold text-[#5c2c0c] truncate">
                  {STAGES[selectedStageNum - 1].name} • {userName ? userName.split(' ')[0] : 'Relawan'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <div className="px-2 py-1 sm:px-2.5 rounded-lg bg-[#fff6e0] border-2 border-[#6b3714] text-[11px] sm:text-xs font-extrabold tabular-nums">
                Skor: {hudScore}
              </div>
              <div className="px-2 py-1 sm:px-2.5 rounded-lg bg-[#fef3c7] border-2 border-[#8c4a1c] text-[11px] sm:text-xs font-extrabold text-[#b45309] tabular-nums">
                x{hudCombo}
              </div>
              <button
                type="button"
                onClick={toggleMute}
                className="p-1.5 rounded-lg bg-[#fff6e0] border-2 border-[#6b3714] hover:bg-[#fef3c7] cursor-pointer"
                title={muted ? 'Aktifkan Suara 8-bit' : 'Matikan Suara 8-bit'}
              >
                {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1.5 rounded-lg bg-[#fff6e0] border-2 border-[#6b3714] hover:bg-[#fef3c7] cursor-pointer"
                title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh (Landscape)'}
              >
                {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
              {screen === 'playing' && (
                <button
                  type="button"
                  onClick={() => startStage(selectedStageNum)}
                  className="p-1.5 rounded-lg bg-[#fff6e0] border-2 border-[#6b3714] hover:bg-[#fef3c7] cursor-pointer"
                  title="Ulangi Stage"
                >
                  <RotateCcw size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Parchment HUD Strip (Clarity + Volunteer Energy) */}
          <div className="bg-[#f3dbb0] border-b-[3px] border-[#8c4a1c] px-2.5 py-2 sm:px-4 sm:py-2.5 space-y-1.5 sm:space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] sm:text-xs font-extrabold text-[#4a270d]">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md bg-[#fff6e0] border-2 border-[#8c4a1c]">
                  {phase === 1 ? `Fase 1: Pilah (${hudTrashLeft} sisa)` : 'Fase 2: Rawat Air'}
                </span>
                {activePowerUps.boots > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-100 border border-amber-500 text-amber-900">
                    Boots {activePowerUps.boots}s
                  </span>
                )}
                {activePowerUps.net > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-sky-100 border border-sky-500 text-sky-900">
                    Magnet {activePowerUps.net}s
                  </span>
                )}
                {activePowerUps.npc > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 border border-emerald-500 text-emerald-900">
                    NPC {activePowerUps.npc}s
                  </span>
                )}
              </div>
              <span className="text-[10px] sm:text-[11px] text-[#6b3714] tabular-nums">
                Harian: {dailyEarned}/{DAILY_MINIGAME_NP_CAP} NP
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
              <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-extrabold text-[#5c3314]">
                <span className="shrink-0">
                  <span className="sm:hidden">Air</span>
                  <span className="hidden sm:inline">Kejernihan Air</span>
                </span>
                <div className="flex-1 h-2.5 sm:h-3 bg-[#c9a775] border-2 border-[#6b3714] rounded-sm overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${hudClarity}%`,
                      background: 'linear-gradient(90deg, #9a7b4f 0%, #14b8a6 60%, #10b981 100%)',
                    }}
                  />
                </div>
                <span className="tabular-nums w-7 sm:w-8 text-right">{hudClarity}%</span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-extrabold text-[#5c3314]">
                <span className="shrink-0 flex items-center gap-0.5 sm:gap-1">
                  <Zap size={11} className={hudEnergy < 25 ? 'text-red-600' : 'text-amber-600'} /> Energi
                </span>
                <div className="flex-1 h-2.5 sm:h-3 bg-[#c9a775] border-2 border-[#6b3714] rounded-sm overflow-hidden">
                  <div
                    className="h-full transition-all duration-200"
                    style={{
                      width: `${hudEnergy}%`,
                      background: hudEnergy < 25 ? '#ef4444' : 'linear-gradient(90deg, #f59e0b 0%, #22c55e 100%)',
                    }}
                  />
                </div>
                <span className="tabular-nums w-7 sm:w-8 text-right">{hudEnergy}%</span>
              </div>
            </div>
          </div>

          {/* Stardew 64x64 Portrait Dialog Box (100% Bahasa Indonesia) */}
          {eduBanner && screen === 'playing' && (
            <div
              onClick={() => setEduBanner(null)}
              className="bg-[#fff8e7] border-b-2 border-[#c98038] px-2.5 py-1.5 sm:px-3.5 sm:py-2 flex items-center gap-2.5 sm:gap-3 text-xs text-[#4a270d] cursor-pointer"
              title="Ketuk untuk menutup pesan"
            >
              <img
                src={portraitUrl}
                alt="Potret Relawan"
                className="w-9 h-9 sm:w-12 sm:h-12 rounded-lg border-2 border-[#6b3714] shrink-0 bg-[#fff6e0]"
                style={{ imageRendering: 'pixelated' }}
              />
              <div className="leading-snug min-w-0">
                <div className="font-black text-[#047857] text-[11px] sm:text-[12px] truncate">{eduBanner.title}</div>
                <p className="text-[10.5px] sm:text-[11.5px] text-[#5c3314] mt-0.5 line-clamp-2 sm:line-clamp-none">{eduBanner.text}</p>
              </div>
            </div>
          )}

          {/* 16:9 Native 480x270 Stardew Pixel Viewport */}
          <div
            className={`relative w-full bg-[#4e9137] overflow-hidden ${
              screen === 'playing' || !isCompactMobile ? 'aspect-video' : ''
            }`}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              onContextMenu={(e) => e.preventDefault()}
              className={`w-full h-full cursor-pointer touch-none select-none ${
                screen !== 'playing' && isCompactMobile ? 'hidden' : 'block'
              }`}
              style={{ imageRendering: 'pixelated' }}
            />

            {/* Desktop Stardew Floating Karung Hotbar (hidden on mobile so river stays 100% clear) */}
            {screen === 'playing' && !isCompactMobile && (
              <div className="flex absolute bottom-2 left-1/2 -translate-x-1/2 z-10 items-center gap-1.5 bg-[#d8964b] border-[3px] border-[#6b3714] rounded-lg px-2 py-1 shadow-lg">
                {renderKarungSlots()}
              </div>
            )}

            {/* START OVERLAY (Tabs: Main | Pos Alat | Jurnal Sungai) */}
            {screen === 'start' && (
              <div
                className={
                  isCompactMobile
                    ? 'relative z-20 bg-[#3b2412]/75 p-2.5 flex items-center justify-center'
                    : 'absolute inset-0 z-20 bg-[#3b2412]/65 backdrop-blur-[2px] flex items-center justify-center p-3 overflow-y-auto'
                }
              >
                <div
                  className={`bg-[#f8e5be] border-[3px] sm:border-[4px] border-[#6b3714] rounded-2xl p-3 sm:p-4 max-w-xl w-full text-center space-y-2.5 ${
                    isCompactMobile ? '' : 'max-h-full overflow-y-auto'
                  }`}
                  style={{ boxShadow: 'inset 0 0 0 3px #e0a058, 0 16px 36px rgba(0,0,0,0.4)' }}
                >
                  {/* Top Tab Bar + Koin Aksi */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1 bg-[#e5c690] p-1 rounded-xl border-2 border-[#8c4a1c]">
                      <button
                        type="button"
                        onClick={() => setStartTab('play')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-all ${
                          startTab === 'play' ? 'bg-[#fff6e0] text-[#047857] shadow-xs' : 'text-[#5c3314]'
                        }`}
                      >
                        <Play size={11} /> Main
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStartTab('workshop');
                          setUpgradeNotice('');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-all ${
                          startTab === 'workshop' ? 'bg-[#fff6e0] text-[#047857] shadow-xs' : 'text-[#5c3314]'
                        }`}
                      >
                        <Wrench size={11} /> Pos Alat
                      </button>
                      <button
                        type="button"
                        onClick={() => setStartTab('journal')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer transition-all ${
                          startTab === 'journal' ? 'bg-[#fff6e0] text-[#047857] shadow-xs' : 'text-[#5c3314]'
                        }`}
                      >
                        <BookOpen size={11} /> Jurnal ({Object.keys(stats.journalCounts).length}/{JOURNAL_ENTRIES.length})
                      </button>
                    </div>
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#fff6e0] border-2 border-[#8c4a1c] text-[11px] font-black text-[#b45309] tabular-nums">
                      <Coins size={12} className="text-amber-600" /> {stats.ecoCoins} Koin
                    </div>
                  </div>

                  {/* TAB 1: MAIN */}
                  {startTab === 'play' && (
                    <div className="space-y-2.5">
                      <div className="relative rounded-xl overflow-hidden border-2 border-[#8c4a1c] h-24 sm:h-28">
                        <img
                          src="/images/games/bersih_kali_pixel_cover.webp"
                          alt="Bersih Kali Nusantara Pixel Art"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#3b2412]/80 via-transparent to-transparent flex items-end justify-between p-2.5 text-left">
                          <div>
                            <span className="inline-block px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider mb-0.5">
                              Karung {bagCapacityForLevel(stats.upgrades.bagLevel)} Slot • 3 Peta
                            </span>
                            <h3 className="text-white font-display font-black text-base leading-tight">
                              Bersih Kali Nusantara
                            </h3>
                          </div>
                          <div className="text-right text-amber-200 text-[11px] font-extrabold tabular-nums">
                            Rekor: {stats.bestScore}
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#fff6e0] border-2 border-[#c98038] rounded-xl p-2">
                        <p className="text-[10.5px] font-extrabold text-[#5c3314] mb-1">
                          Pilih Warna Rompi Relawan:
                        </p>
                        <div className="grid grid-cols-4 gap-2">
                          {OUTFITS.map((o) => {
                            const active = selectedOutfit === o.id;
                            return (
                              <button
                                key={o.id}
                                type="button"
                                onClick={() => handleSelectOutfit(o.id)}
                                className={`p-1 rounded-lg border-2 flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                                  active
                                    ? 'bg-[#ecfdf5] border-[#059669] scale-105'
                                    : 'bg-white border-[#e5c690] hover:border-[#c98038]'
                                }`}
                              >
                                <img
                                  src={outfitPreviewUrls[o.id]}
                                  alt={o.label}
                                  className="w-5 h-10 object-contain"
                                  style={{ imageRendering: 'pixelated' }}
                                />
                                <span className="text-[10px] font-extrabold text-[#4a270d]">{o.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {STAGES.map((st) => {
                          const earnedStars = stats.stageStars[st.num] || 0;
                          const active = selectedStageNum === st.num;
                          return (
                            <button
                              key={st.num}
                              type="button"
                              onClick={() => setSelectedStageNum(st.num)}
                              className={`p-2 rounded-xl border-2 text-left transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#ecfdf5] border-[#059669]'
                                  : 'bg-[#fff6e0] border-[#c98038] hover:bg-[#fef3c7]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black text-[#047857]">STAGE {st.num}</span>
                                <div className="flex gap-0.5">
                                  {[1, 2, 3].map((n) => (
                                    <Star
                                      key={n}
                                      size={10}
                                      className={n <= earnedStars ? 'text-amber-500 fill-amber-400' : 'text-stone-300'}
                                    />
                                  ))}
                                </div>
                              </div>
                              <div className="text-[11px] font-extrabold text-[#3b2412] mt-0.5 truncate">
                                {st.name}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={!mapsReady}
                        onClick={() => startStage(selectedStageNum)}
                        className="w-full py-2.5 rounded-xl border-[3px] border-[#065f46] bg-gradient-to-b from-[#34d399] to-[#059669] text-white font-display font-black text-sm flex items-center justify-center gap-2 shadow-md hover:brightness-105 active:translate-y-0.5 cursor-pointer disabled:opacity-60"
                      >
                        <Play size={15} fill="currentColor" />
                        {mapsReady ? `Mulai Stage ${selectedStageNum} — ${STAGES[selectedStageNum - 1].name}` : 'Memuat 3 Peta Pixel...'}
                      </button>
                    </div>
                  )}

                  {/* TAB 2: POS ALAT (WORKSHOP UPGRADES) */}
                  {startTab === 'workshop' && (
                    <div className="space-y-2 text-left">
                      <p className="text-[11px] text-[#5c3314] font-semibold">
                        Gunakan <strong>Koin Aksi</strong> dari hasil bersih sungai untuk meningkatkan alat relawan (tidak mengurangi NeuroPoints utama).
                      </p>
                      {upgradeNotice && (
                        <div className="px-3 py-1.5 rounded-lg bg-[#ecfdf5] border border-emerald-400 text-[11px] font-bold text-emerald-900">
                          {upgradeNotice}
                        </div>
                      )}
                      <div className="space-y-2">
                        {UPGRADE_CATALOG.map((u) => {
                          const lvl = stats.upgrades[u.key];
                          const isMax = lvl >= 3;
                          const nextCost = isMax ? 0 : u.costs[lvl - 1];
                          const canAfford = stats.ecoCoins >= nextCost;
                          return (
                            <div
                              key={u.key}
                              className="bg-[#fff6e0] border-2 border-[#c98038] rounded-xl p-2.5 flex items-center justify-between gap-2.5"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-10 h-10 rounded-lg bg-[#f8e5be] border-2 border-[#8c4a1c] flex items-center justify-center shrink-0">
                                  <img
                                    src={getSpriteDataUrl('item', u.spriteKey, 3)}
                                    alt={u.name}
                                    className="w-7 h-7 object-contain"
                                    style={{ imageRendering: 'pixelated' }}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-black text-xs text-[#3b2412]">{u.name}</span>
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-black">
                                      Lv.{lvl}/3
                                    </span>
                                  </div>
                                  <p className="text-[10.5px] text-[#5c3314] leading-snug">
                                    {u.descByLevel[lvl - 1]}
                                    {!isMax ? ` → ${u.descByLevel[lvl]}` : ''}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={isMax || !canAfford}
                                onClick={() => handleBuyUpgrade(u.key, nextCost)}
                                className={`px-3 py-1.5 rounded-lg border-2 text-[11px] font-black shrink-0 cursor-pointer transition-all ${
                                  isMax
                                    ? 'bg-stone-200 border-stone-400 text-stone-500 cursor-default'
                                    : canAfford
                                    ? 'bg-emerald-600 border-[#065f46] text-white hover:bg-emerald-700'
                                    : 'bg-[#f3dbb0] border-[#c98038] text-[#8c4a1c] opacity-70 cursor-not-allowed'
                                }`}
                              >
                                {isMax ? 'MAKS' : `${nextCost} Koin`}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: JURNAL SUNGAI NUSANTARA (STARDEW COLLECTIONS) */}
                  {startTab === 'journal' && (
                    <div className="space-y-2.5 text-left">
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                        {JOURNAL_ENTRIES.map((entry) => {
                          const count = stats.journalCounts[entry.id] || 0;
                          const unlocked = count > 0;
                          const selected = selectedJournalId === entry.id;
                          return (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => setSelectedJournalId(entry.id)}
                              className={`p-1.5 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer transition-all ${
                                selected
                                  ? 'bg-[#ecfdf5] border-[#059669] scale-105'
                                  : 'bg-[#fff6e0] border-[#c98038] hover:bg-[#fef3c7]'
                              }`}
                              title={unlocked ? entry.name : 'Belum ditemukan'}
                            >
                              <img
                                src={getSpriteDataUrl('item', entry.spriteKey, 3)}
                                alt={unlocked ? entry.name : 'Terkunci'}
                                className={`w-7 h-7 object-contain ${unlocked ? '' : 'brightness-0 opacity-30'}`}
                                style={{ imageRendering: 'pixelated' }}
                              />
                            </button>
                          );
                        })}
                      </div>

                      {(() => {
                        const sel = JOURNAL_ENTRIES.find((e) => e.id === selectedJournalId) || JOURNAL_ENTRIES[0];
                        const count = stats.journalCounts[sel.id] || 0;
                        const unlocked = count > 0;
                        return (
                          <div className="bg-[#fff6e0] border-2 border-[#8c4a1c] rounded-xl p-3 flex items-start gap-3">
                            <div className="w-12 h-12 rounded-lg bg-[#f8e5be] border-2 border-[#c98038] flex items-center justify-center shrink-0">
                              <img
                                src={getSpriteDataUrl('item', sel.spriteKey, 3)}
                                alt={sel.name}
                                className={`w-9 h-9 object-contain ${unlocked ? '' : 'brightness-0 opacity-30'}`}
                                style={{ imageRendering: 'pixelated' }}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-black text-xs text-[#3b2412]">
                                  {unlocked ? sel.name : '??? (Belum Ditemukan)'}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9.5px] font-bold">
                                  {sel.category}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#5c3314] mt-1 leading-snug">
                                {unlocked
                                  ? sel.fact
                                  : 'Mainkan stage dan bersihkan sungai untuk membuka catatan edukasi ini!'}
                              </p>
                              {unlocked && (
                                <p className="text-[10px] font-extrabold text-[#047857] mt-1">
                                  Total tercatat: {count}×
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* WIN OVERLAY */}
            {screen === 'win' && winSummary && (
              <div
                className={
                  isCompactMobile
                    ? 'relative z-20 bg-[#3b2412]/75 p-3 flex items-center justify-center'
                    : 'absolute inset-0 z-20 bg-[#3b2412]/65 backdrop-blur-[2px] flex items-center justify-center p-4'
                }
              >
                <div
                  className="bg-[#f8e5be] border-[3px] sm:border-[4px] border-[#6b3714] rounded-2xl p-4 sm:p-5 max-w-md w-full text-center space-y-3"
                  style={{ boxShadow: 'inset 0 0 0 3px #e0a058, 0 16px 36px rgba(0,0,0,0.4)' }}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        size={26}
                        className={n <= winSummary.stars ? 'text-amber-500 fill-amber-400 drop-shadow-sm' : 'text-stone-300'}
                      />
                    ))}
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-400 text-emerald-800 text-[11px] font-extrabold mb-1">
                      <Sparkles size={12} /> Stage {winSummary.stage.num} Tuntas 100%!
                    </span>
                    <h3 className="font-display font-black text-lg text-[#3b2412]">
                      {winSummary.stage.name} Jernih!
                    </h3>
                    <p className="text-xs text-[#5c3314] mt-1 leading-relaxed">{winSummary.stage.outro}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-[#fff6e0] border-2 border-[#c98038] rounded-xl p-2">
                      <div className="text-[10px] font-bold text-[#78350f] uppercase">Skor</div>
                      <div className="text-lg font-black text-[#047857] tabular-nums">{winSummary.score}</div>
                    </div>
                    <div className="bg-[#fff6e0] border-2 border-[#c98038] rounded-xl p-2">
                      <div className="text-[10px] font-bold text-[#78350f] uppercase">Koin Aksi</div>
                      <div className="text-lg font-black text-[#b45309] tabular-nums">+{winSummary.coinsEarned}</div>
                    </div>
                    <div className="bg-[#fff6e0] border-2 border-[#c98038] rounded-xl p-2">
                      <div className="text-[10px] font-bold text-[#78350f] uppercase">Estimasi</div>
                      <div className="text-lg font-black text-[#0d9488] tabular-nums">+{winSummary.estimatedNp} NP</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#6b3714] bg-[#fff6e0] border border-[#e5c690] rounded-lg px-2.5 py-1.5">
                    <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                    <span>
                      {winSummary.isNewBest ? 'Rekor baru tersimpan! ' : 'Progres tersimpan lokal. '}
                      Sisa kuota harian: {winSummary.remainingCap} NP.
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setScreen('start')}
                      className="flex-1 py-2 rounded-xl border-2 border-[#6b3714] bg-[#fff6e0] text-[#4a270d] font-bold text-xs cursor-pointer hover:bg-[#fef3c7]"
                    >
                      Pilih Stage
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        startStage(winSummary.stage.num < 3 ? ((winSummary.stage.num + 1) as 1 | 2 | 3) : 1)
                      }
                      className="flex-1 py-2 rounded-xl border-[3px] border-[#065f46] bg-gradient-to-b from-[#34d399] to-[#059669] text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trophy size={14} />
                      {winSummary.stage.num < 3 ? `Lanjut Stage ${winSummary.stage.num + 1}` : 'Main Lagi'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Dedicated Karung Hotbar Strip (keeps 100% of river unobstructed on portrait phones) */}
          {screen === 'playing' && isCompactMobile && (
            <div className="flex items-center justify-between gap-2 bg-[#e2b476] border-t-[3px] border-[#8c4a1c] px-2.5 py-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#4a270d] shrink-0">
                Karung ({hudBag.length}/{hudMaxBag})
              </span>
              <div className="flex items-center gap-1.5 bg-[#d8964b] border-2 border-[#6b3714] rounded-lg px-1.5 py-1 overflow-x-auto">
                {renderKarungSlots()}
              </div>
            </div>
          )}

          {/* Controls Bar */}
          {isCompactMobile ? (
            screen === 'playing' && (
              <div className="bg-[#f3dbb0] border-t-[3px] border-[#8c4a1c] px-3 py-3 space-y-2.5">
                {/* Compact Legend Pills for Mobile */}
                <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-extrabold text-[#4a270d]">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-500 text-emerald-800">
                    Bak Hijau: Organik
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-500 text-amber-800">
                    Kuning: Anorganik
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-red-100 border border-red-500 text-red-800">
                    Merah: B3
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#fff6e0] border border-[#8c4a1c] text-[#6b3714]">
                    Kelapa: +Energi
                  </span>
                </div>

                {/* Ergonomic Mobile Touch Deck: Left Analog Thumbstick + Right Large D-Pad */}
                <div
                  className="flex items-center justify-between gap-3 pt-1 select-none touch-none"
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {/* Virtual 360° Analog Joystick */}
                  <div className="flex flex-col items-center gap-1">
                    <div
                      ref={joystickRef}
                      onPointerDown={handleJoyDown}
                      onPointerMove={handleJoyMove}
                      onPointerUp={handleJoyUp}
                      onPointerCancel={handleJoyUp}
                      className="relative w-28 h-28 rounded-full bg-[#e2b476] border-[3px] border-[#6b3714] shadow-inner flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing"
                    >
                      <div className="w-16 h-16 rounded-full border-2 border-dashed border-[#8c4a1c]/50 pointer-events-none" />
                      <div
                        className="absolute w-12 h-12 rounded-full bg-gradient-to-b from-[#fff6e0] to-[#d9944a] border-[3px] border-[#6b3714] shadow-md pointer-events-none transition-transform duration-75"
                        style={{
                          transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-black text-[#6b3714] uppercase tracking-wider">
                      Analog 360°
                    </span>
                  </div>

                  {/* Large Ergonomic D-Pad */}
                  <div className="flex flex-col items-center gap-1">
                    <div className="grid grid-cols-3 grid-rows-2 gap-1.5 w-[156px] shrink-0 select-none touch-none">
                      <div />
                      <button
                        type="button"
                        aria-label="Gerak Atas"
                        onPointerDown={() => setDir('up', true)}
                        onPointerUp={() => setDir('up', false)}
                        onPointerLeave={() => setDir('up', false)}
                        onPointerCancel={() => setDir('up', false)}
                        className="h-12 rounded-xl border-2 border-[#6b3714] bg-[#fff6e0] shadow-xs font-black text-base text-[#4a270d] active:bg-[#fde68a] active:scale-95 cursor-pointer touch-none select-none"
                      >
                        ▲
                      </button>
                      <div />
                      <button
                        type="button"
                        aria-label="Gerak Kiri"
                        onPointerDown={() => setDir('left', true)}
                        onPointerUp={() => setDir('left', false)}
                        onPointerLeave={() => setDir('left', false)}
                        onPointerCancel={() => setDir('left', false)}
                        className="h-12 rounded-xl border-2 border-[#6b3714] bg-[#fff6e0] shadow-xs font-black text-base text-[#4a270d] active:bg-[#fde68a] active:scale-95 cursor-pointer touch-none select-none"
                      >
                        ◀
                      </button>
                      <button
                        type="button"
                        aria-label="Gerak Bawah"
                        onPointerDown={() => setDir('down', true)}
                        onPointerUp={() => setDir('down', false)}
                        onPointerLeave={() => setDir('down', false)}
                        onPointerCancel={() => setDir('down', false)}
                        className="h-12 rounded-xl border-2 border-[#6b3714] bg-[#fff6e0] shadow-xs font-black text-base text-[#4a270d] active:bg-[#fde68a] active:scale-95 cursor-pointer touch-none select-none"
                      >
                        ▼
                      </button>
                      <button
                        type="button"
                        aria-label="Gerak Kanan"
                        onPointerDown={() => setDir('right', true)}
                        onPointerUp={() => setDir('right', false)}
                        onPointerLeave={() => setDir('right', false)}
                        onPointerCancel={() => setDir('right', false)}
                        className="h-12 rounded-xl border-2 border-[#6b3714] bg-[#fff6e0] shadow-xs font-black text-base text-[#4a270d] active:bg-[#fde68a] active:scale-95 cursor-pointer touch-none select-none"
                      >
                        ▶
                      </button>
                    </div>
                    <span className="text-[10px] font-black text-[#6b3714] uppercase tracking-wider">
                      D-Pad / Tap Sungai
                    </span>
                  </div>
                </div>
              </div>
            )
          ) : (
            <div className="bg-[#f3dbb0] border-t-[3px] border-[#8c4a1c] px-4 py-3 flex items-center justify-between gap-3">
              <div className="text-xs text-[#5c3314] font-semibold max-w-md leading-relaxed text-left">
                <strong className="text-[#3b2412]">Kontrol:</strong>{' '}
                <strong>WASD / Panah</strong>, <strong>klik/geser peta</strong>, atau <strong>D-Pad</strong>.{' '}
                Pilah ke 3 Bak (<span className="text-emerald-700 font-extrabold">Hijau</span>,{' '}
                <span className="text-amber-700 font-extrabold">Kuning</span>,{' '}
                <span className="text-red-700 font-extrabold">Merah</span>) &amp; mampir ke Pos Minum kelapa saat energi menipis!
              </div>

              <div
                className="grid grid-cols-3 grid-rows-2 gap-1.5 w-[132px] shrink-0 select-none touch-none"
                onContextMenu={(e) => e.preventDefault()}
              >
                <div />
                <button
                  type="button"
                  aria-label="Gerak Atas"
                  onPointerDown={() => setDir('up', true)}
                  onPointerUp={() => setDir('up', false)}
                  onPointerLeave={() => setDir('up', false)}
                  onPointerCancel={() => setDir('up', false)}
                  className="h-9 rounded-lg border-2 border-[#6b3714] bg-[#fff6e0] font-black text-sm text-[#4a270d] active:bg-[#fde68a] active:scale-95 cursor-pointer touch-none select-none"
                >
                  ▲
                </button>
                <div />
                <button
                  type="button"
                  aria-label="Gerak Kiri"
                  onPointerDown={() => setDir('left', true)}
                  onPointerUp={() => setDir('left', false)}
                  onPointerLeave={() => setDir('left', false)}
                  onPointerCancel={() => setDir('left', false)}
                  className="h-9 rounded-lg border-2 border-[#6b3714] bg-[#fff6e0] font-black text-sm text-[#4a270d] active:bg-[#fde68a] active:scale-95 cursor-pointer touch-none select-none"
                >
                  ◀
                </button>
                <button
                  type="button"
                  aria-label="Gerak Bawah"
                  onPointerDown={() => setDir('down', true)}
                  onPointerUp={() => setDir('down', false)}
                  onPointerLeave={() => setDir('down', false)}
                  onPointerCancel={() => setDir('down', false)}
                  className="h-9 rounded-lg border-2 border-[#6b3714] bg-[#fff6e0] font-black text-sm text-[#4a270d] active:bg-[#fde68a] active:scale-95 cursor-pointer touch-none select-none"
                >
                  ▼
                </button>
                <button
                  type="button"
                  aria-label="Gerak Kanan"
                  onPointerDown={() => setDir('right', true)}
                  onPointerUp={() => setDir('right', false)}
                  onPointerLeave={() => setDir('right', false)}
                  onPointerCancel={() => setDir('right', false)}
                  className="h-9 rounded-lg border-2 border-[#6b3714] bg-[#fff6e0] font-black text-sm text-[#4a270d] active:bg-[#fde68a] active:scale-95 cursor-pointer touch-none select-none"
                >
                  ▶
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BersihKaliPixelGame;
