import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Trash2, Bell, CheckCircle, AlertTriangle, Info } from 'lucide-react';
import type { NotificationItem } from '../../types';

interface NotificationModalProps {
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAsRead: (id: string) => void;
  onDeleteNotification?: (id: string) => void;
  onClearAllNotifications?: () => void;
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  notifications = [],
  onClose,
  onMarkAsRead,
  onDeleteNotification,
  onClearAllNotifications,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed inset-0 bg-stone-50 z-120 overflow-y-auto"
    >
      <div className="p-6 max-w-md mx-auto min-h-screen flex flex-col">
        <header className="flex items-center justify-between mb-6 sticky top-0 bg-stone-50/90 backdrop-blur-md py-4 z-10 border-b border-stone-200/60">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-3 bg-white rounded-2xl text-stone-600 shadow-xs border border-stone-200 active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h2 className="text-xl font-display font-black text-stone-900">Notifikasi</h2>
              <p className="text-[10px] text-stone-500 font-medium">
                {notifications.length} Pesan {notifications.filter((n) => !n.isRead).length > 0 && `• ${notifications.filter((n) => !n.isRead).length} belum dibaca`}
              </p>
            </div>
          </div>

          {notifications.length > 0 && onClearAllNotifications && (
            <button
              type="button"
              onClick={onClearAllNotifications}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold border border-red-200/80 transition-all cursor-pointer active:scale-95"
              title="Hapus semua riwayat notifikasi"
            >
              <Trash2 size={13} />
              <span>Hapus Semua</span>
            </button>
          )}
        </header>

        <div className="flex-1 space-y-3.5 pb-20">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mb-4">
                <Bell size={36} className="opacity-50" />
              </div>
              <h4 className="font-display font-black text-stone-800 text-base mb-1">Tidak Ada Notifikasi</h4>
              <p className="text-stone-400 text-xs max-w-xs font-medium">
                Kotak masuk notifikasi Anda bersih. Semua update transaksi dan akun akan muncul di sini.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <motion.div
                key={n.id}
                layout
                onClick={() => onMarkAsRead(n.id)}
                className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer relative group ${
                  n.isRead ? 'bg-white border-stone-200/80 shadow-xs' : 'bg-emerald-50/70 border-emerald-200 shadow-sm'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                      n.type === 'success'
                        ? 'bg-emerald-100 text-emerald-600 border-emerald-200'
                        : n.type === 'warning'
                          ? 'bg-amber-100 text-amber-700 border-amber-200'
                          : 'bg-blue-100 text-blue-600 border-blue-200'
                    }`}
                  >
                    {n.type === 'success' ? (
                      <CheckCircle size={22} />
                    ) : n.type === 'warning' ? (
                      <AlertTriangle size={22} />
                    ) : (
                      <Info size={22} />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 pr-6">
                    <div className="flex items-center gap-1.5 mb-1">
                      <h4 className="font-display font-black text-stone-900 text-xs sm:text-sm leading-tight truncate">
                        {n.title}
                      </h4>
                      {!n.isRead && <span className="w-2 h-2 bg-emerald-500 rounded-full shrink-0 animate-pulse" />}
                    </div>
                    <p className="text-xs text-stone-600 leading-relaxed font-medium mb-2 break-words">{n.message}</p>
                    <p className="text-[10px] font-mono font-bold text-stone-400 uppercase tracking-wider">{n.date}</p>
                  </div>

                  {onDeleteNotification && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteNotification(n.id);
                      }}
                      className="absolute top-4 right-4 w-7 h-7 rounded-lg bg-stone-100 hover:bg-red-50 text-stone-400 hover:text-red-600 flex items-center justify-center transition-all cursor-pointer active:scale-90"
                      title="Hapus notifikasi ini"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default NotificationModal;
