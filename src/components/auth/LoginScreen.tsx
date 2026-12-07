import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Recycle, ShoppingBag, Eye, EyeOff, Loader2, X } from 'lucide-react';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { feedback } from '../ui/FeedbackProvider';

interface LoginScreenProps {
  onGoogleLogin: () => void;
  onStaffLogin: (identifier: string, pass: string) => Promise<boolean>;
  onOpenPartnerRegister: () => void;
  onOpenInstRegister: () => void;
  onOpenUmkmRegister?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onGoogleLogin,
  onStaffLogin,
  onOpenPartnerRegister,
  onOpenInstRegister,
  onOpenUmkmRegister,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showSetPasswordModal, setShowSetPasswordModal] = useState(false);
  const [setPasswordEmail, setSetPasswordEmail] = useState('');
  const [setPasswordValue, setSetPasswordValue] = useState('');
  const [setPasswordConfirm, setSetPasswordConfirm] = useState('');

  const inputClass =
    'w-full bg-[#fafaf9] text-[#333333] px-4 py-3.5 rounded-2xl outline-none focus:ring-2 focus:ring-[#10b981]/30 focus:border-[#0d9488] border border-stone-200 placeholder:text-stone-400 text-sm transition-all';

  const handleSetPassword = async () => {
    if (!setPasswordEmail.trim() || !setPasswordValue || !setPasswordConfirm) {
      feedback.toast.warning('Semua field harus diisi!');
      return;
    }
    if (setPasswordValue !== setPasswordConfirm) {
      feedback.toast.warning('Password dan konfirmasi password tidak cocok!');
      return;
    }
    if (setPasswordValue.length < 6) {
      feedback.toast.warning('Password minimal 6 karakter!');
      return;
    }
    try {
      const q = query(collection(db, 'partners'), where('email', '==', setPasswordEmail.trim()));
      const snap = await getDocs(q);
      if (snap.empty) {
        feedback.toast.error('Akun partner tidak ditemukan!');
        return;
      }
      const partnerDoc = snap.docs[0];
      if (partnerDoc.data().password) {
        feedback.toast.info('Akun ini sudah memiliki password. Silakan login langsung.');
        setShowSetPasswordModal(false);
        return;
      }
      await updateDoc(doc(db, 'partners', partnerDoc.id), { password: setPasswordValue });
      feedback.toast.success('Password berhasil diatur! Silakan login.');
      setShowSetPasswordModal(false);
      setSetPasswordEmail('');
      setSetPasswordValue('');
      setSetPasswordConfirm('');
    } catch {
      feedback.toast.error('Gagal mengatur password.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      feedback.toast.warning('Silakan masukkan Email / Username dan Password!');
      return;
    }
    setSubmitting(true);
    try {
      await onStaffLogin(identifier.trim(), password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 w-full h-full bg-[#fafaf9] text-[#333333] flex items-center justify-center p-4 sm:p-8 overflow-y-auto"
    >
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch my-auto py-4">
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="hidden lg:flex lg:col-span-5 rounded-4xl bg-linear-to-br from-[#ECF8F3] via-[#F4FBF8] to-[#FEF8EC] border border-[#CBECE0] p-8 flex-col justify-between"
        >
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-stone-200/80 p-1.5 flex items-center justify-center shadow-xs shrink-0">
                <img
                  src="/logo_NeuroCycle.webp"
                  alt="NeuroCycle Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h2 className="font-display font-black text-lg leading-tight">
                  <span className="text-[#333333]">Neuro</span>
                  <span className="text-[#10b981]">Cycle</span>
                </h2>
                <p className="text-[11px] text-[#0d9488] font-semibold tracking-wide">
                  AI Waste Bank &amp; Circular Economy
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-display font-extrabold text-[#333333] leading-[1.14]">
                Ubah Aksi Kecil Jadi{' '}
                <span className="italic font-normal text-[#0d9488]" style={{ fontFamily: 'var(--font-serif-accent)' }}>
                  Kebiasaan Bermakna.
                </span>
              </h1>
              <p className="text-sm text-stone-600 leading-relaxed">
                Satu pintu masuk untuk Nasabah, Operator Bank Sampah, Admin Institusi, dan Mitra UMKM lokal.
              </p>
            </div>

            <div className="rounded-3xl overflow-hidden border border-[#CBECE0] bg-white shadow-xs">
              <img
                src="/images/onboarding/onboarding_3.webp"
                alt="Ekosistem Bank Sampah Eco-Station NeuroCycle"
                className="w-full aspect-video object-cover"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-6 border-t border-[#CBECE0]">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#0d9488]">
              <Camera size={15} className="shrink-0 text-[#10b981]" />
              <span>Identifikasi sampah instan berbasis AI</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#0d9488]">
              <Recycle size={15} className="shrink-0 text-[#10b981]" />
              <span>Setor terverifikasi QR di Bank Sampah</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#0d9488]">
              <ShoppingBag size={15} className="shrink-0 text-[#f59e0b]" />
              <span>Tukar NeuroPoints menjadi Voucher UMKM</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: 'easeOut' }}
          className="lg:col-span-7 bg-white border border-stone-200/80 rounded-4xl p-6 sm:p-9 shadow-[0_18px_40px_-18px_rgba(13,148,136,0.12)] flex flex-col justify-center"
        >
          <div className="w-full max-w-md mx-auto">
            <div className="flex lg:hidden items-center justify-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-[#fafaf9] border border-stone-200/80 p-1.5 flex items-center justify-center shadow-xs">
                <img
                  src="/logo_NeuroCycle.webp"
                  alt="NeuroCycle Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-left">
                <h1 className="text-2xl font-display font-black leading-none">
                  <span className="text-[#333333]">Neuro</span>
                  <span className="text-[#10b981]">Cycle</span>
                </h1>
                <p className="text-[11px] text-stone-500 mt-1 font-medium">AI Waste Bank &amp; Circular Economy</p>
              </div>
            </div>

            <div className="text-center lg:text-left mb-6">
              <h2 className="text-2xl font-display font-bold text-[#333333]">Masuk ke Akun Anda</h2>
              <p className="text-stone-500 text-sm mt-1">
                Lanjutkan perjalanan daur ulang atau kelola mitra ekosistem.
              </p>
            </div>

            <button
              onClick={onGoogleLogin}
              className="w-full bg-[#fafaf9] hover:bg-[#ECF8F3]/70 border border-stone-200 text-[#333333] font-bold py-3.5 px-6 rounded-2xl flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-xs mb-3 cursor-pointer"
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
              <span>Lanjutkan dengan Google</span>
            </button>

            <div className="w-full flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-stone-200" />
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider text-center px-1">
                atau masuk dengan akun
              </span>
              <div className="flex-1 h-px bg-stone-200" />
            </div>

            <form onSubmit={handleSubmit} className="w-full space-y-3.5">
              <div>
                <label className="text-xs font-bold text-stone-600 mb-1.5 block">
                  Email atau Username
                </label>
                <input
                  type="text"
                  placeholder="Admin / Institusi / Partner / UMKM"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className={inputClass}
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-stone-600">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-xs text-stone-500 hover:text-[#0d9488] font-semibold transition-colors cursor-pointer"
                  >
                    Lupa Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Masukkan password akun"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-12`}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-linear-to-r from-[#10b981] to-[#0d9488] hover:brightness-105 text-white font-bold py-3.5 rounded-2xl shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Memverifikasi Akun...</span>
                  </>
                ) : (
                  <span>Masuk</span>
                )}
              </button>

              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowSetPasswordModal(true)}
                  className="text-stone-500 text-xs font-semibold hover:text-[#0d9488] transition-colors cursor-pointer"
                >
                  Atur Password Partner Baru?
                </button>
              </div>
            </form>

            <div className="w-full mt-6 p-4 rounded-2xl bg-[#fafaf9] border border-stone-200/80 text-center">
              <p className="text-xs text-stone-500 mb-2.5 font-medium">Ingin bergabung sebagai mitra ekosistem?</p>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={onOpenPartnerRegister}
                  className="text-[#0d9488] bg-[#ECF8F3] hover:bg-[#DCF3E9] transition-colors py-1.5 px-3 rounded-xl cursor-pointer"
                >
                  Daftar Bank Sampah
                </button>
                <button
                  type="button"
                  onClick={onOpenInstRegister}
                  className="text-teal-700 bg-teal-50 hover:bg-teal-100 transition-colors py-1.5 px-3 rounded-xl cursor-pointer"
                >
                  Daftar Institusi
                </button>
                {onOpenUmkmRegister && (
                  <button
                    type="button"
                    onClick={onOpenUmkmRegister}
                    className="text-[#B45309] bg-[#FEF6E6] hover:bg-[#FDEBC8] transition-colors py-1.5 px-3 rounded-xl cursor-pointer"
                  >
                    Daftar UMKM
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {showForgotPassword && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-70 flex items-center justify-center p-6"
            onClick={() => setShowForgotPassword(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-black text-stone-900">Bantuan Password</h3>
                <button
                  onClick={() => setShowForgotPassword(false)}
                  className="p-2 hover:bg-stone-100 rounded-xl"
                >
                  <X size={20} className="text-stone-600" />
                </button>
              </div>
              <p className="text-xs text-stone-500 mb-4">
                Hubungi Super Admin untuk mereset password akun pengelola Anda.
              </p>
              <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100 mb-4">
                <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">
                  Email Super Admin
                </p>
                <p className="text-sm font-bold text-stone-800">superadmin@neurocycle.id</p>
              </div>
              <button
                onClick={() => setShowForgotPassword(false)}
                className="w-full bg-emerald-600 text-white font-bold py-3 rounded-2xl hover:bg-emerald-700 transition-all"
              >
                Mengerti
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSetPasswordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-70 flex items-center justify-center p-6"
            onClick={() => setShowSetPasswordModal(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-black text-stone-900">Atur Password Partner</h3>
                <button
                  onClick={() => setShowSetPasswordModal(false)}
                  className="p-2 hover:bg-stone-100 rounded-xl"
                >
                  <X size={20} className="text-stone-600" />
                </button>
              </div>
              <p className="text-xs text-stone-500 mb-4">Untuk partner yang belum memiliki password.</p>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-stone-700 mb-1.5 block">Email Partner</label>
                  <input
                    type="email"
                    placeholder="email@partnersampah.com"
                    value={setPasswordEmail}
                    onChange={(e) => setSetPasswordEmail(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 text-stone-900 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 mb-1.5 block">Password Baru</label>
                  <input
                    type="password"
                    placeholder="Minimal 6 karakter"
                    value={setPasswordValue}
                    onChange={(e) => setSetPasswordValue(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 text-stone-900 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 mb-1.5 block">Konfirmasi Password Baru</label>
                  <input
                    type="password"
                    placeholder="Ulangi password baru"
                    value={setPasswordConfirm}
                    onChange={(e) => setSetPasswordConfirm(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 text-stone-900 px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <button
                  onClick={handleSetPassword}
                  className="w-full bg-teal-600 text-white font-bold py-3.5 rounded-2xl hover:bg-teal-700 transition-all shadow-lg shadow-teal-900/20 active:scale-95"
                >
                  Simpan Password
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default LoginScreen;
