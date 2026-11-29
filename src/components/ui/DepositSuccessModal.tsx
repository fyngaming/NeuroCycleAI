import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Award, Sparkles, Scale, Building2, Leaf, ArrowRight, X } from 'lucide-react';

export interface DepositSuccessData {
  id: string;
  partnerName: string;
  totalPoints: number;
  totalWeight: number;
  items?: Array<{ category: string; name?: string; weight: number; points: number }>;
  date?: string;
}

interface DepositSuccessModalProps {
  data: DepositSuccessData | null;
  onClose: () => void;
  onViewBalance?: () => void;
}

export const DepositSuccessModal: React.FC<DepositSuccessModalProps> = ({
  data,
  onClose,
  onViewBalance,
}) => {
  if (!data) return null;

  // Estimasi dampak lingkungan: ~1.28 kg CO2 terselamatkan per 1 kg sampah terkelola
  const co2Saved = (data.totalWeight * 1.28).toFixed(1);

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 bg-stone-900/80 backdrop-blur-md flex items-center justify-center z-[120] p-4 sm:p-6 overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 20 }}
          transition={{ type: 'spring', damping: 22, stiffness: 280 }}
          className="bg-white rounded-[36px] max-w-sm w-full p-6 sm:p-7 shadow-2xl relative overflow-hidden border border-emerald-100 text-stone-900 my-auto"
        >
          {/* Header Accent Bar */}
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-500" />

          {/* Close button */}
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="absolute top-5 right-5 w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>

          {/* Icon Selebrasi Bouncing */}
          <div className="flex justify-center mb-4 pt-2">
            <motion.div
              initial={{ rotate: -15, scale: 0 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 12, stiffness: 200, delay: 0.1 }}
              className="relative"
            >
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
                <Award size={42} className="stroke-[2.2]" />
              </div>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className="absolute -top-1.5 -right-1.5 text-amber-400"
              >
                <Sparkles size={22} className="fill-amber-400" />
              </motion.div>
            </motion.div>
          </div>

          {/* Judul & Bank Sampah */}
          <div className="text-center space-y-1 mb-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-black uppercase tracking-wider">
              <CheckCircle2 size={13} className="text-emerald-600" />
              <span>Setoran Terkonfirmasi</span>
            </div>
            <h3 className="font-display font-black text-2xl text-stone-900 leading-tight">
              Penyetoran Berhasil!
            </h3>
            <p className="text-xs text-stone-500 flex items-center justify-center gap-1 font-medium">
              <Building2 size={12} className="text-emerald-600" />
              <span>{data.partnerName || 'Bank Sampah'}</span>
            </p>
          </div>

          {/* Card Highlight Perolehan Poin */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl p-4 sm:p-5 text-white text-center shadow-lg shadow-emerald-600/25 mb-4 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 translate-x-4 -translate-y-4 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-100 mb-1">
              NeuroPoints Diperoleh
            </p>
            <div className="text-3xl sm:text-4xl font-display font-black tracking-tight text-white drop-shadow-xs">
              +{data.totalPoints.toLocaleString()} <span className="text-xl sm:text-2xl font-bold text-emerald-100">NP</span>
            </div>
            <p className="text-[11px] text-emerald-100/90 font-medium mt-1">
              Poin telah langsung ditambahkan ke akun Anda
            </p>
          </motion.div>

          {/* Detail Ringkasan Sampah & Dampak */}
          <div className="bg-stone-50 border border-stone-100 rounded-2xl p-3.5 space-y-2 mb-5">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
              <span className="flex items-center gap-1.5 text-stone-500">
                <Scale size={14} className="text-emerald-600" />
                Total Bobot:
              </span>
              <span className="font-black text-stone-900">{data.totalWeight} kg</span>
            </div>

            {/* Rincian Kategori jika ada */}
            {data.items && data.items.length > 0 && (
              <div className="border-t border-stone-200/60 pt-2 space-y-1">
                {data.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-[11px] text-stone-600">
                    <span className="capitalize">{item.name || item.category} ({item.weight} kg)</span>
                    <span className="font-bold text-emerald-600">+{item.points} NP</span>
                  </div>
                ))}
              </div>
            )}

            {/* Eco Impact Note */}
            <div className="border-t border-stone-200/60 pt-2 flex items-center justify-between text-[11px] font-bold text-emerald-700">
              <span className="flex items-center gap-1">
                <Leaf size={12} className="text-emerald-600" />
                Mencegah Emisi:
              </span>
              <span>~{co2Saved} kg CO₂e</span>
            </div>
          </div>

          {/* Tombol Aksi */}
          <div className="space-y-2">
            <button
              onClick={() => {
                if (onViewBalance) onViewBalance();
                else onClose();
              }}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-sm shadow-md shadow-emerald-600/30 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Keren, Lihat Saldo!</span>
              <ArrowRight size={16} />
            </button>
            <button
              onClick={onClose}
              className="w-full py-2.5 text-stone-400 hover:text-stone-600 text-xs font-bold transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default DepositSuccessModal;
