import { normalizePhotoUrl } from './photoUrl';

/**
 * Kompres gambar di browser agar hemat kuota Firestore / upload.
 */
export const compressImage = (
  file: File,
  maxW = 900,
  quality = 0.82
): Promise<Blob> =>
  new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const ratio = Math.min(maxW / img.width, maxW / img.height, 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * ratio);
      canvas.height = Math.round(img.height * ratio);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => resolve(b || file), 'image/jpeg', quality);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });

const blobToDataUrl = (blob: Blob | File): Promise<string> =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string) || '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });

/**
 * Upload gambar ke ImgBB bila API key tersedia; jika tidak, fallback ke data URL.
 * Mengembalikan URL siap simpan (link publik atau data URL).
 */
export const uploadToImgBB = async (file: Blob | File): Promise<string> => {
  const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
  if (apiKey && apiKey.trim() !== '' && apiKey !== 'YOUR_IMGBB_API_KEY') {
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (json.success && json.data?.url) {
        return normalizePhotoUrl(json.data.url);
      }
    } catch (e) {
      console.warn('Upload ImgBB gagal, beralih ke penyimpanan terkompresi:', e);
    }
  }
  return await blobToDataUrl(file);
};

/**
 * Pipeline lengkap: kompres lalu upload. Cocok untuk thumbnail opsional.
 */
export const uploadImageFile = async (file: File): Promise<string> => {
  const compressed = await compressImage(file);
  return await uploadToImgBB(compressed);
};

/**
 * Simpan gambar langsung sebagai data URL (base64) di Firestore.
 * Dipakai untuk data yang harus ikut terhapus saat dokumennya dihapus
 * (mis. thumbnail UMKM), tanpa bergantung pada Firebase Storage / ImgBB.
 */
export const uploadImageToFirestore = async (
  file: File,
  maxW = 512,
  quality = 0.7
): Promise<string> => {
  const compressed = await compressImage(file, maxW, quality);
  return await blobToDataUrl(compressed);
};
