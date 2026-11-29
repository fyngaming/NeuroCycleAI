import React from 'react';

/**
 * Sistem auto refresh QR telah dinonaktifkan atas permintaan user.
 * Komponen ini return null agar tidak menampilkan bar countdown dan teks auto-refresh.
 */
export const QrCountdownBar: React.FC<{ token?: string }> = () => null;
