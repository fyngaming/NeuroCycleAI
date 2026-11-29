import { useCallback, useEffect, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export const QR_TTL_MS = 60_000;
export const QR_SCANNER_GRACE_MS = 120_000;

/** Token sekali pakai: <random>.<issuedAt base36>. */
export const createQrToken = (now: number = Date.now()): string =>
  `${Math.random().toString(36).slice(2, 10)}.${now.toString(36)}`;

export const formatQrPayload = (token: string): string => `user:${token}`;

export const isQrTokenFresh = (
  token?: string,
  now: number = Date.now(),
  graceMs: number = QR_TTL_MS
): boolean => {
  if (!token || !token.trim()) return false;
  const parts = token.split('.');
  // Token lama tanpa timestamp tetap diterima sampai migrasi selesai.
  if (parts.length !== 2) return true;
  const issuedAt = parseInt(parts[1], 36);
  if (!Number.isFinite(issuedAt)) return false;
  return issuedAt <= now + 5_000 && now - issuedAt <= graceMs;
};

export const useLiveQrToken = (uid?: string, initialToken?: string): { token: string; rotate: () => void } => {
  const [token, setToken] = useState<string>(initialToken || '');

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

  useEffect(() => {
    if (!uid) {
      setToken(initialToken || '');
      return;
    }
    void rotate();
    const timer = window.setInterval(() => void rotate(), QR_TTL_MS);
    return () => window.clearInterval(timer);
    // initialToken sengaja tidak jadi dependency — perubahan dari Firestore
    // adalah hasil rotasi kita sendiri, bukan pemicu rotasi baru.
  }, [uid, rotate]);

  return { token, rotate };
};
