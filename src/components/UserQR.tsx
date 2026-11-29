import React, { useState } from 'react';
import { formatQrPayload, useLiveQrToken } from '../lib/qrToken';
import { QrCountdownBar } from './ui/QrCountdownBar';
import { feedback } from './ui/FeedbackProvider';
import { X, Copy, RefreshCw, QrCode } from 'lucide-react';

const UserQR = ({ uid, qrToken, onClose }: { uid?: string; qrToken?: string; onClose: () => void }) => {
  const { token, rotate } = useLiveQrToken(uid, qrToken);
  const [copyMsg, setCopyMsg] = useState('');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(token || '');
      setCopyMsg('Token disalin');
      feedback.toast.success('Token QR berhasil disalin.');
      setTimeout(() => setCopyMsg(''), 1500);
    } catch {
      setCopyMsg('Gagal salin');
      feedback.toast.error('Gagal menyalin token.');
    }
  };

  const qrSrc = token
    ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=16&ecc=M&data=${encodeURIComponent(formatQrPayload(token))}`
    : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 bg-stone-900/65 backdrop-blur-sm flex items-center justify-center z-60 p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-stone-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <QrCode size={18} />
            </div>
            <h3 className="font-display font-bold text-lg text-stone-900">QR Pengguna</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup QR Pengguna"
            className="p-2 rounded-xl bg-stone-100 text-stone-500 hover:text-stone-800 hover:bg-stone-200 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        <div className="text-center py-3 space-y-3">
          <p className="text-sm text-stone-500">Tunjukkan QR ini ke petugas saat setor</p>
          <div className="bg-white p-3 rounded-2xl border border-stone-100 inline-block shadow-xs">
            {qrSrc ? (
              <img src={qrSrc} alt="QR" className="mx-auto w-48 h-48 bg-white rounded-xl" />
            ) : (
              <div className="w-48 h-48 skeleton-shimmer rounded-xl" />
            )}
          </div>
          <QrCountdownBar token={token} />
          <div className="bg-stone-50 p-3 rounded-xl font-mono text-xs text-stone-700 break-all border border-stone-100">
            {token || 'Belum tersedia'}
          </div>
          {copyMsg && <div className="text-xs font-semibold text-emerald-600">{copyMsg}</div>}
        </div>
        <div className="flex gap-3 mt-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Copy size={14} />
            Salin Token
          </button>
          <button
            type="button"
            onClick={() => {
              void rotate();
              feedback.toast.info('Token QR diperbarui.');
            }}
            className="flex-1 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw size={14} />
            Perbarui
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserQR;
