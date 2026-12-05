import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Store, X, Lock, AtSign, Loader2, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { feedback } from '../ui/FeedbackProvider';

interface UmkmLoginProps {
  onClose: () => void;
  onLoginSuccess: () => void;
  onOpenRegister?: () => void;
}

const INTERNAL_EMAIL_DOMAIN = 'umkm.neurocycle.app';

const normalizeUsername = (value: string) => {
  return value.toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 30);
};

export const UmkmLogin: React.FC<UmkmLoginProps> = ({ onClose, onLoginSuccess, onOpenRegister }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeUsername(username);
    if (!normalized || !password) {
      feedback.toast.warning('Mohon isi username dan password.');
      return;
    }

    setLoading(true);
    try {
      const internalEmail = `${normalized}@${INTERNAL_EMAIL_DOMAIN}`;
      await signInWithEmailAndPassword(auth, internalEmail, password);
      feedback.toast.success('Login UMKM berhasil!');
      onLoginSuccess();
    } catch (err: any) {
      console.error('Gagal login UMKM:', err);
      if (err?.code === 'auth/user-not-found' || err?.code === 'auth/wrong-password' || err?.code === 'auth/invalid-credential') {
        feedback.toast.error('Username atau password salah.');
      } else if (err?.code === 'auth/too-many-requests') {
        feedback.toast.error('Terlalu banyak percobaan login. Coba lagi nanti.');
      } else {
        feedback.toast.error('Gagal login: ' + (err?.message || 'Coba lagi'));
      }
    } finally {
      setLoading(false);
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
        className="fixed inset-0 bg-stone-950/70 backdrop-blur-sm z-[250] flex items-center justify-center p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 18 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 18 }}
          transition={{ type: 'spring', damping: 24, stiffness: 300 }}
          className="bg-white rounded-[32px] p-6 sm:p-7 w-full max-w-md shadow-2xl border border-stone-100 relative overflow-hidden my-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-linear-to-r from-amber-500 via-emerald-500 to-teal-500" />

          <div className="flex items-center justify-between mb-6 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Store size={20} />
              </div>
              <div>
                <h3 className="font-display font-black text-lg text-stone-900">Login Mitra UMKM</h3>
                <p className="text-xs text-stone-500">Akses dashboard merchant NeuroCycle</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-500 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                Username UMKM
              </label>
              <div className="relative">
                <AtSign size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                  placeholder="cth: kedaikopihijau"
                  className="w-full pl-9 pr-3 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                  autoComplete="username"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                Password
              </label>
              <div className="relative">
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-9 pr-10 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                  autoComplete="current-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Memuat...</span>
                </>
              ) : (
                <span>Masuk Dashboard UMKM</span>
              )}
            </button>
          </form>

          {onOpenRegister && (
            <div className="mt-5 pt-5 border-t border-stone-100 text-center">
              <p className="text-xs text-stone-500 mb-2">Belum punya akun UMKM?</p>
              <button
                type="button"
                onClick={() => { onClose(); onOpenRegister(); }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
              >
                <ArrowLeft size={14} /> Daftar Sekarang
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default UmkmLogin;
