/**
 * Membuat kode E-Voucher unik, contoh: NC-MUMTAZ-7X92
 * Prefix "NC" = NeuroCycle, diikuti slug nama usaha dan 4 karakter acak.
 */
export function generateVoucherCode(umkmName?: string): string {
  const base =
    (umkmName || 'UMKM')
      .normalize('NFKD')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 8) || 'UMKM';

  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i += 1) {
    rand += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `NC-${base}-${rand}`;
}

/**
 * Normalisasi nomor WhatsApp Indonesia ke format internasional tanpa tanda +.
 * 0812xxx -> 62812xxx, +62xxx -> 62xxx, 812xxx -> 62812xxx.
 */
export function normalizeWaPhone(phone?: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

/**
 * Normalisasi handle Instagram: @toko, https://instagram.com/toko -> toko
 */
export function normalizeInstagram(handle?: string): string {
  return (handle || '')
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '')
    .trim();
}
