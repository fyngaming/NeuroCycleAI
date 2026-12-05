import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Store, LogOut, Search, CheckCircle2, Clock, Coins,
  MapPin, Phone, Instagram, Tag, CalendarDays, Loader2, ShieldAlert,
  Eye, EyeOff, Lock, Edit3, Save, X,
  BarChart3, Ticket, AlertTriangle, QrCode, Download, Bell,
  Power, PowerOff, TrendingUp, ScanLine, Plus, Printer
} from 'lucide-react';
import {
  collection, query, where, onSnapshot, doc, updateDoc,
  getDocs, addDoc
} from 'firebase/firestore';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend
} from 'recharts';
import { auth, db } from '../../lib/firebase';
import { updatePassword } from 'firebase/auth';
import { feedback } from '../ui/FeedbackProvider';
import { UmkmThumbnail } from './UmkmThumbnail';
import { QrScanModal } from './QrScanModal';
import { normalizeInstagram } from '../../lib/voucherCode';

interface UmkmDashboardProps {
  onLogout: () => void;
}

interface UmkmPartner {
  id: string;
  businessName: string;
  ownerName: string;
  username: string;
  internalEmail: string;
  ownerUid: string;
  category: string;
  umkmCategory: string;
  phone: string;
  address: string;
  instagram: string;
  thumbnailUrl: string;
  voucherTitle: string;
  voucherPoints: number;
  voucherExpiryDays: number;
  voucherActive?: boolean;
  notes: string;
  status: 'pending' | 'approved' | 'suspended';
  createdAt: string;
}

interface IssuedVoucher {
  id: string;
  code: string;
  title: string;
  points: number;
  userName: string;
  userEmail: string;
  userUid: string;
  status: 'issued' | 'used' | 'expired' | 'cancelled';
  issuedAt: string;
  expiredAt: string;
  usedAt?: string;
}

interface UmkmVoucher {
  id: string;
  title: string;
  points: number;
  voucherExpiryDays: number;
  notes?: string;
  imageUrl?: string;
  isActive?: boolean;
  createdAt?: string;
}

const INTERNAL_EMAIL_DOMAIN = 'umkm.neurocycle.app';
const EXPIRY_PRESETS = [3, 7, 14, 30];

const normalizeName = (value?: string): string =>
  (value || '').trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * QR voucher baru berformat: NCV:<KODE>|<NAMA_USER>
 * Tetap kompatibel dengan QR lama yang hanya berisi NCV:<KODE>.
 */
const parseVoucherQr = (raw: string): { code: string; userName: string } => {
  const text = (raw || '').trim();
  const payload = text.replace(/^NCV:/i, '');
  const [codePart, ...nameParts] = payload.split('|');
  const rawName = nameParts.join('|').trim();
  let userName = '';
  if (rawName) {
    try {
      userName = decodeURIComponent(rawName);
    } catch {
      userName = rawName;
    }
  }
  const codeMatch = codePart.match(/NC-[A-Z0-9]+-[A-Z0-9]{4}/i);
  return {
    code: (codeMatch ? codeMatch[0] : codePart).trim().toUpperCase(),
    userName,
  };
};


export const UmkmDashboard: React.FC<UmkmDashboardProps> = ({ onLogout }) => {
  const [umkm, setUmkm] = useState<UmkmPartner | null>(null);
  const [vouchers, setVouchers] = useState<IssuedVoucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'validate' | 'history' | 'vouchers' | 'profile'>('overview');
  const [searchCode, setSearchCode] = useState('');
  const [validating, setValidating] = useState(false);
  const [markingUsed, setMarkingUsed] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<IssuedVoucher | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<UmkmPartner>>({});
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [historyFrom, setHistoryFrom] = useState('');
  const [historyTo, setHistoryTo] = useState('');
  const [claimsSeenAt, setClaimsSeenAt] = useState('');
  const [myVouchers, setMyVouchers] = useState<UmkmVoucher[]>([]);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [editingVoucherId, setEditingVoucherId] = useState<string | null>(null);
  const [savingVoucher, setSavingVoucher] = useState(false);
  const [voucherCustomExpiry, setVoucherCustomExpiry] = useState('');
  const [voucherForm, setVoucherForm] = useState({
    title: '',
    points: 500,
    voucherExpiryDays: 7,
    notes: '',
    imageUrl: '',
  });

  const currentUser = auth.currentUser;

  useEffect(() => {
    if (!currentUser) return;

    const q = query(collection(db, 'umkm_partners'), where('ownerUid', '==', currentUser.uid));
    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const docSnap = snap.docs[0];
        const data = { id: docSnap.id, ...docSnap.data() } as UmkmPartner;
        setUmkm(data);
        setEditForm(data);
      } else {
        setUmkm(null);
      }
      setLoading(false);
    }, (err) => {
      console.error('Error loading UMKM data:', err);
      feedback.toast.error('Gagal memuat data UMKM.');
      setLoading(false);
    });

    return () => unsub();
  }, [currentUser]);

  useEffect(() => {
    if (!umkm) return;

    const q = query(collection(db, 'issued_vouchers'), where('umkmId', '==', umkm.id));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as IssuedVoucher));
      list.sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime());
      setVouchers(list);
    });

    return () => unsub();
  }, [umkm]);

  useEffect(() => {
    if (!umkm) return;
    const q = query(collection(db, 'rewards'), where('umkmId', '==', umkm.id));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as UmkmVoucher));
      list.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      setMyVouchers(list);
    });
    return () => unsub();
  }, [umkm]);

  useEffect(() => {
    if (!umkm) return;
    const fallback = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    try {
      setClaimsSeenAt(localStorage.getItem(`nc_umkm_claims_seen_${umkm.id}`) || fallback);
    } catch {
      setClaimsSeenAt(fallback);
    }
  }, [umkm?.id]);

  const stats = useMemo(() => {
    const now = new Date();
    const total = vouchers.length;
    const used = vouchers.filter(v => v.status === 'used').length;
    const expired = vouchers.filter(v => {
      if (v.status === 'expired') return true;
      if (v.status === 'used') return false;
      return new Date(v.expiredAt) < now;
    }).length;
    const active = vouchers.filter(v => {
      if (v.status !== 'issued') return false;
      return new Date(v.expiredAt) >= now;
    }).length;
    const notUsed = total - used;
    const totalPoints = vouchers.reduce((sum, v) => sum + (v.points || 0), 0);
    return { total, used, notUsed, expired, active, totalPoints };
  }, [vouchers]);

  const newClaimsCount = useMemo(() => {
    const seen = claimsSeenAt ? new Date(claimsSeenAt).getTime() : 0;
    return vouchers.filter(v => new Date(v.issuedAt).getTime() > seen).length;
  }, [vouchers, claimsSeenAt]);

  const weeklyClaims = useMemo(() => {
    const days: { label: string; klaim: number; digunakan: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - i);
      const next = new Date(day);
      next.setDate(next.getDate() + 1);
      const inRange = (iso?: string) => {
        if (!iso) return false;
        const t = new Date(iso).getTime();
        return t >= day.getTime() && t < next.getTime();
      };
      days.push({
        label: day.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
        klaim: vouchers.filter(v => inRange(v.issuedAt)).length,
        digunakan: vouchers.filter(v => v.status === 'used' && inRange(v.usedAt)).length,
      });
    }
    return days;
  }, [vouchers]);

  const filteredVouchers = useMemo(() => {
    const from = historyFrom ? new Date(`${historyFrom}T00:00:00`).getTime() : null;
    const to = historyTo ? new Date(`${historyTo}T23:59:59`).getTime() : null;
    return vouchers.filter(v => {
      const t = new Date(v.issuedAt).getTime();
      if (from != null && t < from) return false;
      if (to != null && t > to) return false;
      return true;
    });
  }, [vouchers, historyFrom, historyTo]);

  const checkExpired = (v: IssuedVoucher): IssuedVoucher => {
    if (v.status === 'issued' && new Date(v.expiredAt) < new Date()) {
      return { ...v, status: 'expired' };
    }
    return v;
  };

  const handleValidate = async (explicitCode?: string, expectedName?: string) => {
    const code = (explicitCode ?? searchCode).trim().toUpperCase();
    if (!code) {
      feedback.toast.warning('Masukkan kode voucher.');
      return;
    }
    if (!umkm) return;

    setValidating(true);
    try {
      const q = query(
        collection(db, 'issued_vouchers'),
        where('code', '==', code),
        where('umkmId', '==', umkm.id)
      );
      const snap = await getDocs(q);

      if (snap.empty) {
        feedback.toast.error('Kode voucher tidak ditemukan atau bukan untuk UMKM Anda.');
        setSelectedVoucher(null);
        setValidating(false);
        return;
      }

      const docRef = snap.docs[0].ref;
      const data = { id: snap.docs[0].id, ...snap.docs[0].data() } as IssuedVoucher;

      // Cocokkan nama user pada QR dengan data riwayat klaim voucher.
      const storedName = normalizeName(data.userName);
      const scannedName = normalizeName(expectedName);
      if (scannedName && storedName && scannedName !== storedName) {
        feedback.toast.error(
          `Nama user pada QR (${expectedName}) tidak cocok dengan riwayat klaim (${data.userName}).`
        );
        setSelectedVoucher(null);
        setValidating(false);
        return;
      }

      const checked = checkExpired(data);

      if (checked.status === 'expired') {
        await updateDoc(docRef, { status: 'expired' });
        feedback.toast.error('Voucher sudah kadaluarsa.');
        setSelectedVoucher(null);
      } else if (checked.status === 'used') {
        feedback.toast.warning('Voucher sudah pernah digunakan.');
        setSelectedVoucher(checked);
      } else {
        feedback.toast.success('QR valid — penukaran berhasil diverifikasi.');
        setSelectedVoucher(checked);
      }
    } catch (err: any) {
      console.error('Validasi voucher gagal:', err);
      feedback.toast.error('Gagal memvalidasi voucher.');
    } finally {
      setValidating(false);
    }
  };

  const handleQrDecoded = (decoded: string) => {
    const text = (decoded || '').trim();
    setShowScanner(false);
    if (/^user:/i.test(text)) {
      feedback.toast.warning('QR ini adalah QR pengguna, bukan QR E-Voucher. Minta user membuka E-Voucher.');
      return;
    }
    const { code, userName } = parseVoucherQr(text);
    if (!code) {
      feedback.toast.warning('QR tidak berisi kode voucher yang valid.');
      return;
    }
    setSearchCode(code);
    handleValidate(code, userName);
  };

  const markClaimsSeen = () => {
    if (!umkm) return;
    const now = new Date().toISOString();
    setClaimsSeenAt(now);
    try {
      localStorage.setItem(`nc_umkm_claims_seen_${umkm.id}`, now);
    } catch {
      // ignore storage errors
    }
  };

  const changeTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    if (tab === 'history') markClaimsSeen();
  };

  const markVoucherUsed = async (voucher: IssuedVoucher, keepSelection = false) => {
    if (voucher.status === 'used') return;
    setMarkingUsed(true);
    try {
      const usedAt = new Date().toISOString();
      await updateDoc(doc(db, 'issued_vouchers', voucher.id), {
        status: 'used',
        usedAt,
      });
      feedback.toast.success(`Voucher ${voucher.code} berhasil ditandai digunakan.`);
      if (keepSelection && selectedVoucher?.id === voucher.id) {
        setSelectedVoucher({ ...voucher, status: 'used', usedAt });
      } else if (selectedVoucher?.id === voucher.id) {
        setSelectedVoucher(null);
        setSearchCode('');
      }
    } catch (err) {
      console.error('Gagal menandai voucher:', err);
      feedback.toast.error('Gagal menandai voucher digunakan.');
    } finally {
      setMarkingUsed(false);
    }
  };

  const handleToggleUsed = (checked: boolean) => {
    if (!selectedVoucher || !checked) return;
    markVoucherUsed(selectedVoucher, true);
  };

  const handleSaveProfile = async () => {
    if (!umkm) return;
    const nextPhone = editForm.phone || umkm.phone;
    const nextAddress = editForm.address || umkm.address;
    const nextInstagram = (editForm.instagram || umkm.instagram).replace(/^@/, '');
    try {
      await updateDoc(doc(db, 'umkm_partners', umkm.id), {
        phone: nextPhone,
        address: nextAddress,
        instagram: nextInstagram,
      });

      // Sinkronkan kontak UMKM ke semua reward miliknya agar info
      // yang tampil di katalog user selalu terbaru.
      try {
        const rewardsSnap = await getDocs(
          query(collection(db, 'rewards'), where('umkmId', '==', umkm.id))
        );
        await Promise.all(
          rewardsSnap.docs.map((rewardDoc) =>
            updateDoc(rewardDoc.ref, {
              umkmPhone: nextPhone,
              umkmAddress: nextAddress,
              umkmInstagram: nextInstagram,
            })
          )
        );
      } catch (syncErr) {
        console.error('Gagal sinkronisasi kontak reward UMKM:', syncErr);
      }

      feedback.toast.success('Profil UMKM berhasil diperbarui.');
      setEditing(false);
    } catch (err) {
      console.error('Gagal update profil:', err);
      feedback.toast.error('Gagal menyimpan perubahan.');
    }
  };

  const openAddVoucher = () => {
    setEditingVoucherId(null);
    setVoucherForm({ title: '', points: 500, voucherExpiryDays: 7, notes: '', imageUrl: '' });
    setVoucherCustomExpiry('');
    setVoucherModalOpen(true);
  };

  const openEditVoucher = (v: UmkmVoucher) => {
    const days = Number(v.voucherExpiryDays) || 7;
    const isPreset = [3, 7, 14, 30].includes(days);
    setEditingVoucherId(v.id);
    setVoucherForm({
      title: v.title || '',
      points: Number(v.points) || 500,
      voucherExpiryDays: isPreset ? days : -1,
      notes: v.notes || '',
      imageUrl: v.imageUrl || '',
    });
    setVoucherCustomExpiry(isPreset ? '' : String(days));
    setVoucherModalOpen(true);
  };

  const saveVoucher = async () => {
    if (!umkm) return;
    const title = voucherForm.title.trim();
    if (!title) {
      feedback.toast.warning('Judul voucher wajib diisi.');
      return;
    }
    const points = Number(voucherForm.points);
    if (!points || points < 50) {
      feedback.toast.warning('Harga tukar minimal 50 NP.');
      return;
    }
    const isCustomExpiry = voucherForm.voucherExpiryDays === -1;
    const days = isCustomExpiry
      ? parseInt(voucherCustomExpiry, 10) || 0
      : Number(voucherForm.voucherExpiryDays);
    if (days < 1) {
      feedback.toast.warning('Masa berlaku minimal 1 hari.');
      return;
    }

    setSavingVoucher(true);
    try {
      const imageUrl = voucherForm.imageUrl.trim() || umkm.thumbnailUrl || '';
      const notes = voucherForm.notes.trim();
      if (editingVoucherId) {
        await updateDoc(doc(db, 'rewards', editingVoucherId), {
          title,
          points,
          voucherExpiryDays: days,
          notes,
          imageUrl,
        });
        feedback.toast.success('Voucher berhasil diperbarui.');
      } else {
        await addDoc(collection(db, 'rewards'), {
          title,
          points,
          voucherExpiryDays: days,
          notes,
          imageUrl,
          category: 'Voucher UMKM',
          rewardType: 'umkm',
          voucherType: 'umkm',
          umkmId: umkm.id,
          umkmName: umkm.businessName,
          umkmPhone: umkm.phone || '',
          umkmInstagram: umkm.instagram || '',
          umkmAddress: umkm.address || '',
          umkmCategory: umkm.umkmCategory,
          umkmCategoryLabel: umkm.category,
          description: `Voucher resmi mitra UMKM ${umkm.businessName}`,
          isActive: true,
          createdAt: new Date().toISOString(),
        });
        feedback.toast.success('Voucher baru berhasil ditambahkan.');
      }
      setVoucherModalOpen(false);
    } catch (err) {
      console.error('Gagal menyimpan voucher:', err);
      feedback.toast.error('Gagal menyimpan voucher.');
    } finally {
      setSavingVoucher(false);
    }
  };

  const toggleVoucherById = async (v: UmkmVoucher) => {
    const nextActive = v.isActive === false;
    try {
      await updateDoc(doc(db, 'rewards', v.id), { isActive: nextActive });
      feedback.toast.success(nextActive ? 'Voucher diaktifkan.' : 'Voucher dinonaktifkan.');
    } catch (err) {
      console.error('Gagal mengubah status voucher:', err);
      feedback.toast.error('Gagal mengubah status voucher.');
    }
  };

  const printHistory = () => {
    if (filteredVouchers.length === 0) {
      feedback.toast.warning('Tidak ada data untuk dicetak.');
      return;
    }
    const escapeHtml = (value: unknown) =>
      String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const rows = filteredVouchers
      .map((v) => {
        const status =
          v.status === 'used'
            ? 'Digunakan'
            : v.status === 'expired' || new Date(v.expiredAt) < new Date()
            ? 'Kadaluarsa'
            : 'Aktif';
        const cells = [
          v.code,
          v.title,
          v.userName || '-',
          new Date(v.issuedAt).toLocaleDateString('id-ID'),
          new Date(v.expiredAt).toLocaleDateString('id-ID'),
          v.usedAt ? new Date(v.usedAt).toLocaleDateString('id-ID') : '-',
          status,
        ];
        return `<tr>${cells.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`;
      })
      .join('');
    const range =
      historyFrom || historyTo
        ? `Periode: ${historyFrom || 'awal'} s/d ${historyTo || 'sekarang'}`
        : 'Seluruh periode';
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Riwayat Voucher - ${escapeHtml(
      umkm?.businessName || 'UMKM'
    )}</title><style>
      body{font-family:Arial,Helvetica,sans-serif;margin:32px;color:#111}
      h1{font-size:20px;margin:0 0 4px}
      p{font-size:12px;color:#555;margin:2px 0}
      table{width:100%;border-collapse:collapse;margin-top:16px;font-size:11px}
      th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}
      th{background:#f3f4f6}
      tr:nth-child(even) td{background:#fafafa}
      @media print{body{margin:12mm}}
    </style></head><body>
      <h1>Riwayat Voucher - ${escapeHtml(umkm?.businessName || 'UMKM')}</h1>
      <p>${escapeHtml(range)}</p>
      <p>Dicetak: ${new Date().toLocaleString('id-ID')} • Total: ${filteredVouchers.length} voucher</p>
      <table><thead><tr><th>Kode</th><th>Promo</th><th>Nama User</th><th>Tgl Klaim</th><th>Berlaku Sampai</th><th>Tgl Digunakan</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>
      <script>window.onload=function(){window.focus();window.print();}</script>
    </body></html>`;
    const win = window.open('', '_blank');
    if (!win) {
      feedback.toast.error('Popup diblokir. Izinkan popup untuk mencetak.');
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const exportCsv = () => {
    if (filteredVouchers.length === 0) {
      feedback.toast.warning('Tidak ada data untuk diekspor.');
      return;
    }
    const rows = filteredVouchers.map((v) => {
      const status =
        v.status === 'used'
          ? 'Digunakan'
          : v.status === 'expired' || new Date(v.expiredAt) < new Date()
          ? 'Kadaluarsa'
          : 'Aktif';
      return [
        v.code,
        v.title,
        v.userName || '',
        v.userEmail || '',
        v.points,
        v.issuedAt,
        v.expiredAt,
        v.usedAt || '',
        status,
      ];
    });
    const header = [
      'Kode',
      'Promo',
      'Nama User',
      'Email User',
      'Poin',
      'Tanggal Klaim',
      'Berlaku Sampai',
      'Tanggal Digunakan',
      'Status',
    ];
    const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [header, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `riwayat-voucher-${umkm?.username || 'umkm'}-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    feedback.toast.success('Riwayat voucher berhasil diekspor.');
  };

  const handleChangePassword = async () => {
    if (!currentUser) return;
    if (newPassword.length < 6) {
      feedback.toast.warning('Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      feedback.toast.warning('Konfirmasi password tidak cocok.');
      return;
    }
    try {
      await updatePassword(currentUser, newPassword);
      feedback.toast.success('Password berhasil diubah.');
      setShowPasswordModal(false);
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      console.error('Gagal ubah password:', err);
      feedback.toast.error('Gagal mengubah password: ' + (err?.message || 'Coba login ulang.'));
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '-' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const formatDateTime = (iso?: string) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime())
      ? '-'
      : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-emerald-600 mx-auto mb-3" />
          <p className="text-sm text-stone-500">Memuat dashboard UMKM...</p>
        </div>
      </div>
    );
  }

  if (!umkm) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-lg border border-stone-100">
          <ShieldAlert size={48} className="text-stone-300 mx-auto mb-4" />
          <h3 className="font-display font-black text-lg text-stone-900">Data UMKM Tidak Ditemukan</h3>
          <p className="text-xs text-stone-500 mt-2 mb-6">Akun Anda tidak terhubung dengan data UMKM. Hubungi Admin NeuroCycle.</p>
          <button onClick={onLogout} className="px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold">Logout</button>
        </div>
      </div>
    );
  }

  if (umkm.status === 'pending') {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-lg border border-amber-200">
          <Clock size={48} className="text-amber-500 mx-auto mb-4" />
          <h3 className="font-display font-black text-lg text-stone-900">Menunggu Verifikasi</h3>
          <p className="text-xs text-stone-500 mt-2 mb-6">
            Pendaftaran <span className="font-bold text-stone-700">{umkm.businessName}</span> sedang diverifikasi Admin. Anda akan dapat mengakses dashboard setelah disetujui.
          </p>
          <button onClick={onLogout} className="px-5 py-2.5 bg-amber-500 text-white rounded-xl text-xs font-bold">Logout</button>
        </div>
      </div>
    );
  }

  if (umkm.status === 'suspended') {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-lg border border-red-200">
          <AlertTriangle size={48} className="text-red-500 mx-auto mb-4" />
          <h3 className="font-display font-black text-lg text-stone-900">Akun Dinonaktifkan</h3>
          <p className="text-xs text-stone-500 mt-2 mb-6">Akun UMKM Anda dinonaktifkan. Hubungi Admin NeuroCycle untuk informasi lebih lanjut.</p>
          <button onClick={onLogout} className="px-5 py-2.5 bg-red-600 text-white rounded-xl text-xs font-bold">Logout</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <div className="bg-white border-b border-stone-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl overflow-hidden border border-stone-200 bg-stone-50 shrink-0">
              <UmkmThumbnail
                imageUrl={umkm.thumbnailUrl}
                category={umkm.umkmCategory}
                title={umkm.businessName}
                className="w-full h-full"
                iconSize={24}
                roundedClassName="rounded-2xl"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-black text-stone-900 truncate">{umkm.businessName}</h1>
              <p className="text-[10px] text-stone-500 truncate">{umkm.category} • @{umkm.username}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {newClaimsCount > 0 && (
              <button
                onClick={() => changeTab('history')}
                title={`${newClaimsCount} klaim baru`}
                className="relative px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Bell size={14} />
                <span className="hidden sm:inline">Klaim Baru</span>
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center">
                  {newClaimsCount > 99 ? '99+' : newClaimsCount}
                </span>
              </button>
            )}
            <button
              onClick={onLogout}
              className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-5xl mx-auto px-4 pt-4">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {[
            { id: 'overview', label: 'Ringkasan', icon: BarChart3 },
            { id: 'validate', label: 'Validasi', icon: Ticket },
            { id: 'history', label: 'Riwayat Klaim', icon: CalendarDays },
            { id: 'vouchers', label: 'Voucher', icon: Tag },
            { id: 'profile', label: 'Profil', icon: Store },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => changeTab(tab.id as any)}
              className={`relative px-4 py-2.5 rounded-xl text-xs font-black whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-stone-600 border border-stone-200 hover:border-emerald-300'
              }`}
            >
              <tab.icon size={14} /> {tab.label}
              {tab.id === 'history' && newClaimsCount > 0 && activeTab !== 'history' && (
                <span className="min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                  {newClaimsCount > 99 ? '99+' : newClaimsCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-6 pb-24">
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Total Klaim" value={stats.total} color="emerald" />
              <StatCard label="Sudah Digunakan" value={stats.used} color="blue" />
              <StatCard label="Belum Digunakan" value={stats.notUsed} color="stone" />
              <StatCard label="NeuroPoints Ditukar" value={stats.totalPoints} color="amber" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 bg-white rounded-3xl border border-stone-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display font-black text-stone-900 flex items-center gap-2">
                    <TrendingUp size={18} className="text-emerald-600" /> Klaim 7 Hari Terakhir
                  </h3>
                  <span className="text-[10px] font-bold text-stone-400">{stats.active} voucher aktif</span>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyClaims} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#78716c' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#a8a29e' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{ borderRadius: 12, border: '1px solid #e7e5e4', fontSize: 12 }}
                        labelStyle={{ fontWeight: 700 }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="klaim" name="Klaim" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={36} />
                      <Bar dataKey="digunakan" name="Digunakan" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-sm flex flex-col">
                <h3 className="font-display font-black text-stone-900 flex items-center gap-2 mb-3">
                  <Tag size={16} className="text-amber-600" /> Katalog Voucher
                </h3>
                <div className="flex-1">
                  <p className="text-3xl font-display font-black text-stone-900">
                    {myVouchers.length}
                    <span className="text-xs font-bold text-stone-400 ml-1.5">voucher</span>
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    {myVouchers.filter((v) => v.isActive !== false).length} aktif •{' '}
                    {myVouchers.filter((v) => v.isActive === false).length} nonaktif
                  </p>
                  <div className="mt-3 space-y-1.5">
                    {myVouchers.slice(0, 2).map((v) => (
                      <div key={v.id} className="flex items-center gap-2 text-xs text-stone-600 min-w-0">
                        <Ticket size={12} className="text-emerald-600 shrink-0" />
                        <span className="truncate">{v.title}</span>
                      </div>
                    ))}
                    {myVouchers.length === 0 && (
                      <p className="text-xs text-stone-400">Belum ada voucher di katalog.</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => changeTab('vouchers')}
                  className="mt-4 w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                >
                  <Plus size={14} /> Kelola Voucher
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
              <h3 className="font-display font-black text-stone-900 mb-4 flex items-center gap-2">
                <Ticket size={18} className="text-emerald-600" /> Voucher Aktif Terbaru
              </h3>
              {vouchers.filter(v => v.status === 'issued' && new Date(v.expiredAt) >= new Date()).length === 0 ? (
                <p className="text-sm text-stone-400 text-center py-8">Belum ada voucher aktif.</p>
              ) : (
                <div className="space-y-3">
                  {vouchers
                    .filter(v => v.status === 'issued' && new Date(v.expiredAt) >= new Date())
                    .slice(0, 5)
                    .map(v => (
                      <div key={v.id} className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl border border-stone-100">
                        <div>
                          <p className="font-bold text-stone-800 text-sm">{v.code}</p>
                          <p className="text-xs text-stone-500">{v.userName || v.userEmail || 'User'}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-amber-600">{v.points.toLocaleString()} NP</p>
                          <p className="text-[10px] text-stone-400">Exp: {formatDate(v.expiredAt)}</p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'validate' && (
          <div className="space-y-5">
            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
              <h3 className="font-display font-black text-stone-900 mb-4">Validasi Kode Voucher</h3>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => setShowScanner(true)}
                  className="px-4 py-3.5 bg-stone-900 hover:bg-stone-800 text-white rounded-2xl text-xs font-bold shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <QrCode size={16} /> Scan QR
                </button>
                <div className="relative flex-1">
                  <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
                    placeholder="Masukkan kode voucher, contoh: NC-KOPHIJ-7X92"
                    className="w-full pl-11 pr-4 py-3.5 bg-stone-50 border border-stone-200 rounded-2xl text-sm font-bold text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <button
                  onClick={() => handleValidate()}
                  disabled={validating}
                  className="px-5 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {validating ? <Loader2 size={16} className="animate-spin" /> : <><ScanLine size={15} /> Cek</>}
                </button>
              </div>
              <p className="text-[10px] text-stone-400 mt-2">
                Pindai QR pada E-Voucher user. Kode dan nama user pada QR harus cocok dengan
                riwayat klaim voucher, atau masukkan kode unik secara manual.
              </p>

              <AnimatePresence>
                {selectedVoucher && (() => {
                  const isUsed = selectedVoucher.status === 'used';
                  return (
                    <motion.div
                      key="validation-result"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className={`mt-5 p-5 rounded-2xl border-2 ${
                        isUsed
                          ? 'border-blue-200 bg-blue-50/50'
                          : 'border-emerald-200 bg-emerald-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p
                            className={`text-[10px] font-black uppercase tracking-widest ${
                              isUsed ? 'text-blue-700' : 'text-emerald-700'
                            }`}
                          >
                            {isUsed ? 'Voucher Sudah Ditukarkan' : 'Penukaran Berhasil'}
                          </p>
                          <p className="font-mono font-black text-2xl text-stone-900">
                            {selectedVoucher.code}
                          </p>
                        </div>
                        <CheckCircle2
                          size={32}
                          className={isUsed ? 'text-blue-600' : 'text-emerald-600'}
                        />
                      </div>
                      <div className="space-y-1 text-sm mb-4">
                        <p><span className="text-stone-500">Promo:</span> <span className="font-bold text-stone-800">{selectedVoucher.title}</span></p>
                        <p><span className="text-stone-500">User:</span> <span className="font-bold text-stone-800">{selectedVoucher.userName || selectedVoucher.userEmail}</span></p>
                        <p><span className="text-stone-500">Poin:</span> <span className="font-bold text-amber-600">{selectedVoucher.points.toLocaleString()} NP</span></p>
                        <p><span className="text-stone-500">Tanggal Klaim:</span> <span className="font-bold text-stone-800">{formatDateTime(selectedVoucher.issuedAt)}</span></p>
                        <p><span className="text-stone-500">Berlaku sampai:</span> <span className="font-bold text-stone-800">{formatDateTime(selectedVoucher.expiredAt)}</span></p>
                      </div>
                      <label
                        className={`flex items-start gap-3 p-4 rounded-2xl border transition-colors ${
                          isUsed
                            ? 'bg-white border-blue-200 cursor-default'
                            : 'bg-white border-stone-200 hover:border-emerald-300 cursor-pointer'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isUsed}
                          disabled={isUsed || markingUsed}
                          onChange={(e) => handleToggleUsed(e.target.checked)}
                          className="mt-0.5 w-5 h-5 rounded accent-emerald-600 cursor-pointer disabled:cursor-default"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-bold text-stone-800">
                            {isUsed
                              ? 'Kartu voucher sudah digunakan'
                              : markingUsed
                              ? 'Menyimpan status...'
                              : 'Tandai kartu voucher sudah digunakan'}
                          </span>
                          <span className="block text-[11px] text-stone-500 mt-0.5">
                            {isUsed
                              ? `Ditukarkan pada ${formatDateTime(selectedVoucher.usedAt)}`
                              : 'Centang setelah promo benar-benar ditukarkan ke pengguna.'}
                          </span>
                        </span>
                      </label>
                      {isUsed && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVoucher(null);
                            setSearchCode('');
                          }}
                          className="mt-3 w-full py-3 bg-stone-900 hover:bg-stone-800 text-white rounded-2xl text-xs font-bold transition-colors cursor-pointer"
                        >
                          Validasi Voucher Lain
                        </button>
                      )}
                    </motion.div>
                  );
                })()}
              </AnimatePresence>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display font-black text-stone-900">Riwayat Klaim Voucher</h3>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Menampilkan {filteredVouchers.length} dari {vouchers.length} klaim.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={printHistory}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer size={14} /> Cetak
                </button>
                <button
                  onClick={exportCsv}
                  className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mb-4 p-3 rounded-2xl bg-stone-50 border border-stone-200">
              <div className="flex-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">Dari Tanggal</label>
                <input
                  type="date"
                  value={historyFrom}
                  onChange={(e) => setHistoryFrom(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-800"
                />
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">Sampai Tanggal</label>
                <input
                  type="date"
                  value={historyTo}
                  onChange={(e) => setHistoryTo(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-stone-200 rounded-xl text-sm text-stone-800"
                />
              </div>
              {(historyFrom || historyTo) && (
                <button
                  onClick={() => { setHistoryFrom(''); setHistoryTo(''); }}
                  className="self-end px-4 py-2.5 bg-white border border-stone-200 hover:border-stone-300 text-stone-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>

            {filteredVouchers.length === 0 ? (
              <p className="text-sm text-stone-400 text-center py-8">Tidak ada klaim pada rentang tanggal ini.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 text-[10px] font-black uppercase tracking-wider text-stone-400">
                    <tr>
                      <th className="px-4 py-3 rounded-l-xl">Kode</th>
                      <th className="px-4 py-3">Judul Promo</th>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Poin</th>
                      <th className="px-4 py-3">Tanggal Klaim</th>
                      <th className="px-4 py-3">Expired</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 rounded-r-xl">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredVouchers.map(v => {
                      const checked = checkExpired(v);
                      const statusClass =
                        checked.status === 'used'
                          ? 'bg-blue-100 text-blue-700 border-blue-200'
                          : checked.status === 'expired'
                          ? 'bg-stone-100 text-stone-500 border-stone-200'
                          : 'bg-emerald-100 text-emerald-700 border-emerald-200';
                      const statusLabel =
                        checked.status === 'used' ? 'Digunakan' : checked.status === 'expired' ? 'Kadaluarsa' : 'Aktif';
                      return (
                        <tr key={v.id} className="hover:bg-stone-50/50">
                          <td className="px-4 py-3 font-mono font-bold">{v.code}</td>
                          <td className="px-4 py-3">{v.title || '-'}</td>
                          <td className="px-4 py-3">{v.userName || v.userEmail || '-'}</td>
                          <td className="px-4 py-3 font-bold text-amber-600">{v.points.toLocaleString()}</td>
                          <td className="px-4 py-3 text-stone-500">{formatDate(v.issuedAt)}</td>
                          <td className="px-4 py-3 text-stone-500">{formatDate(v.expiredAt)}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border ${statusClass}`}>
                              {statusLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {checked.status === 'issued' ? (
                              <button
                                onClick={() => markVoucherUsed(v)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-black uppercase cursor-pointer transition-colors"
                              >
                                Tandai Digunakan
                              </button>
                            ) : (
                              <span className="text-stone-300 text-xs">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'vouchers' && (
          <div className="space-y-5">
            <div className="bg-white rounded-3xl border border-stone-200 p-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-black text-stone-900">Katalog Voucher UMKM</h3>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    {myVouchers.length} voucher • {myVouchers.filter((v) => v.isActive !== false).length} aktif di katalog user.
                  </p>
                </div>
                <button
                  onClick={openAddVoucher}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus size={14} /> Tambah Voucher
                </button>
              </div>
            </div>

            {myVouchers.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-stone-300 p-10 text-center">
                <Ticket size={40} className="text-stone-300 mx-auto mb-3" />
                <p className="text-sm font-bold text-stone-700">Belum ada voucher</p>
                <p className="text-xs text-stone-500 mt-1 mb-4">
                  Tambahkan voucher pertama Anda agar user bisa menukarkannya dengan NeuroPoints.
                </p>
                <button
                  onClick={openAddVoucher}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} /> Tambah Voucher
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {myVouchers.map((v) => {
                  const active = v.isActive !== false;
                  return (
                    <div
                      key={v.id}
                      className={`bg-white rounded-3xl border p-5 shadow-sm flex flex-col ${
                        active ? 'border-stone-200' : 'border-stone-200 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display font-black text-stone-900 leading-snug truncate">
                            {v.title}
                          </p>
                          <div className="flex flex-wrap gap-3 text-xs text-stone-600 mt-1.5">
                            <span className="flex items-center gap-1">
                              <Coins size={12} className="text-amber-500" />{' '}
                              {Number(v.points || 0).toLocaleString()} NP
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock size={12} className="text-amber-500" /> {v.voucherExpiryDays} hari
                            </span>
                          </div>
                          {v.notes && (
                            <p className="text-[11px] text-stone-400 mt-1.5 line-clamp-2">Syarat: {v.notes}</p>
                          )}
                        </div>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                            active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-stone-100 text-stone-500 border-stone-200'
                          }`}
                        >
                          {active ? <Power size={11} /> : <PowerOff size={11} />}
                          {active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={() => openEditVoucher(v)}
                          className="flex-1 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Edit3 size={14} /> Edit
                        </button>
                        <button
                          onClick={() => toggleVoucherById(v)}
                          className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {active ? <><PowerOff size={14} /> Nonaktifkan</> : <><Power size={14} /> Aktifkan</>}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-5">
            <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-black text-stone-900">Profil UMKM</h3>
                <button
                  onClick={() => {
                    if (editing) {
                      setEditing(false);
                      return;
                    }
                    setEditForm(umkm);
                    setEditing(true);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    editing ? 'bg-stone-100 text-stone-700' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  {editing ? <><X size={14} /> Batal</> : <><Edit3 size={14} /> Edit</>}
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ProfileField label="Nama UMKM" value={umkm.businessName} />
                  <ProfileField label="Nama Pemilik" value={umkm.ownerName} />
                  <ProfileField label="Username" value={`@${umkm.username}`} />
                  <ProfileField label="Kategori" value={umkm.category} />
                </div>

                {editing ? (
                  <>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">No. WhatsApp</label>
                      <div className="relative">
                        <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="tel"
                          value={editForm.phone || ''}
                          onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                          className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">Alamat</label>
                      <div className="relative">
                        <MapPin size={14} className="absolute left-3.5 top-3 text-stone-400" />
                        <input
                          type="text"
                          value={editForm.address || ''}
                          onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                          className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">Instagram</label>
                      <div className="relative">
                        <Instagram size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          value={editForm.instagram || ''}
                          onChange={(e) => setEditForm({ ...editForm, instagram: e.target.value })}
                          className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleSaveProfile}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Save size={16} /> Simpan Perubahan
                    </button>
                  </>
                ) : (
                  <>
                    <ProfileField label="WhatsApp" value={umkm.phone} icon={Phone} />
                    <ProfileField label="Alamat" value={umkm.address} icon={MapPin} />
                    <ProfileField label="Instagram" value={umkm.instagram ? `@${normalizeInstagram(umkm.instagram)}` : '-'} icon={Instagram} />
                    <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-2">
                      <p className="text-[10px] font-black uppercase tracking-widest text-amber-800 flex items-center gap-1.5"><Tag size={12} /> Katalog Voucher</p>
                      <p className="text-sm font-bold text-stone-800">
                        {myVouchers.length} voucher • {myVouchers.filter((v) => v.isActive !== false).length} aktif
                      </p>
                      {myVouchers.length > 0 ? (
                        <p className="text-xs text-stone-500">Kelola judul, poin, masa berlaku, dan status voucher di tab Voucher.</p>
                      ) : (
                        <p className="text-xs text-stone-500">Belum ada voucher. Tambahkan voucher agar bisa ditukar user.</p>
                      )}
                    </div>
                    <button
                      onClick={() => changeTab('vouchers')}
                      className="w-full py-3 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Tag size={16} /> Kelola Voucher
                    </button>
                    <button
                      onClick={() => setShowPasswordModal(true)}
                      className="w-full py-3 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock size={16} /> Ganti Password
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {showScanner && (
        <QrScanModal onClose={() => setShowScanner(false)} onDecoded={handleQrDecoded} />
      )}

      {/* Voucher Modal */}
      <AnimatePresence>
        {voucherModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4"
            onClick={() => setVoucherModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.92, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 12 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-black text-lg text-stone-900">
                  {editingVoucherId ? 'Edit Voucher' : 'Tambah Voucher'}
                </h3>
                <button
                  onClick={() => setVoucherModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">Judul Voucher / Promo</label>
                  <input
                    type="text"
                    value={voucherForm.title}
                    onChange={(e) => setVoucherForm({ ...voucherForm, title: e.target.value })}
                    placeholder="Contoh: Diskon 20% Semua Menu"
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">Harga Tukar (NP)</label>
                  <div className="relative">
                    <Coins size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-500" />
                    <input
                      type="number"
                      min={50}
                      value={voucherForm.points}
                      onChange={(e) => setVoucherForm({ ...voucherForm, points: parseInt(e.target.value, 10) || 0 })}
                      className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 flex items-center gap-1.5">
                    <Clock size={12} /> Masa Berlaku
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {EXPIRY_PRESETS.map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => { setVoucherForm({ ...voucherForm, voucherExpiryDays: days }); setVoucherCustomExpiry(''); }}
                        className={`px-2 py-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                          voucherForm.voucherExpiryDays === days
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-300'
                        }`}
                      >
                        {days} hari
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setVoucherForm({ ...voucherForm, voucherExpiryDays: -1 })}
                      className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                        voucherForm.voucherExpiryDays === -1
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-stone-600 border-stone-200 hover:border-emerald-300'
                      }`}
                    >
                      Custom
                    </button>
                    {voucherForm.voucherExpiryDays === -1 && (
                      <input
                        type="number"
                        min={1}
                        value={voucherCustomExpiry}
                        onChange={(e) => setVoucherCustomExpiry(e.target.value)}
                        placeholder="Jumlah hari"
                        className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">Catatan Syarat (opsional)</label>
                  <input
                    type="text"
                    value={voucherForm.notes}
                    onChange={(e) => setVoucherForm({ ...voucherForm, notes: e.target.value })}
                    placeholder="Contoh: Berlaku untuk dine-in, tidak bisa digabung promo lain"
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 mb-1 block">URL Gambar (opsional)</label>
                  <input
                    type="url"
                    value={voucherForm.imageUrl}
                    onChange={(e) => setVoucherForm({ ...voucherForm, imageUrl: e.target.value })}
                    placeholder="Kosongkan untuk memakai foto UMKM"
                    className="w-full px-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setVoucherModalOpen(false)}
                    className="flex-1 py-3 bg-stone-100 text-stone-700 rounded-2xl text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    onClick={saveVoucher}
                    disabled={savingVoucher}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {savingVoucher ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Simpan
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Password Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-950/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4"
            onClick={() => setShowPasswordModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display font-black text-lg text-stone-900 mb-4">Ganti Password</h3>
              <div className="space-y-3">
                <div className="relative">
                  <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Password baru"
                    className="w-full pl-9 pr-10 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Konfirmasi password baru"
                  className="w-full px-3 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-800"
                />
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setShowPasswordModal(false)}
                    className="flex-1 py-3 bg-stone-100 text-stone-700 rounded-2xl text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleChangePassword}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold cursor-pointer"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const StatCard = ({ label, value, color }: { label: string; value: number; color: 'emerald' | 'amber' | 'blue' | 'stone' }) => {
  const colors = {
    emerald: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-100 text-amber-700 border-amber-200',
    blue: 'bg-blue-100 text-blue-700 border-blue-200',
    stone: 'bg-stone-100 text-stone-600 border-stone-200',
  };
  return (
    <div className={`p-4 rounded-3xl border ${colors[color]} text-center`}>
      <p className="text-2xl font-display font-black">{value}</p>
      <p className="text-[10px] font-black uppercase tracking-wider opacity-70">{label}</p>
    </div>
  );
};

const ProfileField = ({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: any }) => (
  <div className="p-3 bg-stone-50 rounded-2xl border border-stone-100">
    <p className="text-[10px] font-black uppercase tracking-wider text-stone-400 mb-0.5 flex items-center gap-1">
      {Icon && <Icon size={10} />} {label}
    </p>
    <p className="text-sm font-bold text-stone-800">{value || '-'}</p>
  </div>
);

export default UmkmDashboard;
