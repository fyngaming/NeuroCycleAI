import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../lib/firebase';
import { feedback } from './ui/FeedbackProvider';
import {
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  addDoc 
} from 'firebase/firestore';
import { 
  Plus, 
  Trash2, 
  Edit, 
  Coins, 
  Gift, 
  Image as ImageIcon, 
  Save, 
  X, 
  Check, 
  AlertTriangle,
  Link2,
  Upload,
  Loader2,
} from 'lucide-react';
import { UMKM_CATEGORIES, resolveUmkmCategory } from '../lib/umkmCategories';
import { uploadImageFile } from '../lib/imageUpload';
import { normalizePhotoUrl } from '../lib/photoUrl';
import { UmkmThumbnail } from './umkm/UmkmThumbnail';

interface Reward {
  id: string;
  title: string;
  category: string;
  points: number;
  imageUrl?: string;
  isActive: boolean;
  rewardType?: string;
  voucherType?: string;
  umkmCategory?: string;
  umkmCategoryLabel?: string;
}

export default function RewardManagement() {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('E-Wallet');
  const [points, setPoints] = useState<number>(1000);
  const [imageUrl, setImageUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [umkmCategoryId, setUmkmCategoryId] = useState(UMKM_CATEGORIES[0].id);
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const isUmkmCategory = category === 'Voucher UMKM';
  const selectedUmkmCategory = resolveUmkmCategory(umkmCategoryId);

  // Load rewards in real-time
  useEffect(() => {
    setLoading(true);
    const unsubscribe = onSnapshot(
      collection(db, 'rewards'),
      (snapshot) => {
        const rewardList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        })) as Reward[];
        // Sort by points ascending
        rewardList.sort((a, b) => a.points - b.points);
        setRewards(rewardList);
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching rewards:', err);
        setError('Gagal memuat daftar reward: ' + err.message);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('E-Wallet');
    setPoints(1000);
    setImageUrl('');
    setIsActive(true);
    setUmkmCategoryId(UMKM_CATEGORIES[0].id);
  };

  const handleEdit = (reward: Reward) => {
    setEditingId(reward.id);
    setTitle(reward.title);
    setCategory(reward.category);
    setPoints(reward.points);
    setImageUrl(reward.imageUrl || '');
    setIsActive(reward.isActive);
    setUmkmCategoryId(resolveUmkmCategory(reward.umkmCategory || reward.umkmCategoryLabel).id);
    // Scroll to form smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setUploadingImage(true);
    try {
      const url = await uploadImageFile(file);
      if (!url) throw new Error('Gagal memproses gambar');
      setImageUrl(url);
      feedback.toast.success('Thumbnail berhasil diunggah.');
    } catch (err: any) {
      console.error('Gagal upload thumbnail reward:', err);
      feedback.toast.error('Gagal mengunggah thumbnail: ' + (err?.message || 'Coba lagi'));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      feedback.toast.warning('Nama hadiah tidak boleh kosong!');
      return;
    }
    if (points <= 0) {
      feedback.toast.warning('Poin yang dibutuhkan harus lebih besar dari 0!');
      return;
    }

    const isUmkm = category.trim() === 'Voucher UMKM';
    const rewardData: Record<string, any> = {
      title: title.trim(),
      category: category.trim(),
      points: Number(points),
      imageUrl: imageUrl.trim() || '',
      isActive: isActive,
      rewardType: isUmkm ? 'umkm' : 'general',
      voucherType: isUmkm ? 'umkm' : 'general',
    };

    if (isUmkm) {
      rewardData.umkmCategory = selectedUmkmCategory.id;
      rewardData.umkmCategoryLabel = selectedUmkmCategory.label;
    }

    try {
      if (editingId) {
        // Update
        const docRef = doc(db, 'rewards', editingId);
        await setDoc(docRef, rewardData, { merge: true });
        feedback.toast.success('Reward berhasil diperbarui!');
      } else {
        // Create
        await addDoc(collection(db, 'rewards'), rewardData);
        feedback.toast.success('Reward baru berhasil ditambahkan!');
      }
      resetForm();
    } catch (err: any) {
      console.error('Error saving reward:', err);
      feedback.toast.error('Gagal menyimpan reward: ' + err.message);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const ok = await feedback.confirm({
      title: 'Hapus Reward',
      message: `Apakah Anda yakin ingin menghapus reward "${name}"?`,
      confirmLabel: 'Hapus',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, 'rewards', id));
      feedback.toast.success('Reward berhasil dihapus!');
      if (editingId === id) {
        resetForm();
      }
    } catch (err: any) {
      console.error('Error deleting reward:', err);
      feedback.toast.error('Gagal menghapus reward: ' + err.message);
    }
  };

  return (
    <div className="space-y-8">
      {/* Form Section */}
      <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl p-8 sm:p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full -mr-24 -mt-24 blur-3xl pointer-events-none" />
        
        <h3 className="text-xl font-display font-bold text-stone-900 mb-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
            <Gift size={20} />
          </div>
          {editingId ? 'Edit Reward' : 'Tambah Reward Baru'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Nama Hadiah</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="cth: Saldo DANA Rp 10.000, Kaos Keren, Tanam 1 Pohon"
                className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-stone-300"
              />
            </div>

            <div>
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Kategori Hadiah</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
              >
                <option value="E-Wallet">E-Wallet</option>
                <option value="Donasi">Donasi / Lingkungan</option>
                <option value="Merchandise">Merchandise</option>
                <option value="Voucher">Voucher Belanja / Hiburan</option>
                <option value="Voucher UMKM">Voucher UMKM (Mitra Lokal)</option>
                <option value="Energi">Energi / Token Listrik</option>
                <option value="Telekomunikasi">Pulsa / Paket Data</option>
              </select>
            </div>

            {isUmkmCategory && (
              <div>
                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Jenis Usaha UMKM</label>
                <select
                  value={umkmCategoryId}
                  onChange={(e) => setUmkmCategoryId(e.target.value)}
                  className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                >
                  {UMKM_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
                <p className="text-[10px] text-stone-400 mt-2">Dipakai untuk logo otomatis saat thumbnail dikosongkan.</p>
              </div>
            )}

            <div>
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Poin yang Dibutuhkan (NeuroPoints)</label>
              <div className="relative">
                <input
                  type="number"
                  min={1}
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                  className="w-full pl-12 pr-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
                <Coins size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-500" />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Thumbnail / Logo (Opsional)</label>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="w-24 h-24 shrink-0 rounded-2xl overflow-hidden border border-stone-100 bg-stone-50 flex items-center justify-center">
                  {isUmkmCategory ? (
                    <UmkmThumbnail
                      imageUrl={imageUrl}
                      category={umkmCategoryId}
                      title={title}
                      className="w-full h-full"
                      iconSize={28}
                      roundedClassName="rounded-2xl"
                    />
                  ) : imageUrl ? (
                    <img
                      src={normalizePhotoUrl(imageUrl)}
                      alt={title || 'Thumbnail'}
                      className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                    />
                  ) : (
                    <Gift size={28} className="text-emerald-500" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="relative">
                    <input
                      type="url"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://example.com/gambar.png"
                      className="w-full pl-12 pr-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-stone-300"
                    />
                    <Link2 size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => imageInputRef.current?.click()}
                      disabled={uploadingImage}
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-stone-200 hover:border-emerald-300 text-stone-700 rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
                    >
                      {uploadingImage ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                      {uploadingImage ? 'Mengunggah...' : 'Unggah Gambar'}
                    </button>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-xs font-bold transition-colors"
                      >
                        <Trash2 size={13} /> Hapus
                      </button>
                    )}
                  </div>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageFile}
                  />
                  <p className="text-[10px] text-stone-400">Bisa tempel link atau unggah gambar. Jika kosong, {isUmkmCategory ? 'logo kategori UMKM otomatis muncul' : 'ikon hadiah default dipakai'}.</p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block">Status Aktif</label>
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  isActive ? 'bg-emerald-600' : 'bg-stone-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isActive ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-xs font-bold text-stone-600">{isActive ? 'Aktif (Muncul di User)' : 'Non-aktif (Disembunyikan)'}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-4 bg-emerald-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-emerald-100 hover:bg-emerald-700 active:scale-95 transition-all"
            >
              <Save size={16} />
              {editingId ? 'Simpan Perubahan' : 'Tambah Reward'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="flex items-center gap-2 px-6 py-4 bg-stone-100 text-stone-600 rounded-2xl font-bold text-sm hover:bg-stone-200 active:scale-95 transition-all"
              >
                <X size={16} />
                Batal
              </button>
            )}
          </div>
        </form>
      </div>

      {/* List Section */}
      <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl p-8 sm:p-10">
        <h3 className="text-xl font-display font-bold text-stone-900 mb-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600">
            <Coins size={20} />
          </div>
          Daftar Reward Saat Ini
        </h3>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-stone-400 font-bold uppercase tracking-widest text-[10px]">Memuat data...</p>
          </div>
        ) : error ? (
          <div className="p-6 bg-red-50 text-red-600 rounded-3xl border border-red-100 flex items-center gap-3">
            <AlertTriangle size={24} />
            <span className="text-sm font-semibold">{error}</span>
          </div>
        ) : rewards.length === 0 ? (
          <div className="text-center py-16 bg-stone-50 rounded-[32px] border border-dashed border-stone-200">
            <Gift className="mx-auto text-stone-300 mb-3" size={48} />
            <p className="text-stone-500 font-bold">Belum ada reward yang ditambahkan.</p>
            <p className="text-stone-400 text-xs mt-1">Gunakan formulir di atas untuk menambahkan reward pertama.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rewards.map((reward) => (
              <motion.div
                key={reward.id}
                layout
                className={`p-5 rounded-3xl border flex items-center gap-4 bg-white shadow-sm transition-all group ${
                  reward.isActive ? 'border-stone-100 hover:border-emerald-500/20' : 'border-stone-200/60 opacity-60'
                }`}
              >
                {/* Reward Image/Icon */}
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-stone-50 flex items-center justify-center shrink-0 border border-stone-100 relative group-hover:scale-105 transition-transform">
                  {reward.rewardType === 'umkm' || reward.category === 'Voucher UMKM' ? (
                    <UmkmThumbnail
                      imageUrl={reward.imageUrl}
                      category={reward.umkmCategory || reward.umkmCategoryLabel}
                      title={reward.title}
                      className="w-full h-full"
                      iconSize={24}
                      roundedClassName="rounded-2xl"
                    />
                  ) : reward.imageUrl ? (
                    <img 
                      src={normalizePhotoUrl(reward.imageUrl)} 
                      alt={reward.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // fallback if image link is broken
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <Gift size={24} className="text-emerald-500" />
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 bg-stone-100 rounded-md text-stone-500">
                      {reward.category}
                    </span>
                    {reward.umkmCategoryLabel && (
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-50 text-amber-700 rounded-md">
                        {reward.umkmCategoryLabel}
                      </span>
                    )}
                    {!reward.isActive && (
                      <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 bg-red-50 text-red-500 rounded-md">
                        Non-aktif
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-stone-800 truncate">{reward.title}</h4>
                  <div className="flex items-center gap-1 mt-1">
                    <Coins size={12} className="text-amber-500" />
                    <span className="text-xs font-black text-amber-600">{reward.points.toLocaleString()} NP</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(reward)}
                    className="p-3 bg-stone-50 hover:bg-emerald-50 hover:text-emerald-600 text-stone-400 rounded-xl transition-all active:scale-90"
                    title="Edit Reward"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(reward.id, reward.title)}
                    className="p-3 bg-stone-50 hover:bg-red-50 hover:text-red-600 text-stone-400 rounded-xl transition-all active:scale-90"
                    title="Hapus Reward"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
