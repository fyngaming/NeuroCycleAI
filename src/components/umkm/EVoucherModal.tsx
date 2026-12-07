import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Copy,
  MessageCircle,
  Instagram,
  MapPin,
  Coins,
  Store,
  ScanLine,
  ShieldCheck,
  CalendarDays,
  ArrowLeft,
} from 'lucide-react';
import { feedback } from '../ui/FeedbackProvider';
import { VoucherCountdown } from '../ui/VoucherCountdown';
import { UmkmThumbnail } from './UmkmThumbnail';
import { normalizeInstagram, normalizeWaPhone } from '../../lib/voucherCode';

export interface EVoucherData {
  code: string;
  title: string;
  points: number;
  date: string;
  userName?: string;
  status?: string;
  usedAt?: string;
  issuedAt?: string;
  expiredAt?: string;
  umkmName?: string;
  umkmPhone?: string;
  umkmInstagram?: string;
  umkmAddress?: string;
  umkmCategory?: string;
  umkmCategoryLabel?: string;
  imageUrl?: string;
  notes?: string;
}

interface EVoucherModalProps {
  voucher: EVoucherData;
  onClose: () => void;
}

export const EVoucherModal: React.FC<EVoucherModalProps> = ({ voucher, onClose }) => {
  const [cashierMode, setCashierMode] = useState(false);
  const [copied, setCopied] = useState(false);

  const waPhone = normalizeWaPhone(voucher.umkmPhone);
  const instagram = normalizeInstagram(voucher.umkmInstagram);
  const isUsed = voucher.status === 'used';
  // QR memuat kode voucher + nama pemilik agar UMKM bisa memverifikasi
  // bahwa voucher benar milik user yang terdaftar pada riwayat klaim.
  const qrValue = voucher.userName
    ? `NCV:${voucher.code}|${encodeURIComponent(voucher.userName)}`
    : `NCV:${voucher.code}`;
  const expiredAt = voucher.expiredAt ? new Date(voucher.expiredAt) : null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!expiredAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [voucher.expiredAt]);
  const isExpired = expiredAt ? now > expiredAt.getTime() : false;
  const formatUsedAt = (iso?: string) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime())
      ? '-'
      : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) +
          ' ' +
          d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  const waMessage = encodeURIComponent(
    `Halo ${voucher.umkmName || 'Mitra UMKM'}! Saya ingin menukarkan E-Voucher NeuroCycle.\n\n` +
      `Kode: ${voucher.code}\n` +
      `Promo: ${voucher.title}\n` +
      (voucher.notes ? `Syarat: ${voucher.notes}\n` : '') +
      `\nMohon info ketersediaan/stok dan cara klaimnya. Terima kasih!`
  );

  const handleCopy = () => {
    navigator.clipboard
      .writeText(voucher.code)
      .then(() => {
        setCopied(true);
        feedback.toast.success(`Kode ${voucher.code} disalin.`);
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => feedback.toast.error('Gagal menyalin kode voucher.'));
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-stone-950/75 backdrop-blur-sm z-[400] flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 24 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0, y: 24 }}
        transition={{ type: 'spring', damping: 24, stiffness: 280 }}
        className="w-full max-w-md my-auto rounded-[32px] overflow-hidden bg-white shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {isUsed ? (
          <div className="p-6 relative">
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup e-voucher"
              className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-500 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
            <div className="text-center py-6">
              <div className="w-16 h-16 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-5">
                <ShieldCheck size={30} />
              </div>
              <p className="text-[10px] font-black uppercase tracking-widest text-blue-700 mb-1">
                Voucher Sudah Digunakan
              </p>
              <p className="font-mono font-black text-2xl text-stone-900 tracking-tight break-all">
                {voucher.code}
              </p>
              <p className="text-sm font-bold text-stone-700 mt-3">{voucher.title}</p>
              <p className="text-xs text-stone-500 mt-1">{voucher.umkmName}</p>
            </div>
            <div className="rounded-2xl bg-blue-50 border border-blue-200 px-4 py-3 text-center">
              <p className="text-xs font-bold text-blue-800">
                Voucher ini sudah ditukarkan dan tidak dapat digunakan lagi.
              </p>
              <p className="text-[11px] text-blue-700/80 mt-1">
                Ditukarkan pada {formatUsedAt(voucher.usedAt)}.
              </p>
            </div>
            <p className="text-[10px] text-stone-400 text-center mt-4 leading-relaxed">
              Klaim voucher baru melalui katalog hadiah jika ingin menukar promo lagi.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 w-full py-3.5 bg-stone-900 hover:bg-stone-800 text-white rounded-2xl text-sm font-bold transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        ) : cashierMode ? (
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={() => setCashierMode(false)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-500 hover:text-stone-800 cursor-pointer"
              >
                <ArrowLeft size={14} /> Kembali
              </button>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg">
                Mode Kasir
              </span>
            </div>
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5">
                <ScanLine size={32} />
              </div>
              <p className="text-xs font-bold uppercase tracking-widest text-stone-400 mb-2">
                Tunjukkan ke Kasir
              </p>
              <p className="font-mono font-black text-3xl text-stone-900 tracking-tight break-all">
                {voucher.code}
              </p>
              <p className="text-sm font-bold text-stone-700 mt-4">{voucher.title}</p>
              <p className="text-xs text-stone-500 mt-1">{voucher.umkmName}</p>
              {voucher.userName && (
                <p className="text-xs font-bold text-stone-700 mt-1.5">
                  Pemilik: {voucher.userName}
                </p>
              )}
              <div className="mt-5 inline-flex p-3 bg-white rounded-2xl border border-stone-200 shadow-sm">
                <QRCodeSVG value={qrValue} size={168} level="M" includeMargin={false} />
              </div>
              <p className="text-[10px] text-stone-400 mt-2">Pindai QR ini di dashboard UMKM</p>
              {voucher.expiredAt && (
                <div className="mt-3 flex justify-center">
                  <VoucherCountdown
                    expiredAt={voucher.expiredAt}
                    issuedAt={voucher.issuedAt}
                    compact
                  />
                </div>
              )}
              {isExpired && (
                <p className="mt-2 text-[11px] font-bold text-red-600">
                  Voucher sudah kadaluarsa dan tidak bisa ditukar.
                </p>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="mt-4 inline-flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold transition-colors cursor-pointer"
              >
                <Copy size={14} /> Salin Kode
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Header visual */}
            <div className="relative h-32 w-full overflow-hidden bg-stone-50">
              <UmkmThumbnail
                imageUrl={voucher.imageUrl}
                category={voucher.umkmCategory || voucher.umkmCategoryLabel}
                title={voucher.umkmName || voucher.title}
                className="w-full h-full"
                iconSize={48}
                roundedClassName="rounded-none"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/55 via-black/10 to-transparent" />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg bg-white/90 text-emerald-700 shadow-sm">
                <ShieldCheck size={11} /> E-Voucher Resmi
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup e-voucher"
                className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-white/90 hover:bg-white text-stone-600 flex items-center justify-center shadow-sm transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
              <div className="absolute bottom-3 left-4 right-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/80">
                  {voucher.umkmCategoryLabel || 'Voucher UMKM'}
                </p>
                <p className="text-base font-display font-black text-white leading-tight truncate">
                  {voucher.umkmName || 'Mitra UMKM'}
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="text-center">
                <h3 className="font-display font-black text-lg text-stone-900 leading-snug">
                  {voucher.title}
                </h3>
                {voucher.umkmAddress && (
                  <p className="inline-flex items-start gap-1.5 text-xs text-stone-500 mt-1.5 text-left">
                    <MapPin size={13} className="mt-0.5 shrink-0 text-amber-500" />
                    <span>{voucher.umkmAddress}</span>
                  </p>
                )}
              </div>

              {/* QR + Kode voucher */}
              <div className="relative rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/60 px-4 py-4 text-center">
                <div className="inline-flex p-2.5 bg-white rounded-xl border border-amber-200 mb-3 shadow-sm">
                  <QRCodeSVG value={qrValue} size={132} level="M" includeMargin={false} />
                </div>
                <p className="text-[9px] font-black uppercase tracking-widest text-amber-700/70 mb-1">
                  Kode Voucher Unik
                </p>
                <p className="font-mono font-black text-2xl text-stone-900 tracking-tight break-all">
                  {voucher.code}
                </p>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-amber-200 text-amber-700 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-amber-50 transition-colors cursor-pointer"
                >
                  <Copy size={12} /> {copied ? 'Tersalin' : 'Salin Kode'}
                </button>
              </div>

              <div className="flex items-center justify-center gap-4 text-[11px] text-stone-500">
                <span className="inline-flex items-center gap-1.5">
                  <Coins size={13} className="text-amber-500" />
                  {voucher.points.toLocaleString()} NP
                </span>
                <span className="w-px h-3 bg-stone-200" />
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={13} className="text-stone-400" />
                  {voucher.date}
                </span>
              </div>

              {voucher.expiredAt && (
                <VoucherCountdown expiredAt={voucher.expiredAt} issuedAt={voucher.issuedAt} />
              )}

              {voucher.notes && (
                <p className="text-[11px] text-stone-500 bg-stone-50 border border-stone-100 rounded-xl px-3 py-2">
                  Syarat: {voucher.notes}
                </p>
              )}

              {/* Aksi langsung ke UMKM */}
              <div className="space-y-2">
                {waPhone && (
                  <a
                    href={`https://wa.me/${waPhone}?text=${waMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm active:scale-[0.98] transition-all"
                  >
                    <MessageCircle size={17} /> Chat WhatsApp UMKM
                  </a>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {instagram && (
                    <a
                      href={`https://instagram.com/${instagram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 py-3 rounded-2xl bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-700 text-xs font-bold transition-colors"
                    >
                      <Instagram size={15} /> Instagram
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (isExpired) {
                        feedback.toast.error('Voucher sudah kadaluarsa dan tidak bisa ditukar.');
                        return;
                      }
                      setCashierMode(true);
                    }}
                    disabled={isExpired}
                    className={`flex items-center justify-center gap-2 py-3 rounded-2xl border text-xs font-bold transition-colors ${isExpired ? 'bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed' : 'bg-stone-50 hover:bg-stone-100 border-stone-200 text-stone-700 cursor-pointer'} ${instagram ? '' : 'col-span-2'}`}
                  >
                    <ScanLine size={15} /> {isExpired ? 'Voucher Kadaluarsa' : 'Tunjukkan di Kasir'}
                  </button>
                </div>
                {!waPhone && !instagram && (
                  <p className="text-[10px] text-stone-400 text-center">
                    Kontak UMKM belum tersedia. Tunjukkan kode voucher ini langsung di toko.
                  </p>
                )}
              </div>

              <p className="text-[10px] text-stone-400 text-center leading-relaxed">
                Poin sudah terpotong otomatis. Tunjukkan kode ini ke kasir atau kirim melalui
                WA/IG. Kode tersimpan di Riwayat Hadiah.
              </p>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
};

export default EVoucherModal;
