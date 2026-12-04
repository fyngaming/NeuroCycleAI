export type UmkmIconName =
  | 'UtensilsCrossed'
  | 'ShoppingBasket'
  | 'Shirt'
  | 'Sparkles'
  | 'Wrench'
  | 'Leaf';

export interface UmkmCategory {
  id: string;
  label: string;
  icon: UmkmIconName;
  gradientClass: string;
  textClass: string;
  softBgClass: string;
  ringClass: string;
  borderClass: string;
}

export const UMKM_CATEGORIES: UmkmCategory[] = [
  {
    id: 'kuliner',
    label: 'Kuliner & Minuman',
    icon: 'UtensilsCrossed',
    gradientClass: 'from-amber-400 via-orange-400 to-rose-400',
    textClass: 'text-amber-700',
    softBgClass: 'bg-amber-50',
    ringClass: 'ring-amber-200',
    borderClass: 'border-amber-200',
  },
  {
    id: 'sembako',
    label: 'Sembako & Retail',
    icon: 'ShoppingBasket',
    gradientClass: 'from-emerald-400 via-teal-400 to-cyan-400',
    textClass: 'text-emerald-700',
    softBgClass: 'bg-emerald-50',
    ringClass: 'ring-emerald-200',
    borderClass: 'border-emerald-200',
  },
  {
    id: 'fashion',
    label: 'Fashion & Kerajinan',
    icon: 'Shirt',
    gradientClass: 'from-rose-400 via-pink-400 to-fuchsia-400',
    textClass: 'text-rose-700',
    softBgClass: 'bg-rose-50',
    ringClass: 'ring-rose-200',
    borderClass: 'border-rose-200',
  },
  {
    id: 'kecantikan',
    label: 'Kecantikan & Perawatan',
    icon: 'Sparkles',
    gradientClass: 'from-violet-400 via-purple-400 to-indigo-400',
    textClass: 'text-violet-700',
    softBgClass: 'bg-violet-50',
    ringClass: 'ring-violet-200',
    borderClass: 'border-violet-200',
  },
  {
    id: 'jasa',
    label: 'Jasa & Layanan',
    icon: 'Wrench',
    gradientClass: 'from-sky-400 via-blue-400 to-indigo-400',
    textClass: 'text-sky-700',
    softBgClass: 'bg-sky-50',
    ringClass: 'ring-sky-200',
    borderClass: 'border-sky-200',
  },
  {
    id: 'ramah-lingkungan',
    label: 'Produk Ramah Lingkungan',
    icon: 'Leaf',
    gradientClass: 'from-lime-400 via-emerald-400 to-teal-400',
    textClass: 'text-lime-700',
    softBgClass: 'bg-lime-50',
    ringClass: 'ring-lime-200',
    borderClass: 'border-lime-200',
  },
];

export const DEFAULT_UMKM_CATEGORY = UMKM_CATEGORIES[0];

// Pemetaan label lama (yang tersimpan di data existing) ke kategori baru.
const LEGACY_LABEL_MAP: Record<string, string> = {
  'kuliner & minuman': 'kuliner',
  kuliner: 'kuliner',
  minuman: 'kuliner',
  'sembako & retail': 'sembako',
  sembako: 'sembako',
  retail: 'sembako',
  'fashion & kerajinan': 'fashion',
  fashion: 'fashion',
  kerajinan: 'fashion',
  'kecantikan & perawatan': 'kecantikan',
  kecantikan: 'kecantikan',
  perawatan: 'kecantikan',
  'jasa & layanan': 'jasa',
  'jasa & retail lokal': 'jasa',
  jasa: 'jasa',
  layanan: 'jasa',
  'produk ramah lingkungan': 'ramah-lingkungan',
  'ramah lingkungan': 'ramah-lingkungan',
  'ramah-lingkungan': 'ramah-lingkungan',
};

/**
 * Mengembalikan kategori UMKM berdasarkan id atau label (termasuk data lama).
 * Selalu mengembalikan kategori valid agar fallback logo tidak pernah kosong.
 */
export function resolveUmkmCategory(value?: string | null): UmkmCategory {
  const raw = (value || '').trim().toLowerCase();
  if (!raw) return DEFAULT_UMKM_CATEGORY;

  const direct = UMKM_CATEGORIES.find((c) => c.id === raw || c.label.toLowerCase() === raw);
  if (direct) return direct;

  const legacyId = LEGACY_LABEL_MAP[raw];
  if (legacyId) {
    return UMKM_CATEGORIES.find((c) => c.id === legacyId) || DEFAULT_UMKM_CATEGORY;
  }

  const keyword = UMKM_CATEGORIES.find(
    (c) => raw.includes(c.label.toLowerCase()) || c.label.toLowerCase().includes(raw)
  );
  return keyword || DEFAULT_UMKM_CATEGORY;
}

/**
 * Menentukan apakah sebuah reward termasuk Voucher UMKM (bukan voucher biasa).
 * Dipakai agar daftar usaha bisa dikelompokkan khusus untuk Voucher UMKM.
 */
export function isUmkmVoucher(reward: {
  rewardType?: string;
  voucherType?: string;
  category?: string;
  umkmId?: string;
} | null | undefined): boolean {
  if (!reward) return false;
  if (reward.rewardType === 'umkm' || reward.voucherType === 'umkm') return true;
  if (reward.umkmId) return true;
  return (reward.category || '').toLowerCase().includes('umkm');
}
