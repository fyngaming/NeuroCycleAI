import type { VolunteerOutfitId } from '../../types';

/**
 * True Native Stardew Valley Pixel Sprite Engine
 * - Base Tile & Items: 16 x 16 px (1 x 1 tile)
 * - Sorting Bins:      16 x 24 px (1 x 1.5 tile)
 * - Volunteer / NPC:   16 x 32 px (1 x 2 tile)
 * Every sprite shares the exact same 1-pixel density & Stardew dark-brown outline (#3b2010).
 */

export type FacingDir = 'down' | 'up' | 'left' | 'right';
export type AnimPose = 'idle' | 'walk1' | 'walk2' | 'pickup';

const OUTFIT_PALETTES: Record<
  VolunteerOutfitId,
  { vestLight: string; vestMid: string; vestDark: string; capLight: string; capDark: string }
> = {
  green: { vestLight: '#34d399', vestMid: '#10b981', vestDark: '#047857', capLight: '#14b8a6', capDark: '#0f766e' },
  blue: { vestLight: '#60a5fa', vestMid: '#2563eb', vestDark: '#1d4ed8', capLight: '#38bdf8', capDark: '#0369a1' },
  orange: { vestLight: '#fb923c', vestMid: '#ea580c', vestDark: '#c2410c', capLight: '#f59e0b', capDark: '#b45309' },
  yellow: { vestLight: '#fde047', vestMid: '#eab308', vestDark: '#a16207', capLight: '#facc15', capDark: '#ca8a04' },
};

const BASE_PALETTE: Record<string, string> = {
  '.': '',
  O: '#3b2010', // Stardew dark-brown pixel outline
  S: '#f2b880', // Skin mid
  s: '#d69058', // Skin shade
  H: '#3d251e', // Hair
  W: '#fff8e7', // Shirt / white highlight
  w: '#d9d2c5', // White shade
  G: '#94a3b8', // Gloves light
  g: '#64748b', // Gloves shade
  P: '#3b5998', // Denim mid
  p: '#263a66', // Denim shade
  B: '#facc15', // Yellow boots bright
  b: '#ca8a04', // Yellow boots shade
  // Item colors
  Y: '#fde047',
  y: '#eab308',
  A: '#f59e0b',
  a: '#b45309',
  E: '#4ade80',
  e: '#16a34a',
  d: '#166534',
  C: '#bae6fd',
  c: '#38bdf8',
  U: '#0284c7',
  R: '#f87171',
  r: '#dc2626',
  k: '#991b1b',
  T: '#c68642', // Wood light
  t: '#8d5524', // Wood mid
  m: '#5c3314', // Wood dark
  K: '#374151', // Dark charcoal
  z: '#111827', // Black
  F: '#fb923c', // Fish orange
  f: '#ea580c', // Fish shade
  N: '#f472b6', // Lotus pink
  n: '#db2777', // Lotus pink dark
};

const renderGrid = (
  rows: string[],
  palette: Record<string, string>,
  w: number,
  h: number
): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const color = palette[ch];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
};

// ─── 16x16 Native Pixel Art Items ─────────────────────────────────
const ITEM_GRIDS: Record<string, string[]> = {
  trash_banana: [
    '................',
    '.......OO.......',
    '......OHO.......',
    '......OYO.......',
    '.....OYYYO......',
    '....OYYyYYO.....',
    '...OYYy.yYYO....',
    '..OYYy...yYYO...',
    '.OYYy.OEO.yYYO..',
    '.OyyO.OeO..OyyO.',
    '..OO..OEO...OO..',
    '.....OeeeO......',
    '......OOO.......',
    '................',
    '................',
    '................',
  ],
  trash_leaves: [
    '................',
    '........OO......',
    '......OOtO......',
    '....OOEEtO......',
    '...OEEEetOO.....',
    '..OEEeeetAAO....',
    '..OeeedOAAaO....',
    '.OOddOOAAaaO....',
    '.OAAaOeeedaaO...',
    '.OaaaOeedOaaO...',
    '..OOaOOddOOaO...',
    '....OOOOOOO.....',
    '................',
    '................',
    '................',
    '................',
  ],
  trash_bottle: [
    '......OOOO......',
    '......OUUO......',
    '......OOOO......',
    '.....OCCcO......',
    '....OCCCccO.....',
    '....OCWcccO.....',
    '....OCCCccO.....',
    '....OUUUUUO.....',
    '....OccccUO.....',
    '....OCCCccO.....',
    '....OCWcccO.....',
    '....OCCCccO.....',
    '....OccccUO.....',
    '.....OOOOO......',
    '................',
    '................',
  ],
  trash_can: [
    '................',
    '....OOOOOOOO....',
    '...OWWWWWwOO....',
    '...OggggggOO....',
    '...ORRRRRkO.....',
    '...ORWRRrkO.....',
    '....ORRRrkO.....',
    '....ORWrrkO.....',
    '...ORRRRrkO.....',
    '...ORWRrrkO.....',
    '...ORrrrrkO.....',
    '...OkkkkkkO.....',
    '....OOOOOO......',
    '................',
    '................',
    '................',
  ],
  trash_styro: [
    '................',
    '.........OO.OO..',
    '........OWO.OWO.',
    '.......OWWOOWWO.',
    '....OOOOOWWWWwO.',
    '...OWWWWOWWWWwO.',
    '..OWWWWWOWwWWwO.',
    '.OWWWWWWOwwwwOO.',
    '.OwwwwwwOwwwO...',
    '.OWWWWWwOOOO....',
    '..OwwwwwO.......',
    '...OOOOOO.......',
    '................',
    '................',
    '................',
    '................',
  ],
  trash_battery: [
    '......OOOO......',
    '......OGgO......',
    '....OOOOOOOO....',
    '....OYYYYaOO....',
    '....OYzYYaOO....',
    '....OzzzzAO.....',
    '....OYYYYaO.....',
    '....OKKKKzO.....',
    '....OKWKzzO.....',
    '....OKKKzzO.....',
    '....OKKKzzO.....',
    '....OKWWzzO.....',
    '....OzzzzzO.....',
    '....OOOOOOO.....',
    '................',
    '................',
  ],
  care_ecoenzyme: [
    '......OOOO......',
    '......OTtO......',
    '......OtmO......',
    '.....OCCCCO.....',
    '....OCWCCcO.....',
    '...OCCCCCCcO....',
    '...OCYYYYAO.....',
    '...OCYWYAAO.....',
    '...OCYYYYAO.....',
    '...OCYAAaaO.....',
    '...OCAAAAaO.....',
    '...OCaaaaAO.....',
    '....OOOOOOO.....',
    '................',
    '................',
    '................',
  ],
  care_lotus: [
    '................',
    '.......OO.......',
    '......ONNO......',
    '....OONNNOO.....',
    '...ONNYNYNNO....',
    '...ONnNNNnNO....',
    '..OOEnnnnEOO....',
    '.OEEEEeeEEEEO...',
    '.OEeEEeeEEeEO...',
    '.OeeeeeeeeeeO...',
    '..OddddddddO....',
    '...OOOOOOOO.....',
    '................',
    '................',
    '................',
    '................',
  ],
  care_fish_bucket: [
    '................',
    '...OOOOOOOOOO...',
    '..OTCCCCCCCCtO..',
    '..OTcFFccFFctO..',
    '..OOGGGGGGGGOO..',
    '..OTTTTTttttTO..',
    '..OTmTTmTTmTTO..',
    '..OOGGGGGGGGOO..',
    '...OTTTttttTO...',
    '...OTmTTmTTTO...',
    '...OmmmmmmmmO...',
    '....OOOOOOOO....',
    '................',
    '................',
    '................',
    '................',
  ],
  pu_boots: [
    '.............W..',
    '..OOOO......WWW.',
    '..OYYO.......W..',
    '..OBBO.OOOO.....',
    '..OBbO.OYYO.....',
    '..OBbO.OBBO.....',
    '..OBbO.OBbO.....',
    '..OBbO.OBbO.....',
    '..OBBbOOBBbO....',
    '.OBBBbOOBBBbO...',
    '.ObbbbOObbbbO...',
    '..OOOO..OOOO....',
    '................',
    '................',
    '................',
    '................',
  ],
  pu_net: [
    '........OOOO....',
    '.......OTWWtO...',
    '......OTwWWwtO..',
    '......OTWWwWtO..',
    '......OTwWWwtO..',
    '.......OTttOO...',
    '......OTtOO.....',
    '.....OTtO.......',
    '....OTtO........',
    '...OTtO.........',
    '..OTtO..........',
    '..OO............',
    '................',
    '................',
    '................',
    '................',
  ],
  pu_npc: [
    '....OOOOOOOO....',
    '...OYYYYYYYYO...',
    '..OYYEEEEEEYYO..',
    '..OYEEEWWEEEYO..',
    '..OYEEWWWEeEYO..',
    '..OYEWWWWeeEYO..',
    '..OYEWWWeeeEYO..',
    '..OYEeeWeeeEYO..',
    '..OYEeeeeedEYO..',
    '..OYYddddddYYO..',
    '...OYYYYYYYYO...',
    '....OOOOOOOO....',
    '................',
    '................',
    '................',
    '................',
  ],
  rest_drink: [
    '.......OO.......',
    '......OTtO......',
    '....OOOOOOOO....',
    '...OEEEEEEEEO...',
    '..OEEeEEEEeEEO..',
    '..OEeWWWWWWeeO..',
    '..OEeWCCCCWeeO..',
    '..OeeWCCCCWeeO..',
    '..OeeeWWWWeeeO..',
    '...OeeeeeeeeO...',
    '...OddddddddO...',
    '....OOOOOOOO....',
    '................',
    '................',
    '................',
    '................',
  ],
  fauna_fish: [
    '................',
    '................',
    '.......OOOOO....',
    '.....OOFFFFFOO..',
    '..OOOFFFWFFFFO..',
    '.OOffOFFOFFFFfO.',
    '.OOfOFFFFFFFFfO.',
    '..OOfOFFFFFFfO..',
    '...OOOffffffOO..',
    '......OOOOOO....',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  fauna_butterfly: [
    '................',
    '....O......O....',
    '..OO.O....O.OO..',
    '.ONNNOO..OONNNO.',
    '.ONYYNOOOONYYNO.',
    '.ONNNnOzzOnNNNO.',
    '..OOnnOzzOnnOO..',
    '...OO.OzzO.OO...',
    '..ONNOOzzOONNO..',
    '..ONnNOzzONnNO..',
    '...OO.OzzO.OO...',
    '.......OO.......',
    '................',
    '................',
    '................',
    '................',
  ],
};

// ─── 16x24 Native Sorting Bins (1 x 1.5 tile) ─────────────────────
const buildBinGrid = (): string[] => [
  '................',
  '................',
  '.....OOOOOO.....',
  '....OLLLLLLO....',
  '..OOOOOOOOOOOO..',
  '.OLLLLLLLLLLLLO.',
  '.OMMMMMMMMMMMMO.',
  '.OODDDDDDDDDDOO.',
  '..OOOOOOOOOOOO..',
  '..OMMLMMLMMLDO..',
  '..OMMLMMLMMLDO..',
  '..OMMDMMDMMLDO..',
  '..OMMDMMDMMLDO..',
  '..OMMDMMDMMLDO..',
  '..OMMDMMDMMLDO..',
  '..OMMDMMDMMLDO..',
  '..OMMDMMDMMLDO..',
  '..OMMDMMDMMLDO..',
  '..OMMDMMDMMLDO..',
  '..ODDDDDDDDDDO..',
  '...OOOOOOOOOO...',
  '................',
  '................',
  '................',
];

const BIN_COLORS: Record<'green' | 'yellow' | 'red', { L: string; M: string; D: string }> = {
  green: { L: '#4ade80', M: '#16a34a', D: '#166534' },
  yellow: { L: '#fde047', M: '#eab308', D: '#a16207' },
  red: { L: '#f87171', M: '#dc2626', D: '#991b1b' },
};

// ─── 16x32 Native Stardew Farmer-Proportioned Volunteer ───────────
const buildVolunteerGrid = (dir: FacingDir, pose: AnimPose): string[] => {
  const isUp = dir === 'up';
  const isSide = dir === 'left' || dir === 'right';

  if (pose === 'pickup') {
    // Cozy Stardew overhead-lift / pickup pose (arms raised holding item!)
    return [
      '..OO........OO..',
      '.OGGO......OGGO.',
      '.OGgO.OOOO.OgGO.',
      '..OSOOCCCCOOSO..',
      '..OSOCcCCcCOSO..',
      '...OOHHHHHHOO...',
      '...OHSSSSSSHO...',
      '...OHSOSSOSHO...',
      '...OSSSSSSSSO...',
      '....OssssssO....',
      '...OOVWWWWVOO...',
      '...OOVVLVVVOO...',
      '...OOVVVVVVOO...',
      '...OOVVddVVOO...',
      '...OOVVVVVVOO...',
      '...OOVddddVOO...',
      '...OOOOOOOOOO...',
      '...OOPPPPPPOO...',
      '...OPPPPPppPO...',
      '...OPPPOOPPPO...',
      '...OPPPOOPPPO...',
      '...OpppOOpppO...',
      '...OBBBOOBBBO...',
      '...OBBbOOBBbO...',
      '...OBBbOOBBbO...',
      '..OBBBbOOBBBbO..',
      '..ObbbbOObbbbO..',
      '...OOOO..OOOO...',
      '................',
      '................',
      '................',
      '................',
    ];
  }

  if (isSide) {
    // True Stardew side-profile sprite (facing right; flipped horizontally for left)
    const headSide = [
      '.....OOOOOOO....',
      '....OCCCCCCCO...',
      '...OCCCCccCCCOO.',
      '...OcccccccccccO',
      '...OHHHHHHHOOOO.',
      '...OHHSSSSSSO...',
      '...OHHSSSOSSO...',
      '...OHHSSSSSSO...',
      '....OHSsssSO....',
      '.....OssssO.....',
    ];
    const torsoSide =
      pose === 'walk1'
        ? [
            '....OOVWWVOO....',
            '...OOWVVLVVOO...',
            '...OOSVVVVVVO...',
            '....OOGVVddVO...',
            '.....OGVVVVVO...',
            '......OVdddVO...',
            '......OOOOOOO...',
            '.....OOPPPPPO...',
          ]
        : pose === 'walk2'
        ? [
            '....OOVWWVOO....',
            '....OOVVLVWOO...',
            '....OOVVVVSOO...',
            '....OOVddVGGO...',
            '....OOVVVVGO....',
            '....OOVdddVO....',
            '....OOOOOOOO....',
            '.....OOPPPPPO...',
          ]
        : [
            '....OOVWWVOO....',
            '....OOVVLVVOO...',
            '....OOVVVVVOO...',
            '....OOVGVVVOO...',
            '....OOVGVVdOO...',
            '....OOVgVddOO...',
            '....OOOOOOOO....',
            '.....OOPPPPPO...',
          ];
    const legsSide =
      pose === 'walk1'
        ? [
            '....OPPPOPPPO...',
            '...OPPPO.OPPPO..',
            '...OpppO..OpppO.',
            '..OBBBO...OBBBO.',
            '..OBBbO...OBBbO.',
            '..OBBBbO..OBBBbO',
            '..ObbbbO..ObbbbO',
            '...OOOO....OOOO.',
            '................',
            '................',
          ]
        : pose === 'walk2'
        ? [
            '....OPPPOPPPO...',
            '....OPPPOOPPPO..',
            '....OpppO.OpppO.',
            '....OBBBO.OBBBO.',
            '...OBBbO...OBBbO',
            '...OBBBbO..OBBBbO',
            '...ObbbbO..ObbbbO',
            '....OOOO....OOOO',
            '................',
            '................',
          ]
        : [
            '.....OPPPPPO....',
            '.....OPPPppO....',
            '.....OPPPppO....',
            '.....OpppppO....',
            '.....OBBBBBO....',
            '.....OBBBbbO....',
            '.....OBBBBbbO...',
            '.....ObbbbbbO...',
            '......OOOOOO....',
            '................',
          ];

    return [
      '................',
      '................',
      ...headSide,
      ...torsoSide,
      ...legsSide,
      '................',
      '................',
    ].slice(0, 32);
  }

  const headDown = [
    '....OOOOOOOO....',
    '...OCCCCCCCCO...',
    '..OCCCCccCCCCO..',
    '..OccccccccccO..',
    '..OOHHHHHHHHOO..',
    '..OHSSSSSSSSHO..',
    '..OHSOSSSSOSHO..',
    '..OSSSSSSSSsSO..',
    '...OSssSSssSO...',
    '....OssssssO....',
  ];
  const headUp = [
    '....OOOOOOOO....',
    '...OCCCCCCCCO...',
    '..OCCCCccCCCCO..',
    '..OccccccccccO..',
    '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..',
    '..OHHHHHHHHHHO..',
    '...OHHHHHHHHO...',
    '....OOOOOOOO....',
  ];

  const torso = [
    '...OOVWWWWVOO...',
    '..OWOVVLVVVOWO..',
    '..OWOVVVVVVOWO..',
    '..OSOVVVVVVOSO..',
    '..OSOVVddVVOSO..',
    '..OGOVVVVVVOGO..',
    '..OGOVddddVOGO..',
    '..OgOOOOOOOOgO..',
  ];

  const legsIdle = [
    '...OOPPPPPPOO...',
    '...OPPPPPppPO...',
    '...OPPPOOPPPO...',
    '...OPPPOOPPPO...',
    '...OpppOOpppO...',
    '...OBBBOOBBBO...',
    '...OBBbOOBBbO...',
    '...OBBbOOBBbO...',
    '..OBBBbOOBBBbO..',
    '..ObbbbOObbbbO..',
    '...OOOO..OOOO...',
  ];

  const legsWalk1 = [
    '...OOPPPPPPOO...',
    '...OPPPPPppPO...',
    '...OPPPOOPPPO...',
    '...OpppOOPPPO...',
    '...OBBBOOpppO...',
    '...OBBbOOBBBO...',
    '..OBBBbOOBBbO...',
    '..ObbbbOOBBbO...',
    '...OOOO.OBBBbO..',
    '........ObbbbO..',
    '.........OOOO...',
  ];

  const legsWalk2 = [
    '...OOPPPPPPOO...',
    '...OPPPPPppPO...',
    '...OPPPOOPPPO...',
    '...OPPPOOpppO...',
    '...OpppOOBBBO...',
    '...OBBBOOBBbO...',
    '...OBBbOOBBBbO..',
    '...OBBbOObbbbO..',
    '..OBBBbO.OOOO...',
    '..ObbbbO........',
    '...OOOO.........',
  ];

  const legs = pose === 'walk1' ? legsWalk1 : pose === 'walk2' ? legsWalk2 : legsIdle;
  return [
    '................',
    '................',
    ...(isUp ? headUp : headDown),
    ...torso,
    ...legs,
    '................',
  ];
};

// ─── 16x16 Bust -> 64x64 Crisp Stardew Dialog Portrait ────────────
const PORTRAIT_GRID = [
  '....OOOOOOOO....',
  '...OCCCCCCCCO...',
  '..OCCCCccCCCCO..',
  '..OccccccccccO..',
  '..OOHHHHHHHHOO..',
  '..OHSSSSSSSSHO..',
  '..OHSOSSSSOSHO..',
  '..OSSSSSSSSsSO..',
  '..OOSssSSssSOO..',
  '...OOSssssSOO...',
  '..OOVWWWWWWVOO..',
  '.OOVVLVVVVLVVOO.',
  '.OOVVVVVVVVVVOO.',
  '.OOVVVVddVVVVOO.',
  '.OOVddddddddVOO.',
  '.OOOOOOOOOOOOOO.',
];

const spriteCache = new Map<string, HTMLCanvasElement>();
const dataUrlCache = new Map<string, string>();

export function getItemSprite(key: string): HTMLCanvasElement | null {
  if (spriteCache.has(key)) return spriteCache.get(key)!;
  const grid = ITEM_GRIDS[key];
  if (!grid) return null;
  const c = renderGrid(grid, BASE_PALETTE, 16, 16);
  spriteCache.set(key, c);
  return c;
}

export function getBinSprite(bin: 'green' | 'yellow' | 'red'): HTMLCanvasElement {
  const cacheKey = `bin_${bin}`;
  if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey)!;
  const pal = { ...BASE_PALETTE, ...BIN_COLORS[bin] };
  const c = renderGrid(buildBinGrid(), pal, 16, 24);
  spriteCache.set(cacheKey, c);
  return c;
}

export function getVolunteerSprite(
  outfit: VolunteerOutfitId,
  dir: FacingDir,
  pose: AnimPose
): HTMLCanvasElement {
  const normDir = dir === 'left' ? 'right' : dir;
  const cacheKey = `vol_${outfit}_${normDir}_${pose}`;
  if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey)!;
  const op = OUTFIT_PALETTES[outfit];
  const pal: Record<string, string> = {
    ...BASE_PALETTE,
    C: op.capLight,
    c: op.capDark,
    L: op.vestLight,
    V: op.vestMid,
    d: op.vestDark,
  };
  const c = renderGrid(buildVolunteerGrid(normDir, pose), pal, 16, 32);
  spriteCache.set(cacheKey, c);
  return c;
}

export function getPortraitDataUrl(outfit: VolunteerOutfitId): string {
  const cacheKey = `portrait_${outfit}`;
  if (dataUrlCache.has(cacheKey)) return dataUrlCache.get(cacheKey)!;
  const op = OUTFIT_PALETTES[outfit];
  const pal: Record<string, string> = {
    ...BASE_PALETTE,
    C: op.capLight,
    c: op.capDark,
    L: op.vestLight,
    V: op.vestMid,
    d: op.vestDark,
  };
  const base = renderGrid(PORTRAIT_GRID, pal, 16, 16);
  const out = document.createElement('canvas');
  out.width = 64;
  out.height = 64;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#fff6e0';
  ctx.fillRect(0, 0, 64, 64);
  ctx.drawImage(base, 0, 0, 64, 64);
  const url = out.toDataURL('image/png');
  dataUrlCache.set(cacheKey, url);
  return url;
}

export function getSpriteDataUrl(
  kind: 'item' | 'volunteer',
  key: string,
  scale = 4
): string {
  const cacheKey = `${kind}_${key}_${scale}`;
  if (dataUrlCache.has(cacheKey)) return dataUrlCache.get(cacheKey)!;
  const src =
    kind === 'volunteer'
      ? getVolunteerSprite(key as VolunteerOutfitId, 'down', 'idle')
      : getItemSprite(key);
  if (!src) return '';
  const out = document.createElement('canvas');
  out.width = src.width * scale;
  out.height = src.height * scale;
  const ctx = out.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, out.width, out.height);
  const url = out.toDataURL('image/png');
  dataUrlCache.set(cacheKey, url);
  return url;
}
