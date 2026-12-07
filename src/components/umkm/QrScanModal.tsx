import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, Loader2, ScanLine, X, AlertTriangle } from 'lucide-react';

interface QrScanModalProps {
  onClose: () => void;
  onDecoded: (value: string) => void;
}

const SCANNER_ID = 'neurocycle-umkm-qr-scanner';

export const QrScanModal: React.FC<QrScanModalProps> = ({ onClose, onDecoded }) => {
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rawError, setRawError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const finishedRef = useRef(false);
  const onDecodedRef = useRef(onDecoded);
  onDecodedRef.current = onDecoded;

  useEffect(() => {
    let isMounted = true;

    const safeStop = async (instance: Html5Qrcode | null) => {
      if (!instance) return;
      try {
        if (instance.isScanning) {
          await instance.stop();
        }
        instance.clear();
      } catch {
        // ignore: scanner sudah berhenti atau belum mulai
      }
    };

    const getErrorText = (err: unknown): string => {
      if (typeof err === 'string') return err.toLowerCase();
      const e = err as any;
      const name = e?.name ? `${e.name}: ` : '';
      return `${name}${e?.message || ''}`.toLowerCase();
    };

    const start = async () => {
      if (!isMounted) return;

      if (
        typeof navigator === 'undefined' ||
        !window.isSecureContext ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setStarting(false);
        setError(
          'Kamera hanya bisa diakses lewat HTTPS atau localhost. Buka aplikasi melalui https:// atau http://localhost, atau masukkan kode voucher secara manual.'
        );
        return;
      }

      const element = document.getElementById(SCANNER_ID);
      if (!element) return;
      element.innerHTML = '';

      let instance: Html5Qrcode | null = null;
      let lastError: unknown = null;

      const onSuccess = (decodedText: string) => {
        if (finishedRef.current) return;
        finishedRef.current = true;
        void safeStop(instance);
        onDecodedRef.current(decodedText);
      };

      const qrConfig = { fps: 10, qrbox: { width: 250, height: 250 } };
      // Coba kamera belakang dulu, lalu kamera depan/utama.
      // Jangan panggil getCameras() sebelum start() karena membuka kamera dua kali
      // berturut-turut bisa gagal (NotReadableError) di banyak perangkat Windows.
      const attempts: Array<string | MediaTrackConstraints> = [
        { facingMode: 'environment' },
        { facingMode: 'user' },
      ];

      try {
        instance = new Html5Qrcode(SCANNER_ID, {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          useBarCodeDetectorIfSupported: true,
          verbose: false,
        });
        scannerRef.current = instance;

        for (const cameraConfig of attempts) {
          try {
            await instance.start(cameraConfig, qrConfig, onSuccess, () => undefined);
            lastError = null;
            break;
          } catch (err) {
            lastError = err;
            if (/notallowed|permission|denied|security/.test(getErrorText(err))) {
              break;
            }
          }
        }

        if (lastError) throw lastError;

        if (!isMounted) {
          await safeStop(instance);
          return;
        }
        setStarting(false);
      } catch (err: any) {
        if (!isMounted) return;
        console.error('Gagal membuka kamera:', err);
        setStarting(false);
        setRawError(typeof err === 'string' ? err : err?.message || String(err ?? ''));
        const msg = getErrorText(err);
        if (/permission|notallowed|denied|security/.test(msg)) {
          setError(
            'Izin kamera ditolak browser. Klik ikon kamera/kunci di address bar lalu ubah izin kamera menjadi "Izinkan" (Allow).'
          );
        } else if (/notfound|no camera|devicesnotfound|overconstrained|notsupported/.test(msg)) {
          setError(
            'Kamera tidak ditemukan atau tidak didukung perangkat ini. Gunakan perangkat yang memiliki kamera, atau masukkan kode voucher secara manual.'
          );
        } else if (/notreadable|trackstart|source|in use|busy|aborted/.test(msg)) {
          setError(
            'Kamera gagal dimulai karena sedang dipakai aplikasi/tab lain. Tutup aplikasi lain yang memakai kamera, lalu coba lagi.'
          );
        } else {
          setError(
            'Kamera tidak dapat diakses. Izinkan akses kamera pada browser, atau masukkan kode voucher secara manual.'
          );
        }
        await safeStop(instance);
      }
    };

    const frame = requestAnimationFrame(() => {
      void start();
    });

    return () => {
      isMounted = false;
      cancelAnimationFrame(frame);
      const active = scannerRef.current;
      scannerRef.current = null;
      void safeStop(active);
    };
  }, []);

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-stone-950/75 backdrop-blur-sm z-[400] flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 18 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 18 }}
          transition={{ type: 'spring', damping: 24, stiffness: 300 }}
          className="bg-white rounded-[32px] p-5 w-full max-w-sm shadow-2xl border border-stone-100"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <ScanLine size={20} />
              </div>
              <div>
                <h3 className="font-display font-black text-base text-stone-900">Scan QR E-Voucher</h3>
                <p className="text-[11px] text-stone-500">Arahkan kamera ke QR voucher user</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup scanner"
              className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-500 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="relative rounded-2xl overflow-hidden bg-stone-900 aspect-square">
            <div id={SCANNER_ID} className="w-full h-full [&_video]:object-cover [&_video]:w-full [&_video]:h-full" />

            {!error && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-52 h-52 border-2 border-white/80 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)] relative">
                  <span className="absolute -top-px -left-px w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-2xl" />
                  <span className="absolute -top-px -right-px w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-2xl" />
                  <span className="absolute -bottom-px -left-px w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-2xl" />
                  <span className="absolute -bottom-px -right-px w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-2xl" />
                </div>
              </div>
            )}

            {starting && !error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-stone-900/80 text-white">
                <Loader2 size={30} className="animate-spin mb-2" />
                <p className="text-xs font-bold">Membuka kamera...</p>
              </div>
            )}

            {error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-stone-900 text-center px-5">
                <AlertTriangle size={30} className="text-amber-400 mb-2" />
                <p className="text-[11px] text-white/80 leading-relaxed">{error}</p>
                {rawError && (
                  <p className="mt-2 text-[9px] text-white/40 leading-relaxed break-words max-h-16 overflow-hidden">
                    Detail: {rawError}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[10px] text-stone-400 mt-3">
            <Camera size={12} />
            <span>Kamera hanya aktif selama modal ini terbuka.</span>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default QrScanModal;
