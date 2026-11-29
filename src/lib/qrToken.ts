import { useCallback, useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export const QR_TTL_MS = 60_000;
export const QR_SCANNER_GRACE_MS = 120_000;

/** Token QR permanen tanpa timestamp kedaluwarsa */
export const createQrToken = (): string =>
  Math.random().toString(36).slice(2, 10);

export const formatQrPayload = (token: string): string => `user:${token}`;

/**
 * QR token selalu valid (sistem auto-refresh & kedaluwarsa dinonaktifkan agar scan selalu berhasil).
 */
export const isQrTokenFresh = (_token?: string): boolean => {
  return true;
};

/**
 * Hook token QR yang stabil: tidak berotasi otomatis setiap 60 detik.
 * Hanya dibuat 1 kali jika user belum punya token, atau di-generate manual via tombol refresh.
 */
export const useLiveQrToken = (uid?: string, initialToken?: string): { token: string; rotate: () => void } => {
  const [token, setToken] = useState<string>(initialToken || '');

  useEffect(() => {
    if (initialToken) {
      setToken(initialToken);
    } else if (uid && !token) {
      const next = createQrToken();
      setToken(next);
      setDoc(doc(db, 'users', uid), { qrToken: next }, { merge: true }).catch(() => {});
    }
  }, [uid, initialToken]);

  const rotate = useCallback(async () => {
    if (!uid) return;
    const next = createQrToken();
    setToken(next);
    try {
      await setDoc(doc(db, 'users', uid), { qrToken: next }, { merge: true });
    } catch (err) {
      console.warn('Gagal menyimpan QR token:', err);
    }
  }, [uid]);

  // Tidak ada window.setInterval! Token tetap stabil tanpa auto-refresh
  return { token, rotate };
};
