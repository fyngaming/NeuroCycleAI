import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, doc, setDoc, query, where, getDocs } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { feedback } from './ui/FeedbackProvider';
import {
  Store,
  X,
  CheckCircle2,
  Loader2,
  Tag,
  MapPin,
  Phone,
  User,
  Instagram,
  Coins,
  ImagePlus,
  Link2,
  Upload,
  Trash2,
  Lock,
  Clock,
  AtSign,
} from 'lucide-react';
import { UMKM_CATEGORIES, resolveUmkmCategory } from '../lib/umkmCategories';
import { uploadImageToFirestore } from '../lib/imageUpload';
import { UmkmThumbnail } from './umkm/UmkmThumbnail';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';

interface UmkmRegisterModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export const UmkmRegisterModal: React.FC<UmkmRegisterModalProps> = ({ onClose, onSuccess }) => {
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [categoryId, setCategoryId] = useState(UMKM_CATEGORIES[0].id);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [instagram, setInstagram] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [voucherTitle, setVoucherTitle] = useState('');
  const [voucherPoints, setVoucherPoints] = useState(500);
  const [voucherExpiryDays, setVoucherExpiryDays] = useState(7);
  const [customExpiry, setCustomExpiry] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const selectedCategory = resolveUmkmCategory(categoryId);

  const INTERNAL_EMAIL_DOMAIN = 'umkm.neurocycle.app';

  const normalizeUsername = (value: string) => {
    return value.toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 30);
  };

  const generateInternalEmail = (rawUsername: string) => {
    return `${normalizeUsername(rawUsername)}@${INTERNAL_EMAIL_DOMAIN}`;
  };

  const isUsernameTaken = async (rawUsername: string): Promise<boolean> => {
    const normalized = normalizeUsername(rawUsername);
    if (!normalized) return false;
    const partnerSnap = await getDocs(
      query(collection(db, 'umkm_partners'), where('username', '==', normalized))
    );
    return !partnerSnap.empty;
  };

  const handleThumbFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      feedback.toast.warning('File thumbnail harus berupa gambar.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      feedback.toast.warning('Ukuran gambar maksimal 8 MB.');
      return;
    }
    setUploadingThumb(true);
    try {
      // Thumbnail disimpan sebagai data URL di Firestore (bukan Storage/ImgBB)
      // agar ikut terhapus permanen saat data UMKM dihapus admin.
      const url = await uploadImageToFirestore(file);
      if (!url) throw new Error('Gagal memproses gambar');
      if (url.length > 700_000) {
        throw new Error('Gambar terlalu besar, coba pakai foto yang lebih kecil.');
      }
      setThumbnailUrl(url);
      feedback.toast.success('Thumbnail berhasil diunggah.');
    } catch (err: any) {
      console.error('Gagal upload thumbnail UMKM:', err);
      feedback.toast.error('Gagal mengunggah thumbnail: ' + (err?.message || 'Coba lagi'));
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !ownerName.trim() || !username.trim() || !password || !phone.trim() || !address.trim() || !voucherTitle.trim()) {
      feedback.toast.warning('Mohon lengkapi nama usaha, pemilik, username, password, WhatsApp, alamat, dan judul voucher.');
      return;
    }
    if (password.length < 6) {
      feedback.toast.warning('Password minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      feedback.toast.warning('Password dan konfirmasi password tidak cocok.');
      return;
    }
    if (voucherPoints < 50) {
      feedback.toast.warning('Nilai poin voucher minimal 50 NP.');
      return;
    }

    const normalizedUsername = normalizeUsername(username);
    if (normalizedUsername.length < 3) {
      feedback.toast.warning('Username minimal 3 karakter (hanya huruf kecil, angka, titik, dan underscore).');
      return;
    }

    const finalExpiryDays = voucherExpiryDays === -1
      ? Math.max(1, parseInt(customExpiry, 10) || 7)
      : voucherExpiryDays;

    setSubmitting(true);
    try {
      const usernameTaken = await isUsernameTaken(username);
      if (usernameTaken) {
        feedback.toast.warning('Username sudah terdaftar. Silakan pilih username lain.');
        setSubmitting(false);
        return;
      }

      const internalEmail = generateInternalEmail(username);
      let ownerUid: string;
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, internalEmail, password);
        ownerUid = userCredential.user.uid;
      } catch (createErr: any) {
        // Akun login lama mungkin masih ada setelah profil UMKM dihapus admin.
        // Pakai ulang akun tersebut bila password sama, alih-alih gagal mendaftar.
        if (createErr?.code === 'auth/email-already-in-use') {
          const existing = await signInWithEmailAndPassword(auth, internalEmail, password);
          ownerUid = existing.user.uid;
        } else {
          throw createErr;
        }
      }

      const umkmRef = await addDoc(collection(db, 'umkm_partners'), {
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        username: normalizedUsername,
        internalEmail,
        ownerUid,
        category: selectedCategory.label,
        umkmCategory: selectedCategory.id,
        phone: phone.trim(),
        address: address.trim(),
        instagram: instagram.trim().replace(/^@/, ''),
        thumbnailUrl: thumbnailUrl.trim(),
        voucherTitle: voucherTitle.trim(),
        voucherPoints: Number(voucherPoints),
        voucherExpiryDays: finalExpiryDays,
        notes: notes.trim(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      // Simpan kredensial di koleksi khusus admin agar dashboard admin bisa
      // menampilkan username & password tanpa membocorkannya ke katalog publik.
      try {
        await setDoc(doc(db, 'umkm_credentials', umkmRef.id), {
          umkmId: umkmRef.id,
          businessName: businessName.trim(),
          username: normalizedUsername,
          internalEmail,
          password,
          ownerUid,
          updatedAt: new Date().toISOString(),
        });
      } catch (credErr) {
        console.error('Gagal menyimpan kredensial UMKM:', credErr);
      }

      await auth.signOut();
      setSubmitted(true);
      feedback.toast.success('Pendaftaran UMKM berhasil dikirim! Menunggu verifikasi Admin.');
      if (onSuccess) onSuccess();
    } catch (err: any) {
      console.error('Gagal mendaftar UMKM:', err);
      if (err?.code === 'auth/email-already-in-use') {
        feedback.toast.error('Username sudah terdaftar. Silakan pilih username lain.');
      } else if (err?.code === 'auth/invalid-email') {
        feedback.toast.error('Username tidak valid untuk pembuatan akun.');
      } else if (err?.code === 'auth/weak-password') {
        feedback.toast.error('Password terlalu lemah. Gunakan minimal 6 karakter.');
      } else {
        feedback.toast.error('Gagal mengirim pendaftaran UMKM: ' + (err?.message || 'Coba lagi'));
      }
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
        className="fixed inset-0 bg-stone-950/70 backdrop-blur-sm z-[250] flex items-center justify-center p-4 overflow-y-auto"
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
                  Terima kasih, <span className="font-bold text-stone-700">{businessName}</span>. Tim Admin akan memverifikasi data usaha Anda. Gunakan username <span className="font-bold text-stone-700">{normalizeUsername(username)}</span> dan password yang telah dibuat untuk login setelah disetujui.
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
              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-stone-500 flex items-center gap-1.5">
                  <Lock size={12} />
                  Akun Login UMKM
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                      Username *
                    </label>
                    <div className="relative">
                      <AtSign size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                        placeholder="cth: kedaikopihijau"
                        className="w-full pl-9 pr-3 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                        autoComplete="username"
                      />
                    </div>
                    <p className="text-[9px] text-stone-400 mt-1">Hanya huruf kecil, angka, titik, dan underscore.</p>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                      Password *
                    </label>
                    <div className="relative">
                      <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full pl-9 pr-9 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                        tabIndex={-1}
                      >
                        {showPassword ? <span className="text-[10px] font-bold">HIDE</span> : <span className="text-[10px] font-bold">SHOW</span>}
                      </button>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">
                    Konfirmasi Password *
                  </label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi password"
                      className="w-full pl-9 pr-3 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-800 focus-eco"
                      autoComplete="new-password"
                    />
                  </div>
                </div>
              </div>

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
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-medium text-stone-800 focus-eco"
                  >
                    {UMKM_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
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

              {/* Thumbnail Voucher UMKM: opsional, bisa link atau upload */}
              <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-stone-500 flex items-center gap-1.5">
                    <ImagePlus size={12} />
                    Thumbnail Usaha (Opsional)
                  </p>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${selectedCategory.softBgClass} ${selectedCategory.textClass}`}>
                    {selectedCategory.label}
                  </span>
                </div>
                <p className="text-[10px] text-stone-400 mb-2">
                  Tempel link gambar atau unggah dari galeri. Jika kosong, logo kategori otomatis dipakai.
                </p>
                <div className="flex gap-3">
                  <div className="w-20 h-20 shrink-0 rounded-2xl overflow-hidden border border-stone-200 bg-white">
                    <UmkmThumbnail
                      imageUrl={thumbnailUrl}
                      category={categoryId}
                      title={businessName}
                      className="w-full h-full"
                      iconSize={28}
                      roundedClassName="rounded-2xl"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="relative">
                      <Link2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="url"
                        value={thumbnailUrl}
                        onChange={(e) => setThumbnailUrl(e.target.value)}
                        placeholder="https://... (link gambar)"
                        className="w-full pl-9 pr-3 py-2.5 bg-white border border-stone-200 rounded-xl text-xs text-stone-800 focus-eco"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => thumbInputRef.current?.click()}
                        disabled={uploadingThumb}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 hover:border-emerald-300 text-stone-700 rounded-xl text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {uploadingThumb ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                        {uploadingThumb ? 'Mengunggah...' : 'Unggah Gambar'}
                      </button>
                      {thumbnailUrl && (
                        <button
                          type="button"
                          onClick={() => setThumbnailUrl('')}
                          className="inline-flex items-center gap-1 px-2.5 py-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Trash2 size={12} /> Hapus
                        </button>
                      )}
                    </div>
                    <input
                      ref={thumbInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleThumbFile}
                    />
                  </div>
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

                <div>
                  <label className="text-[10px] font-bold text-stone-600 mb-1 block flex items-center gap-1.5">
                    <Clock size={12} />
                    Masa Berlaku Voucher *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[3, 7, 14, 30].map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => { setVoucherExpiryDays(days); setCustomExpiry(''); }}
                        className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition-all ${
                          voucherExpiryDays === days
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-white text-stone-600 border-amber-200 hover:border-amber-400'
                        }`}
                      >
                        {days} hari
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { setVoucherExpiryDays(-1); }}
                      className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition-all ${
                        voucherExpiryDays === -1
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-white text-stone-600 border-amber-200 hover:border-amber-400'
                      }`}
                    >
                      Custom
                    </button>
                    {voucherExpiryDays === -1 && (
                      <div className="relative flex-1">
                        <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="number"
                          min={1}
                          value={customExpiry}
                          onChange={(e) => setCustomExpiry(e.target.value)}
                          placeholder="Jumlah hari"
                          className="w-full pl-9 pr-3 py-2 bg-white border border-amber-200 rounded-xl text-sm text-stone-800 focus-eco"
                        />
                      </div>
                    )}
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
                  disabled={submitting || uploadingThumb}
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
