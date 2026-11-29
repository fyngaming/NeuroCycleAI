import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'emerald' | 'danger' | 'amber';
}

export interface PromptOptions {
  title: string;
  message?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

type ToastHandler = (variant: ToastVariant, message: string) => void;
type ConfirmHandler = (options: ConfirmOptions) => Promise<boolean>;
type PromptHandler = (options: PromptOptions) => Promise<string | null>;

let toastHandler: ToastHandler | null = null;
let confirmHandler: ConfirmHandler | null = null;
let promptHandler: PromptHandler | null = null;

const cleanAlertPrefix = (msg: string) =>
  msg.replace(/^[✅❌🚫⚠️🎉🏢⏳\s]+/, '').trim() || msg;

const inferToastVariant = (msg: string): ToastVariant => {
  const lower = msg.toLowerCase();
  if (msg.startsWith('✅') || msg.startsWith('🎉') || lower.includes('berhasil') || lower.includes('disetujui') || lower.includes('sukses') || lower.includes('ditemukan')) {
    return 'success';
  }
  if (msg.startsWith('❌') || msg.startsWith('🚫') || lower.includes('gagal') || lower.includes('salah') || lower.includes('tidak ditemukan') || lower.includes('ditolak') || lower.includes('ditangguhkan') || lower.includes('tidak valid') || lower.includes('error')) {
    return 'error';
  }
  if (msg.startsWith('⚠️') || msg.startsWith('⏳') || lower.includes('mohon') || lower.includes('harus') || lower.includes('pilih') || lower.includes('masukkan') || lower.includes('tunggu') || lower.includes('belum') || lower.includes('minimal') || lower.includes('tidak cukup')) {
    return 'warning';
  }
  return 'info';
};

export const feedback = {
  toast: {
    show: (message: string, variant?: ToastVariant) => {
      const v = variant || inferToastVariant(message);
      const text = cleanAlertPrefix(message);
      if (toastHandler) {
        toastHandler(v, text);
      } else if (typeof window !== 'undefined') {
        console.info(`[Toast:${v}]`, text);
      }
    },
    success: (message: string) => feedback.toast.show(message, 'success'),
    error: (message: string) => feedback.toast.show(message, 'error'),
    warning: (message: string) => feedback.toast.show(message, 'warning'),
    info: (message: string) => feedback.toast.show(message, 'info'),
  },
  confirm: (options: ConfirmOptions | string): Promise<boolean> => {
    const normalized: ConfirmOptions = typeof options === 'string' ? { message: options } : options;
    if (confirmHandler) return confirmHandler(normalized);
    return Promise.resolve(false);
  },
  prompt: (options: PromptOptions | string): Promise<string | null> => {
    const normalized: PromptOptions = typeof options === 'string' ? { title: options } : options;
    if (promptHandler) return promptHandler(normalized);
    return Promise.resolve(null);
  },
};

export const FeedbackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (value: boolean) => void;
  } | null>(null);
  const [promptState, setPromptState] = useState<{
    options: PromptOptions;
    resolve: (value: string | null) => void;
  } | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const promptInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    toastHandler = (variant, message) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, variant, message }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    };

    confirmHandler = (options) =>
      new Promise<boolean>((resolve) => {
        setConfirmState({ options, resolve });
      });

    promptHandler = (options) =>
      new Promise<string | null>((resolve) => {
        setPromptValue(options.defaultValue || '');
        setPromptState({ options, resolve });
      });

    return () => {
      toastHandler = null;
      confirmHandler = null;
      promptHandler = null;
    };
  }, []);

  useEffect(() => {
    if (promptState) {
      window.setTimeout(() => promptInputRef.current?.focus(), 40);
    }
  }, [promptState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (promptState) {
        promptState.resolve(null);
        setPromptState(null);
      } else if (confirmState) {
        confirmState.resolve(false);
        setConfirmState(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmState, promptState]);

  const variantStyle: Record<ToastVariant, { wrap: string; icon: React.ReactNode }> = {
    success: {
      wrap: 'bg-emerald-950/95 text-emerald-50 border-emerald-500/40',
      icon: <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />,
    },
    error: {
      wrap: 'bg-rose-950/95 text-rose-50 border-rose-500/40',
      icon: <XCircle size={18} className="text-rose-400 shrink-0" />,
    },
    warning: {
      wrap: 'bg-amber-950/95 text-amber-50 border-amber-500/40',
      icon: <AlertTriangle size={18} className="text-amber-400 shrink-0" />,
    },
    info: {
      wrap: 'bg-stone-900/95 text-stone-50 border-stone-700',
      icon: <Info size={18} className="text-sky-400 shrink-0" />,
    },
  };

  return (
    <>
      {children}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed top-4 left-1/2 -translate-x-1/2 md:top-auto md:bottom-6 md:right-6 md:left-auto md:translate-x-0 z-[260] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none print:hidden"
      >
        {toasts.map((t) => {
          const style = variantStyle[t.variant];
          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 px-4 py-3.5 rounded-2xl border shadow-2xl backdrop-blur-md text-xs font-semibold leading-relaxed ${style.wrap}`}
            >
              <div className="mt-0.5">{style.icon}</div>
              <p className="flex-1">{t.message}</p>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="p-0.5 opacity-70 hover:opacity-100 transition-opacity shrink-0 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Confirm Dialog */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-stone-950/65 backdrop-blur-sm z-[270] flex items-center justify-center p-4 print:hidden"
          onClick={() => {
            confirmState.resolve(false);
            setConfirmState(null);
          }}
        >
          <div
            className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-stone-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-display font-bold text-stone-900">
              {confirmState.options.title || 'Konfirmasi Tindakan'}
            </h3>
            <p className="text-sm text-stone-600 leading-relaxed">{confirmState.options.message}</p>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  confirmState.resolve(false);
                  setConfirmState(null);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs transition-colors cursor-pointer"
              >
                {confirmState.options.cancelLabel || 'Batal'}
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmState.resolve(true);
                  setConfirmState(null);
                }}
                className={`flex-1 py-2.5 px-4 rounded-xl text-white font-bold text-xs transition-colors cursor-pointer ${
                  confirmState.options.tone === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : confirmState.options.tone === 'amber'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {confirmState.options.confirmLabel || 'Ya, Lanjutkan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prompt Dialog */}
      {promptState && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-stone-950/65 backdrop-blur-sm z-[270] flex items-center justify-center p-4 print:hidden"
          onClick={() => {
            promptState.resolve(null);
            setPromptState(null);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              promptState.resolve(promptValue.trim() || promptState.options.defaultValue || '');
              setPromptState(null);
            }}
            className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-stone-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-base font-display font-bold text-stone-900">{promptState.options.title}</h3>
              {promptState.options.message && (
                <p className="text-xs text-stone-500 mt-1">{promptState.options.message}</p>
              )}
            </div>
            <input
              ref={promptInputRef}
              type="text"
              value={promptValue}
              onChange={(e) => setPromptValue(e.target.value)}
              placeholder={promptState.options.placeholder || 'Tulis keterangan...'}
              className="w-full px-4 py-3 rounded-xl bg-stone-50 border border-stone-200 text-sm text-stone-800 focus-eco"
            />
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  promptState.resolve(null);
                  setPromptState(null);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs transition-colors cursor-pointer"
              >
                {promptState.options.cancelLabel || 'Batal'}
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                {promptState.options.confirmLabel || 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
