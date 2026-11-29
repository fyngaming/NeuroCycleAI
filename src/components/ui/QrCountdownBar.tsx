import React, { useEffect, useState } from 'react';
import { QR_TTL_MS } from '../../lib/qrToken';

export const QrCountdownBar: React.FC<{ token?: string }> = ({ token = '' }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const totalSec = QR_TTL_MS / 1000;
  const issuedAt = parseInt(token.split('.')[1] || '', 36);
  const secondsLeft = Number.isFinite(issuedAt)
    ? Math.max(0, Math.min(totalSec, Math.ceil((issuedAt + QR_TTL_MS - now) / 1000)))
    : totalSec;
  const pct = Math.max(0, Math.min(100, Math.round((secondsLeft / totalSec) * 100)));
  const isExpiring = secondsLeft <= 10;

  return (
    <div className="w-full max-w-[240px] mx-auto space-y-2">
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${isExpiring ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
        <span className={`w-2 h-2 rounded-full ${isExpiring ? 'bg-rose-500' : 'bg-emerald-500'} animate-pulse`} />
        <span>Berganti otomatis dalam {secondsLeft} detik</span>
      </div>
      <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-700 ease-linear rounded-full ${isExpiring ? 'bg-rose-500' : 'bg-emerald-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
