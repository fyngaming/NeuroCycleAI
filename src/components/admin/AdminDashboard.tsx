import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Leaf, Trash2, User, Award, Loader2, CheckCircle2, AlertTriangle, Recycle,
  ChevronRight, BookOpen, Plus, MapPin, Sparkles, BarChart3, ShoppingBag, Coins,
  Check, KeyRound, LogOut, Eye, EyeOff, ShieldAlert, Ban, Clock, CheckCircle,
  XCircle, MoreVertical, X, Gift, Activity, Bug, Filter, Building2, Search,
  Copy, Trophy, Package, FileText, Camera, Image as ImageIcon,
} from 'lucide-react';
import {
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, addDoc, onSnapshot, query, where, getDocs, limit,
} from 'firebase/firestore';
import app, { db } from '../../lib/firebase';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { normalizePhotoUrl } from '../../lib/photoUrl';
import { logError } from '../../lib/errorLogger';
import { WASTE_CATEGORIES } from '../../constants';
import { feedback } from '../ui/FeedbackProvider';
import { EcoLoader } from '../ui/EcoLoader';
import { UmkmThumbnail } from '../umkm/UmkmThumbnail';
import { resolveUmkmCategory } from '../../lib/umkmCategories';
import type { QuizQuestion } from '../../types';
import type { UserData, DepositHistoryItem } from '../../App';

const RewardManagement = lazy(() => import('../RewardManagement'));
const LeaderboardRewardSettings = lazy(() => import('./LeaderboardRewardSettings'));

const LazyFallback = () => (
  <EcoLoader label="Memuat modul..." sublabel="Menyiapkan panel admin NeuroCycle" />
);
export const AdminDashboard = ({ onLogout }: { onLogout: () => void }) => {
  const [activeTab, setActiveTab] = useState<
    | 'users'
    | 'deposits'
    | 'claims'
    | 'activity'
    | 'partner_activity'
    | 'missions'
    | 'articles'
    | 'mission_activity'
    | 'partners'
    | 'flagged_txs'
    | 'rewards'
    | 'error_logs'
    | 'institutions'
    | 'bank_partners'
    | 'umkm_partners'
    | 'umkm_accounts'
    | 'leaderboard_rewards'
  >('users');
  const [instSearch, setInstSearch] = useState('');
  const [umkmSearch, setUmkmSearch] = useState('');
  const [umkmAccountSearch, setUmkmAccountSearch] = useState('');
  const [users, setUsers] = useState<UserData[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [institutions, setInstitutions] = useState<any[]>([]);
  const [umkmPartners, setUmkmPartners] = useState<any[]>([]);
  const [umkmCredentials, setUmkmCredentials] = useState<Record<string, any>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missions, setMissions] = useState<any[]>([]);
  const [missionForm, setMissionForm] = useState<{
    title: string; description: string; type: string;
    target: number; rewardPoints: number; launchAt: string; expiresAt: string;
    minReadMinutes: number;
  }>({
    title: '', description: '', type: 'scan',
    target: 1, rewardPoints: 100,
    launchAt: new Date().toISOString().slice(0, 16),
    expiresAt: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    minReadMinutes: 2,
  });
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([
    {
      id: 'q_' + Math.random().toString(36).substr(2, 9),
      question: '',
      options: { a: '', b: '', c: '', d: '' },
      correctAnswer: 'a',
      points: 10
    } as any
  ]);
  const [quizTimeLimit, setQuizTimeLimit] = useState<number>(300);
  const [savingMission, setSavingMission] = useState(false);
  const [allMissionProgress, setAllMissionProgress] = useState<any[]>([]);
  const [selectedProof, setSelectedProof] = useState<{ image: string; user: string; mission: string } | null>(null);
  const [selectedPhotoPreview, setSelectedPhotoPreview] = useState<{ image: string; user: string; title: string; date?: string } | null>(null);
  const [firestoreArticles, setFirestoreArticles] = useState<any[]>([]);
  const [articleForm, setArticleForm] = useState({
    title: '',
    excerpt: '',
    content: '',
    contentType: 'pdf' as 'pdf' | 'text',
    trackId: 'track-komunitas-pdf',
    trackLevel: 'Pemula' as 'Pemula' | 'Menengah' | 'Lanjutan',
    moduleOrder: 4,
    tips: '',
    youtubeUrl: '',
    author: '',
    readTime: '3 mnt',
    icon: 'Recycle',
    color: 'emerald',
    isPublished: true,
    pdfUrl: '',
  });
  const [articleThumbFile, setArticleThumbFile] = useState<File | null>(null);
  const [savingArticle, setSavingArticle] = useState(false);
  const [errorLogs, setErrorLogs] = useState<any[]>([]);
  const [errorLogFilter, setErrorLogFilter] = useState<'all' | 'CRITICAL' | 'ERROR' | 'WARNING' | 'INFO'>('all');
  const [errorLogStatus, setErrorLogStatus] = useState<'all' | 'unresolved' | 'acknowledged' | 'fixed'>('all');
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [resetPasswordTarget, setResetPasswordTarget] = useState<{ uid: string; name: string; email: string; role: string } | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmNewPasswordInput, setConfirmNewPasswordInput] = useState('');
  const [activityFilter, setActivityFilter] = useState<'all' | 'scan' | 'deposit' | 'claim' | 'mission' | 'leaderboard_reward'>('all');
  const [activitySearchQuery, setActivitySearchQuery] = useState('');

  // Password & Affiliation states for Institutions & Partners
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedInstPartners, setSelectedInstPartners] = useState<any | null>(null);
  const [showSetInstPasswordModal, setShowSetInstPasswordModal] = useState(false);
  const [targetInstForPassword, setTargetInstForPassword] = useState<any | null>(null);
  const [instPasswordInput, setInstPasswordInput] = useState('');
  const [showSetPartnerPasswordModal, setShowSetPartnerPasswordModal] = useState(false);
  const [targetPartnerForPassword, setTargetPartnerForPassword] = useState<any | null>(null);
  const [partnerPasswordInput, setPartnerPasswordInput] = useState('');
  const [partnerSearchQuery, setPartnerSearchQuery] = useState('');
  const [partnerStatusFilter, setPartnerStatusFilter] = useState<'all' | 'pending' | 'approved' | 'suspended'>('all');
  const [partnerInstFilter, setPartnerInstFilter] = useState<string>('all');

  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | undefined;
    import('../../services/missionService').then(({ getMissions }) => {
      if (cancelled) return;
      unsub = getMissions((m: any[]) => setMissions(m));
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | undefined;
    import('../../services/missionService').then(({ getAllMissionProgress }) => {
      if (cancelled) return;
      unsub = getAllMissionProgress((p: any[]) => setAllMissionProgress(p));
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unsub: (() => void) | undefined;
    import('../../services/missionService').then(({ getAllArticles }) => {
      if (cancelled) return;
      unsub = getAllArticles((a: any[]) => setFirestoreArticles(a));
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const usersRef = collection(db, 'users');
    const unsubscribe = onSnapshot(usersRef, (snapshot) => {
      const usersList = snapshot.docs.map(doc => {
        const data = doc.data() as any;
        return {
          ...data,
          uid: doc.id,
          id: doc.id,
          email: data.email || '',
          displayName: data.displayName || '',
          role: data.role || 'user',
          institutionId: data.institutionId || '',
          institutionName: data.institutionName || '',
          password: data.password || '',
          points: data.points || 0,
          scans: data.scans || 0,
          level: data.level || 'Pemula',
          streak: data.streak || 0,
          lastLogin: data.lastLogin || '',
          mascotName: data.mascotName || 'NeuroFlame',
          isBanned: data.isBanned || false,
          history: data.history || [],
          scanHistory: data.scanHistory || [],
          claimHistory: data.claimHistory || [],
          depositHistory: data.depositHistory || [],
          notifications: data.notifications || []
        } as any;
      });
      setUsers(usersList);
      setLoading(false);
    }, (err: any) => {
      console.error("Admin real-time sync error:", err);
      setError(err?.code === 'permission-denied'
        ? 'Akses ditolak Firestore. Buka Firebase Console → Firestore → Rules, lalu ubah rules menjadi allow read, write: if true; untuk development.'
        : `Gagal memuat data: ${err?.message}`);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'partners'), (snap) => {
      setPartners(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'transactions'), (snap) => {
      const validTxs = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((tx: any) => tx.photoUrl && typeof tx.photoUrl === 'string' && tx.photoUrl.trim() !== '');
      setTransactions(validTxs);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'adminReviews'), (snap) => {
      setReviews(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'institutions'), (snap) => {
      setInstitutions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'umkm_partners'), (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setUmkmPartners(list);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'umkm_credentials'),
      (snap) => {
        const map: Record<string, any> = {};
        snap.docs.forEach((d) => {
          map[d.id] = { id: d.id, ...d.data() };
        });
        setUmkmCredentials(map);
      },
      (err) => {
        console.warn('Gagal memuat kredensial UMKM:', err);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, 'errorLogs'), limit(50)), (snap) => {
      const logs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      logs.sort((a: any, b: any) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
      setErrorLogs(logs);
    });
    return () => unsub();
  }, []);

  const handleUpdateErrorLogStatus = async (logId: string, status: string) => {
    try {
      const logRef = doc(db, 'errorLogs', logId);
      await updateDoc(logRef, { status, resolved: status === 'fixed' });
      setErrorLogs(prev => prev.map(l => l.id === logId ? { ...l, status, resolved: status === 'fixed' } : l));
    } catch (e: any) {
      console.error('Failed to update error log status:', e);
      feedback.toast.error('Gagal memperbarui status error log.');
    }
  };

  const filteredErrorLogs = useMemo(() => {
    return errorLogs.filter((log: any) => {
      const severityMatch = errorLogFilter === 'all' || log.severity === errorLogFilter;
      const statusMatch = errorLogStatus === 'all' || log.status === errorLogStatus;
      return severityMatch && statusMatch;
    });
  }, [errorLogs, errorLogFilter, errorLogStatus]);

  const errorLogStats = useMemo(() => {
    const stats = { CRITICAL: 0, ERROR: 0, WARNING: 0, INFO: 0, total: errorLogs.length, unresolved: 0 };
    errorLogs.forEach((log: any) => {
      if (stats[log.severity as keyof typeof stats] !== undefined) stats[log.severity as keyof typeof stats]++;
      if (!log.resolved && log.status !== 'fixed') stats.unresolved++;
    });
    return stats;
  }, [errorLogs]);

  const handleAction = async (userUid: string, type: 'ban' | 'unban' | 'approve_deposit' | 'reject_deposit' | 'approve_claim' | 'reject_claim', itemId?: string) => {
    try {
      const userRef = doc(db, 'users', userUid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) return;

      const targetUser = userSnap.data() as UserData;

      let updatedData: Partial<UserData> = {};
      const newNotifications = [...(targetUser.notifications || [])];
      const timestamp = new Date().toLocaleString('id-ID');

      if (type === 'ban') updatedData.isBanned = true;
      if (type === 'unban') updatedData.isBanned = false;

      if (type === 'approve_deposit' || type === 'reject_deposit') {
        const newHistory = targetUser.depositHistory.map(item => {
          if (item.id === itemId) {
            const status: 'Approved' | 'Rejected' = type === 'approve_deposit' ? 'Approved' : 'Rejected';
            if (status === 'Approved') {
              updatedData.points = (targetUser.points || 0) + item.totalPoints;
              newNotifications.unshift({
                id: Math.random().toString(36).substr(2, 9),
                title: 'Setoran Disetujui! 🎉',
                message: `Setoran sampah Anda telah diverifikasi. Selamat, Anda mendapatkan ${item.totalPoints} NeuroPoints!`,
                date: timestamp,
                type: 'success',
                isRead: false,
                depositId: item.id
              });
            } else {
              newNotifications.unshift({
                id: Math.random().toString(36).substr(2, 9),
                title: 'Setoran Ditolak ⚠️',
                message: `Maaf, setoran sampah Anda tidak dapat diverifikasi oleh Admin. Silakan periksa kembali bukti yang dikirimkan.`,
                date: timestamp,
                type: 'warning',
                isRead: false
              });
            }
            return { ...item, status };
          }
          return item;
        });
        updatedData.depositHistory = newHistory;
      }

      if (type === 'approve_claim' || type === 'reject_claim') {
        const newHistory = targetUser.claimHistory.map(item => {
          if (item.id === itemId) {
            const status: 'Success' | 'Rejected' = type === 'approve_claim' ? 'Success' : 'Rejected';
            if (status === 'Success') {
              newNotifications.unshift({
                id: Math.random().toString(36).substr(2, 9),
                title: 'Klaim Hadiah Berhasil! 🎁',
                message: `Klaim untuk "${item.title}" telah disetujui. Silakan cek DM Instagram untuk instruksi pengambilan.`,
                date: timestamp,
                type: 'success',
                isRead: false
              });
            } else {
              newNotifications.unshift({
                id: Math.random().toString(36).substr(2, 9),
                title: 'Klaim Hadiah Ditolak',
                message: `Klaim untuk "${item.title}" ditolak oleh Admin. Poin Anda telah dikembalikan (simulasi).`,
                date: timestamp,
                type: 'warning',
                isRead: false
              });
              // Return points logic could be added here if needed
            }
            return { ...item, status };
          }
          return item;
        });
        updatedData.claimHistory = newHistory;
      }

      updatedData.notifications = newNotifications;

      const seen = new Set<string>();
      const deduped = newNotifications.filter(n => {
        const key = `${n.title}|${n.message}|${n.type}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      updatedData.notifications = deduped;

      await updateDoc(userRef, updatedData);

      // Update local state (Admin side)
      setUsers(prev => prev.map(u => u.uid === userUid ? { ...u, ...updatedData } : u));
    } catch (error: any) {
      await logError({
        severity: 'ERROR',
        type: 'admin_action_failed',
        message: error?.message || 'Gagal melakukan aksi admin',
        context: 'admin_dashboard',
        functionName: 'handleAction',
        stack: error instanceof Error ? error.stack : undefined,
        metadata: { userUid, actionType: type, itemId }
      });
      feedback.toast.error('Gagal melakukan aksi.');
    }
  };

  const handleOpenResetPassword = (u: any) => {
    setResetPasswordTarget({ uid: u.uid, name: u.displayName || u.email || 'User', email: u.email || '', role: u.role || '' });
    setNewPasswordInput('');
    setConfirmNewPasswordInput('');
    setShowResetPasswordModal(true);
  };

  const handleResetPassword = async () => {
    if (!resetPasswordTarget) return;
    if (!newPasswordInput || newPasswordInput.length < 6) {
      feedback.toast.warning('Password minimal 6 karakter!');
      return;
    }
    if (newPasswordInput !== confirmNewPasswordInput) {
      feedback.toast.warning('Password dan konfirmasi tidak cocok!');
      return;
    }
    try {
      const userRef = doc(db, 'users', resetPasswordTarget.uid);
      await updateDoc(userRef, { password: newPasswordInput });
      feedback.toast.success(`Password untuk ${resetPasswordTarget.name} berhasil direset!`);
      setShowResetPasswordModal(false);
      setResetPasswordTarget(null);
      setNewPasswordInput('');
      setConfirmNewPasswordInput('');
    } catch (e) {
      console.error('Gagal reset password:', e);
      feedback.toast.error('Gagal mereset password.');
    }
  };

  const handleApprovePartner = async (partnerId: string, ownerUid: string, name: string) => {
    try {
      const partnerRef = doc(db, 'partners', partnerId);
      await updateDoc(partnerRef, { status: 'approved' });

      if (ownerUid) {
        const userRef = doc(db, 'users', ownerUid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const uData = userSnap.data() as UserData;
          const notifs = [...(uData.notifications || [])];
          notifs.unshift({
            id: Math.random().toString(36).substr(2, 9),
            title: 'Pendaftaran Partner Disetujui! 🏢',
            message: `Selamat, pendaftaran Bank Sampah / TPA Anda (${name}) telah disetujui oleh Admin. Role Anda telah dirubah menjadi Partner. Silahkan masuk ke Dashboard Partner.`,
            date: new Date().toLocaleString('id-ID'),
            type: 'success',
            isRead: false
          });
          await updateDoc(userRef, { role: 'partner', notifications: notifs });
        }
      }
      feedback.toast.success('Partner berhasil disetujui!');
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'approve_partner_failed',
        message: e?.message || 'Gagal menyetujui pendaftaran partner',
        context: 'partner_management',
        functionName: 'handleApprovePartner',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { partnerId, ownerUid, name }
      });
      feedback.toast.error('Gagal menyetujui partner: ' + e.message);
    }
  };

  const handleRejectPartner = async (partnerId: string, ownerUid: string, name: string) => {
    const reasonInput = await feedback.prompt({
      title: `Tolak Partner "${name}"`,
      message: 'Masukkan alasan penolakan pendaftaran partner.',
      placeholder: 'Dokumen tidak lengkap/tidak sesuai kriteria.',
      defaultValue: 'Dokumen tidak lengkap/tidak sesuai kriteria.',
      confirmLabel: 'Tolak Partner',
    });
    if (reasonInput === null) return;
    const reason = reasonInput || 'Dokumen tidak lengkap/tidak sesuai kriteria.';
    try {
      const partnerRef = doc(db, 'partners', partnerId);
      await updateDoc(partnerRef, { status: 'rejected', rejectionReason: reason });

      if (ownerUid) {
        const userRef = doc(db, 'users', ownerUid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const uData = userSnap.data() as UserData;
          const notifs = [...(uData.notifications || [])];
          notifs.unshift({
            id: Math.random().toString(36).substr(2, 9),
            title: 'Pendaftaran Partner Ditolak ⚠️',
            message: `Maaf, pendaftaran Bank Sampah / TPA Anda (${name}) ditolak dengan alasan: ${reason}. Silahkan daftar kembali dengan berkas yang benar.`,
            date: new Date().toLocaleString('id-ID'),
            type: 'warning',
            isRead: false
          });
          await updateDoc(userRef, { notifications: notifs });
        }
      }
      feedback.toast.info('Partner berhasil ditolak.');
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'reject_partner_failed',
        message: e?.message || 'Gagal menolak pendaftaran partner',
        context: 'partner_management',
        functionName: 'handleRejectPartner',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { partnerId, ownerUid, name, reason }
      });
      feedback.toast.error('Gagal menolak partner: ' + e.message);
    }
  };

  const handleToggleSuspendPartner = async (partnerId: string, currentStatus: string, name: string) => {
    const isSuspending = currentStatus === 'approved';
    const newStatus = isSuspending ? 'suspended' : 'approved';
    const actionText = isSuspending ? 'men-suspend' : 'mengaktifkan kembali';

    const ok = await feedback.confirm({
      title: isSuspending ? 'Suspend Partner' : 'Aktifkan Partner',
      message: `Apakah Anda yakin ingin ${actionText} partner "${name}"?`,
      confirmLabel: isSuspending ? 'Suspend' : 'Aktifkan',
      tone: isSuspending ? 'danger' : 'emerald',
    });
    if (!ok) return;

    try {
      const partnerRef = doc(db, 'partners', partnerId);
      await updateDoc(partnerRef, { status: newStatus });
      feedback.toast.success(`Partner berhasil ${isSuspending ? 'di-suspend' : 'diaktifkan kembali'}.`);
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'toggle_partner_status_failed',
        message: e?.message || `Gagal ${actionText} partner`,
        context: 'partner_management',
        functionName: 'handleToggleSuspendPartner',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { partnerId, currentStatus, name }
      });
      feedback.toast.error(`Gagal ${actionText} partner: ` + e.message);
    }
  };

  const [showAssignInstModal, setShowAssignInstModal] = useState(false);
  const [assigningPartnerId, setAssigningPartnerId] = useState('');
  const [selectedInstId, setSelectedInstId] = useState('');

  const handleAssignPartnerInstitution = async (partnerId: string) => {
    setAssigningPartnerId(partnerId);
    setSelectedInstId('');
    setShowAssignInstModal(true);
  };

  const confirmAssignInstitution = async () => {
    if (!assigningPartnerId || !selectedInstId) {
      feedback.toast.warning('Pilih institusi terlebih dahulu!');
      return;
    }
    try {
      const partnerRef = doc(db, 'partners', assigningPartnerId);
      await updateDoc(partnerRef, { institutionId: selectedInstId });
      feedback.toast.success('Institusi partner berhasil diubah!');
      setShowAssignInstModal(false);
      setAssigningPartnerId('');
      setSelectedInstId('');
    } catch (e: any) {
      console.error('Gagal assign institution:', e);
      feedback.toast.error('Gagal mengubah institusi partner.');
    }
  };

  const toggleShowPassword = (id: string) => {
    setShowPasswordMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (val: string, key: string, label = 'Data') => {
    if (!val || val === '-') return;
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleOpenSetInstPassword = (inst: any, currentPass = '') => {
    setTargetInstForPassword(inst);
    setInstPasswordInput(currentPass || inst.password || '');
    setShowSetInstPasswordModal(true);
  };

  const handleSaveInstPassword = async () => {
    if (!targetInstForPassword || !instPasswordInput.trim()) {
      feedback.toast.warning('Password tidak boleh kosong!');
      return;
    }
    const newPass = instPasswordInput.trim();
    if (newPass.length < 6) {
      feedback.toast.warning('Password minimal 6 karakter!');
      return;
    }
    try {
      await updateDoc(doc(db, 'institutions', targetInstForPassword.id), {
        password: newPass
      });
      const adminUser = users.find(
        (u: any) => (u.role === 'institution_admin' || u.institutionId === targetInstForPassword.id) &&
          (u.institutionId === targetInstForPassword.id || u.email?.toLowerCase() === targetInstForPassword.email?.toLowerCase() || u.institutionName === targetInstForPassword.name)
      );
      if (adminUser) {
        await updateDoc(doc(db, 'users', adminUser.uid || (adminUser as any).id), {
          password: newPass
        });
      } else if (targetInstForPassword.email) {
        const q = query(collection(db, 'users'), where('email', '==', targetInstForPassword.email));
        const qSnap = await getDocs(q);
        if (!qSnap.empty) {
          await updateDoc(qSnap.docs[0].ref, {
            password: newPass,
            role: 'institution_admin',
            institutionId: targetInstForPassword.id
          });
        }
      }
      feedback.toast.success(`Password untuk institusi "${targetInstForPassword.name}" berhasil diperbarui!`);
      setShowSetInstPasswordModal(false);
      setTargetInstForPassword(null);
    } catch (err: any) {
      console.error('Gagal update password institusi:', err);
      feedback.toast.error('Gagal update password: ' + err.message);
    }
  };

  const handleOpenSetPartnerPassword = (partner: any) => {
    setTargetPartnerForPassword(partner);
    setPartnerPasswordInput(partner.password || '');
    setShowSetPartnerPasswordModal(true);
  };

  const handleSavePartnerPassword = async () => {
    if (!targetPartnerForPassword || !partnerPasswordInput.trim()) {
      feedback.toast.warning('Password tidak boleh kosong!');
      return;
    }
    const newPass = partnerPasswordInput.trim();
    if (newPass.length < 6) {
      feedback.toast.warning('Password minimal 6 karakter!');
      return;
    }
    try {
      await updateDoc(doc(db, 'partners', targetPartnerForPassword.id), {
        password: newPass
      });
      feedback.toast.success(`Password untuk partner "${targetPartnerForPassword.name}" berhasil diperbarui!`);
      setShowSetPartnerPasswordModal(false);
      setTargetPartnerForPassword(null);
    } catch (err: any) {
      console.error('Gagal update password partner:', err);
      feedback.toast.error('Gagal update password: ' + err.message);
    }
  };

  const handleDeletePartner = async (partnerId: string, name: string) => {
    const ok = await feedback.confirm({
      title: 'Hapus Partner',
      message: `Hapus partner "${name}" secara permanen? Data transaksi yang terkait tidak akan hilang.`,
      confirmLabel: 'Hapus Permanen',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, 'partners', partnerId));
      feedback.toast.success(`Partner "${name}" berhasil dihapus.`);
    } catch (err: any) {
      feedback.toast.error('Gagal menghapus partner: ' + err.message);
    }
  };

  const handleDeleteUmkm = async (umkm: any) => {
    const name = umkm?.businessName || 'UMKM';
    const ok = await feedback.confirm({
      title: 'Hapus UMKM',
      message: `Hapus UMKM "${name}" secara permanen? Profil, voucher, e-voucher terbit, dan kredensial login akan dihapus dari database.`,
      confirmLabel: 'Hapus Permanen',
      tone: 'danger',
    });
    if (!ok) return;

    const safeDelete = async (ref: any) => {
      try {
        await deleteDoc(ref);
        return true;
      } catch (err) {
        console.warn('Gagal menghapus dokumen:', ref?.path, err);
        return false;
      }
    };

    try {
      const nameKey = String(name).trim().toLowerCase();

      // Hapus akun Firebase Auth melalui backend agar username dapat dipakai lagi.
      const functions = getFunctions(app);
      const deleteUmkmAccount = httpsCallable(functions, 'deleteUmkmAccount');
      await deleteUmkmAccount({
        umkmId: umkm.id,
        ownerUid: umkm.ownerUid || umkmCredentials[umkm.id]?.ownerUid || '',
      });

      // 1. Reward / voucher katalog milik UMKM (cocokkan id atau nama untuk data lama)
      const rewardsSnap = await getDocs(collection(db, 'rewards'));
      const rewardRefs: any[] = [];
      rewardsSnap.forEach((d) => {
        const rd: any = d.data();
        const sameId = String(rd.umkmId || '') === String(umkm.id);
        const sameName = nameKey !== '' && String(rd.umkmName || '').trim().toLowerCase() === nameKey;
        const titleMatch = nameKey !== '' && String(rd.title || '').toLowerCase().includes(nameKey);
        const isUmkmReward =
          rd.rewardType === 'umkm' ||
          rd.voucherType === 'umkm' ||
          rd.category === 'Voucher UMKM';
        if (sameId || (isUmkmReward && (sameName || titleMatch))) {
          rewardRefs.push(d.ref);
        }
      });

      // 2. E-voucher yang sudah diterbitkan untuk UMKM ini
      const vouchersSnap = await getDocs(
        query(collection(db, 'issued_vouchers'), where('umkmId', '==', umkm.id))
      );
      const voucherRefs = vouchersSnap.docs.map((d) => d.ref);

      // 3. Kredensial login (koleksi khusus admin; aman jika belum ada)
      const credentialRef = doc(db, 'umkm_credentials', umkm.id);

      const results = await Promise.all([
        ...rewardRefs.map(safeDelete),
        ...voucherRefs.map(safeDelete),
        safeDelete(credentialRef),
      ]);
      const deletedRelated = results.filter(Boolean).length;

      // 4. Dokumen profil UMKM — langkah terakhir agar jika gagal, data utama tetap ada.
      await deleteDoc(doc(db, 'umkm_partners', umkm.id));

      feedback.toast.success(
        `UMKM "${name}" dihapus permanen (${deletedRelated} data terkait ikut terhapus).`
      );
    } catch (err: any) {
      console.error('Gagal menghapus data UMKM:', err);
      feedback.toast.error('Gagal menghapus data UMKM: ' + (err?.message || 'terjadi kesalahan'));
    }
  };

  const handleApproveUmkm = async (umkm: any) => {
    try {
      const umkmCat = resolveUmkmCategory(umkm.umkmCategory || umkm.category);
      await updateDoc(doc(db, 'umkm_partners', umkm.id), {
        status: 'approved',
        approvedAt: new Date().toISOString(),
        rejectReason: '',
      });

      // Cek apakah voucher katalog sudah pernah diterbitkan untuk UMKM ini.
      const rewardsSnap = await getDocs(collection(db, 'rewards'));
      let existingRewardId: string | null = null;
      rewardsSnap.forEach((d) => {
        const rd: any = d.data();
        if (String(rd.umkmId || '') === String(umkm.id)) existingRewardId = d.id;
      });

      if (existingRewardId) {
        // Aktifkan kembali voucher yang sebelumnya dinonaktifkan.
        await updateDoc(doc(db, 'rewards', existingRewardId), { isActive: true });
      } else {
        await addDoc(collection(db, 'rewards'), {
          title: `${umkm.voucherTitle} (${umkm.businessName})`,
          points: Number(umkm.voucherPoints) || 500,
          category: 'Voucher UMKM',
          rewardType: 'umkm',
          voucherType: 'umkm',
          umkmId: umkm.id,
          umkmName: umkm.businessName,
          umkmPhone: umkm.phone || '',
          umkmInstagram: umkm.instagram || '',
          umkmAddress: umkm.address || '',
          umkmCategory: umkmCat.id,
          umkmCategoryLabel: umkmCat.label,
          voucherExpiryDays: Number(umkm.voucherExpiryDays) || 7,
          notes: umkm.notes || '',
          imageUrl: umkm.thumbnailUrl || '',
          description: `Voucher resmi mitra UMKM ${umkm.businessName} (${umkm.address})`,
          isActive: true,
          createdAt: new Date().toISOString(),
        });
      }
      feedback.toast.success(`UMKM "${umkm.businessName}" disetujui & voucher diterbitkan!`);
    } catch (err) {
      console.error('Gagal menyetujui UMKM:', err);
      feedback.toast.error('Gagal menyetujui UMKM.');
    }
  };

  const handleRejectUmkm = async (umkm: any) => {
    const reason = await feedback.prompt({
      title: `Tolak UMKM "${umkm.businessName}"`,
      message: 'Masukkan alasan penolakan.',
      placeholder: 'Data usaha belum lengkap',
      defaultValue: 'Data usaha belum lengkap',
      confirmLabel: 'Tolak',
    });
    if (reason === null) return;
    try {
      await updateDoc(doc(db, 'umkm_partners', umkm.id), {
        status: 'rejected',
        rejectReason: reason || 'Tidak memenuhi kriteria',
      });

      // Nonaktifkan voucher katalog agar tidak muncul di Penukaran Poin.
      const rewardsSnap = await getDocs(collection(db, 'rewards'));
      const updates: Promise<any>[] = [];
      rewardsSnap.forEach((d) => {
        const rd: any = d.data();
        if (String(rd.umkmId || '') === String(umkm.id)) {
          updates.push(updateDoc(doc(db, 'rewards', d.id), { isActive: false }));
        }
      });
      await Promise.all(updates);

      feedback.toast.info(`UMKM "${umkm.businessName}" ditolak.`);
    } catch (err) {
      console.error('Gagal menolak UMKM:', err);
      feedback.toast.error('Gagal menolak UMKM.');
    }
  };

  const handleApproveFlagged = async (txId: string, userToken: string, category: string, weight: number, partnerUid: string) => {
    try {
      // 1. Update status transaksi
      const txRef = doc(db, 'transactions', txId);
      await updateDoc(txRef, { status: 'approved' });

      // 2. Resolve adminReview
      const reviewRef = doc(db, 'adminReviews', txId);
      await setDoc(reviewRef, { status: 'approved', resolvedAt: new Date().toISOString() }, { merge: true });

      // 3. Cari user berdasarkan qrToken
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('qrToken', '==', userToken));
      const querySnap = await getDocs(q);

      if (!querySnap.empty) {
        const userDoc = querySnap.docs[0];
        const userUid = userDoc.id;
        const uData = userDoc.data() as UserData;

        // Cari poin per kg dari kategori
        const categoryData = WASTE_CATEGORIES.find(c => c.id === category);
        const pointsPerKg = categoryData ? categoryData.pointsPerKg : 1000;
        const totalPoints = weight * pointsPerKg;

        // Cari nama partner
        let partnerName = 'Bank Sampah Partner';
        const partnerQuery = query(collection(db, 'partners'), where('ownerUid', '==', partnerUid));
        const partnerSnap = await getDocs(partnerQuery);
        if (!partnerSnap.empty) {
          partnerName = partnerSnap.docs[0].data().name || 'Bank Sampah Partner';
        }

        // Buat log depositHistory baru untuk user
        const newDeposit: DepositHistoryItem = {
          id: txId,
          date: new Date().toLocaleString('id-ID'),
          items: [{ category: categoryData?.name || category, weight, points: totalPoints }],
          totalPoints,
          totalWeight: weight,
          status: 'Approved',
          image: (await getDoc(txRef)).data()?.photoUrl || '',
          location: partnerName,
          userEmail: uData.email || '',
          userUid
        };

        const updatedPoints = (uData.points || 0) + totalPoints;
        const updatedHistory = [newDeposit, ...(uData.depositHistory || []).filter(item => item.id !== txId)];
        const notifs = [...(uData.notifications || [])];
        notifs.unshift({
          id: Math.random().toString(36).substr(2, 9),
          title: 'Transaksi Flagged Disetujui! 💰',
          message: `Transaksi setoran sampah Anda sebesar ${weight}kg (${category}) telah diverifikasi oleh Admin. Anda mendapatkan ${totalPoints} NeuroPoints!`,
          date: new Date().toLocaleString('id-ID'),
          type: 'success',
          isRead: false,
          depositId: txId
        });

        await updateDoc(doc(db, 'users', userUid), {
          points: updatedPoints,
          depositHistory: updatedHistory,
          notifications: notifs
        });
      }
      feedback.toast.success('Transaksi flagged berhasil disetujui dan poin dikirim!');
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'approve_flagged_transaction_failed',
        message: e?.message || 'Gagal menyetujui transaksi flagged',
        context: 'admin_transaction_review',
        functionName: 'handleApproveFlagged',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { txId, userToken, category, weight, partnerUid }
      });
      feedback.toast.error('Gagal menyetujui transaksi: ' + e.message);
    }
  };

  const handleRejectFlagged = async (txId: string, userToken: string, category: string, weight: number, partnerUid: string) => {
    const reasonInput = await feedback.prompt({
      title: 'Tolak Transaksi Flagged',
      message: 'Masukkan alasan penolakan transaksi.',
      placeholder: 'Bukti foto tidak jelas atau data tidak sesuai.',
      defaultValue: 'Bukti foto tidak jelas atau data tidak sesuai.',
      confirmLabel: 'Tolak Transaksi',
    });
    if (reasonInput === null) return;
    const reason = reasonInput || 'Bukti foto tidak jelas atau data tidak sesuai.';
    try {
      // 1. Update status transaksi
      const txRef = doc(db, 'transactions', txId);
      await updateDoc(txRef, { status: 'rejected', rejectionReason: reason });

      // 2. Resolve adminReview
      const reviewRef = doc(db, 'adminReviews', txId);
      await setDoc(reviewRef, { status: 'rejected', reason, resolvedAt: new Date().toISOString() }, { merge: true });

      // 3. Cari user untuk dikasih notifikasi
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('qrToken', '==', userToken));
      const querySnap = await getDocs(q);

      if (!querySnap.empty) {
        const userDoc = querySnap.docs[0];
        const userUid = userDoc.id;
        const uData = userDoc.data() as UserData;

        // Cari nama partner
        let partnerName = 'Bank Sampah Partner';
        const partnerQuery = query(collection(db, 'partners'), where('ownerUid', '==', partnerUid));
        const partnerSnap = await getDocs(partnerQuery);
        if (!partnerSnap.empty) {
          partnerName = partnerSnap.docs[0].data().name || 'Bank Sampah Partner';
        }

        const newDeposit: DepositHistoryItem = {
          id: txId,
          date: new Date().toLocaleString('id-ID'),
          items: [{ category: category, weight, points: 0 }],
          totalPoints: 0,
          totalWeight: weight,
          status: 'Rejected',
          image: (await getDoc(txRef)).data()?.photoUrl || '',
          location: partnerName,
          userEmail: uData.email || '',
          userUid
        };

        const updatedHistory = [newDeposit, ...(uData.depositHistory || []).filter(item => item.id !== txId)];
        const notifs = [...(uData.notifications || [])];
        notifs.unshift({
          id: Math.random().toString(36).substr(2, 9),
          title: 'Setoran QR Ditolak ⚠️',
          message: `Transaksi setoran sampah Anda sebesar ${weight}kg (${category}) ditolak oleh Admin dengan alasan: ${reason}`,
          date: new Date().toLocaleString('id-ID'),
          type: 'warning',
          isRead: false
        });

        await updateDoc(doc(db, 'users', userUid), {
          depositHistory: updatedHistory,
          notifications: notifs
        });
      }
      feedback.toast.info('Transaksi flagged berhasil ditolak.');
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'reject_flagged_transaction_failed',
        message: e?.message || 'Gagal menolak transaksi flagged',
        context: 'admin_transaction_review',
        functionName: 'handleRejectFlagged',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { txId, userToken, category, weight, partnerUid, reason }
      });
      feedback.toast.error('Gagal menolak transaksi: ' + e.message);
    }
  };

  const allDeposits = users.flatMap(u => (u.depositHistory || []).map(d => ({ ...d, userEmail: u.email, userUid: u.uid, displayName: u.displayName })));

  // partnerDeposits: deposit yang jelas dari bank sampah terdaftar (ada tx.partnerUid valid, atau lokasi cocok nama partner)
  const registeredPartnerNames = partners.filter(p => p.status === 'approved').map((p: any) => p.name).filter(Boolean);
  const partnerDeposits = allDeposits.filter(d => {
    const tx = transactions.find(t => t.id === d.id);
    if (tx) {
      // tx dari bank sampah terdaftar memiliki partnerUid yang valid
      return !!(tx.partnerUid || tx.partnerId);
    }
    // Jika tidak ada tx, cek apakah lokasi cocok dengan nama partner terdaftar
    return registeredPartnerNames.some(name => name && d.location && d.location.includes(name));
  });

  // manualDeposits: hanya setoran manual yang memiliki bukti foto sah dan berstatus valid
  const manualDeposits = allDeposits.filter(d => {
    const isFromPartner = partnerDeposits.some(pd => pd.id === d.id);
    if (isFromPartner) return false;
    // Wajib ada foto bukti (bukan draf lama / tanpa foto)
    const hasPhoto = !!(d.image || d.photoUrl);
    return hasPhoto;
  });
  const partnerActivityRows = transactions
    .filter((tx: any) => tx.partnerUid || tx.partnerId)
    .map((tx: any) => {
      const partner = partners.find((p: any) => p.ownerUid === tx.partnerUid || p.id === tx.partnerId);
      const txUser = users.find(u =>
        (tx.userUid && u.uid === tx.userUid) ||
        (tx.userEmail && u.email && u.email.toLowerCase() === tx.userEmail.toLowerCase()) ||
        (tx.userToken && u.qrToken && u.qrToken === tx.userToken)
      );
      const historyItem = txUser?.depositHistory?.find((d: any) => d.id === tx.id);
      const categoryData = WASTE_CATEGORIES.find(c => c.id === tx.category);
      const items = tx.items || historyItem?.items || [{
        category: categoryData?.name || tx.category || 'Campuran',
        weight: tx.weight || 0,
        points: (tx.weight || 0) * (categoryData?.pointsPerKg || 1000)
      }];
      const totalWeight = tx.totalWeight || historyItem?.totalWeight || tx.weight || items.reduce((sum: number, item: any) => sum + (Number(item.weight) || 0), 0);
      const totalPoints = historyItem?.totalPoints ?? items.reduce((sum: number, item: any) => sum + (Number(item.points) || 0), 0);
      const resolvedEmail = tx.userEmail || txUser?.email || historyItem?.userEmail || tx.userToken || '-';
      const resolvedName = tx.userName || txUser?.displayName || (resolvedEmail !== '-' ? resolvedEmail.split('@')[0] : 'User');
      return {
        id: tx.id,
        partnerName: partner?.name || tx.partnerName || historyItem?.location || tx.partnerNameManual || 'Bank Sampah Partner',
        partnerEmail: partner?.email || '',
        userName: resolvedName,
        userEmail: resolvedEmail,
        items,
        totalWeight,
        totalPoints,
        status: tx.status || historyItem?.status || 'pending',
        date: tx.createdAt || historyItem?.date || '',
        image: (tx.photoUrl && tx.photoUrl !== 'leaderboard_reward_badge') ? tx.photoUrl : (tx.image || tx.proofImage || tx.proofPhoto || tx.photo ||
          historyItem?.photoUrl || historyItem?.image || historyItem?.proofImage || ''),
        reason: tx.rejectionReason || tx.anomalyReason || ''
      };
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const parseActivityTimestamp = (dateVal: any): number => {
    if (!dateVal) return 0;
    if (typeof dateVal === 'number') return dateVal;
    if (dateVal?.seconds) return dateVal.seconds * 1000;
    if (dateVal?.toMillis && typeof dateVal.toMillis === 'function') return dateVal.toMillis();
    if (typeof dateVal !== 'string') return 0;

    const trimmed = dateVal.trim();
    const direct = Date.parse(trimmed);
    if (!isNaN(direct) && trimmed.includes('-') && direct > 0) return direct;

    const idMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(?:[,\s]+(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?)?/);
    if (idMatch) {
      const day = parseInt(idMatch[1], 10);
      const month = parseInt(idMatch[2], 10) - 1;
      const year = parseInt(idMatch[3], 10);
      const hour = idMatch[4] ? parseInt(idMatch[4], 10) : 0;
      const minute = idMatch[5] ? parseInt(idMatch[5], 10) : 0;
      const second = idMatch[6] ? parseInt(idMatch[6], 10) : 0;
      return new Date(year, month, day, hour, minute, second).getTime();
    }

    const monthNames: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, may: 4, jun: 5, jul: 6,
      agu: 7, aug: 7, sep: 8, okt: 9, oct: 9, nov: 10, des: 11, dec: 11
    };
    const textMatch = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:[,\s]+(\d{1,2})[:.](\d{1,2})(?:[:.](\d{1,2}))?)?/);
    if (textMatch) {
      const day = parseInt(textMatch[1], 10);
      const mKey = textMatch[2].toLowerCase().substring(0, 3);
      const month = monthNames[mKey] ?? 0;
      const year = parseInt(textMatch[3], 10);
      const hour = textMatch[4] ? parseInt(textMatch[4], 10) : 0;
      const minute = textMatch[5] ? parseInt(textMatch[5], 10) : 0;
      const second = textMatch[6] ? parseInt(textMatch[6], 10) : 0;
      return new Date(year, month, day, hour, minute, second).getTime();
    }

    return !isNaN(direct) ? direct : 0;
  };

  const formatActivityDate = (dateVal: any): { date: string; time: string } => {
    const ts = parseActivityTimestamp(dateVal);
    if (ts > 0) {
      const d = new Date(ts);
      const day = d.getDate().toString().padStart(2, '0');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const month = monthNames[d.getMonth()];
      const year = d.getFullYear();
      const hours = d.getHours().toString().padStart(2, '0');
      const mins = d.getMinutes().toString().padStart(2, '0');
      return {
        date: `${day} ${month} ${year}`,
        time: `${hours}:${mins} WIB`
      };
    }
    const str = String(dateVal || '-');
    return { date: str, time: '' };
  };

  const allClaims = users.flatMap(u => (u.claimHistory || []).map((c: any) => ({
    ...c,
    userEmail: u.email,
    userUid: u.uid,
    displayName: u.displayName,
    image: c.image || c.photoUrl || ''
  })));

  const allScans = users.flatMap(u => (u.scanHistory || []).map((s: any) => ({
    ...s,
    type: 'Scan AI' as const,
    userEmail: u.email,
    userUid: u.uid,
    displayName: u.displayName,
    image: s.image || s.photoUrl || s.photo || s.thumbnailBase64 || ''
  })));

  const allMissions = allMissionProgress
    .filter(p => p.completed || p.current > 0 || p.proofStatus === 'pending_review' || p.proofStatus === 'approved')
    .map(p => {
      const u = users.find(u => u.uid === p.userId);
      const m = missions.find(m => m.id === p.missionId);
      const isQuiz = m?.type === 'quiz';
      const dateVal = p.completedAt || p.updatedAt || p.createdAt || '';
      return {
        id: `mission_${p.userId}_${p.missionId}`,
        type: (isQuiz ? 'Quiz Komunitas' : 'Misi Lingkungan') as any,
        title: m?.title || 'Misi Lingkungan',
        category: isQuiz ? 'Quiz' : 'Misi',
        status: (p.completed || p.proofStatus === 'approved' ? 'Success' : p.proofStatus === 'pending_review' ? 'Pending' : 'Progress') as any,
        points: p.completed ? (m?.rewardPoints || 100) : 0,
        date: dateVal,
        timestamp: parseActivityTimestamp(dateVal),
        userEmail: u?.email || '-',
        displayName: u?.displayName || 'User',
        extra: m?.description || (isQuiz ? 'Quiz Edukasi Terjawab' : 'Misi Harian Selesai'),
        image: p.proofPhoto || p.proofImage || ''
      };
    });

  const allPartnerTxs = transactions
    .filter((tx: any) => tx.status === 'approved' || tx.status === 'completed' || tx.status === 'flagged')
    .map((tx: any) => {
      const partner = partners.find((p: any) => p.ownerUid === tx.partnerUid || p.id === tx.partnerId);
      // Validasi pencarian user yang ketat agar tidak salah mencocokkan undefined
      const txUser = users.find(u =>
        (tx.userUid && u.uid === tx.userUid) ||
        (tx.userEmail && u.email && u.email.toLowerCase() === tx.userEmail.toLowerCase()) ||
        (tx.userToken && u.qrToken && u.qrToken === tx.userToken)
      );

      const resolvedEmail = tx.userEmail || txUser?.email || tx.userToken || '-';
      const resolvedName = tx.userName || txUser?.displayName || (resolvedEmail !== '-' ? resolvedEmail.split('@')[0] : 'User');
      const dateVal = tx.createdAt || tx.date || '';

      const isLeaderboardReward = tx.type === 'leaderboard_reward' ||
        tx.partnerName?.toLowerCase().includes('hadiah juara') ||
        tx.categoryLabel?.toLowerCase().includes('papan peringkat') ||
        tx.categoryLabel?.toLowerCase().includes('leaderboard') ||
        tx.title?.toLowerCase().includes('hadiah juara') ||
        tx.photoUrl === 'leaderboard_reward_badge';

      if (isLeaderboardReward) {
        return {
          id: `tx_${tx.id}`,
          type: 'Hadiah Juara' as any,
          title: tx.partnerName || tx.title || 'Hadiah Juara Leaderboard',
          category: 'Papan Peringkat',
          status: 'Success' as const,
          points: tx.points || tx.totalPoints || 0,
          date: dateVal,
          timestamp: parseActivityTimestamp(dateVal),
          userEmail: resolvedEmail,
          displayName: resolvedName,
          extra: tx.categoryLabel || `Hadiah ${tx.category || 'Papan Peringkat'}`,
          image: '',
          isLeaderboardBadge: true
        };
      }

      return {
        id: `tx_${tx.id}`,
        type: 'Setoran Mitra' as any,
        title: `${tx.weight || tx.totalWeight || 0} kg (${tx.category || 'Campuran'})`,
        category: 'Setoran Fisik',
        status: tx.status === 'approved' || tx.status === 'completed' ? 'Success' : tx.status === 'flagged' ? 'Rejected' : 'Pending',
        points: tx.points || tx.totalPoints || 0,
        date: dateVal,
        timestamp: parseActivityTimestamp(dateVal),
        userEmail: resolvedEmail,
        displayName: resolvedName,
        extra: partner?.name || tx.partnerName || 'Bank Sampah',
        image: (tx.photoUrl && tx.photoUrl !== 'leaderboard_reward_badge') ? tx.photoUrl : (tx.image || tx.proofImage || ''),
        isLeaderboardBadge: false
      };
    });

  const allActivitiesRaw = [
    ...allScans.map(item => ({
      id: item.id || `scan_${Math.random()}`,
      type: 'Scan AI' as const,
      title: item.name || 'Pemindaian Sampah',
      category: item.category || 'Scan AI',
      status: 'Success' as const,
      points: 25,
      date: item.date,
      timestamp: parseActivityTimestamp(item.date),
      userEmail: item.userEmail,
      displayName: item.displayName,
      extra: item.category,
      image: item.image || item.photoUrl || item.photo || ''
    })),
    ...allDeposits.map(item => ({
      id: item.id || `dep_${Math.random()}`,
      type: 'Setoran TPA' as const,
      title: `${Number(item.totalWeight || 0).toFixed(1)} kg - ${item.status}`,
      category: 'Setoran Fisik',
      status: item.status,
      points: item.totalPoints || 0,
      date: item.date,
      timestamp: parseActivityTimestamp(item.date),
      userEmail: item.userEmail,
      displayName: item.displayName,
      extra: item.location || 'Lokasi belum diisi',
      image: item.image || item.photoUrl || ''
    })),
    ...allClaims.map(item => {
      const isLb = item.id?.startsWith('lb_claim_') || item.title?.toLowerCase().includes('hadiah juara');
      return {
        id: item.id || `claim_${Math.random()}`,
        type: (isLb ? 'Hadiah Juara' : 'Klaim Hadiah') as any,
        title: item.title || (isLb ? 'Hadiah Juara Leaderboard' : 'Klaim Hadiah'),
        category: isLb ? 'Papan Peringkat' : 'Tukar Poin',
        status: isLb ? 'Success' : item.status,
        points: item.points || 0,
        date: item.date,
        timestamp: parseActivityTimestamp(item.date),
        userEmail: item.userEmail,
        displayName: item.displayName,
        extra: item.title,
        image: isLb ? '' : (item.image || item.photoUrl || ''),
        isLeaderboardBadge: isLb
      };
    }),
    ...allMissions,
    ...allPartnerTxs
  ];

  const seenActivityKeys = new Set<string>();
  const allActivities = allActivitiesRaw
    .filter(item => {
      const isLb = item.type === 'Hadiah Juara' || Boolean((item as any).isLeaderboardBadge);
      const lbCat = (item as any).category || (item as any).categoryKey ||
        (item.extra?.toLowerCase().includes('kuis') || item.extra?.toLowerCase().includes('quiz') ? 'quiz' :
          item.extra?.toLowerCase().includes('kolektor') || item.extra?.toLowerCase().includes('pengumpul') ? 'collector' :
            item.extra?.toLowerCase().includes('scanner') || item.extra?.toLowerCase().includes('ai') ? 'scanner' : (item.extra || item.title));
      const dedupeKey = isLb
        ? `lb_${item.userEmail || (item as any).userUid || 'user'}_${lbCat}`
        : (item.id || `act_${Math.random()}`);
      if (!dedupeKey || seenActivityKeys.has(dedupeKey)) return false;
      seenActivityKeys.add(dedupeKey);
      return true;
    })
    .sort((a, b) => b.timestamp - a.timestamp);

  const filteredActivities = useMemo(() => {
    return allActivities.filter(item => {
      let typeMatch = true;
      if (activityFilter === 'scan') typeMatch = item.type === 'Scan AI';
      else if (activityFilter === 'deposit') typeMatch = item.type === 'Setoran TPA' || item.type === 'Setoran Mitra';
      else if (activityFilter === 'mission') typeMatch = item.type === 'Misi Lingkungan' || item.type === 'Quiz Komunitas';
      else if (activityFilter === 'leaderboard_reward') typeMatch = item.type === 'Hadiah Juara' || Boolean((item as any).isLeaderboardBadge);

      let searchMatch = true;
      if (activitySearchQuery.trim()) {
        const q = activitySearchQuery.toLowerCase();
        searchMatch =
          Boolean(item.displayName && item.displayName.toLowerCase().includes(q)) ||
          Boolean(item.userEmail && item.userEmail.toLowerCase().includes(q)) ||
          Boolean(item.title && item.title.toLowerCase().includes(q)) ||
          Boolean(item.extra && item.extra.toLowerCase().includes(q));
      }

      return typeMatch && searchMatch;
    });
  }, [allActivities, activityFilter, activitySearchQuery]);

  return (
    <div className="min-h-screen bg-[#fafaf9] flex flex-col font-sans">
      {/* Admin Header */}
      <header className="bg-white border-b border-stone-200/80 px-4 sm:px-6 py-3.5 sm:py-4 sticky top-0 z-100">
        <div className="max-w-[1440px] mx-auto flex justify-between items-center gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#fafaf9] border border-stone-200/80 p-1.5 flex items-center justify-center shadow-xs shrink-0">
              <img src="/logo_NeuroCycle.webp" alt="NeuroCycle Logo" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-display font-black tracking-tight truncate">
                  <span className="text-[#333333]">Neuro</span>
                  <span className="text-[#10b981]">Cycle</span>
                </h1>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#ECF8F3] text-[#0d9488] border border-[#CBECE0] shrink-0">
                  Admin
                </span>
              </div>
              <p className="text-[10px] text-stone-400 font-bold uppercase tracking-[0.14em] sm:tracking-[0.18em] truncate">Pusat Kendali Ekosistem</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-2 px-3.5 sm:px-5 py-2.5 bg-red-50 text-red-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-100 transition-all active:scale-95 cursor-pointer shrink-0"
          >
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto w-full p-6 flex-1 pb-24">
        {/* Interactive 4-Column KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-8">
          {[
            {
              label: 'Total Pengguna',
              value: users.length,
              hint: 'Buka daftar user',
              icon: User,
              color: 'text-[#0d9488]',
              bg: 'bg-[#ECF8F3]',
              targetTab: 'users' as const,
            },
            {
              label: 'Setoran Menunggu',
              value: manualDeposits.filter(d => d.status === 'Pending').length,
              hint: 'Perlu verifikasi',
              icon: Clock,
              color: 'text-amber-600',
              bg: 'bg-[#FEF6E6]',
              targetTab: 'deposits' as const,
            },
            {
              label: 'Klaim Hadiah',
              value: allClaims.filter(c => c.status === 'Pending').length,
              hint: 'Menunggu persetujuan',
              icon: Award,
              color: 'text-emerald-600',
              bg: 'bg-emerald-50',
              targetTab: 'claims' as const,
            },
            {
              label: 'Mitra & UMKM Pending',
              value: umkmPartners.filter(u => u.status === 'pending').length + partners.filter(p => p.status === 'pending').length,
              hint: 'Tinjau pengajuan mitra',
              icon: ShoppingBag,
              color: 'text-sky-600',
              bg: 'bg-sky-50',
              targetTab: (umkmPartners.some(u => u.status === 'pending') ? 'umkm_partners' : 'partners') as any,
            },
          ].map((stat, i) => (
            <motion.button
              type="button"
              key={stat.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              onClick={() => setActiveTab(stat.targetTab)}
              className="bg-white p-5 sm:p-6 rounded-3xl border border-stone-200/80 shadow-xs flex items-center gap-4 text-left card-interactive cursor-pointer group"
            >
              <div className={`w-12 h-12 sm:w-14 sm:h-14 ${stat.bg} ${stat.color} rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
                <stat.icon size={24} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black text-stone-400 uppercase tracking-wider truncate">{stat.label}</p>
                <p className="text-2xl sm:text-3xl font-display font-black font-mono tabular-nums text-[#333333] mt-0.5">{stat.value}</p>
                <p className="text-[10px] font-semibold text-[#0d9488] mt-0.5 truncate group-hover:underline">{stat.hint} →</p>
              </div>
            </motion.button>
          ))}
        </div>

        {/* Modern Categorized Tab Navigation */}
        {(() => {
          const tabCategories = [
            {
              id: 'monitoring',
              label: 'Monitoring & Log',
              icon: BarChart3,
              tabs: [
                { id: 'activity', label: 'Semua Aktivitas', icon: BarChart3 },
                { id: 'mission_activity', label: 'Aktivitas Misi', icon: Award, badge: allMissionProgress.filter(p => p.proofStatus === 'pending_review').length },
                { id: 'error_logs', label: 'Error Logs', icon: Bug },
              ]
            },
            {
              id: 'transactions',
              label: 'Setoran & Verifikasi',
              icon: Clock,
              tabs: [
                { id: 'deposits', label: 'Verifikasi Setoran', icon: Clock, badge: manualDeposits.filter(d => d.status === 'Pending').length },
                { id: 'flagged_txs', label: 'Transaksi Flagged', icon: AlertTriangle, badge: transactions.filter(t => t.status === 'flagged' || t.status === 'flagged_offline').length },
                { id: 'partner_activity', label: 'Aktivitas Bank Sampah', icon: Activity },
                { id: 'claims', label: 'Persetujuan Klaim', icon: Award, badge: allClaims.filter(c => c.status === 'Pending').length },
              ]
            },
            {
              id: 'users',
              label: 'Pengguna & Lembaga',
              icon: User,
              tabs: [
                { id: 'users', label: 'Daftar User', icon: User },
                { id: 'institutions', label: 'Institusi & Sekolah', icon: Building2, badge: institutions.filter(i => i.approvalStatus === 'pending').length },
                { id: 'bank_partners', label: 'Partner Bank Sampah', icon: Recycle, badge: partners.length },
                { id: 'umkm_partners', label: 'Mitra UMKM', icon: ShoppingBag, badge: umkmPartners.filter(u => u.status === 'pending').length },
                { id: 'umkm_accounts', label: 'Informasi UMKM', icon: KeyRound, badge: umkmPartners.length },
                { id: 'partners', label: 'Verifikasi Pengajuan', icon: ShieldAlert, badge: partners.filter(p => p.status === 'pending').length },
              ]
            },
            {
              id: 'content',
              label: 'Konten & Gamifikasi',
              icon: Sparkles,
              tabs: [
                { id: 'missions', label: 'Kelola Misi', icon: Sparkles },
                { id: 'articles', label: 'Modul Edukasi', icon: BookOpen },
                { id: 'rewards', label: 'Kelola Reward', icon: Gift },
                { id: 'leaderboard_rewards', label: 'Reward Leaderboard', icon: Trophy },
              ]
            }
          ];

          const activeCategory = tabCategories.find(cat => cat.tabs.some(t => t.id === activeTab)) || tabCategories[0];

          return (
            <div className="bg-white rounded-3xl p-3 border border-stone-200/80 shadow-xs mb-8">
              {/* Level 1: Category Selector */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pb-3 border-b border-stone-100">
                {tabCategories.map((cat) => {
                  const isCatActive = activeCategory.id === cat.id;
                  const totalCatBadge = cat.tabs.reduce((sum, t) => sum + (t.badge || 0), 0);
                  return (
                    <button
                      key={cat.id}
                      onClick={() => {
                        if (cat.tabs[0]) setActiveTab(cat.tabs[0].id as any);
                      }}
                      className={`flex items-center justify-between px-4 py-3 rounded-2xl font-bold text-xs transition-all cursor-pointer ${isCatActive
                        ? 'bg-emerald-800 text-white shadow-md shadow-emerald-950/20'
                        : 'bg-stone-50 text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                        }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <cat.icon size={16} className={isCatActive ? 'text-emerald-300' : 'text-stone-400'} />
                        <span className="truncate">{cat.label}</span>
                      </div>
                      {totalCatBadge > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white animate-pulse">
                          {totalCatBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Level 2: Sub-tabs of Active Category */}
              <div className="flex items-center gap-2 pt-3 flex-wrap">
                {activeCategory.tabs.map((tab) => {
                  const isTabActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${isTabActive
                        ? 'bg-stone-900 text-white shadow-sm'
                        : 'bg-stone-100/80 text-stone-600 hover:bg-stone-200/70 hover:text-stone-900'
                        }`}
                    >
                      <tab.icon size={14} />
                      <span>{tab.label}</span>
                      {tab.badge !== undefined && tab.badge > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {loading ? (
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white p-5 rounded-3xl border border-stone-100 space-y-2">
                  <div className="h-3 w-20 skeleton-shimmer" />
                  <div className="h-7 w-16 skeleton-shimmer" />
                </div>
              ))}
            </div>
            <div className="bg-white rounded-[36px] border border-stone-100 p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 w-full skeleton-shimmer" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-[40px] p-10 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-3xl flex items-center justify-center mx-auto mb-4 text-red-500">
              <ShieldAlert size={32} />
            </div>
            <h3 className="text-lg font-bold text-red-700 mb-3">Gagal Memuat Data</h3>
            <p className="text-sm text-red-600 leading-relaxed max-w-lg mx-auto">{error}</p>
            <div className="mt-6 p-4 bg-white rounded-2xl border border-red-100 text-left">
              <p className="text-xs font-black text-stone-500 uppercase tracking-widest mb-2">Cara Fix Firestore Rules:</p>
              <code className="text-xs text-stone-700 leading-relaxed block">
                rules_version = '2';<br />
                service cloud.firestore {'{'}<br />
                &nbsp;&nbsp;match /databases/{'{'}'{'}'}/documents {'{'}<br />
                &nbsp;&nbsp;&nbsp;&nbsp;match /{'{'}document=**{'}'} {'{'}<br />
                &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;allow read, write: if true;<br />
                &nbsp;&nbsp;&nbsp;&nbsp;{'}'}<br />
                &nbsp;&nbsp;{'}'}<br />
                {'}'}
              </code>
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === 'users' && (
              <motion.div
                key="users"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {users.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <p className="text-xl font-bold mb-2">Belum ada pengguna terdaftar</p>
                    <p className="text-sm text-stone-400">Tidak ada akun user reguler di koleksi <span className="font-mono">users</span>. Akun partner/institution admin hanya bisa dilihat di dashboard Super Admin.</p>
                  </div>
                ) : (
                  <>
                    <div className="p-6 flex flex-col sm:flex-row gap-4 border-b border-stone-100">
                      <div className="flex-1 relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                        <input
                          type="text"
                          placeholder="Cari nama, email, atau institution..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full pl-12 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500 text-stone-900 placeholder:text-stone-400"
                        />
                      </div>
                    </div>
                    <table className="w-full text-left">
                      <thead className="bg-stone-50/80 border-b border-stone-100">
                        <tr>
                          <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Identitas Pengguna</th>
                          <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Institusi</th>
                          <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest text-center">Aktivitas</th>
                          <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Saldo Poin</th>
                          <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                          <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-50">
                        {users.filter(u => {
                          const matchesSearch = !searchQuery ||
                            (u.displayName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (u.institutionId || '').toLowerCase().includes(searchQuery.toLowerCase());
                          const isRegularUser = !u.role || u.role === 'user';
                          return matchesSearch && isRegularUser;
                        }).map(u => {
                          const inst = institutions.find(i => i.id === u.institutionId);
                          const userRole = u.role || 'user';
                          return (
                            <tr key={u.uid} className="hover:bg-stone-50/50 transition-colors group">
                              <td className="px-8 py-6">
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 bg-stone-100 rounded-2xl flex items-center justify-center text-stone-400 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-all">
                                    <User size={24} />
                                  </div>
                                  <div>
                                    <p className="font-bold text-stone-900 leading-tight">{u.displayName || 'Tanpa Nama'}</p>
                                    <p className="text-xs text-stone-400 font-medium">{u.email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-8 py-6">
                                {inst ? (
                                  <div>
                                    <p className="text-sm font-bold text-stone-800">{inst.name}</p>
                                    <p className="text-[10px] text-stone-400 font-mono">{u.institutionId}</p>
                                  </div>
                                ) : (
                                  <span className="px-3 py-1 bg-stone-100 text-stone-400 rounded-full text-[10px] font-black uppercase tracking-widest">Belum Ditentukan</span>
                                )}
                              </td>
                              <td className="px-8 py-6 text-center">
                                <span className="text-xs font-black text-stone-800">{(u.scanHistory?.length || 0) + (u.depositHistory?.length || 0)}</span>
                                <p className="text-[10px] text-stone-400 font-bold uppercase tracking-widest">Total Aksi</p>
                              </td>
                              <td className="px-8 py-6">
                                <div className="flex items-center gap-2">
                                  <Coins size={14} className="text-amber-500" />
                                  <p className="font-display font-black text-emerald-600 text-lg">{u.points?.toLocaleString() || 0}</p>
                                </div>
                              </td>
                              <td className="px-8 py-6">
                                {u.isBanned ? (
                                  <span className="px-4 py-1.5 bg-red-100 text-red-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-red-200">Terbanned</span>
                                ) : (
                                  <span className="px-4 py-1.5 bg-emerald-100 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-200">Aktif</span>
                                )}
                              </td>
                              <td className="px-8 py-6">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => setSelectedUser(u)}
                                    className="p-2.5 bg-stone-100 text-stone-600 rounded-xl hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                                    title="Detail"
                                  >
                                    <MoreVertical size={16} />
                                  </button>
                                  <button
                                    onClick={async () => {
                                      const ok = await feedback.confirm({
                                        title: u.isBanned ? 'Buka Ban Pengguna' : 'Ban Pengguna',
                                        message: `Yakin ingin ${u.isBanned ? 'membuka ban' : 'mem-ban'} user ${u.displayName}?`,
                                        confirmLabel: u.isBanned ? 'Buka Ban' : 'Ban User',
                                        tone: u.isBanned ? 'emerald' : 'danger',
                                      });
                                      if (ok) {
                                        handleAction(u.uid!, u.isBanned ? 'unban' : 'ban');
                                      }
                                    }}
                                    className={`p-2.5 rounded-xl transition-all shadow-sm ${u.isBanned ? 'bg-emerald-100 text-emerald-600 hover:bg-emerald-500 hover:text-white' : 'bg-red-100 text-red-600 hover:bg-red-500 hover:text-white'}`}
                                  >
                                    <Ban size={16} />
                                  </button>
                                  {(userRole === 'institution_admin') && (
                                    <button
                                      onClick={() => handleOpenResetPassword(u)}
                                      className="p-2.5 rounded-xl bg-amber-100 text-amber-600 hover:bg-amber-500 hover:text-white transition-all shadow-sm"
                                      title="Reset Password"
                                    >
                                      <Eye size={16} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </>
                )}
              </motion.div>
            )}

            {activeTab === 'bank_partners' && (
              <motion.div
                key="bank_partners"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {/* Header & Search */}
                <div className="p-6 sm:p-8 border-b border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-display font-black text-stone-900 flex items-center gap-2">
                      <Recycle size={22} className="text-emerald-600" />
                      <span>Data Partner Bank Sampah</span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {partners.length} Mitra
                      </span>
                    </h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Data lengkap seluruh partner bank sampah: username/email login, password, institusi naungan, dan total setoran yang diterima.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="relative w-full md:w-72">
                      <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        placeholder="Cari nama bank sampah, email, institusi..."
                        value={partnerSearchQuery}
                        onChange={(e) => setPartnerSearchQuery(e.target.value)}
                        className="bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500 w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Filter Bar */}
                <div className="px-6 py-3 bg-stone-50/50 border-b border-stone-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-stone-500">Filter Institusi:</span>
                    <select
                      value={partnerInstFilter}
                      onChange={(e) => setPartnerInstFilter(e.target.value)}
                      className="bg-white border border-stone-200 rounded-xl px-3 py-1.5 text-xs text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                    >
                      <option value="all">Semua Mitra (Seluruh Institusi & Mandiri)</option>
                      <option value="none">Khusus Mitra Umum (Tanpa Institusi)</option>
                      {institutions.map((inst: any) => (
                        <option key={inst.id} value={inst.id}>
                          Institusi: {inst.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-stone-500 mr-1">Status:</span>
                    {['all', 'approved', 'suspended', 'pending'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setPartnerStatusFilter(st as any)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${partnerStatusFilter === st
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-white text-stone-600 hover:bg-stone-100 border border-stone-200'
                          }`}
                      >
                        {st === 'all' ? 'Semua' : st === 'approved' ? 'Aktif' : st === 'suspended' ? 'Suspended' : 'Pending'}
                      </button>
                    ))}
                  </div>
                </div>

                {partners.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <Recycle size={36} className="mx-auto text-stone-300 mb-3" />
                    <p className="text-lg font-bold mb-1">Belum ada partner bank sampah</p>
                    <p className="text-xs text-stone-400">Pendaftaran mitra baru akan muncul di sini.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-stone-50/70 border-b border-stone-100">
                        <tr>
                          <th className="px-4 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest min-w-[170px]">Nama Bank Sampah</th>
                          <th className="px-3.5 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest">Username / Email Login</th>
                          <th className="px-3.5 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest">Password Login</th>
                          <th className="px-3.5 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest">Institusi Naungan</th>
                          <th className="px-3 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest text-center whitespace-nowrap">Setoran</th>
                          <th className="px-3 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest text-center">Status</th>
                          <th className="px-4 py-3 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right min-w-[180px]">Aksi Langsung</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {partners
                          .filter((p: any) => {
                            if (partnerStatusFilter !== 'all' && p.status !== partnerStatusFilter) return false;
                            if (partnerInstFilter !== 'all') {
                              if (partnerInstFilter === 'none' && p.institutionId) return false;
                              if (partnerInstFilter !== 'none' && p.institutionId !== partnerInstFilter) return false;
                            }
                            if (!partnerSearchQuery.trim()) return true;
                            const q = partnerSearchQuery.toLowerCase();
                            const instName = institutions.find((i: any) => i.id === p.institutionId)?.name || '';
                            return (
                              Boolean(p.name && p.name.toLowerCase().includes(q)) ||
                              Boolean(p.email && p.email.toLowerCase().includes(q)) ||
                              Boolean(p.address && p.address.toLowerCase().includes(q)) ||
                              Boolean(instName && instName.toLowerCase().includes(q))
                            );
                          })
                          .map((p: any) => {
                            const affiliatedInst = institutions.find((i: any) => i.id === p.institutionId);
                            // Hitung setoran dari transactions
                            const pTxs = transactions.filter((t: any) =>
                              t.partnerId === p.id ||
                              t.partnerUid === p.id ||
                              t.partnerUid === p.ownerUid ||
                              (t.partnerName && p.name && t.partnerName.toLowerCase().includes(p.name.toLowerCase().trim()))
                            );
                            const depositCount = pTxs.length;
                            const totalKg = pTxs.reduce((sum: number, t: any) => sum + (Number(t.weight || t.totalWeight) || 0), 0);
                            const isRevealed = showPasswordMap[`bp_${p.id}`] !== undefined ? showPasswordMap[`bp_${p.id}`] : true;

                            return (
                              <tr key={p.id} className="hover:bg-stone-50/60 transition-colors">
                                {/* Nama Bank Sampah */}
                                <td className="px-4 py-3 min-w-[170px]">
                                  <p className="text-sm font-bold text-stone-900 leading-snug">{p.name}</p>
                                  <p className="text-[10px] text-stone-400 font-mono mt-0.5">ID: {p.id.slice(0, 8)}...</p>
                                  {p.address && <p className="text-[11px] text-stone-500 truncate max-w-[200px] mt-0.5" title={p.address}>{p.address}</p>}
                                </td>

                                {/* Username / Email Login */}
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-stone-800">{p.email || '-'}</span>
                                    {p.email && (
                                      <button
                                        onClick={() => copyToClipboard(p.email, `bp_email_${p.id}`, 'Email')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title="Salin Email"
                                      >
                                        {copiedKey === `bp_email_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                    )}
                                  </div>
                                  {p.phone && <p className="text-[10px] text-stone-400 mt-0.5">{p.phone}</p>}
                                </td>

                                {/* Password Login */}
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  {p.password ? (
                                    <div className="flex items-center gap-1">
                                      <code className="text-xs font-mono bg-emerald-50 font-bold px-2 py-0.5 rounded-lg border border-emerald-200 text-emerald-900">
                                        {isRevealed ? p.password : '••••••••'}
                                      </code>
                                      <button
                                        onClick={() => toggleShowPassword(`bp_${p.id}`)}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title={isRevealed ? "Sembunyikan" : "Tampilkan"}
                                      >
                                        {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                                      </button>
                                      <button
                                        onClick={() => copyToClipboard(p.password, `bp_pass_${p.id}`, 'Password')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title="Salin Password"
                                      >
                                        {copiedKey === `bp_pass_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                      <button
                                        onClick={() => handleOpenSetPartnerPassword(p)}
                                        className="p-1 text-stone-400 hover:text-amber-600 transition-colors cursor-pointer"
                                        title="Ubah Password"
                                      >
                                        <KeyRound size={12} />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => handleOpenSetPartnerPassword(p)}
                                      className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-[11px] font-bold border border-amber-300 flex items-center gap-1 transition-all cursor-pointer"
                                    >
                                      <KeyRound size={12} />
                                      <span>+ Atur Password</span>
                                    </button>
                                  )}
                                </td>

                                {/* Institusi Naungan */}
                                <td className="px-3.5 py-3 whitespace-nowrap">
                                  {affiliatedInst ? (
                                    <div className="flex items-center gap-1.5">
                                      <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 inline-flex items-center gap-1">
                                        <Building2 size={12} className="text-blue-600 shrink-0" />
                                        <span className="truncate max-w-[140px]" title={affiliatedInst.name}>{affiliatedInst.name}</span>
                                      </span>
                                      <button
                                        onClick={() => handleAssignPartnerInstitution(p.id)}
                                        className="text-[10px] text-blue-600 hover:underline font-bold cursor-pointer"
                                        title="Ganti institusi naungan"
                                      >
                                        Ganti
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <span className="px-2.5 py-1 bg-stone-100 text-stone-500 rounded-xl text-xs font-medium">
                                        Mitra Umum (Mandiri)
                                      </span>
                                      <button
                                        onClick={() => handleAssignPartnerInstitution(p.id)}
                                        className="text-[10px] text-blue-600 hover:underline font-bold cursor-pointer"
                                      >
                                        + Tautkan
                                      </button>
                                    </div>
                                  )}
                                </td>

                                {/* Setoran Diterima */}
                                <td className="px-3 py-3 text-center whitespace-nowrap">
                                  <span className="inline-block px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black">
                                    {depositCount} Setoran
                                  </span>
                                  <p className="text-[10px] text-stone-500 font-bold mt-0.5">
                                    {totalKg.toFixed(1)} Kg
                                  </p>
                                </td>

                                {/* Status */}
                                <td className="px-3 py-3 text-center whitespace-nowrap">
                                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${p.status === 'approved'
                                    ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                    : p.status === 'suspended'
                                      ? 'bg-rose-100 text-rose-700 border-rose-200'
                                      : 'bg-amber-100 text-amber-700 border-amber-200'
                                    }`}>
                                    {p.status === 'approved' ? 'Aktif' : p.status === 'suspended' ? 'Suspended' : 'Pending'}
                                  </span>
                                </td>

                                {/* Aksi Langsung */}
                                <td className="px-4 py-3 text-right whitespace-nowrap min-w-[180px]">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      onClick={() => handleToggleSuspendPartner(p.id, p.status, p.name)}
                                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${p.status === 'approved'
                                        ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                        }`}
                                      title={p.status === 'approved' ? 'Suspend mitra ini' : 'Aktifkan mitra ini'}
                                    >
                                      {p.status === 'approved' ? 'Suspend' : 'Aktifkan'}
                                    </button>
                                    <button
                                      onClick={() => handleOpenSetPartnerPassword(p)}
                                      className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                      title="Atur Password Login"
                                    >
                                      Password
                                    </button>
                                    <button
                                      onClick={() => handleDeletePartner(p.id, p.name)}
                                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-xl transition-colors cursor-pointer"
                                      title="Hapus Partner"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'partners' && (
              <motion.div
                key="partners"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {/* Header & Filter Bar */}
                <div className="p-6 sm:p-8 border-b border-stone-100 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-display font-black text-stone-900 flex items-center gap-2">
                        Verifikasi & Data Partner Bank Sampah
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          {partners.length} Mitra
                        </span>
                      </h3>
                      <p className="text-xs text-stone-500 mt-1">
                        Kelola data login (username/password), institusi naungan, dan otorisasi seluruh partner bank sampah.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="relative w-full md:w-64">
                        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          placeholder="Cari partner, email, institusi..."
                          value={partnerSearchQuery}
                          onChange={(e) => setPartnerSearchQuery(e.target.value)}
                          className="bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500 w-full"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Filter Tabs & Institusi Dropdown */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-2xl flex-wrap">
                      {[
                        { id: 'all', label: 'Semua Status' },
                        { id: 'pending', label: `Pending (${partners.filter(p => p.status === 'pending').length})` },
                        { id: 'approved', label: 'Disetujui' },
                        { id: 'suspended', label: 'Suspended' }
                      ].map((st) => (
                        <button
                          key={st.id}
                          onClick={() => setPartnerStatusFilter(st.id as any)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${partnerStatusFilter === st.id
                            ? 'bg-white text-stone-900 shadow-xs'
                            : 'text-stone-500 hover:text-stone-800'
                            }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <Building2 size={14} className="text-stone-400" />
                      <select
                        value={partnerInstFilter}
                        onChange={(e) => setPartnerInstFilter(e.target.value)}
                        className="bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                      >
                        <option value="all">Semua Institusi / Mandiri</option>
                        <option value="none">Khusus Mitra Umum (Tanpa Institusi)</option>
                        {institutions.map((inst: any) => (
                          <option key={inst.id} value={inst.id}>
                            Institusi: {inst.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {partners.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <p className="text-xl font-bold mb-2">Belum ada partner terdaftar</p>
                    <p className="text-sm text-stone-400">Pendaftaran partner baru akan muncul di sini.</p>
                  </div>
                ) : (
                  <div className="p-6 space-y-4">
                    {partners
                      .filter((p: any) => {
                        if (partnerStatusFilter !== 'all' && p.status !== partnerStatusFilter) return false;
                        if (partnerInstFilter !== 'all') {
                          if (partnerInstFilter === 'none' && p.institutionId) return false;
                          if (partnerInstFilter !== 'none' && p.institutionId !== partnerInstFilter) return false;
                        }
                        if (!partnerSearchQuery.trim()) return true;
                        const q = partnerSearchQuery.toLowerCase();
                        const instName = institutions.find((i: any) => i.id === p.institutionId)?.name || '';
                        return (
                          Boolean(p.name && p.name.toLowerCase().includes(q)) ||
                          Boolean(p.email && p.email.toLowerCase().includes(q)) ||
                          Boolean(p.address && p.address.toLowerCase().includes(q)) ||
                          Boolean(instName && instName.toLowerCase().includes(q))
                        );
                      })
                      .map((p: any) => {
                        const affiliatedInst = institutions.find((i: any) => i.id === p.institutionId);
                        const isPassRevealed = Boolean(showPasswordMap[`partner_${p.id}`]);

                        return (
                          <div key={p.id} className="bg-stone-50/70 rounded-3xl border border-stone-100 p-6 hover:shadow-md transition-all">
                            {/* Baris Atas: Nama + Status */}
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-lg text-stone-900 leading-tight">{p.name}</h4>
                                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${p.status === 'approved'
                                    ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                    : p.status === 'rejected'
                                      ? 'bg-rose-100 text-rose-700 border-rose-200'
                                      : p.status === 'suspended'
                                        ? 'bg-stone-200 text-stone-700 border-stone-300'
                                        : 'bg-amber-100 text-amber-700 border-amber-200'
                                    }`}>
                                    {p.status === 'approved' ? 'Disetujui' : p.status === 'rejected' ? 'Ditolak' : p.status === 'suspended' ? 'Suspended' : 'Menunggu'}
                                  </span>
                                </div>
                                <p className="text-[10px] text-stone-400 font-mono mt-0.5">ID: {p.id}</p>
                              </div>

                              {/* Tombol Hapus */}
                              <button
                                onClick={() => handleDeletePartner(p.id, p.name)}
                                className="self-end sm:self-auto p-2 text-stone-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors"
                                title="Hapus Partner"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>

                            {/* Grid Detail Kredensial & Institusi */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                              {/* Institusi Induk */}
                              <div className="bg-white rounded-2xl p-4 border border-stone-100 flex flex-col justify-between">
                                <div>
                                  <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
                                    <Building2 size={12} className="text-blue-600" />
                                    <span>Institusi Naungan</span>
                                  </p>
                                  {affiliatedInst ? (
                                    <div>
                                      <p className="text-sm font-bold text-stone-800">{affiliatedInst.name}</p>
                                      <span className="text-[10px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-medium inline-block mt-1">
                                        Tipe: {affiliatedInst.type === 'school' ? 'Sekolah' : affiliatedInst.type || 'Lembaga'}
                                      </span>
                                    </div>
                                  ) : (
                                    <div>
                                      <p className="text-sm font-semibold text-stone-500 italic">Mitra Umum / Mandiri</p>
                                      <span className="text-[10px] text-stone-400">Tidak terafiliasi institusi spesifik</span>
                                    </div>
                                  )}
                                </div>
                                <button
                                  onClick={() => handleAssignPartnerInstitution(p.id)}
                                  className="mt-3 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline self-start flex items-center gap-1"
                                >
                                  <span>{affiliatedInst ? 'Ganti Institusi' : '+ Tautkan ke Institusi'}</span>
                                  <ChevronRight size={12} />
                                </button>
                              </div>

                              {/* Username / Email Login */}
                              <div className="bg-white rounded-2xl p-4 border border-stone-100 flex flex-col justify-between">
                                <div>
                                  <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1.5">
                                    Email / Username Login
                                  </p>
                                  <p className="text-sm font-semibold text-stone-800 break-all">{p.email || '-'}</p>
                                  <p className="text-xs text-stone-400 mt-1">{p.phone || '-'}</p>
                                </div>
                                <div className="mt-3 flex items-center gap-2">
                                  <button
                                    onClick={() => copyToClipboard(p.email, `p_email_${p.id}`, 'Email')}
                                    className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 rounded-lg text-xs font-bold text-stone-700 transition-colors flex items-center gap-1"
                                  >
                                    {copiedKey === `p_email_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                    <span>Salin Email</span>
                                  </button>
                                </div>
                              </div>

                              {/* Password Login */}
                              <div className="bg-white rounded-2xl p-4 border border-stone-100 flex flex-col justify-between">
                                <div>
                                  <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1.5">
                                    Password Login
                                  </p>
                                  {p.password ? (
                                    <div className="flex items-center gap-2 mt-1">
                                      <code className="text-sm font-mono bg-stone-100 px-2.5 py-1 rounded-lg border border-stone-200 text-stone-800">
                                        {isPassRevealed ? p.password : '••••••••'}
                                      </code>
                                      <button
                                        onClick={() => toggleShowPassword(`partner_${p.id}`)}
                                        className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
                                        title={isPassRevealed ? "Sembunyikan" : "Tampilkan"}
                                      >
                                        {isPassRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                                      </button>
                                      <button
                                        onClick={() => copyToClipboard(p.password, `p_pass_${p.id}`, 'Password')}
                                        className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors"
                                        title="Salin Password"
                                      >
                                        {copiedKey === `p_pass_${p.id}` ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg font-bold border border-amber-200 inline-block mt-1">
                                      Belum Memiliki Password
                                    </span>
                                  )}
                                </div>
                                <button
                                  onClick={() => handleOpenSetPartnerPassword(p)}
                                  className="mt-3 text-xs font-bold text-amber-700 hover:text-amber-900 hover:underline self-start flex items-center gap-1"
                                >
                                  <KeyRound size={12} />
                                  <span>{p.password ? 'Ubah Password' : '+ Atur Password Baru'}</span>
                                </button>
                              </div>
                            </div>

                            {/* Alamat & Catatan */}
                            <div className="bg-white rounded-2xl p-4 border border-stone-100 mb-4 text-xs text-stone-600">
                              <span className="font-bold text-stone-800">Alamat:</span> {p.address || '-'}
                              {p.notes && (
                                <p className="mt-1 text-stone-500"><strong className="text-stone-700">Catatan:</strong> {p.notes}</p>
                              )}
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center justify-between gap-3 pt-3 border-t border-stone-100 flex-wrap">
                              {p.status === 'pending' && (
                                <div className="flex gap-2 flex-1">
                                  <button
                                    onClick={async () => {
                                      const ok = await feedback.confirm({
                                        title: 'Setujui Kemitraan',
                                        message: `Setujui kemitraan dengan "${p.name}"?`,
                                        confirmLabel: 'Setujui',
                                        tone: 'emerald',
                                      });
                                      if (ok) {
                                        handleApprovePartner(p.id, p.ownerUid, p.name);
                                      }
                                    }}
                                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                                  >
                                    <CheckCircle2 size={14} />
                                    <span>Setujui Partner</span>
                                  </button>
                                  <button
                                    onClick={() => handleRejectPartner(p.id, p.ownerUid, p.name)}
                                    className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                                  >
                                    <AlertTriangle size={14} />
                                    <span>Tolak Partner</span>
                                  </button>
                                </div>
                              )}

                              {(p.status === 'approved' || p.status === 'suspended') && (
                                <button
                                  onClick={() => handleToggleSuspendPartner(p.id, p.status, p.name)}
                                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${p.status === 'approved'
                                    ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                                    }`}
                                >
                                  {p.status === 'approved' ? 'Suspend Partner' : 'Aktifkan Kembali'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'institutions' && (
              <motion.div
                key="institutions"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                <div className="p-6 sm:p-8 border-b border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-display font-black text-stone-900">Daftar Institusi & Sekolah</h3>
                    <p className="text-xs text-stone-500 mt-1">Verifikasi sekolah dan lembaga mitra untuk program Adiwiyata dan pengelolaan sampah.</p>
                  </div>
                  <input
                    type="text"
                    placeholder="Cari nama institusi atau email..."
                    value={instSearch}
                    onChange={(e) => setInstSearch(e.target.value)}
                    className="bg-stone-50 border border-stone-200 rounded-xl px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500 w-full md:w-64"
                  />
                </div>

                {institutions.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <Building2 size={36} className="mx-auto text-stone-300 mb-3" />
                    <p className="text-lg font-bold mb-1">Belum ada institusi terdaftar</p>
                    <p className="text-xs text-stone-400">Pengajuan institusi baru akan muncul di sini.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-stone-50/70 border-b border-stone-100">
                        <tr>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Nama Institusi</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Tipe</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Email Admin</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Password</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Approval</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest text-center">Partner</th>
                          <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {institutions
                          .filter((inst) => {
                            if (!instSearch.trim()) return true;
                            const q = instSearch.toLowerCase();
                            return (
                              Boolean(inst.name && inst.name.toLowerCase().includes(q)) ||
                              Boolean(inst.email && inst.email.toLowerCase().includes(q)) ||
                              Boolean(inst.address && inst.address.toLowerCase().includes(q))
                            );
                          })
                          .map((inst: any) => {
                            const adminUser = users.find(
                              (u: any) =>
                                (inst.adminUid && (u.uid === inst.adminUid || u.id === inst.adminUid)) ||
                                (u.institutionId && u.institutionId === inst.id) ||
                                (inst.email && u.email && u.email.toLowerCase().trim() === inst.email.toLowerCase().trim()) ||
                                (inst.name && u.institutionName && u.institutionName.toLowerCase().trim() === inst.name.toLowerCase().trim())
                            );
                            const displayEmail = inst.email || adminUser?.email || '-';
                            const displayPassword = inst.password || (adminUser as any)?.password || '';
                            const instPartners = partners.filter((p: any) => p.institutionId === inst.id);
                            const partnerCount = instPartners.length;
                            const isInstPassRevealed = showPasswordMap[`inst_${inst.id}`] !== undefined ? showPasswordMap[`inst_${inst.id}`] : true;

                            return (
                              <tr key={inst.id} className="hover:bg-stone-50/60 transition-colors">
                                <td className="px-6 py-4">
                                  <p className="text-sm font-bold text-stone-900">{inst.name}</p>
                                  <p className="text-[10px] text-stone-400 font-mono mt-0.5">ID: {inst.id.slice(0, 8)}...</p>
                                </td>
                                <td className="px-6 py-4 text-xs text-stone-600 capitalize">
                                  {inst.type === 'school' ? 'Sekolah' : inst.type || '-'}
                                </td>
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-stone-800">{displayEmail}</span>
                                    {displayEmail !== '-' && (
                                      <button
                                        onClick={() => copyToClipboard(displayEmail, `inst_email_${inst.id}`, 'Email')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors"
                                        title="Salin Email"
                                      >
                                        {copiedKey === `inst_email_${inst.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  {displayPassword ? (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <code className="text-xs font-mono bg-amber-50 font-bold px-2.5 py-1 rounded-lg border border-amber-200 text-amber-900">
                                        {isInstPassRevealed ? displayPassword : '••••••••'}
                                      </code>
                                      <button
                                        onClick={() => toggleShowPassword(`inst_${inst.id}`)}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors"
                                        title={isInstPassRevealed ? "Sembunyikan" : "Tampilkan"}
                                      >
                                        {isInstPassRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                                      </button>
                                      <button
                                        onClick={() => copyToClipboard(displayPassword, `inst_pass_${inst.id}`, 'Password')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors"
                                        title="Salin Password"
                                      >
                                        {copiedKey === `inst_pass_${inst.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                      <button
                                        onClick={() => handleOpenSetInstPassword(inst, displayPassword)}
                                        className="p-1 text-stone-400 hover:text-amber-600 transition-colors"
                                        title="Ubah Password"
                                      >
                                        <KeyRound size={12} />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => handleOpenSetInstPassword(inst, '')}
                                      className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-lg text-[11px] font-bold border border-amber-300 flex items-center gap-1 transition-all"
                                    >
                                      <KeyRound size={12} />
                                      <span>+ Atur Password</span>
                                    </button>
                                  )}
                                </td>
                                <td className="px-6 py-4">
                                  <span
                                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${inst.approvalStatus === 'approved'
                                      ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                                      : inst.approvalStatus === 'rejected'
                                        ? 'bg-rose-100 text-rose-700 border-rose-200'
                                        : 'bg-amber-100 text-amber-700 border-amber-200'
                                      }`}
                                  >
                                    {inst.approvalStatus === 'approved'
                                      ? 'Disetujui'
                                      : inst.approvalStatus === 'rejected'
                                        ? 'Ditolak'
                                        : 'Menunggu'}
                                  </span>
                                </td>
                                <td className="px-6 py-4">
                                  <span
                                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${inst.status === 'active'
                                      ? 'bg-blue-100 text-blue-700 border-blue-200'
                                      : 'bg-stone-100 text-stone-600 border-stone-200'
                                      }`}
                                  >
                                    {inst.status === 'active' ? 'Aktif' : inst.status || 'Pending'}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-center">
                                  {partnerCount > 0 ? (
                                    <button
                                      onClick={() => setSelectedInstPartners(inst)}
                                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 inline-flex items-center gap-1.5 transition-all shadow-xs"
                                      title="Lihat daftar partner bank sampah institusi ini"
                                    >
                                      <Recycle size={13} className="text-blue-600" />
                                      <span>{partnerCount} Bank Sampah</span>
                                      <ChevronRight size={13} />
                                    </button>
                                  ) : (
                                    <span className="text-stone-400 text-xs italic">0 Partner</span>
                                  )}
                                </td>
                                <td className="px-6 py-4 text-right">
                                  <div className="flex items-center justify-end gap-2 flex-wrap">
                                    {inst.approvalStatus === 'pending' && (
                                      <>
                                        <button
                                          onClick={async () => {
                                            try {
                                              await updateDoc(doc(db, 'institutions', inst.id), {
                                                approvalStatus: 'approved',
                                                status: 'active'
                                              });
                                              if (adminUser) {
                                                const notifs = [...(adminUser.notifications || [])];
                                                notifs.unshift({
                                                  id: Math.random().toString(36).substr(2, 9),
                                                  title: 'Institusi Disetujui! 🎉',
                                                  message: `Institusi "${inst.name}" Anda telah disetujui. Anda sekarang bisa login sebagai Institution Admin.`,
                                                  date: new Date().toLocaleString('id-ID'),
                                                  type: 'success',
                                                  isRead: false
                                                });
                                                await updateDoc(doc(db, 'users', (adminUser as any).id || (adminUser as any).uid), {
                                                  notifications: notifs
                                                });
                                              }
                                              feedback.toast.success(`Institusi "${inst.name}" berhasil disetujui!`);
                                            } catch (e) {
                                              console.error('Gagal menyetujui institusi:', e);
                                              feedback.toast.error('Gagal menyetujui institusi.');
                                            }
                                          }}
                                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 shadow-sm"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          onClick={async () => {
                                            const reasonInput = await feedback.prompt({
                                              title: `Tolak Institusi "${inst.name}"`,
                                              message: 'Masukkan alasan penolakan.',
                                              placeholder: 'Tidak memenuhi kriteria',
                                              defaultValue: 'Tidak memenuhi kriteria',
                                              confirmLabel: 'Tolak',
                                            });
                                            if (reasonInput === null) return;
                                            const reason = reasonInput || 'Tidak memenuhi kriteria';
                                            try {
                                              await updateDoc(doc(db, 'institutions', inst.id), {
                                                approvalStatus: 'rejected',
                                                status: 'suspended'
                                              });
                                              if (adminUser) {
                                                const notifs = [...(adminUser.notifications || [])];
                                                notifs.unshift({
                                                  id: Math.random().toString(36).substr(2, 9),
                                                  title: 'Institusi Ditolak',
                                                  message: `Institusi "${inst.name}" ditolak oleh Admin. Alasan: ${reason}`,
                                                  date: new Date().toLocaleString('id-ID'),
                                                  type: 'warning',
                                                  isRead: false
                                                });
                                                await updateDoc(doc(db, 'users', (adminUser as any).id || (adminUser as any).uid), {
                                                  notifications: notifs
                                                });
                                              }
                                              feedback.toast.info(`Institusi "${inst.name}" ditolak.`);
                                            } catch (e) {
                                              console.error('Gagal menolak institusi:', e);
                                              feedback.toast.error('Gagal menolak institusi.');
                                            }
                                          }}
                                          className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-[10px] font-black uppercase tracking-wider border border-rose-200 transition-all active:scale-95"
                                        >
                                          Tolak
                                        </button>
                                      </>
                                    )}

                                    {inst.approvalStatus === 'approved' && (
                                      <button
                                        onClick={async () => {
                                          const nextStatus = inst.status === 'active' ? 'suspended' : 'active';
                                          try {
                                            await updateDoc(doc(db, 'institutions', inst.id), { status: nextStatus });
                                            feedback.toast.success(`Status institusi "${inst.name}" diubah menjadi: ${nextStatus}`);
                                          } catch (e) {
                                            console.error('Gagal ubah status institusi:', e);
                                            feedback.toast.error('Gagal mengubah status institusi.');
                                          }
                                        }}
                                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all active:scale-95 ${inst.status === 'active'
                                          ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                          }`}
                                      >
                                        {inst.status === 'active' ? 'Suspend' : 'Aktifkan'}
                                      </button>
                                    )}

                                    <button
                                      onClick={async () => {
                                        const ok = await feedback.confirm({
                                          title: 'Hapus Institusi',
                                          message: `Hapus institusi "${inst.name}" secara permanen?`,
                                          confirmLabel: 'Hapus Permanen',
                                          tone: 'danger',
                                        });
                                        if (ok) {
                                          try {
                                            await deleteDoc(doc(db, 'institutions', inst.id));
                                            feedback.toast.success(`Institusi "${inst.name}" berhasil dihapus.`);
                                          } catch (e) {
                                            console.error('Gagal hapus institusi:', e);
                                            feedback.toast.error('Gagal menghapus institusi.');
                                          }
                                        }
                                      }}
                                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg transition-colors"
                                      title="Hapus Institusi"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'umkm_partners' && (
              <motion.div
                key="umkm_partners"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                <div className="p-6 md:p-8 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-50/50">
                  <div>
                    <h3 className="text-xl font-display font-black text-stone-900">Verifikasi Mitra UMKM Lokal</h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Menyetujui pengajuan UMKM akan otomatis menerbitkan Voucher UMKM ke katalog Penukaran Poin.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={umkmSearch}
                      onChange={(e) => setUmkmSearch(e.target.value)}
                      placeholder="Cari usaha, pemilik, atau voucher..."
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>
                </div>

                {umkmPartners.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <ShoppingBag className="mx-auto text-stone-300 mb-3" size={40} />
                    <p className="text-lg font-bold text-stone-700 mb-1">Belum ada pengajuan Mitra UMKM</p>
                    <p className="text-sm text-stone-400">Pengajuan dari halaman login atau Penukaran Poin akan muncul di sini.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-stone-50/80 border-b border-stone-100 text-[10px] font-black uppercase tracking-wider text-stone-400">
                        <tr>
                          <th className="px-6 py-4">Usaha & Pemilik</th>
                          <th className="px-6 py-4">Kategori & Lokasi</th>
                          <th className="px-6 py-4">Usulan Voucher</th>
                          <th className="px-6 py-4">Status</th>
                          <th className="px-6 py-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-sm">
                        {umkmPartners
                          .filter((u) => {
                            const q = umkmSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              (u.businessName || '').toLowerCase().includes(q) ||
                              (u.ownerName || '').toLowerCase().includes(q) ||
                              (u.voucherTitle || '').toLowerCase().includes(q) ||
                              (u.category || '').toLowerCase().includes(q)
                            );
                          })
                          .map((u) => (
                            <tr key={u.id} className="hover:bg-stone-50/60 transition-colors">
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-12 shrink-0 rounded-xl overflow-hidden border border-stone-100">
                                    <UmkmThumbnail
                                      imageUrl={u.thumbnailUrl}
                                      category={u.umkmCategory || u.category}
                                      title={u.businessName}
                                      className="w-full h-full"
                                      iconSize={20}
                                      roundedClassName="rounded-xl"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-bold text-stone-900">{u.businessName}</p>
                                    <p className="text-xs text-stone-500">{u.ownerName} • {u.phone}</p>
                                    {u.instagram && (
                                      <p className="text-[11px] text-emerald-600 font-medium">{u.instagram}</p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold mb-1">
                                  {u.category}
                                </span>
                                <p className="text-xs text-stone-500 max-w-xs truncate">{u.address}</p>
                              </td>
                              <td className="px-6 py-4">
                                <p className="font-semibold text-stone-800">{u.voucherTitle}</p>
                                <p className="text-xs font-bold text-amber-600">{Number(u.voucherPoints || 0).toLocaleString()} NP</p>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${u.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : u.status === 'rejected'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                  }`}>
                                  {u.status === 'approved' ? 'Disetujui' : u.status === 'rejected' ? 'Ditolak' : 'Menunggu'}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  {u.status === 'pending' && (
                                    <>
                                      <button
                                        onClick={() => handleApproveUmkm(u)}
                                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 shadow-sm cursor-pointer"
                                      >
                                        Approve
                                      </button>
                                      <button
                                        onClick={() => handleRejectUmkm(u)}
                                        className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-[10px] font-black uppercase tracking-wider border border-rose-200 transition-all active:scale-95 cursor-pointer"
                                      >
                                        Tolak
                                      </button>
                                    </>
                                  )}
                                  {u.status === 'approved' && (
                                    <button
                                      onClick={() => handleRejectUmkm(u)}
                                      className="px-3 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-[10px] font-black uppercase tracking-wider border border-rose-200 transition-all active:scale-95 cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                  )}
                                  {u.status === 'rejected' && (
                                    <button
                                      onClick={() => handleApproveUmkm(u)}
                                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 shadow-sm cursor-pointer"
                                    >
                                      Aktifkan Lagi
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteUmkm(u)}
                                    className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                                    title="Hapus Data UMKM"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'umkm_accounts' && (
              <motion.div
                key="umkm_accounts"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                <div className="p-6 md:p-8 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-stone-50/50">
                  <div>
                    <h3 className="text-xl font-display font-black text-stone-900">Akun & Kredensial UMKM</h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Pantau username, email login, status, dan password UMKM yang mendaftar.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={umkmAccountSearch}
                      onChange={(e) => setUmkmAccountSearch(e.target.value)}
                      placeholder="Cari usaha, username, atau email..."
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </div>
                </div>

                <div className="px-6 md:px-8 py-3 bg-amber-50/60 border-b border-amber-100 text-[11px] text-amber-800">
                  Password hanya tersimpan untuk pendaftaran baru setelah fitur ini aktif. Akun UMKM lama tidak memiliki password tersimpan karena dikelola Firebase Auth.
                </div>

                {umkmPartners.length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <KeyRound className="mx-auto text-stone-300 mb-3" size={40} />
                    <p className="text-lg font-bold text-stone-700 mb-1">Belum ada akun UMKM</p>
                    <p className="text-sm text-stone-400">Akun yang mendaftar akan muncul di sini beserta kredensialnya.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-stone-50/80 border-b border-stone-100 text-[10px] font-black uppercase tracking-wider text-stone-400">
                        <tr>
                          <th className="px-6 py-4">Usaha & Pemilik</th>
                          <th className="px-4 py-4">Username</th>
                          <th className="px-4 py-4">Email Login</th>
                          <th className="px-4 py-4">Password</th>
                          <th className="px-4 py-4">Status</th>
                          <th className="px-4 py-4">Kontak</th>
                          <th className="px-4 py-4">Terdaftar</th>
                          <th className="px-6 py-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-sm">
                        {umkmPartners
                          .filter((u) => {
                            const q = umkmAccountSearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              (u.businessName || '').toLowerCase().includes(q) ||
                              (u.ownerName || '').toLowerCase().includes(q) ||
                              (u.username || '').toLowerCase().includes(q) ||
                              (u.internalEmail || '').toLowerCase().includes(q)
                            );
                          })
                          .map((u) => {
                            const cred = umkmCredentials[u.id];
                            const pass = cred?.password as string | undefined;
                            const revealed =
                              showPasswordMap[`umkm_${u.id}`] !== undefined
                                ? showPasswordMap[`umkm_${u.id}`]
                                : true;
                            const username = u.username || cred?.username || '';
                            const email =
                              u.internalEmail ||
                              cred?.internalEmail ||
                              (username ? `${username}@umkm.neurocycle.app` : '');
                            return (
                              <tr key={u.id} className="hover:bg-stone-50/60 transition-colors">
                                <td className="px-6 py-4">
                                  <p className="font-bold text-stone-900">{u.businessName}</p>
                                  <p className="text-xs text-stone-500">{u.ownerName}</p>
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap">
                                  {username ? (
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-xs font-semibold text-stone-800">@{username}</span>
                                      <button
                                        onClick={() => copyToClipboard(username, `umkm_user_${u.id}`, 'Username')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title="Salin Username"
                                      >
                                        {copiedKey === `umkm_user_${u.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-stone-400">-</span>
                                  )}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap">
                                  {email ? (
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-xs text-stone-700">{email}</span>
                                      <button
                                        onClick={() => copyToClipboard(email, `umkm_email_${u.id}`, 'Email')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title="Salin Email"
                                      >
                                        {copiedKey === `umkm_email_${u.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-stone-400">-</span>
                                  )}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap">
                                  {pass ? (
                                    <div className="flex items-center gap-1">
                                      <code className="text-xs font-mono bg-emerald-50 font-bold px-2 py-0.5 rounded-lg border border-emerald-200 text-emerald-900">
                                        {revealed ? pass : '••••••••'}
                                      </code>
                                      <button
                                        onClick={() => toggleShowPassword(`umkm_${u.id}`)}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title={revealed ? 'Sembunyikan' : 'Tampilkan'}
                                      >
                                        {revealed ? <EyeOff size={13} /> : <Eye size={13} />}
                                      </button>
                                      <button
                                        onClick={() => copyToClipboard(pass, `umkm_pass_${u.id}`, 'Password')}
                                        className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
                                        title="Salin Password"
                                      >
                                        {copiedKey === `umkm_pass_${u.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                      </button>
                                    </div>
                                  ) : (
                                    <span
                                      className="text-[11px] text-stone-400"
                                      title="Akun lama: password dikelola Firebase Auth dan tidak dapat ditampilkan."
                                    >
                                      Tidak tersimpan
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                                      u.status === 'approved'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : u.status === 'rejected'
                                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                                          : 'bg-amber-50 text-amber-700 border-amber-200'
                                    }`}
                                  >
                                    {u.status === 'approved' ? 'Disetujui' : u.status === 'rejected' ? 'Ditolak' : 'Menunggu'}
                                  </span>
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap">
                                  {u.phone && <p className="text-xs text-stone-600">{u.phone}</p>}
                                  {u.instagram && <p className="text-[11px] text-emerald-600">@{u.instagram}</p>}
                                </td>
                                <td className="px-4 py-4 whitespace-nowrap text-xs text-stone-500">
                                  {u.createdAt
                                    ? new Date(u.createdAt).toLocaleDateString('id-ID', {
                                        day: 'numeric',
                                        month: 'short',
                                        year: 'numeric',
                                      })
                                    : '-'}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                  <button
                                    onClick={() => handleDeleteUmkm(u)}
                                    className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                    title="Hapus UMKM secara permanen"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'flagged_txs' && (
              <motion.div
                key="flagged_txs"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {transactions.filter(t => t.status === 'flagged' || t.status === 'flagged_offline').length === 0 ? (
                  <div className="p-16 text-center text-stone-500">
                    <p className="text-xl font-bold mb-2">Tidak ada transaksi flagged</p>
                    <p className="text-sm text-stone-400">Semua transaksi berjalan lancar tanpa terdeteksi anomali.</p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-stone-50/80 border-b border-stone-100">
                      <tr>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Detail Transaksi</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Token User</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Kategori & Berat</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Alasan Flagging</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Bukti Foto</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {transactions.filter(t => t.status === 'flagged' || t.status === 'flagged_offline').map(t => {
                        const review = reviews.find(r => r.txId === t.id);
                        return (
                          <tr key={t.id} className="hover:bg-stone-50/50 transition-colors">
                            <td className="px-8 py-6">
                              <div>
                                <p className="font-bold text-stone-900 leading-tight">Tx ID: {t.id}</p>
                                <p className="text-xs text-stone-400 mt-1">{t.createdAt ? new Date(t.createdAt).toLocaleString() : '-'}</p>
                              </div>
                            </td>
                            <td className="px-8 py-6">
                              <span className="font-mono text-sm bg-stone-100 px-3 py-1.5 rounded-lg">{t.userToken}</span>
                            </td>
                            <td className="px-8 py-6">
                              <p className="text-sm font-bold text-stone-800">{t.category}</p>
                              <p className="text-xs text-stone-500 font-medium">{t.weight} kg</p>
                            </td>
                            <td className="px-8 py-6">
                              <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded-full flex items-center gap-1.5 w-fit">
                                <AlertTriangle size={12} />
                                {review?.reason || (t.weight > 50 ? 'Berat melebihi 50kg' : 'Frekuensi transaksi tinggi')}
                              </span>
                            </td>
                            <td className="px-8 py-6">
                              {t.photoUrl ? (
                                <button onClick={() => setSelectedPhotoPreview({ image: t.photoUrl, user: t.userToken || 'User', title: `Bukti Transaksi ${t.id}`, date: t.createdAt ? new Date(t.createdAt).toLocaleString() : undefined })} className="text-emerald-600 hover:text-emerald-800 font-bold text-xs underline">Lihat Foto</button>
                              ) : (
                                <span className="text-stone-400 text-xs italic">Tanpa foto</span>
                              )}
                            </td>
                            <td className="px-8 py-6 text-right space-x-2">
                              <button
                                onClick={async () => {
                                  const ok = await feedback.confirm({
                                    title: 'Setujui Transaksi Flagged',
                                    message: 'Setujui transaksi ini dan kirimkan poin ke user?',
                                    confirmLabel: 'Setujui & Kirim Poin',
                                    tone: 'emerald',
                                  });
                                  if (ok) {
                                    handleApproveFlagged(t.id, t.userToken, t.category, t.weight, t.partnerUid);
                                  }
                                }}
                                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all shadow-sm"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => {
                                  handleRejectFlagged(t.id, t.userToken, t.category, t.weight, t.partnerUid);
                                }}
                                className="px-4 py-2 bg-red-100 text-red-600 rounded-xl text-xs font-bold hover:bg-red-200 transition-all shadow-sm"
                              >
                                Reject
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </motion.div>
            )}

            {activeTab === 'deposits' && (
              <motion.div
                key="activity"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                {manualDeposits.length === 0 && (
                  <div className="text-center py-32 bg-white rounded-[48px] border border-stone-100 shadow-sm">
                    <div className="w-24 h-24 bg-emerald-50 rounded-[40px] flex items-center justify-center mx-auto mb-6">
                      <CheckCircle className="text-emerald-200" size={64} />
                    </div>
                    <h3 className="text-xl font-display font-bold text-stone-900 mb-2">Belum ada setoran manual</h3>
                    <p className="text-stone-400 text-sm max-w-xs mx-auto">Pengguna belum mengajukan setoran manual atau data belum tercatat.</p>
                  </div>
                )}
                {manualDeposits.filter(d => d.status === 'Pending').length > 0 && (
                  <div className="space-y-4">
                    <div className="text-sm font-black uppercase tracking-widest text-amber-600">Permintaan Setoran Menunggu</div>
                    {manualDeposits.filter(d => d.status === 'Pending').map(d => (
                      <div key={d.id} className="bg-white p-8 rounded-[48px] border border-stone-100 shadow-xl flex flex-col md:flex-row gap-10">
                        <div className="w-full md:w-64 h-64 bg-stone-100 rounded-4xl overflow-hidden shrink-0 border-4 border-white shadow-inner">
                          {d.image ? (
                            <button onClick={() => setSelectedPhotoPreview({ image: d.image || '', user: d.displayName || d.userEmail || 'User', title: 'Bukti Setoran Manual', date: d.date })} className="w-full h-full block focus:outline-none">
                              <img src={d.image} alt="Waste Proof" className="w-full h-full object-cover" />
                            </button>
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-stone-300 bg-stone-50">
                              <ImageIcon size={64} className="mb-4 opacity-20" />
                              <p className="text-[10px] font-black uppercase tracking-widest">Tanpa Foto</p>
                            </div>
                          )}
                        </div>
                        <div className="flex-1 flex flex-col">
                          <div className="flex justify-between items-start mb-8">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                                <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Menunggu Verifikasi</p>
                              </div>
                              <h3 className="text-2xl font-display font-bold text-stone-900 mb-1">{d.displayName || 'User'}</h3>
                              <p className="text-xs text-stone-400 font-medium">{d.userEmail}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Diajukan Pada</p>
                              <p className="text-sm font-bold text-stone-700">{d.date}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-6 mb-10">
                            <div className="bg-stone-50 p-6 rounded-[28px] border border-stone-100">
                              <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                <MapPin size={12} className="text-blue-500" />
                                Lokasi TPA/TPU
                              </p>
                              <p className="text-base font-bold text-stone-800 leading-tight">{d.location || 'Lokasi tidak disertakan'}</p>
                            </div>
                            <div className="bg-emerald-50 p-6 rounded-[28px] border border-emerald-100">
                              <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                                <Coins size={12} className="text-amber-500" />
                                Imbalan Poin
                              </p>
                              <p className="text-2xl font-display font-black text-emerald-700">+{d.totalPoints?.toLocaleString()} NP</p>
                            </div>
                          </div>

                          <div className="flex gap-4 mt-auto">
                            <button
                              onClick={() => handleAction(d.userUid!, 'approve_deposit', d.id)}
                              className="flex-1 bg-emerald-600 text-white font-black text-xs uppercase tracking-widest py-5 rounded-3xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 active:scale-95 flex items-center justify-center gap-3"
                            >
                              <CheckCircle size={20} />
                              Setujui & Kirim Poin
                            </button>
                            <button
                              onClick={() => handleAction(d.userUid!, 'reject_deposit', d.id)}
                              className="px-8 bg-red-50 text-red-600 font-black text-xs uppercase tracking-widest py-5 rounded-3xl hover:bg-red-100 transition-all active:scale-95 flex items-center justify-center gap-3"
                            >
                              <XCircle size={20} />
                              Tolak
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {manualDeposits.filter(d => d.status !== 'Pending').length > 0 && (
                  <div className="bg-white rounded-[48px] border border-stone-100 shadow-sm p-8">
                    <h3 className="text-xl font-display font-bold text-stone-900 mb-6">Riwayat Setoran Manual</h3>
                    <div className="space-y-4">
                      {manualDeposits.filter(d => d.status !== 'Pending').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(d => (
                        <div key={d.id} className="flex items-center justify-between p-6 rounded-[28px] bg-stone-50 border border-stone-100 hover:bg-white hover:shadow-md transition-all">
                          <div className="flex items-center gap-6">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-inner ${d.status === 'Approved' ? 'bg-emerald-100 text-emerald-600' :
                              d.status === 'Rejected' ? 'bg-red-100 text-red-600' :
                                'bg-stone-200 text-stone-500'
                              }`}>
                              {d.status === 'Approved' ? <CheckCircle size={24} /> :
                                d.status === 'Rejected' ? <XCircle size={24} /> :
                                  <Clock size={24} />}
                            </div>
                            <div>
                              <h4 className="font-bold text-stone-900 text-base mb-1">{d.displayName || 'User'}</h4>
                              <p className="text-xs text-stone-500 font-medium">{d.userEmail} • {d.date}</p>
                              <p className="text-xs font-bold text-stone-400 mt-1">{d.location || 'Lokasi tidak tersedia'}</p>
                              {d.items && d.items.length > 0 && (
                                <p className="text-xs text-stone-400 mt-0.5">{d.items.map((i: any) => `${i.category} (${i.weight}kg)`).join(', ')}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-display font-black text-lg text-stone-900">{d.totalWeight?.toFixed(1)} kg</p>
                            <p className={`text-sm font-bold mt-1 ${d.status === 'Approved' ? 'text-emerald-600' :
                              d.status === 'Rejected' ? 'text-red-500' :
                                'text-stone-400'
                              }`}>
                              {d.status === 'Approved' ? `+${d.totalPoints?.toLocaleString()} NP` : d.status}
                            </p>
                            {d.image && (
                              <button onClick={() => setSelectedPhotoPreview({ image: d.image || '', user: d.displayName || d.userEmail || 'User', title: 'Riwayat Bukti Setoran', date: d.date })} className="text-[10px] uppercase font-black tracking-widest text-emerald-600 underline mt-1 block">Lihat Bukti</button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'claims' && (
              <motion.div
                key="claims"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="grid gap-6"
              >
                {allClaims.length === 0 && (
                  <div className="text-center py-32 bg-white rounded-[48px] border border-stone-100 shadow-sm col-span-full">
                    <div className="w-24 h-24 bg-blue-50 rounded-[40px] flex items-center justify-center mx-auto mb-6">
                      <Award className="text-blue-200" size={64} />
                    </div>
                    <h3 className="text-xl font-display font-bold text-stone-900 mb-2">Belum Ada Klaim</h3>
                    <p className="text-stone-400 text-sm max-w-xs mx-auto">Pengguna belum mengajukan klaim hadiah atau data belum tersedia di dashboard admin.</p>
                  </div>
                )}
                {allClaims.filter(c => c.status === 'Pending').length > 0 && (
                  <div className="space-y-4">
                    <div className="text-sm font-black uppercase tracking-widest text-amber-600">Klaim Menunggu</div>
                    {allClaims.filter(c => c.status === 'Pending').map(c => (
                      <div key={c.id} className="bg-white p-8 rounded-[40px] border border-stone-100 shadow-xl flex items-center justify-between">
                        <div className="flex items-center gap-8">
                          <div className="w-20 h-20 bg-emerald-50 rounded-[28px] flex items-center justify-center text-emerald-600 border border-emerald-100">
                            <Award size={40} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-md text-[10px] font-black uppercase tracking-widest">Reward Claim</span>
                              <span className="text-[10px] text-stone-400 font-bold">{c.date}</span>
                            </div>
                            <h3 className="text-2xl font-display font-bold text-stone-900 mb-1">{c.title}</h3>
                            <div className="flex items-center gap-2">
                              <p className="text-xs text-stone-500 font-medium">Oleh: <span className="text-stone-800 font-bold">{c.displayName || c.userEmail}</span></p>
                              <span className="text-stone-300">|</span>
                              <p className="text-xs text-stone-500 font-medium">{c.userEmail}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-10">
                          <div className="text-right">
                            <p className="text-[10px] text-stone-400 uppercase font-black tracking-widest mb-1">Harga Poin</p>
                            <p className="text-2xl font-display font-black text-red-500">-{c.points?.toLocaleString()} NP</p>
                          </div>
                          <div className="flex gap-3">
                            <button
                              onClick={() => handleAction(c.userUid!, 'approve_claim', c.id)}
                              className="p-5 bg-emerald-600 text-white rounded-3xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 active:scale-95"
                              title="Selesaikan Klaim"
                            >
                              <CheckCircle size={24} />
                            </button>
                            <button
                              onClick={() => handleAction(c.userUid!, 'reject_claim', c.id)}
                              className="p-5 bg-red-50 text-red-600 rounded-3xl hover:bg-red-100 transition-all active:scale-95"
                              title="Tolak Klaim"
                            >
                              <XCircle size={24} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {allClaims.filter(c => c.status !== 'Pending').length > 0 && (
                  <div className="bg-white rounded-[48px] border border-stone-100 shadow-sm p-8">
                    <h3 className="text-xl font-display font-bold text-stone-900 mb-6">Riwayat Klaim</h3>
                    <div className="space-y-4">
                      {allClaims.filter(c => c.status !== 'Pending').map(c => (
                        <div key={c.id} className="p-6 rounded-3xl border border-stone-100 bg-stone-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-stone-400">{c.displayName || c.userEmail}</p>
                            <h4 className="font-bold text-stone-900">{c.title}</h4>
                            <p className="text-xs text-stone-500 mt-1">{c.date}</p>
                            {c.voucherCode && (
                              <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                {c.voucherCode}
                                {c.umkmName ? <span className="font-sans font-bold text-stone-500">· {c.umkmName}</span> : null}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className={`text-sm font-black uppercase tracking-widest ${c.status === 'Success' ? 'text-emerald-600' : 'text-red-600'}`}>{c.status}</p>
                            <p className="text-xl font-display font-black text-stone-900 mt-2">-{c.points} NP</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'partner_activity' && (
              <motion.div
                key="partner-activity"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden"
              >
                {partnerActivityRows.length === 0 ? (
                  <div className="p-16 text-center">
                    <Activity size={48} className="text-stone-200 mx-auto mb-4" />
                    <p className="text-stone-400 font-bold">Belum ada aktivitas bank sampah.</p>
                    <p className="text-stone-400 text-xs mt-2">Transaksi partner akan tampil saat user mengajukan setoran atau petugas mencatat transaksi.</p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-stone-50/80 border-b border-stone-100">
                      <tr>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Bank Sampah</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Pengguna</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Setoran</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Bukti</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Tanggal</th>
                        <th className="px-8 py-6 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-50">
                      {partnerActivityRows.map((item) => {
                        const normalizedStatus = String(item.status || '').toLowerCase();
                        const proofUrl = normalizePhotoUrl(item.image || '');
                        const isApproved = normalizedStatus === 'approved';
                        const isRejected = normalizedStatus === 'rejected';
                        const isFlagged = normalizedStatus.includes('flagged');
                        const isPending = normalizedStatus.includes('pending');
                        return (
                          <tr key={item.id} className="hover:bg-stone-50/50 transition-colors">
                            <td className="px-8 py-5">
                              <p className="font-bold text-stone-800 text-sm">{item.partnerName}</p>
                              <p className="text-[10px] text-stone-400">{item.partnerEmail || 'Mitra terdaftar'}</p>
                            </td>
                            <td className="px-8 py-5">
                              <p className="font-bold text-stone-800 text-sm">{item.userName}</p>
                              <p className="text-[10px] text-stone-400">{item.userEmail}</p>
                            </td>
                            <td className="px-8 py-5">
                              <p className="font-display font-black text-lg text-stone-900">{Number(item.totalWeight || 0).toFixed(1)} kg</p>
                              <p className="text-xs text-stone-500 font-medium mt-1">
                                {item.items.map((i: any) => `${i.category || i.name} (${i.weight}kg)`).join(', ')}
                              </p>
                              <p className="text-xs font-black text-emerald-600 mt-1">+{Number(item.totalPoints || 0).toLocaleString()} NP</p>
                              {item.reason && (
                                <p className="text-[10px] text-red-500 font-bold mt-1">{item.reason}</p>
                              )}
                            </td>
                            <td className="px-8 py-5">
                              {item.image ? (
                                <button onClick={() => setSelectedPhotoPreview({ image: item.image, user: item.userName || item.userEmail || 'User', title: 'Bukti Setoran Bank Sampah', date: item.date ? new Date(item.date).toLocaleString('id-ID') : undefined })} className="inline-block group/thumb">
                                  <img
                                    src={proofUrl}
                                    alt="Bukti Setoran Bank Sampah"
                                    className="w-12 h-12 object-cover rounded-xl border border-stone-200 group-hover/thumb:scale-110 group-hover/thumb:shadow-md transition-all duration-200"
                                  />
                                </button>
                              ) : (
                                <span className="text-stone-300 text-xs italic">Tanpa foto</span>
                              )}
                            </td>
                            <td className="px-8 py-5">
                              <p className="text-xs text-stone-500 font-medium">
                                {item.date ? new Date(item.date).toLocaleString('id-ID') : '-'}
                              </p>
                            </td>
                            <td className="px-8 py-5">
                              <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${isApproved ? 'bg-emerald-100 text-emerald-700' :
                                isRejected ? 'bg-red-100 text-red-600' :
                                  isFlagged ? 'bg-orange-100 text-orange-700' :
                                    isPending ? 'bg-amber-100 text-amber-700' :
                                      'bg-stone-100 text-stone-600'
                                }`}>
                                {isApproved ? 'Diterima' :
                                  isRejected ? 'Ditolak' :
                                    isFlagged ? 'Flagged' :
                                      isPending ? 'Menunggu' : item.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </motion.div>
            )}

            {activeTab === 'activity' && (
              <motion.div
                key="activity-all"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-6"
              >
                {/* Header & Quick Stats */}
                <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          Audit Trail & Timeline
                        </span>
                        <span className="text-xs text-stone-400">· Real-time Sync</span>
                      </div>
                      <h2 className="text-xl font-display font-black text-stone-900">Semua Aktivitas Ekosistem</h2>
                      <p className="text-xs text-stone-500">Rekap riwayat seluruh aktivitas: Scan AI, Setoran Fisik, Misi Lingkungan, dan Penukaran Hadiah.</p>
                    </div>

                    {/* Quick Metric Pills */}
                    <div className="flex flex-wrap gap-2">
                      <div className="bg-stone-50 px-3.5 py-2 rounded-2xl border border-stone-200/70 text-center">
                        <p className="text-[10px] font-bold text-stone-400 uppercase">Total Log</p>
                        <p className="text-base font-display font-black text-stone-800">{allActivities.length}</p>
                      </div>
                      <div className="bg-blue-50 px-3.5 py-2 rounded-2xl border border-blue-100 text-center">
                        <p className="text-[10px] font-bold text-blue-500 uppercase">Scan AI</p>
                        <p className="text-base font-display font-black text-blue-700">
                          {allActivities.filter(a => a.type === 'Scan AI').length}
                        </p>
                      </div>
                      <div className="bg-emerald-50 px-3.5 py-2 rounded-2xl border border-emerald-100 text-center">
                        <p className="text-[10px] font-bold text-emerald-600 uppercase">Setoran</p>
                        <p className="text-base font-display font-black text-emerald-800">
                          {allActivities.filter(a => a.type === 'Setoran TPA' || (a.type as any) === 'Setoran Mitra').length}
                        </p>
                      </div>
                      <div className="bg-purple-50 px-3.5 py-2 rounded-2xl border border-purple-100 text-center">
                        <p className="text-[10px] font-bold text-purple-600 uppercase">Misi / Quiz</p>
                        <p className="text-base font-display font-black text-purple-800">
                          {allActivities.filter(a => (a.type as any) === 'Misi Lingkungan' || (a.type as any) === 'Quiz Komunitas').length}
                        </p>
                      </div>
                      <div className="bg-amber-50 px-3.5 py-2 rounded-2xl border border-amber-200 text-center">
                        <p className="text-[10px] font-bold text-amber-600 uppercase">Reward Juara</p>
                        <p className="text-base font-display font-black text-amber-800">
                          {allActivities.filter(a => a.type === 'Hadiah Juara' || Boolean((a as any).isLeaderboardBadge)).length}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-stone-100">
                    {/* Search Input */}
                    <div className="relative flex-1 max-w-md">
                      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                      <input
                        type="text"
                        value={activitySearchQuery}
                        onChange={(e) => setActivitySearchQuery(e.target.value)}
                        placeholder="Cari user, email, nama sampah, atau mitra..."
                        className="w-full pl-10 pr-8 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                      />
                      {activitySearchQuery && (
                        <button
                          onClick={() => setActivitySearchQuery('')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-xs cursor-pointer"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {/* Filter Pills */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                      {[
                        { id: 'all', label: 'Semua' },
                        { id: 'scan', label: 'Scan AI' },
                        { id: 'deposit', label: 'Setoran' },
                        { id: 'mission', label: 'Misi & Quiz' },
                        { id: 'leaderboard_reward', label: 'Reward Leaderboard' }
                      ].map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setActivityFilter(f.id as any)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activityFilter === f.id
                            ? 'bg-stone-900 text-white shadow-xs'
                            : 'bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900'
                            }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Activities Table Card */}
                <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
                  {filteredActivities.length === 0 ? (
                    <div className="p-16 text-center">
                      <BarChart3 size={48} className="text-stone-300 mx-auto mb-3" />
                      <p className="text-stone-700 font-bold text-base mb-1">Tidak ada aktivitas ditemukan</p>
                      <p className="text-stone-400 text-xs">Coba ubah kata kunci pencarian atau filter tipe aktivitas.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-stone-50 border-b border-stone-200/70">
                          <tr>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Pengguna</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Aktivitas</th>
                            {activityFilter !== 'leaderboard_reward' && (
                              <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Bukti Foto / Visual</th>
                            )}
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Tanggal & Waktu</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Mutasi Poin</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-500 uppercase tracking-wider">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 text-sm">
                          {filteredActivities.slice(0, 100).map((item, i) => {
                            const dateInfo = formatActivityDate(item.date);
                            const isOrganik = item.extra === 'Organik' || item.title?.toLowerCase().includes('banana') || item.title?.toLowerCase().includes('hotdog') || item.title?.toLowerCase().includes('buah') || item.title?.toLowerCase().includes('makanan');
                            const isPlastik = item.extra === 'Plastik' || item.title?.toLowerCase().includes('botol') || item.title?.toLowerCase().includes('bottle') || item.title?.toLowerCase().includes('bucket') || item.title?.toLowerCase().includes('pail');
                            const isKertas = item.extra === 'Kertas' || item.title?.toLowerCase().includes('buku') || item.title?.toLowerCase().includes('kardus') || item.title?.toLowerCase().includes('karton');
                            const isLogam = item.extra === 'Logam' || item.title?.toLowerCase().includes('logam') || item.title?.toLowerCase().includes('kaleng') || item.title?.toLowerCase().includes('besi');

                            return (
                              <tr key={`${item.id}-${i}`} className="hover:bg-stone-50/80 transition-colors">
                                {/* Pengguna */}
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0 uppercase">
                                      {(item.displayName || item.userEmail || 'U').substring(0, 2)}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-bold text-stone-900 text-xs sm:text-sm truncate max-w-[180px]">{item.displayName || item.userEmail}</p>
                                      <p className="text-[10px] text-stone-400 truncate max-w-[180px]">{item.userEmail}</p>
                                    </div>
                                  </div>
                                </td>

                                {/* Aktivitas */}
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.type === 'Scan AI' ? 'bg-blue-50 text-blue-600' :
                                      item.type === 'Setoran TPA' || (item.type as any) === 'Setoran Mitra' ? 'bg-emerald-50 text-emerald-600' :
                                        (item.type as any) === 'Misi Lingkungan' || (item.type as any) === 'Quiz Komunitas' ? 'bg-purple-50 text-purple-600' :
                                          (item.type as any) === 'Hadiah Juara' ? 'bg-amber-50 text-amber-600 border border-amber-200 shadow-xs' :
                                            'bg-amber-50 text-amber-600'
                                      }`}>
                                      {item.type === 'Scan AI' ? <Camera size={16} /> :
                                        item.type === 'Setoran TPA' || (item.type as any) === 'Setoran Mitra' ? <Recycle size={16} /> :
                                          (item.type as any) === 'Misi Lingkungan' || (item.type as any) === 'Quiz Komunitas' ? <Sparkles size={16} /> :
                                            (item.type as any) === 'Hadiah Juara' ? <Award size={17} className="text-amber-500 animate-pulse" /> :
                                              <Award size={16} />}
                                    </div>
                                    <div className="min-w-0">
                                      <span className={`text-[10px] font-black uppercase tracking-widest block ${(item.type as any) === 'Hadiah Juara' ? 'text-amber-600' : 'text-stone-400'
                                        }`}>{item.type}</span>
                                      <p className="font-bold text-stone-900 text-xs sm:text-sm truncate max-w-[200px]">{item.title}</p>
                                      {item.extra && (
                                        <p className="text-[10px] text-stone-500 font-medium truncate max-w-[200px]">{item.extra}</p>
                                      )}
                                    </div>
                                  </div>
                                </td>

                                {/* Bukti Foto / Visual — hanya tampil jika bukan tab reward leaderboard */}
                                {activityFilter !== 'leaderboard_reward' && (
                                  <td className="px-6 py-4">
                                    {(item as any).isLeaderboardBadge || (item.type as any) === 'Hadiah Juara' ? (
                                      <div className="flex items-center gap-1.5" title="Medali Penghargaan Juara Papan Peringkat">
                                        <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0 shadow-xs">
                                          <Award size={18} className="text-amber-500" />
                                        </div>
                                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md border border-amber-200">
                                          Medali Juara
                                        </span>
                                      </div>
                                    ) : item.image && item.image !== 'leaderboard_reward_badge' ? (
                                      <button
                                        onClick={() => setSelectedPhotoPreview({
                                          image: item.image || '',
                                          user: item.displayName || item.userEmail || 'User',
                                          title: item.title || item.type,
                                          date: item.date
                                        })}
                                        className="inline-block group/thumb cursor-pointer"
                                        title="Klik untuk memperbesar foto bukti"
                                      >
                                        <img
                                          src={normalizePhotoUrl(item.image)}
                                          alt="Bukti Foto"
                                          onError={(e) => {
                                            (e.target as HTMLElement).style.display = 'none';
                                          }}
                                          className="w-11 h-11 object-cover rounded-xl border-2 border-stone-200 group-hover/thumb:border-emerald-500 group-hover/thumb:scale-110 shadow-xs transition-all duration-200"
                                        />
                                      </button>
                                    ) : (
                                      <div className="flex items-center gap-1.5" title={item.type === 'Scan AI' ? 'Data arsip scan AI (foto kompresi lama tidak disimpan)' : 'Data tersimpan tanpa lampiran foto'}>
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${isOrganik ? 'bg-emerald-50 border-emerald-200 text-emerald-600' :
                                          isPlastik ? 'bg-blue-50 border-blue-200 text-blue-600' :
                                            isKertas ? 'bg-amber-50 border-amber-200 text-amber-600' :
                                              isLogam ? 'bg-slate-100 border-slate-200 text-slate-600' :
                                                'bg-stone-100 border-stone-200 text-stone-500'
                                          }`}>
                                          {isOrganik ? <Leaf size={15} /> :
                                            isPlastik ? <Recycle size={15} /> :
                                              isKertas ? <FileText size={15} /> :
                                                isLogam ? <Package size={15} /> :
                                                  <Camera size={15} />}
                                        </div>
                                        <span className="text-[10px] font-bold text-stone-400 bg-stone-100 px-2 py-0.5 rounded-md">
                                          {item.type === 'Scan AI' ? 'Arsip AI' : 'Arsip'}
                                        </span>
                                      </div>
                                    )}
                                  </td>
                                )}

                                {/* Tanggal & Waktu */}
                                <td className="px-6 py-4">
                                  <p className="text-xs font-bold text-stone-800">{dateInfo.date}</p>
                                  {dateInfo.time && (
                                    <p className="text-[10px] text-stone-400 font-medium">{dateInfo.time}</p>
                                  )}
                                </td>

                                {/* Poin */}
                                <td className="px-6 py-4">
                                  <p className={`font-display font-black text-sm sm:text-base ${item.type === 'Klaim Hadiah' ? 'text-rose-500' : 'text-emerald-600'
                                    }`}>
                                    {item.type === 'Klaim Hadiah' ? '-' : '+'}{Math.abs(item.points || 0).toLocaleString()} NP
                                  </p>
                                </td>

                                {/* Status */}
                                <td className="px-6 py-4">
                                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${item.status === 'Success' || item.status === 'Approved' ? 'bg-emerald-100 text-emerald-800' :
                                    item.status === 'Pending' ? 'bg-amber-100 text-amber-800' :
                                      item.status === 'Rejected' ? 'bg-rose-100 text-rose-700' :
                                        'bg-blue-100 text-blue-800'
                                    }`}>
                                    {item.status === 'Success' || item.status === 'Approved' ? (
                                      (item.type as any) === 'Hadiah Juara' ? 'Diklaim' : 'Diterima'
                                    ) :
                                      item.status === 'Pending' ? 'Menunggu' :
                                        item.status === 'Rejected' ? 'Ditolak' : item.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Footer Table Info */}
                  <div className="p-4 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                    <span>Menampilkan {Math.min(filteredActivities.length, 100)} dari {filteredActivities.length} aktivitas</span>
                    <span className="text-[11px] text-stone-400">Urut berdasarkan tanggal & waktu terbaru</span>
                  </div>
                </div>
              </motion.div>
            )}
            {activeTab === 'missions' && (
              <motion.div
                key="missions"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {/* Create Mission Form */}
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl p-10">
                  <h3 className="text-xl font-display font-bold text-stone-900 mb-8 flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
                      <Plus size={20} />
                    </div>
                    Buat Misi Baru
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Judul Misi</label>
                      <input
                        value={missionForm.title}
                        onChange={e => setMissionForm(p => ({ ...p, title: e.target.value }))}
                        placeholder="cth: Scan 3 Sampah Hari Ini"
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Deskripsi</label>
                      <textarea
                        value={missionForm.description}
                        onChange={e => setMissionForm(p => ({ ...p, description: e.target.value }))}
                        placeholder="Jelaskan cara menyelesaikan misi ini..."
                        rows={2}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-medium text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Tipe Misi</label>
                      <select
                        value={missionForm.type}
                        onChange={e => setMissionForm(p => ({ ...p, type: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="scan">Scan Sampah</option>
                        <option value="login">Login Harian</option>
                        <option value="read_article">Baca Artikel</option>
                        <option value="photo_proof">Upload Foto Bukti</option>
                        <option value="deposit">Setor Sampah</option>
                        <option value="quiz">Quiz Pengetahuan</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Target</label>
                      <input
                        type="number" min={1} max={10}
                        value={missionForm.target}
                        onChange={e => setMissionForm(p => ({ ...p, target: +e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Reward (NP)</label>
                      <input
                        type="number" min={50} step={50}
                        value={missionForm.rewardPoints}
                        onChange={e => setMissionForm(p => ({ ...p, rewardPoints: +e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    {/* Durasi baca — hanya untuk read_article */}
                    {missionForm.type === 'read_article' && (
                      <div className="col-span-2">
                        <div className="p-5 bg-purple-50 rounded-2xl border border-purple-100">
                          <label className="text-[10px] font-black text-purple-700 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <Clock size={12} /> Durasi Baca Minimum (menit)
                          </label>
                          <div className="flex items-center gap-4">
                            <input
                              type="number" min={1} max={30}
                              value={missionForm.minReadMinutes}
                              onChange={e => setMissionForm(p => ({ ...p, minReadMinutes: +e.target.value }))}
                              className="w-28 px-5 py-4 bg-white border border-purple-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-purple-500 text-center text-xl"
                            />
                            <div className="flex-1">
                              <p className="text-xs font-bold text-purple-700">Tombol "Selesai Baca" baru muncul setelah user membaca selama {missionForm.minReadMinutes} menit.</p>
                              <p className="text-[10px] text-purple-500 mt-1">Rekomendasi: 2–5 menit untuk artikel pendek, 5–10 menit untuk artikel panjang.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Form Input Soal & Jawaban Quiz — hanya untuk quiz */}
                    {missionForm.type === 'quiz' && (
                      <div className="col-span-2 space-y-6 p-6 bg-indigo-50/50 rounded-[32px] border border-indigo-100">
                        <div className="flex items-center justify-between border-b border-indigo-100 pb-4">
                          <h4 className="font-display font-bold text-indigo-900 text-sm flex items-center gap-2">
                            <span>🧠 Atur Pertanyaan & Kunci Jawaban</span>
                          </h4>
                          <button
                            type="button"
                            onClick={() => {
                              setQuizQuestions(p => [
                                ...p,
                                {
                                  id: 'q_' + Math.random().toString(36).substr(2, 9),
                                  question: '',
                                  options: { a: '', b: '', c: '', d: '' },
                                  correctAnswer: 'a',
                                  points: 10
                                } as any
                              ]);
                            }}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs hover:bg-indigo-700 transition-colors flex items-center gap-1.5"
                          >
                            <Plus size={14} /> Tambah Soal
                          </button>
                        </div>

                        {quizQuestions.map((q, idx) => (
                          <div key={q.id} className="p-5 bg-white rounded-2xl border border-indigo-100/50 space-y-4 shadow-sm relative">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-indigo-600 uppercase tracking-widest bg-indigo-100/50 px-3 py-1 rounded-lg">
                                Soal #{idx + 1}
                              </span>
                              {quizQuestions.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuizQuestions(p => p.filter(item => item.id !== q.id));
                                  }}
                                  className="text-red-500 hover:text-red-700 text-xs font-bold flex items-center gap-1"
                                >
                                  <Trash2 size={14} /> Hapus Soal
                                </button>
                              )}
                            </div>

                            <div>
                              <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-1">Pertanyaan / Soal</label>
                              <input
                                value={q.question}
                                onChange={e => {
                                  const text = e.target.value;
                                  setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, question: text } : item));
                                }}
                                placeholder="Tuliskan pertanyaan disini..."
                                className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl font-bold text-stone-800 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              {(['a', 'b', 'c', 'd'] as const).map(opt => (
                                <div key={opt}>
                                  <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-1">Pilihan {opt.toUpperCase()}</label>
                                  <input
                                    value={q.options[opt]}
                                    onChange={e => {
                                      const val = e.target.value;
                                      setQuizQuestions(prev => prev.map(item => item.id === q.id ? {
                                        ...item,
                                        options: { ...item.options, [opt]: val }
                                      } : item));
                                    }}
                                    placeholder={`Pilihan jawaban ${opt}...`}
                                    className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl font-medium text-stone-700 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                                  />
                                </div>
                              ))}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-1">Kunci Jawaban</label>
                                <select
                                  value={q.correctAnswer}
                                  onChange={e => {
                                    const val = e.target.value as 'a' | 'b' | 'c' | 'd';
                                    setQuizQuestions(prev => prev.map(item => item.id === q.id ? { ...item, correctAnswer: val } : item));
                                  }}
                                  className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl font-bold text-stone-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                                >
                                  <option value="a">A</option>
                                  <option value="b">B</option>
                                  <option value="c">C</option>
                                  <option value="d">D</option>
                                </select>
                              </div>
                              <div>
                                <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-1">Poin Soal ini</label>
                                <input
                                  type="number"
                                  value={(q as any).points || 10}
                                  onChange={e => {
                                    const val = parseInt(e.target.value) || 0;
                                    setQuizQuestions(prev => {
                                      const updated = prev.map(item => item.id === q.id ? { ...item, points: val } : item);
                                      const totalPoints = updated.reduce((acc, curr) => acc + ((curr as any).points || 0), 0);
                                      setMissionForm(prevForm => ({ ...prevForm, rewardPoints: totalPoints }));
                                      return updated;
                                    });
                                  }}
                                  className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl font-bold text-stone-800 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                              </div>
                            </div>
                          </div>
                        ))}

                        <div className="pt-4 border-t border-indigo-100">
                          <label className="text-[10px] font-black text-indigo-700 uppercase tracking-widest block mb-2 flex items-center gap-1">
                            <Clock size={12} /> Total Timer yang dibutuhkan (detik)
                          </label>
                          <input
                            type="number"
                            min={10}
                            value={quizTimeLimit}
                            onChange={e => setQuizTimeLimit(parseInt(e.target.value) || 300)}
                            className="w-full px-5 py-4 bg-white border border-indigo-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-indigo-500"
                            placeholder="cth: 300 (5 menit)"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Mulai</label>
                      <input
                        type="datetime-local"
                        value={missionForm.launchAt}
                        onChange={e => setMissionForm(p => ({ ...p, launchAt: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Berakhir</label>
                      <input
                        type="datetime-local"
                        value={missionForm.expiresAt}
                        onChange={e => setMissionForm(p => ({ ...p, expiresAt: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <button
                    disabled={savingMission || !missionForm.title.trim()}
                    onClick={async () => {
                      setSavingMission(true);
                      try {
                        const { createMission } = await import('../../services/missionService');
                        await createMission({
                          title: missionForm.title,
                          description: missionForm.description,
                          type: missionForm.type as any,
                          target: missionForm.target,
                          rewardPoints: missionForm.rewardPoints,
                          minReadMinutes: missionForm.type === 'read_article' ? missionForm.minReadMinutes : undefined,
                          questions: missionForm.type === 'quiz' ? quizQuestions : undefined,
                          timeLimitSeconds: missionForm.type === 'quiz' ? quizTimeLimit : undefined,
                          launchAt: new Date(missionForm.launchAt).toISOString(),
                          expiresAt: new Date(missionForm.expiresAt).toISOString(),
                          status: 'active',
                          createdAt: new Date().toISOString(),
                          icon: missionForm.type === 'quiz' ? '🧠' : '🎯',
                        });
                        setMissionForm(p => ({ ...p, title: '', description: '' }));
                        setQuizQuestions([
                          {
                            id: 'q_' + Math.random().toString(36).substr(2, 9),
                            question: '',
                            options: { a: '', b: '', c: '', d: '' },
                            correctAnswer: 'a',
                            points: 10
                          } as any
                        ]);
                        feedback.toast.success('Misi berhasil dibuat!');
                      } catch (e) {
                        feedback.toast.error('Gagal membuat misi.');
                      } finally {
                        setSavingMission(false);
                      }
                    }}
                    className="mt-8 w-full py-5 bg-emerald-600 text-white rounded-3xl font-black text-sm uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 disabled:opacity-30 flex items-center justify-center gap-3"
                  >
                    {savingMission ? <><Loader2 size={18} className="animate-spin" /> Menyimpan...</> : <><Plus size={18} /> Buat Misi</>}
                  </button>
                </div>

                {/* Mission List */}
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-sm p-10">
                  <h3 className="text-xl font-display font-bold text-stone-900 mb-6">Daftar Misi ({missions.length})</h3>
                  {missions.length === 0 ? (
                    <div className="text-center py-16 text-stone-400">
                      <Sparkles size={48} className="mx-auto mb-4 opacity-20" />
                      <p className="font-bold">Belum ada misi dibuat.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {missions.sort((a, b) => b.createdAt?.localeCompare(a.createdAt || '') || 0).map((m: any) => (
                        <div key={m.id} className="p-6 rounded-3xl border border-stone-100 bg-stone-50 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl ${m.status === 'active' ? 'bg-emerald-100' : m.status === 'expired' ? 'bg-stone-100' : 'bg-amber-100'
                              }`}>
                              {m.icon || '🎯'}
                            </div>
                            <div>
                              <h4 className="font-bold text-stone-800">{m.title}</h4>
                              <div className="flex items-center gap-3 mt-1">
                                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${m.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
                                  m.status === 'expired' ? 'bg-stone-200 text-stone-500' :
                                    'bg-amber-100 text-amber-700'
                                  }`}>{m.status}</span>
                                <span className="text-[10px] text-stone-400 font-bold">{m.type} · Target: {m.target} · +{m.rewardPoints} NP</span>
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={async () => {
                              const ok = await feedback.confirm({
                                title: 'Hapus Misi',
                                message: 'Hapus misi ini?',
                                confirmLabel: 'Hapus',
                                tone: 'danger',
                              });
                              if (!ok) return;
                              const { updateMissionStatus } = await import('../../services/missionService');
                              await updateMissionStatus(m.id, 'expired');
                              feedback.toast.info('Misi dinonaktifkan.');
                            }}
                            className="p-3 bg-red-50 text-red-500 rounded-2xl hover:bg-red-100 transition-colors"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
            {activeTab === 'articles' && (
              <motion.div
                key="articles"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {/* Form Tambah Modul Edukasi */}
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl p-10">
                  <h3 className="text-xl font-display font-bold text-stone-900 mb-8 flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
                      <BookOpen size={20} />
                    </div>
                    Tambah Modul Edukasi
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    {/* Tipe Konten: Teks Modul vs PDF Google Drive */}
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Tipe Konten Modul</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setArticleForm(p => ({ ...p, contentType: 'text' }))}
                          className={`py-3.5 px-4 rounded-2xl border-2 text-xs font-black transition-all cursor-pointer ${
                            articleForm.contentType === 'text'
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                              : 'bg-stone-50 border-stone-200 text-stone-500 hover:border-stone-300'
                          }`}
                        >
                          Teks Modul Terstruktur
                        </button>
                        <button
                          type="button"
                          onClick={() => setArticleForm(p => ({ ...p, contentType: 'pdf' }))}
                          className={`py-3.5 px-4 rounded-2xl border-2 text-xs font-black transition-all cursor-pointer ${
                            articleForm.contentType === 'pdf'
                              ? 'bg-blue-50 border-blue-500 text-blue-800'
                              : 'bg-stone-50 border-stone-200 text-stone-500 hover:border-stone-300'
                          }`}
                        >
                          PDF Google Drive
                        </button>
                      </div>
                    </div>

                    {/* Kelas / Track & Level */}
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Kelas / Track</label>
                      <select
                        value={articleForm.trackId}
                        onChange={e => setArticleForm(p => ({ ...p, trackId: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option value="track-dasar-pilah">Kelas 1: Dasar Pilah Sampah &amp; Kode Plastik</option>
                        <option value="track-organik-zerowaste">Kelas 2: Pengolahan Organik &amp; Zero-Waste</option>
                        <option value="track-b3-sirkular">Kelas 3: Limbah B3 &amp; Ekonomi Sirkular</option>
                        <option value="track-komunitas-pdf">Materi Tambahan &amp; Dokumen PDF</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Level</label>
                        <select
                          value={articleForm.trackLevel}
                          onChange={e => setArticleForm(p => ({ ...p, trackLevel: e.target.value as 'Pemula' | 'Menengah' | 'Lanjutan' }))}
                          className="w-full px-4 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        >
                          <option value="Pemula">Pemula</option>
                          <option value="Menengah">Menengah</option>
                          <option value="Lanjutan">Lanjutan</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Urutan</label>
                        <input
                          type="number"
                          min={1}
                          value={articleForm.moduleOrder}
                          onChange={e => setArticleForm(p => ({ ...p, moduleOrder: Math.max(1, Number(e.target.value) || 1) }))}
                          className="w-full px-4 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        />
                      </div>
                    </div>

                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Judul Modul</label>
                      <input
                        value={articleForm.title}
                        onChange={e => setArticleForm(p => ({ ...p, title: e.target.value }))}
                        placeholder="cth: Cara Memilah Botol PET Sebelum Disetor"
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Ringkasan (Excerpt)</label>
                      <input
                        value={articleForm.excerpt}
                        onChange={e => setArticleForm(p => ({ ...p, excerpt: e.target.value }))}
                        placeholder="Deskripsi singkat modul..."
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-medium text-stone-700 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    {articleForm.contentType === 'text' ? (
                      <div className="col-span-2">
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Isi Materi Modul <span className="text-red-400">*</span></label>
                        <textarea
                          rows={6}
                          value={articleForm.content}
                          onChange={e => setArticleForm(p => ({ ...p, content: e.target.value }))}
                          placeholder="Tulis materi di sini. Gunakan **teks tebal** untuk poin penting dan baris diawali '- ' untuk daftar."
                          className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-medium text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500 text-sm leading-relaxed"
                        />
                      </div>
                    ) : (
                      /* Input URL PDF Google Drive */
                      <div className="col-span-2">
                        <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">URL PDF Google Drive <span className="text-red-400">*</span></label>
                        <div className="flex items-center gap-3 bg-stone-50 border-2 border-stone-200 rounded-2xl px-5 py-4 focus-within:border-blue-400 transition-colors">
                          <BookOpen size={20} className="text-stone-400 shrink-0" />
                          <input
                            value={articleForm.pdfUrl}
                            onChange={e => setArticleForm(p => ({ ...p, pdfUrl: e.target.value }))}
                            placeholder="https://drive.google.com/file/d/..."
                            className="flex-1 bg-transparent outline-none font-medium text-stone-700 placeholder:text-stone-300 text-sm"
                          />
                          {articleForm.pdfUrl && (
                            <button type="button" onClick={() => setArticleForm(p => ({ ...p, pdfUrl: '' }))}
                              className="p-1.5 bg-red-50 text-red-400 rounded-lg hover:bg-red-100">
                              <X size={14} />
                            </button>
                          )}
                        </div>
                        {/* Panduan Google Drive */}
                        <div className="mt-3 p-4 bg-blue-50 rounded-2xl border border-blue-100 space-y-1.5">
                          <p className="text-[10px] font-black text-blue-700 uppercase tracking-widest">Cara dapat link Google Drive:</p>
                          <ol className="text-[10px] text-blue-600 space-y-1 list-decimal list-inside leading-relaxed">
                            <li>Upload PDF ke Google Drive</li>
                            <li>Klik kanan file → <strong>Share</strong></li>
                            <li>Ubah akses ke <strong>"Anyone with the link"</strong></li>
                            <li>Klik <strong>Copy link</strong> → paste di sini</li>
                          </ol>
                          <p className="text-[10px] text-blue-500 mt-2">Format: <span className="font-mono">https://drive.google.com/file/d/ID_FILE/view</span></p>
                        </div>
                        {/* Preview link jika valid */}
                        {articleForm.pdfUrl.includes('drive.google.com') && (
                          <div className="mt-2 flex items-center gap-2 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                            <CheckCircle size={14} className="text-emerald-600 shrink-0" />
                            <p className="text-[10px] font-bold text-emerald-700">Link Google Drive terdeteksi ✓</p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Tips Praktis di Rumah (Opsional)</label>
                      <input
                        value={articleForm.tips}
                        onChange={e => setArticleForm(p => ({ ...p, tips: e.target.value }))}
                        placeholder="cth: Bilas dan keringkan botol plastik sebelum disetor ke Bank Sampah."
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-medium text-stone-700 outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">URL Video YouTube Edukasi (Opsional)</label>
                      <input
                        value={articleForm.youtubeUrl}
                        onChange={e => setArticleForm(p => ({ ...p, youtubeUrl: e.target.value }))}
                        placeholder="cth: https://www.youtube.com/watch?v=4ExqoNCyNbc"
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-medium text-stone-700 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Penulis</label>
                      <input
                        value={articleForm.author}
                        onChange={e => setArticleForm(p => ({ ...p, author: e.target.value }))}
                        placeholder="cth: Tim NeuroCycle"
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Waktu Baca</label>
                      <input
                        value={articleForm.readTime}
                        onChange={e => setArticleForm(p => ({ ...p, readTime: e.target.value }))}
                        placeholder="cth: 5 min"
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Icon</label>
                      <select
                        value={articleForm.icon}
                        onChange={e => setArticleForm(p => ({ ...p, icon: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Recycle">Recycle</option>
                        <option value="Leaf">Leaf</option>
                        <option value="Droplets">Droplets</option>
                        <option value="TrendingDown">TrendingDown</option>
                        <option value="Sprout">Sprout</option>
                        <option value="Trees">Trees</option>
                        <option value="AlertTriangle">AlertTriangle</option>
                        <option value="Lightbulb">Lightbulb</option>
                        <option value="ShoppingBag">ShoppingBag</option>
                        <option value="Zap">Zap</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-stone-400 uppercase tracking-widest block mb-2">Warna</label>
                      <select
                        value={articleForm.color}
                        onChange={e => setArticleForm(p => ({ ...p, color: e.target.value }))}
                        className="w-full px-5 py-4 bg-stone-50 border border-stone-200 rounded-2xl font-bold text-stone-800 outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="emerald">Emerald (Hijau)</option>
                        <option value="blue">Blue (Biru)</option>
                        <option value="amber">Amber (Kuning)</option>
                        <option value="red">Red (Merah)</option>
                        <option value="indigo">Indigo (Ungu)</option>
                        <option value="rose">Rose (Pink)</option>
                        <option value="teal">Teal (Tosca)</option>
                        <option value="green">Green (Hijau Tua)</option>
                      </select>
                    </div>
                    <div className="col-span-2 flex items-center gap-4 p-4 bg-stone-50 rounded-2xl border border-stone-200">
                      <label className="text-sm font-bold text-stone-700 flex-1">Langsung Publish?</label>
                      <button
                        type="button"
                        onClick={() => setArticleForm(p => ({ ...p, isPublished: !p.isPublished }))}
                        className={`w-14 h-7 rounded-full transition-colors relative ${articleForm.isPublished ? 'bg-emerald-500' : 'bg-stone-300'
                          }`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-all shadow-sm ${articleForm.isPublished ? 'left-8' : 'left-1'
                          }`} />
                      </button>
                    </div>
                  </div>
                  <button
                    disabled={
                      savingArticle ||
                      !articleForm.title.trim() ||
                      (articleForm.contentType === 'pdf' ? !articleForm.pdfUrl.trim() : !articleForm.content.trim())
                    }
                    onClick={async () => {
                      if (articleForm.contentType === 'pdf' && !articleForm.pdfUrl.trim()) {
                        feedback.toast.warning('Masukkan URL PDF Google Drive terlebih dahulu!');
                        return;
                      }
                      if (articleForm.contentType === 'text' && !articleForm.content.trim()) {
                        feedback.toast.warning('Masukkan isi materi modul terlebih dahulu!');
                        return;
                      }
                      setSavingArticle(true);
                      try {
                        const { uploadArticle } = await import('../../services/missionService');
                        let pdfUrl = articleForm.pdfUrl.trim();
                        if (articleForm.contentType === 'pdf') {
                          const match = pdfUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
                          if (match) {
                            pdfUrl = `https://drive.google.com/file/d/${match[1]}/preview`;
                          }
                        }
                        let videoObj: { title: string; channel: string; youtubeId: string; duration: string } | undefined;
                        const ytMatch = articleForm.youtubeUrl.trim().match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
                        if (ytMatch) {
                          videoObj = {
                            title: `Video Pendukung: ${articleForm.title}`,
                            channel: articleForm.author || 'YouTube Edukasi',
                            youtubeId: ytMatch[1],
                            duration: 'Video',
                          };
                        }
                        await uploadArticle({
                          title: articleForm.title,
                          excerpt: articleForm.excerpt,
                          content: articleForm.contentType === 'text' ? articleForm.content : '',
                          author: articleForm.author || 'Tim Edukasi NeuroCycle',
                          readTime: articleForm.readTime,
                          icon: articleForm.icon,
                          color: articleForm.color,
                          isPublished: articleForm.isPublished,
                          contentType: articleForm.contentType,
                          ...(articleForm.contentType === 'pdf' ? { pdfUrl } : {}),
                          trackId: articleForm.trackId,
                          trackLevel: articleForm.trackLevel,
                          moduleOrder: articleForm.moduleOrder,
                          ...(articleForm.tips.trim() ? { tips: articleForm.tips.trim() } : {}),
                          ...(videoObj ? { video: videoObj } : {}),
                          createdAt: new Date().toISOString(),
                        });
                        setArticleForm({
                          title: '',
                          excerpt: '',
                          content: '',
                          contentType: 'pdf',
                          trackId: 'track-komunitas-pdf',
                          trackLevel: 'Pemula',
                          moduleOrder: 4,
                          tips: '',
                          youtubeUrl: '',
                          author: '',
                          readTime: '3 mnt',
                          icon: 'Recycle',
                          color: 'emerald',
                          isPublished: true,
                          pdfUrl: '',
                        });
                        feedback.toast.success('Modul edukasi berhasil disimpan!');
                      } catch (e) {
                        console.error(e);
                        feedback.toast.error('Gagal menyimpan modul edukasi.');
                      } finally {
                        setSavingArticle(false);
                      }
                    }}
                    className="mt-8 w-full py-5 bg-blue-600 text-white rounded-3xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 disabled:opacity-30 flex items-center justify-center gap-3"
                  >
                    {savingArticle ? <><Loader2 size={18} className="animate-spin" /> Menyimpan...</> : <><Plus size={18} /> Simpan Modul</>}
                  </button>
                </div>

                {/* Daftar Artikel */}
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-sm p-10">
                  <h3 className="text-xl font-display font-bold text-stone-900 mb-6">Daftar Artikel ({firestoreArticles.length})</h3>
                  {firestoreArticles.length === 0 ? (
                    <div className="text-center py-16 text-stone-400">
                      <BookOpen size={48} className="mx-auto mb-4 opacity-20" />
                      <p className="font-bold">Belum ada artikel. Tambahkan artikel pertama!</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {firestoreArticles.map((a: any) => (
                        <div key={a.id} className="p-6 rounded-3xl border border-stone-100 bg-stone-50 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${a.isPublished ? 'bg-blue-100 text-blue-600' : 'bg-stone-200 text-stone-400'
                              }`}>
                              <BookOpen size={20} />
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-bold text-stone-800 truncate">{a.title}</h4>
                              <div className="flex items-center gap-2 flex-wrap mt-1">
                                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${a.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-500'
                                  }`}>
                                  {a.isPublished ? 'Published' : 'Draft'}
                                </span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                                  {a.contentType === 'text' ? 'Teks' : 'PDF'}
                                </span>
                                {a.trackLevel && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                                    {a.trackLevel}
                                  </span>
                                )}
                                <span className="text-[10px] text-stone-400 font-bold">{a.author} · {a.readTime}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={async () => {
                                const { toggleArticlePublish } = await import('../../services/missionService');
                                await toggleArticlePublish(a.id, !a.isPublished);
                              }}
                              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-colors ${a.isPublished
                                ? 'bg-amber-50 text-amber-600 hover:bg-amber-100'
                                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                                }`}
                            >
                              {a.isPublished ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              onClick={async () => {
                                const ok = await feedback.confirm({
                                  title: 'Hapus Artikel',
                                  message: 'Hapus artikel ini secara permanen?',
                                  confirmLabel: 'Hapus',
                                  tone: 'danger',
                                });
                                if (!ok) return;
                                const { deleteArticle } = await import('../../services/missionService');
                                await deleteArticle(a.id);
                                feedback.toast.info('Artikel berhasil dihapus.');
                              }}
                              className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
            {activeTab === 'mission_activity' && (() => {
              const enriched = allMissionProgress
                .filter(p => p.current > 0 || p.completed || p.proofStatus === 'pending_review')
                .map(p => {
                  const u = users.find(u => u.uid === p.userId);
                  const m = missions.find(m => m.id === p.missionId);
                  return { ...p, user: u, mission: m };
                })
                .filter(p => p.mission)
                .sort((a, b) => {
                  // Pending review selalu di atas
                  if (a.proofStatus === 'pending_review' && b.proofStatus !== 'pending_review') return -1;
                  if (b.proofStatus === 'pending_review' && a.proofStatus !== 'pending_review') return 1;
                  return (b.startedAt || '').localeCompare(a.startedAt || '');
                });

              const pendingProofs = enriched.filter(p => p.proofStatus === 'pending_review');
              const others = enriched.filter(p => p.proofStatus !== 'pending_review');

              return (
                <motion.div key="mission_activity" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">

                  {/* Foto Bukti Menunggu Review */}
                  {pendingProofs.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                        <p className="text-sm font-black uppercase tracking-widest text-orange-600">Foto Bukti Menunggu Verifikasi ({pendingProofs.length})</p>
                      </div>
                      {pendingProofs.map((p: any, i: number) => (
                        <div key={i} className="bg-white p-6 rounded-[40px] border-2 border-orange-200 shadow-xl">
                          <div className="flex items-start gap-6">
                            {/* Foto bukti */}
                            <button
                              onClick={() => setSelectedProof({ image: p.pendingProofImage, user: p.user?.displayName || 'User', mission: p.mission?.title || '' })}
                              className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-orange-200 hover:border-orange-500 transition-colors shrink-0"
                            >
                              <img src={p.pendingProofImage} alt="Bukti" className="w-full h-full object-cover" />
                            </button>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-lg">{p.mission?.icon || '🎯'}</span>
                                <p className="font-bold text-stone-800">{p.mission?.title}</p>
                              </div>
                              <p className="text-xs text-stone-500 mb-1">{p.user?.displayName} · {p.user?.email}</p>
                              <p className="text-[10px] text-stone-400">Progress saat ini: {p.current}/{p.target}</p>
                              <div className="flex gap-3 mt-4">
                                <button
                                  onClick={async () => {
                                    const u = users.find(u => u.uid === p.userId);
                                    const { approvePhotoProof } = await import('../../services/missionService');
                                    await approvePhotoProof(p.userId, p.missionId, p.current, p.target, p.pendingProofImage, u?.notifications || []);
                                  }}
                                  className="flex-1 py-3 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-200"
                                >
                                  <CheckCircle size={16} /> Setujui
                                </button>
                                <button
                                  onClick={async () => {
                                    const u = users.find(u => u.uid === p.userId);
                                    const { rejectPhotoProof } = await import('../../services/missionService');
                                    await rejectPhotoProof(p.userId, p.missionId, u?.notifications || []);
                                  }}
                                  className="flex-1 py-3 bg-red-50 text-red-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-red-100 transition-all flex items-center justify-center gap-2"
                                >
                                  <XCircle size={16} /> Tolak
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Semua Aktivitas Misi */}
                  <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden">
                    {others.length === 0 && pendingProofs.length === 0 ? (
                      <div className="p-16 text-center">
                        <Award size={48} className="text-stone-200 mx-auto mb-4" />
                        <p className="text-stone-400 font-bold">Belum ada aktivitas misi.</p>
                      </div>
                    ) : others.length === 0 ? (
                      <div className="p-10 text-center text-stone-400 text-sm">Tidak ada aktivitas lain.</div>
                    ) : (
                      <table className="w-full text-left">
                        <thead className="bg-stone-50/80 border-b border-stone-100">
                          <tr>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Pengguna</th>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Misi</th>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Detail</th>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Progress</th>
                            <th className="px-6 py-5 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-50">
                          {others.map((p: any, i: number) => (
                            <tr key={i} className="hover:bg-stone-50/50 transition-colors">
                              <td className="px-6 py-5">
                                <p className="font-bold text-stone-800 text-sm">{p.user?.displayName || 'Unknown'}</p>
                                <p className="text-[10px] text-stone-400">{p.user?.email}</p>
                              </td>
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-2">
                                  <span className="text-lg">{p.mission?.icon || '🎯'}</span>
                                  <div>
                                    <p className="font-bold text-stone-800 text-sm">{p.mission?.title}</p>
                                    <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${p.mission?.type === 'scan' ? 'bg-emerald-100 text-emerald-700' :
                                      p.mission?.type === 'read_article' ? 'bg-purple-100 text-purple-700' :
                                        p.mission?.type === 'photo_proof' ? 'bg-orange-100 text-orange-700' :
                                          p.mission?.type === 'deposit' ? 'bg-teal-100 text-teal-700' :
                                            'bg-blue-100 text-blue-700'
                                      }`}>{p.mission?.type}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                {p.mission?.type === 'read_article' && p.articlesRead?.length > 0 && (
                                  <div className="space-y-1">
                                    {p.articlesRead.map((aid: string, idx: number) => (
                                      <p key={idx} className="text-[10px] text-purple-600 font-bold flex items-center gap-1">
                                        <BookOpen size={10} /> Artikel #{idx + 1}
                                      </p>
                                    ))}
                                  </div>
                                )}
                                {(() => {
                                  // Kumpulkan bukti foto untuk misi yang melibatkan bukti:
                                  // upload foto, scan sampah, dan setor sampah.
                                  const proofImgs: string[] = [];
                                  if (p.mission?.type === 'photo_proof') {
                                    proofImgs.push(...(p.proofImages || []));
                                    if (p.pendingProofImage) proofImgs.push(p.pendingProofImage);
                                  }
                                  if (p.mission?.type === 'scan') {
                                    (p.user?.scanHistory || []).slice(0, 4).forEach((s: any) => {
                                      const img = normalizePhotoUrl(s.image || s.photoUrl || s.thumbnailBase64 || '');
                                      if (img) proofImgs.push(img);
                                    });
                                  }
                                  if (p.mission?.type === 'deposit') {
                                    (p.user?.depositHistory || []).slice(0, 4).forEach((d: any) => {
                                      const img = normalizePhotoUrl(d.image || d.photoUrl || d.proofImage || '');
                                      if (img) proofImgs.push(img);
                                    });
                                  }
                                  const uniqueImgs = Array.from(new Set(proofImgs.filter(Boolean)));
                                  if (uniqueImgs.length === 0) return null;
                                  return (
                                    <div className="flex gap-2 flex-wrap">
                                      {uniqueImgs.map((img: string, idx: number) => (
                                        <button key={idx}
                                          onClick={() => setSelectedProof({ image: img, user: p.user?.displayName || 'User', mission: p.mission?.title || '' })}
                                          className="w-10 h-10 rounded-xl overflow-hidden border-2 border-emerald-200 hover:border-emerald-500 transition-colors"
                                          title="Lihat bukti foto">
                                          <img src={img} alt="Bukti" className="w-full h-full object-cover" />
                                        </button>
                                      ))}
                                    </div>
                                  );
                                })()}
                                {p.mission?.type === 'scan' && <p className="text-[10px] text-emerald-600 font-bold mt-1">{p.current}x scan</p>}
                                {p.mission?.type === 'deposit' && <p className="text-[10px] text-teal-600 font-bold mt-1">{p.current}x setor</p>}
                                {p.mission?.type === 'login' && <p className="text-[10px] text-blue-600 font-bold">Login ✓</p>}
                                {p.mission?.type === 'photo_proof' && ((p.proofImages?.length || 0) > 0 || !!p.pendingProofImage) && (
                                  <p className="text-[10px] text-orange-600 font-bold mt-1">Bukti foto</p>
                                )}
                              </td>
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 w-20 bg-stone-100 rounded-full overflow-hidden">
                                    <div className="h-full bg-emerald-500 rounded-full"
                                      style={{ width: `${Math.min((p.current / p.target) * 100, 100)}%` }} />
                                  </div>
                                  <span className="text-xs font-bold text-stone-600">{p.current}/{p.target}</span>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${p.claimed ? 'bg-emerald-100 text-emerald-700' :
                                  p.completed ? 'bg-amber-100 text-amber-700' :
                                    'bg-stone-100 text-stone-500'
                                  }`}>
                                  {p.claimed ? 'Diklaim' : p.completed ? 'Selesai' : 'Berjalan'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </motion.div>
              );
            })()}
            {activeTab === 'rewards' && (
              <motion.div
                key="rewards"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Suspense fallback={<LazyFallback />}>
                  <RewardManagement />
                </Suspense>
              </motion.div>
            )}

            {activeTab === 'leaderboard_rewards' && (
              <motion.div
                key="leaderboard_rewards"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white rounded-[48px] border border-stone-100 shadow-xl p-6 sm:p-8"
              >
                <div className="mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Trophy size={20} />
                    </div>
                    <div>
                      <h3 className="text-xl font-display font-black text-stone-900">Pengaturan Bonus Leaderboard</h3>
                      <p className="text-xs text-stone-500 mt-0.5">Kelola besaran bonus poin untuk Top 3 peringkat Scanner, Kolektor, dan Kuis.</p>
                    </div>
                  </div>
                </div>
                <Suspense fallback={<LazyFallback />}>
                  <LeaderboardRewardSettings />
                </Suspense>
              </motion.div>
            )}

            {activeTab === 'error_logs' && (
              <motion.div
                key="error_logs"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-white rounded-[48px] border border-stone-100 shadow-xl overflow-hidden">
                  <div className="p-8 border-b border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                      <h2 className="text-2xl font-display font-black text-stone-900">Error Logs</h2>
                      <p className="text-xs text-stone-400 font-bold mt-1">Monitor dan kelola error yang tercatat di sistem.</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2 bg-stone-50 rounded-2xl p-1.5 border border-stone-100">
                        <Filter size={16} className="text-stone-400 ml-2" />
                        <select
                          value={errorLogFilter}
                          onChange={e => setErrorLogFilter(e.target.value as any)}
                          className="bg-transparent text-xs font-black uppercase tracking-widest text-stone-700 outline-none px-2 py-2"
                        >
                          <option value="all">Semua Severity</option>
                          <option value="CRITICAL">Critical</option>
                          <option value="ERROR">Error</option>
                          <option value="WARNING">Warning</option>
                          <option value="INFO">Info</option>
                        </select>
                      </div>
                      <div className="flex items-center gap-2 bg-stone-50 rounded-2xl p-1.5 border border-stone-100">
                        <select
                          value={errorLogStatus}
                          onChange={e => setErrorLogStatus(e.target.value as any)}
                          className="bg-transparent text-xs font-black uppercase tracking-widest text-stone-700 outline-none px-2 py-2"
                        >
                          <option value="all">Semua Status</option>
                          <option value="unresolved">Unresolved</option>
                          <option value="acknowledged">Acknowledged</option>
                          <option value="fixed">Fixed</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-6 bg-stone-50/50 border-b border-stone-100">
                    <div className="bg-white rounded-2xl p-4 border border-stone-100 text-center">
                      <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Total</p>
                      <p className="text-2xl font-display font-black text-stone-900">{errorLogStats.total}</p>
                    </div>
                    <div className="bg-red-50 rounded-2xl p-4 border border-red-100 text-center">
                      <p className="text-[10px] font-black text-red-500 uppercase tracking-widest mb-1">Critical</p>
                      <p className="text-2xl font-display font-black text-red-600">{errorLogStats.CRITICAL}</p>
                    </div>
                    <div className="bg-orange-50 rounded-2xl p-4 border border-orange-100 text-center">
                      <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest mb-1">Error</p>
                      <p className="text-2xl font-display font-black text-orange-600">{errorLogStats.ERROR}</p>
                    </div>
                    <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 text-center">
                      <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-1">Warning</p>
                      <p className="text-2xl font-display font-black text-amber-600">{errorLogStats.WARNING}</p>
                    </div>
                    <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100 text-center">
                      <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-1">Unresolved</p>
                      <p className="text-2xl font-display font-black text-blue-600">{errorLogStats.unresolved}</p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    {filteredErrorLogs.length === 0 ? (
                      <div className="p-16 text-center text-stone-500">
                        <Bug size={48} className="mx-auto mb-4 text-stone-300" />
                        <p className="text-xl font-bold mb-2">Tidak ada error logs</p>
                        <p className="text-sm text-stone-400">Belum ada error yang tercatat atau filter tidak menghasilkan data.</p>
                      </div>
                    ) : (
                      <table className="w-full text-left">
                        <thead className="bg-stone-50/80 border-b border-stone-100">
                          <tr>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Severity</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Type</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Message</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Context</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Function</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Count</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest">Status</th>
                            <th className="px-6 py-4 text-[10px] font-black text-stone-400 uppercase tracking-widest text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-50">
                          {filteredErrorLogs.map((log: any) => (
                            <tr key={log.id} className="hover:bg-stone-50/50 transition-colors">
                              <td className="px-6 py-4">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${log.severity === 'CRITICAL' ? 'bg-red-100 text-red-600 border-red-200' :
                                  log.severity === 'ERROR' ? 'bg-orange-100 text-orange-600 border-orange-200' :
                                    log.severity === 'WARNING' ? 'bg-amber-100 text-amber-600 border-amber-200' :
                                      'bg-blue-100 text-blue-600 border-blue-200'
                                  }`}>
                                  {log.severity}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs font-bold text-stone-700 font-mono">{log.type}</span>
                              </td>
                              <td className="px-6 py-4">
                                <p className="text-xs font-semibold text-stone-800 max-w-xs truncate" title={log.message}>{log.message}</p>
                                {log.metadata?.errorMessage && (
                                  <p className="text-[10px] text-stone-400 mt-1 truncate max-w-xs" title={log.metadata.errorMessage}>{log.metadata.errorMessage}</p>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs font-medium text-stone-500">{log.context}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs font-mono text-stone-500">{log.functionName}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className="text-xs font-black text-stone-800">{log.count || 1}</span>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${log.status === 'fixed' ? 'bg-emerald-100 text-emerald-600 border-emerald-200' :
                                  log.status === 'acknowledged' ? 'bg-blue-100 text-blue-600 border-blue-200' :
                                    'bg-red-100 text-red-600 border-red-200'
                                  }`}>
                                  {log.status || 'unresolved'}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  {log.status !== 'acknowledged' && (
                                    <button
                                      onClick={() => handleUpdateErrorLogStatus(log.id, 'acknowledged')}
                                      className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-blue-200 hover:bg-blue-100 transition-all"
                                    >
                                      Ack
                                    </button>
                                  )}
                                  {log.status !== 'fixed' && (
                                    <button
                                      onClick={() => handleUpdateErrorLogStatus(log.id, 'fixed')}
                                      className="px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-emerald-200 hover:bg-emerald-100 transition-all"
                                    >
                                      Fix
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Modal Preview Foto Aktivitas Admin */}
      <AnimatePresence>
        {selectedPhotoPreview && (
          <div className="fixed inset-0 z-210 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedPhotoPreview(null)}
              className="absolute inset-0 bg-stone-900/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white rounded-[40px] p-8 w-full max-w-2xl shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">📸 Preview Bukti Foto</p>
                  <h3 className="font-bold text-stone-800">{selectedPhotoPreview.user}</h3>
                  <p className="text-xs text-stone-400">{selectedPhotoPreview.title}{selectedPhotoPreview.date ? ` · ${selectedPhotoPreview.date}` : ''}</p>
                </div>
                <button onClick={() => setSelectedPhotoPreview(null)} className="p-2 bg-stone-100 rounded-xl text-stone-500">
                  <X size={18} />
                </button>
              </div>
              <div className="rounded-[28px] overflow-hidden border border-stone-100 bg-stone-50 flex items-center justify-center min-h-[160px]">
                <img
                  src={normalizePhotoUrl(selectedPhotoPreview.image)}
                  alt="Preview Bukti"
                  className="w-full max-h-[65vh] object-contain"
                  onError={(e) => {
                    const parent = (e.target as HTMLElement).parentElement;
                    if (parent) {
                      parent.innerHTML = '<div class="py-16 text-center text-stone-400 text-xs font-bold px-6"><p>Gambar bukti tidak dapat dimuat atau telah kedaluwarsa dari penyimpanan server.</p></div>';
                    }
                  }}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Preview Foto Bukti Misi */}
      <AnimatePresence>
        {selectedProof && (
          <div className="fixed inset-0 z-200 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedProof(null)}
              className="absolute inset-0 bg-stone-900/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white rounded-[40px] p-8 w-full max-w-sm shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest">📸 Bukti Foto Misi</p>
                  <h3 className="font-bold text-stone-800">{selectedProof.user}</h3>
                  <p className="text-xs text-stone-400">{selectedProof.mission}</p>
                </div>
                <button onClick={() => setSelectedProof(null)} className="p-2 bg-stone-100 rounded-xl text-stone-500">
                  <X size={18} />
                </button>
              </div>
              <div className="rounded-[28px] overflow-hidden border border-stone-100">
                <img src={normalizePhotoUrl(selectedProof.image)} alt="Bukti" className="w-full object-cover" />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Details Modal */}
      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-200 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedUser(null)}
              className="absolute inset-0 bg-stone-900/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-[48px] overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
            >
              <div className="p-10 border-b border-stone-100 flex justify-between items-center bg-stone-50/50">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 bg-white rounded-4xl shadow-sm flex items-center justify-center text-stone-400">
                    <User size={40} />
                  </div>
                  <div>
                    <h2 className="text-3xl font-display font-bold text-stone-900">{selectedUser.displayName}</h2>
                    <p className="text-stone-500 font-medium">{selectedUser.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="p-4 bg-white rounded-2xl text-stone-400 hover:text-stone-600 shadow-sm border border-stone-100"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-10">
                <div className="grid grid-cols-3 gap-6 mb-10">
                  <div className="bg-emerald-50 p-6 rounded-4xl border border-emerald-100 text-center">
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Saldo Saat Ini</p>
                    <p className="text-3xl font-display font-black text-emerald-700">{selectedUser.points?.toLocaleString()} NP</p>
                  </div>
                  <div className="bg-blue-50 p-6 rounded-4xl border border-blue-100 text-center">
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">Total Pemindaian</p>
                    <p className="text-3xl font-display font-black text-blue-700">{selectedUser.scanHistory?.length || 0}</p>
                  </div>
                  <div className="bg-stone-50 p-6 rounded-4xl border border-stone-100 text-center">
                    <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Setoran Sukses</p>
                    <p className="text-3xl font-display font-black text-stone-700">{selectedUser.depositHistory?.filter(d => d.status === 'Approved').length || 0}</p>
                  </div>
                </div>

                <div className="space-y-10">
                  {/* Coin Log / Activity History */}
                  <section>
                    <h3 className="text-sm font-black text-stone-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                      <BarChart3 size={16} />
                      Log Aktivitas & Transaksi Poin
                    </h3>
                    <div className="space-y-3">
                      {[
                        ...(selectedUser.scanHistory || []).map(s => ({ ...s, type: 'Scan AI', p: '+25', color: 'emerald' })),
                        ...(selectedUser.depositHistory || []).map(d => ({ ...d, type: 'Setoran TPA', p: d.status === 'Approved' ? `+${d.totalPoints}` : `(${d.status})`, color: d.status === 'Approved' ? 'emerald' : 'amber' })),
                        ...(selectedUser.claimHistory || []).map(c => ({ ...c, type: 'Klaim Hadiah', p: `-${c.points}`, color: 'red' }))
                      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((log, i) => {
                        const logLabel = 'name' in log ? log.name : 'title' in log ? log.title : 'Setoran Sampah';
                        return (
                          <div key={i} className="flex items-center justify-between p-4 bg-white border border-stone-100 rounded-2xl">
                            <div className="flex items-center gap-4">
                              <div className={`w-10 h-10 bg-${log.color}-50 text-${log.color}-600 rounded-xl flex items-center justify-center`}>
                                {log.type === 'Scan AI' ? <Camera size={18} /> : log.type === 'Setoran TPA' ? <MapPin size={18} /> : <Award size={18} />}
                              </div>
                              <div>
                                <p className="font-bold text-stone-800 text-sm">{log.type}: {logLabel}</p>
                                <p className="text-[10px] text-stone-400 font-bold">{log.date}</p>
                              </div>
                            </div>
                            <p className={`font-display font-black text-lg text-${log.color}-600`}>{log.p} NP</p>
                          </div>
                        );
                      })}
                      {(!selectedUser.scanHistory?.length && !selectedUser.depositHistory?.length && !selectedUser.claimHistory?.length) && (
                        <p className="text-center py-10 text-stone-400 italic text-sm">Belum ada riwayat aktivitas.</p>
                      )}
                    </div>
                  </section>
                </div>
              </div>
            </motion.div>
          </div>
        )}
        {showAssignInstModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-70 flex items-center justify-center p-6"
            onClick={() => setShowAssignInstModal(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-display font-black text-stone-900 mb-4">Assign Institusi ke Partner</h3>
              <div className="space-y-3">
                <select
                  value={selectedInstId}
                  onChange={(e) => setSelectedInstId(e.target.value)}
                  className="w-full p-4 border border-stone-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">-- Pilih Institusi --</option>
                  {institutions.filter((inst: any) => inst.status === 'active').map((inst: any) => (
                    <option key={inst.id} value={inst.id}>{inst.name} ({inst.code || '-'})</option>
                  ))}
                </select>
                <div className="flex gap-3">
                  <button
                    onClick={confirmAssignInstitution}
                    className="flex-1 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all"
                  >
                    Simpan
                  </button>
                  <button
                    onClick={() => { setShowAssignInstModal(false); setAssigningPartnerId(''); setSelectedInstId(''); }}
                    className="flex-1 py-3 bg-stone-100 text-stone-600 rounded-2xl font-bold hover:bg-stone-200 transition-all"
                  >
                    Batal
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {showResetPasswordModal && resetPasswordTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-display font-black text-stone-900 mb-1">Reset Password</h3>
            <p className="text-xs text-stone-500 mb-4">Atur password baru untuk <span className="font-bold text-stone-800">{resetPasswordTarget.name}</span></p>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Password Baru"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                className="w-full bg-stone-50 px-4 py-3 rounded-2xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-stone-900"
              />
              <input
                type="text"
                placeholder="Konfirmasi Password Baru"
                value={confirmNewPasswordInput}
                onChange={(e) => setConfirmNewPasswordInput(e.target.value)}
                className="w-full bg-stone-50 px-4 py-3 rounded-2xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-stone-900"
              />
              <div className="flex gap-3">
                <button
                  onClick={handleResetPassword}
                  className="flex-1 py-3 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all"
                >
                  Simpan Password Baru
                </button>
                <button
                  onClick={() => { setShowResetPasswordModal(false); setResetPasswordTarget(null); setNewPasswordInput(''); setConfirmNewPasswordInput(''); }}
                  className="flex-1 py-3 bg-stone-100 text-stone-600 rounded-2xl font-bold hover:bg-stone-200 transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal List Partner Bank Sampah Binaan Institusi */}
      {selectedInstPartners && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[36px] max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="p-6 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-display font-black text-stone-900 flex items-center gap-2">
                  <Recycle size={20} className="text-blue-600" />
                  <span>Mitra Bank Sampah Binaan</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Unit bank sampah di bawah naungan: <strong className="text-stone-800">{selectedInstPartners.name}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedInstPartners(null)}
                className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3 flex-1">
              {partners.filter(p => p.institutionId === selectedInstPartners.id).length === 0 ? (
                <p className="text-center py-10 text-stone-400 text-sm italic">
                  Belum ada partner bank sampah yang terdaftar di bawah institusi ini.
                </p>
              ) : (
                partners
                  .filter(p => p.institutionId === selectedInstPartners.id)
                  .map(p => {
                    const isRevealed = Boolean(showPasswordMap[`inst_part_${p.id}`]);
                    return (
                      <div key={p.id} className="bg-stone-50 rounded-2xl p-4 border border-stone-200/80 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-sm text-stone-900">{p.name}</h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${p.status === 'approved' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                            p.status === 'suspended' ? 'bg-stone-200 text-stone-600 border-stone-300' :
                              'bg-amber-100 text-amber-700 border-amber-200'
                            }`}>
                            {p.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                          <div className="bg-white p-2.5 rounded-xl border border-stone-100">
                            <p className="text-[10px] font-black text-stone-400 uppercase">Email Login</p>
                            <div className="flex items-center justify-between gap-2 mt-0.5">
                              <span className="font-mono text-stone-800 truncate">{p.email || '-'}</span>
                              <button
                                onClick={() => copyToClipboard(p.email, `sub_email_${p.id}`, 'Email')}
                                className="text-stone-400 hover:text-stone-700"
                              >
                                {copiedKey === `sub_email_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                              </button>
                            </div>
                          </div>

                          <div className="bg-white p-2.5 rounded-xl border border-stone-100">
                            <p className="text-[10px] font-black text-stone-400 uppercase">Password Login</p>
                            <div className="flex items-center justify-between gap-2 mt-0.5">
                              <span className="font-mono text-stone-800 truncate">
                                {isRevealed ? (p.password || '-') : '••••••••'}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => toggleShowPassword(`inst_part_${p.id}`)}
                                  className="text-stone-400 hover:text-stone-700"
                                >
                                  {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                                </button>
                                <button
                                  onClick={() => copyToClipboard(p.password, `sub_pass_${p.id}`, 'Password')}
                                  className="text-stone-400 hover:text-stone-700"
                                >
                                  {copiedKey === `sub_pass_${p.id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 text-[11px] text-stone-500">
                          <span>Alamat: {p.address || '-'}</span>
                          <button
                            onClick={() => {
                              setSelectedInstPartners(null);
                              handleOpenSetPartnerPassword(p);
                            }}
                            className="text-blue-600 hover:underline font-bold"
                          >
                            Ubah Password
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>

            <div className="p-4 border-t border-stone-100 bg-stone-50 flex justify-end">
              <button
                onClick={() => setSelectedInstPartners(null)}
                className="px-5 py-2.5 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition-colors"
              >
                Tutup
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal Atur/Ubah Password Institusi */}
      {showSetInstPasswordModal && targetInstForPassword && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-display font-black text-stone-900 mb-1 flex items-center gap-2">
              <KeyRound size={20} className="text-amber-500" />
              <span>Atur Password Institusi</span>
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Atur password login admin untuk: <strong className="text-stone-800">{targetInstForPassword.name}</strong> ({targetInstForPassword.email})
            </p>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Password Baru (min. 6 karakter)"
                value={instPasswordInput}
                onChange={(e) => setInstPasswordInput(e.target.value)}
                className="w-full bg-stone-50 px-4 py-3 rounded-2xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-stone-900 font-mono"
              />
              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleSaveInstPassword}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
                >
                  Simpan Password
                </button>
                <button
                  onClick={() => { setShowSetInstPasswordModal(false); setTargetInstForPassword(null); }}
                  className="py-3 px-4 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-2xl text-xs font-bold transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Atur/Ubah Password Partner */}
      {showSetPartnerPasswordModal && targetPartnerForPassword && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-[32px] p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-display font-black text-stone-900 mb-1 flex items-center gap-2">
              <KeyRound size={20} className="text-amber-500" />
              <span>Atur Password Partner</span>
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Atur password login untuk: <strong className="text-stone-800">{targetPartnerForPassword.name}</strong> ({targetPartnerForPassword.email})
            </p>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Password Baru (min. 6 karakter)"
                value={partnerPasswordInput}
                onChange={(e) => setPartnerPasswordInput(e.target.value)}
                className="w-full bg-stone-50 px-4 py-3 rounded-2xl border border-stone-200 outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-stone-900 font-mono"
              />
              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleSavePartnerPassword}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
                >
                  Simpan Password
                </button>
                <button
                  onClick={() => { setShowSetPartnerPasswordModal(false); setTargetPartnerForPassword(null); }}
                  className="py-3 px-4 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-2xl text-xs font-bold transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
