import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { feedback } from './ui/FeedbackProvider';
import { Store, X, CheckCircle2, Loader2, Tag, MapPin, Phone, User, Instagram, Coins } from 'lucide-react';

interface UmkmRegisterModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

const UMKM_CATEGORIES = [
  'Kuliner & Minuman',
  'Produk Ramah Lingkungan',
  'Fashion & Kerajinan',
  'Jasa & Retail Lokal',
];

export const UmkmRegisterModal: React.FC<UmkmRegisterModalProps> = ({ onClose, onSuccess }) => {
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [category, setCategory] = useState(UMKM_CATEGORIES[0]);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [instagram, setInstagram] = useState('');
  const [voucherTitle, setVoucherTitle] = useState('');
  const [voucherPoints, setVoucherPoints] = useState(500);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !ownerName.trim() || !phone.trim() || !address.trim() || !voucherTitle.trim()) {
      feedback.toast.warning('Mohon lengkapi nama usaha, pemilik, WhatsApp, alamat, dan judul voucher.');
      return;
    }
    if (voucherPoints < 50) {
      feedback.toast.warning('Nilai poin voucher minimal 50 NP.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'umkm_partners'), {
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        category,
        phone: phone.trim(),
        address: address.trim(),
        instagram: instagram.trim().replace(/^@/, ''),
        voucherTitle: voucherTitle.trim(),
        voucherPoints: Number(voucherPoints),
        notes: notes.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      setSubmitted(true);
      feedback.toast.success('Pendaftaran UMKM berhasil dikirim! Menunggu verifikasi Admin.');
      if (onSuccess) onSuccess();
    } catch (err: any) {
      console.error('Gagal mendaftar UMKM:', err);
      feedback.toast.error('Gagal mengirim pendaftaran UMKM: ' + (err?.message || 'Coba lagi'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-stone-950/70 backdrop-blur-sm z-[120] flex items-center justify-center p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 18 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 18 }}
          transition={{ type: 'spring', damping: 24, stiffness: 300 }}
          className="bg-white rounded-[32px] p-6 sm:p-7 w-full max-w-lg shadow-2xl border border-stone-100 relative overflow-hidden my-auto max-h-[92vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-amber-500 via-emerald-500 to-teal-500" />

          <div className="flex items-center justify-between mb-4 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Store size={20} />
              </div>
              <div>
                <h3 className="font-display font-black text-lg text-stone-900">Daftar Mitra UMKM</h3>
                <p className="text-xs text-stone-500">Bergabung sebagai merchant Voucher UMKM NeuroCycle</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal pendaftaran UMKM"
              className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-500 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {submitted ? (
            <div className="py-8 text-center space-y-4">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', damping: 14, stiffness: 240 }}
                className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto"
              >
                <CheckCircle2 size={34} />
              </motion.div>
              <div>
                <h4 className="font-display font-black text-xl text-stone-900">Pengajuan Terkirim!</h4>
                <p className="text-xs text-stone-500 mt-1.5 leading-relaxed max-w-sm mx-auto">
                  Terima kasih, <span className="font-bold text-stone-700">{businessName}</span>. Tim Admin akan memverifikasi data usaha Anda. Setelah disetujui, voucher Anda otomatis tampil di Penukaran Poin.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-sm transition-all cursor-pointer"
              >
                Selesai
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-3.5 pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                    Nama UMKM / Toko *
                  </label>
                  <div className="relative">
                    <Store size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="cth: Kedai Kopi Hijau"
                      className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                    Nama Pemilik *
                  </label>
                  <div className="relative">
                    <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="cth: Budi Santoso"
                      className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                    Kategori Usaha
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium text-stone-800 focus-eco"
                  >
                    {UMKM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                    No. WhatsApp *
                  </label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                  Alamat Usaha *
                </label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3.5 top-3 text-stone-400" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Jl. Merdeka No. 10, Surakarta"
                    className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                  Instagram Usaha (Opsional)
                </label>
                <div className="relative">
                  <Instagram size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="@kedaikopihijau"
                    className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-800 flex items-center gap-1.5">
                  <Tag size={12} />
                  Penawaran Voucher UMKM
                </p>
                <div>
                  <label className="text-[10px] font-bold text-stone-600 mb-1 block">
                    Judul Voucher / Promo *
                  </label>
                  <input
                    type="text"
                    value={voucherTitle}
                    onChange={(e) => setVoucherTitle(e.target.value)}
                    placeholder="cth: Diskon Rp 10.000 Minuman Herbal"
                    className="w-full px-3 py-2.5 bg-white border border-amber-200 rounded-xl text-sm text-stone-800 focus-eco"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-stone-600 mb-1 block">
                      Harga Tukar (NeuroPoints) *
                    </label>
                    <div className="relative">
                      <Coins size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-500" />
                      <input
                        type="number"
                        min={50}
                        step={50}
                        value={voucherPoints}
                        onChange={(e) => setVoucherPoints(parseInt(e.target.value, 10) || 0)}
                        className="w-full pl-9 pr-3 py-2.5 bg-white border border-amber-200 rounded-xl text-sm font-bold text-stone-800 focus-eco"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-stone-600 mb-1 block">
                      Catatan Syarat (Opsional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Min. belanja Rp 25rb"
                      className="w-full px-3 py-2.5 bg-white border border-amber-200 rounded-xl text-sm text-stone-800 focus-eco"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-5 py-3 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-2xl font-bold text-xs transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs shadow-lg shadow-emerald-600/20 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    <span>Kirim Pendaftaran UMKM</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default UmkmRegisterModal;
