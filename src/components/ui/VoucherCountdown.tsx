import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

interface VoucherCountdownProps {
  expiredAt: string;
  issuedAt?: string;
  compact?: boolean;
  className?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Timer hitung mundur untuk E-Voucher yang memiliki batas waktu.
 * Menampilkan sisa hari/jam/menit/detik, progress bar (bila issuedAt tersedia),
 * dan berubah warna ketika mendekati atau melewati waktu kadaluarsa.
 */
export const VoucherCountdown: React.FC<VoucherCountdownProps> = ({
  expiredAt,
  issuedAt,
  compact = false,
  className = '',
}) => {
  const expiry = new Date(expiredAt).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!Number.isFinite(expiry)) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [expiry]);

  if (!Number.isFinite(expiry)) return null;

  const remaining = expiry - now;
  const expired = remaining <= 0;
  const abs = Math.max(0, remaining);

  const totalSeconds = Math.floor(abs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const isUrgent = !expired && remaining <= 24 * 60 * 60 * 1000;
  const isWarning = !expired && !isUrgent && remaining <= 3 * 24 * 60 * 60 * 1000;

  const tone = expired
    ? { text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', bar: 'bg-red-500', label: 'Kadaluarsa' }
    : isUrgent
      ? { text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', bar: 'bg-red-500', label: 'Segera berakhir' }
      : isWarning
        ? { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', bar: 'bg-amber-500', label: 'Masa berlaku terbatas' }
        : { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', bar: 'bg-emerald-500', label: 'Voucher aktif' };

  const remainingLabel = days > 0
    ? `${days} hari ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

  const formatDate = (ms: number) =>
    new Date(ms).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black border ${tone.bg} ${tone.text} ${tone.border} ${className}`}
      >
        <Clock size={11} className="shrink-0" />
        {expired ? 'Kadaluarsa' : `Berakhir ${remainingLabel}`}
      </span>
    );
  }

  const start = issuedAt ? new Date(issuedAt).getTime() : NaN;
  const total = Number.isFinite(start) && start < expiry ? expiry - start : 0;
  const percent = total > 0 ? Math.min(100, Math.max(0, (abs / total) * 100)) : 0;

  return (
    <div className={`rounded-2xl border px-4 py-3 ${tone.bg} ${tone.border} ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest ${tone.text}`}>
          {expired ? <AlertTriangle size={12} /> : <Clock size={12} />}
          {tone.label}
        </span>
        <span className={`text-[10px] font-bold opacity-80 ${tone.text}`}>s/d {formatDate(expiry)}</span>
      </div>

      {expired ? (
        <p className={`text-sm font-black mt-2 ${tone.text}`}>Voucher sudah tidak berlaku.</p>
      ) : (
        <>
          <div className="flex items-end justify-center gap-1.5 mt-2">
            {days > 0 && (
              <>
                <div className="flex flex-col items-center">
                  <span className={`text-2xl font-display font-black tabular-nums ${tone.text}`}>{days}</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-stone-400">hari</span>
                </div>
                <span className={`text-2xl font-black pb-4 opacity-40 ${tone.text}`}>:</span>
              </>
            )}
            <div className="flex flex-col items-center">
              <span className={`text-2xl font-display font-black tabular-nums ${tone.text}`}>{pad(hours)}</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-stone-400">jam</span>
            </div>
            <span className={`text-2xl font-black pb-4 opacity-40 ${tone.text}`}>:</span>
            <div className="flex flex-col items-center">
              <span className={`text-2xl font-display font-black tabular-nums ${tone.text}`}>{pad(minutes)}</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-stone-400">menit</span>
            </div>
            <span className={`text-2xl font-black pb-4 opacity-40 ${tone.text}`}>:</span>
            <div className="flex flex-col items-center">
              <span className={`text-2xl font-display font-black tabular-nums ${tone.text}`}>{pad(seconds)}</span>
              <span className="text-[9px] font-bold uppercase tracking-wider text-stone-400">detik</span>
            </div>
          </div>

          {total > 0 && (
            <div className="mt-3 h-1.5 w-full rounded-full bg-white/70 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-linear ${tone.bar}`}
                style={{ width: `${percent}%` }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default VoucherCountdown;
