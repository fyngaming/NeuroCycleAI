import React, { useEffect, useState } from 'react';
import {
  UtensilsCrossed,
  ShoppingBasket,
  Shirt,
  Sparkles,
  Wrench,
  Leaf,
} from 'lucide-react';
import { normalizePhotoUrl } from '../../lib/photoUrl';
import { resolveUmkmCategory, type UmkmIconName } from '../../lib/umkmCategories';

const ICON_MAP: Record<UmkmIconName, React.ElementType> = {
  UtensilsCrossed,
  ShoppingBasket,
  Shirt,
  Sparkles,
  Wrench,
  Leaf,
};

interface UmkmThumbnailProps {
  imageUrl?: string | null;
  category?: string | null;
  title?: string;
  className?: string;
  iconSize?: number;
  roundedClassName?: string;
  showEmojiBadge?: boolean;
}

/**
 * Menampilkan thumbnail Voucher UMKM.
 * - Jika ada gambar (link / hasil upload) dan tidak rusak -> tampilkan gambar.
 * - Jika kosong atau link rusak -> tampilkan logo sesuai kategori usaha.
 */
export const UmkmThumbnail: React.FC<UmkmThumbnailProps> = ({
  imageUrl,
  category,
  title,
  className = 'w-full h-full',
  iconSize = 24,
  roundedClassName = 'rounded-2xl',
  showEmojiBadge = false,
}) => {
  const [broken, setBroken] = useState(false);
  const resolved = resolveUmkmCategory(category);
  const Icon = ICON_MAP[resolved.icon];
  const hasImage = Boolean(imageUrl && imageUrl.trim()) && !broken;

  useEffect(() => {
    setBroken(false);
  }, [imageUrl]);

  return (
    <div className={`relative overflow-hidden ${roundedClassName} ${className}`}>
      {hasImage ? (
        <img
          src={normalizePhotoUrl(imageUrl as string)}
          alt={title || resolved.label}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={() => setBroken(true)}
        />
      ) : (
        <div
          className={`w-full h-full flex flex-col items-center justify-center bg-linear-to-br ${resolved.gradientClass} text-white`}
        >
          <Icon size={iconSize} strokeWidth={2.2} />
          {showEmojiBadge && (
            <span
              className={`mt-1 text-[9px] font-black uppercase tracking-widest text-white/90`}
            >
              {resolved.label}
            </span>
          )}
        </div>
      )}
      {showEmojiBadge && hasImage && (
        <span
          className={`absolute bottom-1.5 left-1.5 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-white/90 ${resolved.textClass} shadow-sm`}
        >
          {resolved.label}
        </span>
      )}
    </div>
  );
};

export default UmkmThumbnail;
