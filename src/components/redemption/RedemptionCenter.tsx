import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Coins,
  Search,
  Gift,
  ShoppingBag,
  Plus,
  Clock,
  CheckCircle2,
  ScanLine,
  Instagram,
  Zap,
  Trees,
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { normalizePhotoUrl } from '../../lib/photoUrl';
import { UMKM_CATEGORIES, resolveUmkmCategory, isUmkmVoucher } from '../../lib/umkmCategories';
import { UmkmThumbnail } from '../umkm/UmkmThumbnail';

interface RedemptionCenterProps {
  points: number;
  onBack: () => void;
  onClaim: (offer: any) => void;
  onOpenUmkmRegister?: () => void;
}

export const RedemptionCenter: React.FC<RedemptionCenterProps> = ({
  points,
  onBack,
  onClaim,
  onOpenUmkmRegister,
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
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        list.sort((a: any, b: any) => a.points - b.points);
        setOffers(list);
        setLoading(false);
      },
      (err) => {
        console.error('Error loading offers:', err);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const categories = useMemo(() => {
    const base = ['Semua', 'Voucher UMKM', 'E-Wallet', 'Donasi', 'Merchandise'];
    const extras = Array.from(new Set(offers.map((o: any) => o.category).filter(Boolean))).filter(
      (c) => !base.includes(c)
    );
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
          <button
            onClick={onBack}
            className="p-3 bg-white rounded-2xl shadow-sm border border-stone-100 active:scale-95 transition-transform"
          >
            <ArrowLeft size={20} className="text-stone-600" />
          </button>
          <div className="bg-emerald-600 px-6 py-2 rounded-2xl text-white font-bold flex items-center gap-2 shadow-lg shadow-emerald-100">
            <Coins size={18} />
            {points.toLocaleString()} <span className="text-[10px] opacity-70">NP</span>
          </div>
        </header>

        <div className="mb-6">
          <h2 className="text-3xl font-display font-black text-stone-900 mb-2">Penukaran Poin</h2>
          <p className="text-sm text-stone-500">Ubah kepedulianmu menjadi manfaat nyata &amp; dukung UMKM lokal.</p>
        </div>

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
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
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
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  selectedUmkmCategory === 'Semua'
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
                  className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                    selectedUmkmCategory === cat.id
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
                onClick={() => {
                  setSelectedCategory('Semua');
                  setSearchQuery('');
                }}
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
                            className={`py-2.5 px-5 rounded-2xl font-bold text-xs shadow-sm transition-all shrink-0 cursor-pointer ${
                              points >= offer.points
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
                          <p className="text-[10px] font-black text-emerald-700/70 uppercase tracking-widest truncate">
                            {offer.category}
                          </p>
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
                        className={`py-3 px-5 rounded-2xl font-bold text-xs shadow-sm transition-all shrink-0 cursor-pointer ${
                          points >= offer.points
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
                {isUmkmVoucher(selectedOffer) ? (
                  <>
                    Kartu Voucher UMKM diterbitkan &amp;
                    <br />
                    poin langsung terpotong
                  </>
                ) : (
                  <>
                    Poin terpotong otomatis &amp;
                    <br />
                    Instagram DM admin akan terbuka
                  </>
                )}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default RedemptionCenter;
