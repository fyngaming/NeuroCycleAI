import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, getDocs, doc, setDoc, onSnapshot, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { normalizePhotoUrl } from '../lib/photoUrl';
import { logError } from '../lib/errorLogger';
import { feedback } from './ui/FeedbackProvider';

const blobToDataURL = (blob: Blob | File): Promise<string> =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string) || '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });

const uploadToImgBB = async (file: Blob | File): Promise<string> => {
  const apiKey = import.meta.env.VITE_IMGBB_API_KEY;
  if (apiKey && apiKey.trim() !== '' && apiKey !== 'YOUR_IMGBB_API_KEY') {
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await fetch(
        `https://api.imgbb.com/1/upload?key=${apiKey}`,
        { method: 'POST', body: formData }
      );
      const json = await res.json();
      if (json.success && json.data?.url) {
        return normalizePhotoUrl(json.data.url);
      }
    } catch (e) {
      console.warn('Upload ImgBB gagal, beralih ke penyimpanan terkompresi:', e);
    }
  }
  return await blobToDataURL(file);
};

import { Loader2, Camera as CameraIcon, AlertTriangle, Check, Wifi, WifiOff, FileImage, Zap, QrCode, X } from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats, type CameraDevice } from 'html5-qrcode';

const WASTE_CATEGORIES = [
  { id: 'plastik', name: 'Plastik', pointsPerKg: 1000 },
  { id: 'kertas', name: 'Kertas', pointsPerKg: 800 },
  { id: 'logam', name: 'Logam', pointsPerKg: 1500 },
  { id: 'kaca', name: 'Kaca', pointsPerKg: 1200 },
  { id: 'kardus', name: 'Kardus', pointsPerKg: 900 },
  { id: 'residu', name: 'Residu', pointsPerKg: 500 },
];

type DepositItem = { category: string; name?: string; weight: number; points: number };

const compressImage = (file: File, maxW = 1024, quality = 0.75): Promise<Blob> =>
  new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const ratio = Math.min(maxW / img.width, maxW / img.height, 1);
      const canvas = document.createElement('canvas');
      canvas.width = img.width * ratio;
      canvas.height = img.height * ratio;
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((b) => resolve(b || file), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });

const PartnerTransactionSubmit = ({ partnerId, partnerUid, onClose, onDone }: { partnerId?: string; partnerUid?: string; onClose: () => void; onDone?: () => void }) => {
  const [userToken, setUserToken] = useState('');
  const [category, setCategory] = useState('plastik');
  const [weight, setWeight] = useState(1);
  const [photo, setPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    title: string; message: string; items?: DepositItem[]; totalWeight?: number; totalPoints?: number; bankName?: string;
  } | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showScanner, setShowScanner] = useState(false);
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [activeCameraId, setActiveCameraId] = useState('');
  const [scannerError, setScannerError] = useState('');
  const [scannerStarting, setScannerStarting] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const qrFileInputRef = useRef<HTMLInputElement>(null);
  const html5QrRef = useRef<Html5Qrcode | null>(null);
  const submitTimedOutRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const [resolvedPartnerId, setResolvedPartnerId] = useState<string>(partnerId || '');
  const [partnerStatus, setPartnerStatus] = useState<'pending' | 'approved' | 'rejected' | 'suspended' | null>(null);
  const [partnerName, setPartnerName] = useState('');
  const [partnerInstitutionId, setPartnerInstitutionId] = useState<string | null>(null);
  const [scannedUser, setScannedUser] = useState<any | null>(null);
  const [loadingUser, setLoadingUser] = useState(false);
  const [tokenError, setTokenError] = useState('');
  const [itemsList, setItemsList] = useState<Array<{ categoryId: string; categoryName: string; weight: number; points: number }>>([]);

  const addItem = () => {
    const cat = WASTE_CATEGORIES.find(c => c.id === category);
    if (!cat || weight <= 0) return;
    setItemsList([...itemsList, { categoryId: cat.id, categoryName: cat.name, weight, points: weight * cat.pointsPerKg }]);
  };

  const removeItem = (index: number) => { setItemsList(itemsList.filter((_, i) => i !== index)); };
  const totalWeight = itemsList.reduce((sum, item) => sum + item.weight, 0);
  const totalPoints = itemsList.reduce((sum, item) => sum + item.points, 0);

  useEffect(() => {
    const lookupKey = partnerId || partnerUid;
    if (!lookupKey) return;

    let unsub: (() => void) | undefined;
    let active = true;

    const bindPartner = async () => {
      try {
        const directSnap = await getDoc(doc(db, 'partners', lookupKey));
        if (!active) return;
        if (directSnap.exists()) {
          unsub = onSnapshot(doc(db, 'partners', lookupKey), (snap) => {
            if (!snap.exists()) return;
            const data = snap.data();
            setResolvedPartnerId(snap.id);
            setPartnerStatus(data.status || null);
            setPartnerName(data.name || 'Bank Sampah');
            setPartnerInstitutionId(data.institutionId || null);
          });
          return;
        }
      } catch (err) {
        console.warn('Direct partner lookup failed, fallback to ownerUid:', err);
      }

      if (!active) return;
      const q = query(collection(db, 'partners'), where('ownerUid', '==', lookupKey));
      unsub = onSnapshot(q, (snap) => {
        if (!snap.empty) {
          const d = snap.docs[0];
          const data = d.data();
          setResolvedPartnerId(d.id);
          setPartnerStatus(data.status || null);
          setPartnerName(data.name || 'Bank Sampah');
          setPartnerInstitutionId(data.institutionId || null);
        } else {
          setPartnerStatus(null);
          setPartnerName('');
        }
      });
    };

    void bindPartner();
    return () => {
      active = false;
      if (unsub) unsub();
    };
  }, [partnerId, partnerUid]);

  useEffect(() => {
    const trimmedToken = userToken.trim().replace(/^user:/i, '');
    if (!trimmedToken) {
      setScannedUser(null);
      setLoadingUser(false);
      setTokenError('');
      return;
    }
    if (trimmedToken === 'no-token') {
      setScannedUser(null);
      setLoadingUser(false);
      setTokenError('QR pada perangkat nasabah belum memiliki token. Minta nasabah memuat ulang QR.');
      return;
    }
    setTokenError('');
    setLoadingUser(true);
    const timer = setTimeout(async () => {
      try {
        // 1. Cari exact match pada qrToken
        let snap = await getDocs(query(collection(db, 'users'), where('qrToken', '==', trimmedToken)));

        // 2. Jika tidak ditemukan & ada tanda titik (sisa format token sebelumnya), cari prefix-nya
        if (snap.empty && trimmedToken.includes('.')) {
          const prefix = trimmedToken.split('.')[0];
          snap = await getDocs(query(collection(db, 'users'), where('qrToken', '==', prefix)));
        }

        // 3. Jika masih belum ditemukan, coba cari berdasarkan UID user langsung
        if (snap.empty) {
          const directUserDoc = await getDoc(doc(db, 'users', trimmedToken));
          if (directUserDoc.exists()) {
            setScannedUser({ uid: directUserDoc.id, ...directUserDoc.data() });
            setLoadingUser(false);
            return;
          }
        }

        if (!snap.empty) {
          setScannedUser({ uid: snap.docs[0].id, ...snap.docs[0].data() });
        } else {
          setScannedUser(null);
          setTokenError('Data nasabah dengan QR token ini tidak ditemukan.');
        }
      } catch (err) {
        console.warn('Gagal mencari user:', err);
        setScannedUser(null);
      } finally {
        setLoadingUser(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [userToken]);

  const handleDecodedText = (rawText: string) => {
    const normalized = rawText.trim().replace(/^user:/i, '');
    if (!normalized || normalized === 'no-token') {
      setScannerError('QR tidak berisi token nasabah yang valid. Minta nasabah memuat ulang halaman QR.');
      return;
    }
    setUserToken(normalized);
    setShowScanner(false);
    feedback.toast.success('QR nasabah berhasil dipindai!');
  };

  useEffect(() => {
    if (!showScanner) {
      if (html5QrRef.current) {
        try {
          if (html5QrRef.current.isScanning) {
            html5QrRef.current.stop().catch(() => {});
          }
          html5QrRef.current.clear();
        } catch (_) {}
        html5QrRef.current = null;
      }
      return;
    }

    let isMounted = true;
    setScannerError('');
    setScannerStarting(true);

    const startCameraScanner = async () => {
      // 1. Jika masih ada instance lama yang aktif, matikan dulu
      if (html5QrRef.current) {
        try {
          if (html5QrRef.current.isScanning) {
            await html5QrRef.current.stop();
          }
          html5QrRef.current.clear();
        } catch (_) {}
        html5QrRef.current = null;
      }

      const readerEl = document.getElementById('reader');
      if (!readerEl || !isMounted) return;
      readerEl.innerHTML = '';

      // 2. Ambil daftar kamera jika belum ada (saring kamera virtual seperti OBS Virtual Camera)
      let camList = cameras;
      if (camList.length === 0) {
        try {
          const allCams = await Html5Qrcode.getCameras();
          const realCams = allCams.filter(
            (c) => !/(obs\s*virtual|virtual\s*camera|obs-camera|snap\s*camera|manycam)/i.test(c.label || '')
          );
          camList = realCams.length > 0 ? realCams : allCams;
          if (isMounted && camList.length > 0) {
            setCameras(camList);
          }
        } catch (_) {}
      }
      if (!isMounted) return;

      // 3. Tentukan target kamera (pakai activeCameraId untuk UI select agar tidak memicu re-render ganda)
      let targetCamId = selectedCameraId;
      if (!targetCamId && camList.length > 0) {
        const rearCam = camList.find((c) => /(back|rear|environment|belakang)/i.test(c.label));
        targetCamId = (rearCam || camList[0]).id;
      }
      if (isMounted && targetCamId) {
        setActiveCameraId(targetCamId);
      }

      // 4. Buat satu instance scanner
      const instance = new Html5Qrcode('reader', {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        useBarCodeDetectorIfSupported: true,
        verbose: false,
      });
      html5QrRef.current = instance;

      try {
        const cameraConfig = targetCamId ? targetCamId : { facingMode: 'environment' };
        await instance.start(
          cameraConfig,
          {
            fps: 15,
            disableFlip: false,
            videoConstraints: targetCamId
              ? { deviceId: { exact: targetCamId }, width: { ideal: 1280 }, height: { ideal: 720 } }
              : { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          },
          (decodedText) => {
            if (!isMounted) return;
            isMounted = false;
            try {
              if (instance.isScanning) {
                instance.stop().catch(() => {});
              }
              instance.clear();
            } catch (_) {}
            html5QrRef.current = null;
            handleDecodedText(decodedText);
          },
          () => {}
        );

        if (!isMounted) {
          try {
            if (instance.isScanning) {
              await instance.stop();
            }
            instance.clear();
          } catch (_) {}
          html5QrRef.current = null;
        }
      } catch (err: any) {
        if (isMounted) {
          const msg = typeof err === 'string' ? err : err?.message || 'Tidak dapat mengakses kamera.';
          setScannerError(
            msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('notallowed')
              ? 'Izin kamera ditolak browser. Aktifkan izin kamera atau gunakan "Pilih Gambar QR".'
              : `Kamera gagal dimulai: ${msg}`
          );
        }
      } finally {
        if (isMounted) setScannerStarting(false);
      }
    };

    void startCameraScanner();

    return () => {
      isMounted = false;
      if (html5QrRef.current) {
        const inst = html5QrRef.current;
        html5QrRef.current = null;
        try {
          if (inst.isScanning) {
            inst.stop().catch(() => {});
          }
          inst.clear();
        } catch (_) {}
      }
    };
  }, [showScanner, selectedCameraId]);

  const handleQrImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScannerError('');
    try {
      const instance = html5QrRef.current || new Html5Qrcode('reader', {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        useBarCodeDetectorIfSupported: true,
        verbose: false,
      });
      if (instance.isScanning) {
        await instance.stop().catch(() => {});
      }
      const res = await instance.scanFileV2(file, false);
      handleDecodedText(res.decodedText);
    } catch {
      setScannerError('QR Code tidak terdeteksi pada gambar tersebut. Pastikan foto QR jelas dan tidak terpotong.');
      feedback.toast.error('QR tidak terbaca dari gambar.');
    } finally {
      if (qrFileInputRef.current) qrFileInputRef.current.value = '';
    }
  };

  const fileToBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const submit = async () => {
    if (submitting || isSubmittingRef.current) return;
    if (!userToken.trim()) {
      feedback.toast.warning('Masukkan atau pindai token QR nasabah terlebih dahulu.');
      return;
    }
    const cleanToken = userToken.trim().replace(/^user:/i, '');
    if (cleanToken === 'no-token') {
      const msg = 'QR belum memiliki token valid. Minta nasabah memuat ulang QR.';
      setTokenError(msg);
      feedback.toast.error(msg);
      return;
    }
    if (!photo) {
      feedback.toast.warning('Unggah foto bukti timbangan terlebih dahulu.');
      return;
    }
    
    isSubmittingRef.current = true;
    setSubmitting(true);
    
    const trimmedToken = userToken.trim().replace(/^user:/i, '');
    const finalItems: DepositItem[] = itemsList.length === 0 && weight > 0
      ? [{ category: category, name: WASTE_CATEGORIES.find(c => c.id === category)?.name || category, weight, points: weight * (WASTE_CATEGORIES.find(c => c.id === category)?.pointsPerKg || 1000) }]
      : itemsList.map(i => ({ category: i.categoryId, name: i.categoryName, weight: i.weight, points: i.points }));
    const finalTotalWeight = finalItems.reduce((s, i) => s + i.weight, 0);
    const finalTotalPoints = finalItems.reduce((s, i) => s + i.points, 0);
    const isUnapproved = partnerStatus !== 'approved';
    const txStatus = isUnapproved ? 'flagged_for_review' : 'approved';
    const activePartnerId = resolvedPartnerId || partnerId || partnerUid || '';

    try {
      const userPromise = scannedUser
        ? Promise.resolve({ uid: scannedUser.uid, data: scannedUser })
        : getDocs(query(collection(db, 'users'), where('qrToken', '==', trimmedToken))).then(snap => {
            if (snap.empty) throw new Error('User tidak ditemukan');
            return { uid: snap.docs[0].id, data: snap.docs[0].data() };
          });

      const partnerPromise = activePartnerId
        ? getDoc(doc(db, 'partners', activePartnerId)).then(docSnap => docSnap.exists() ? docSnap.data() : null)
        : Promise.resolve(null);

      const [resolvedUser, partnerData, photoUrl] = await Promise.all([
        userPromise,
        partnerPromise,
        compressImage(photo).then(f => uploadToImgBB(f))
      ]);

      const resolvedInstId = partnerData?.institutionId || partnerInstitutionId || null;

      // Cari transaksi pending yang sudah ada (dari WasteBankVerify user)
      const existingTxSnap = await getDocs(query(
        collection(db, 'transactions'),
        where('partnerUid', '==', activePartnerId || 'unverified'),
        where('userToken', '==', trimmedToken),
        where('status', '==', 'pending')
      ));

      let txId: string;

      if (!existingTxSnap.empty) {
        // Update transaksi yang sudah ada — sertakan photoUrl
        txId = existingTxSnap.docs[0].id;
        await updateDoc(doc(db, 'transactions', txId), {
          status: txStatus,
          updatedAt: new Date().toISOString(),
          institutionId: resolvedInstId,
          partnerId: activePartnerId || null,
          partnerUid: activePartnerId || 'unverified',
          userName: resolvedUser?.data?.displayName || resolvedUser?.data?.name || (resolvedUser?.data?.email ? resolvedUser.data.email.split('@')[0] : 'Nasabah'),
          userEmail: resolvedUser?.data?.email || '',
          // Simpan foto bukti agar terlihat di dashboard admin
          photoUrl: photoUrl || '',
          image: photoUrl || '',
        });
      } else {
        // Buat transaksi baru
        txId = doc(collection(db, 'transactions')).id;
        const txDocRef = doc(db, 'transactions', txId);
        await setDoc(txDocRef, {
          partnerUid: activePartnerId || 'unverified',
          partnerId: activePartnerId || null,
          partnerName: partnerData?.name || partnerName || (isUnapproved ? 'Bank Sampah Belum Terdaftar' : 'Bank Sampah'),
          userUid: resolvedUser.uid,
          userName: resolvedUser?.data?.displayName || resolvedUser?.data?.name || (resolvedUser?.data?.email ? resolvedUser.data.email.split('@')[0] : 'Nasabah'),
          userEmail: resolvedUser?.data?.email || '',
          userToken: trimmedToken,
          category: category,
          weight: finalTotalWeight,
          items: finalItems,
          totalWeight: finalTotalWeight,
          totalPoints: finalTotalPoints,
          photoUrl: photoUrl || '',
          image: photoUrl || '',
          status: txStatus,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          institutionId: resolvedInstId
        });
      }

      if (isUnapproved) {
        await setDoc(doc(db, 'adminReviews', txId), {
          txId,
          reason: 'Partner belum terdaftar',
          status: 'pending',
          createdAt: new Date().toISOString()
        });
      }

      // Kirimkan notifikasi & kredit poin ke user yang setor
      if (resolvedUser?.uid) {
        try {
          const userDocRef = doc(db, 'users', resolvedUser.uid);
          const userSnap = await getDoc(userDocRef);
          if (userSnap.exists()) {
            const currentUData = userSnap.data();
            const existingNotifs = currentUData.notifications || [];
            const resolvedPartnerName = partnerData?.name || partnerName || 'Bank Sampah';

            if (isUnapproved) {
              // Jika partner belum approved, tunggu review admin
              const notifTitle = 'Setoran Menunggu Review Admin ⏳';
              const notifMsg = `Setoran sampah Anda sebesar ${finalTotalWeight} kg di ${resolvedPartnerName} sedang ditinjau oleh Admin.`;
              const newTxNotif = {
                id: 'notif_' + Math.random().toString(36).substr(2, 9),
                title: notifTitle,
                message: notifMsg,
                date: new Date().toLocaleString('id-ID'),
                type: 'warning' as const,
                isRead: false,
                depositId: txId,
              };
              await updateDoc(userDocRef, {
                notifications: [newTxNotif, ...existingNotifs]
              });
            } else {
              // Partner terverifikasi -> langsung setujui dan kreditkan poin ke nasabah!
              const updatedPoints = (currentUData.points || 0) + finalTotalPoints;
              const newDeposit = {
                id: txId,
                date: new Date().toLocaleString('id-ID'),
                items: finalItems,
                totalPoints: finalTotalPoints,
                totalWeight: finalTotalWeight,
                status: 'Approved',
                image: photoUrl || '',
                location: resolvedPartnerName,
                partnerName: resolvedPartnerName,
                userEmail: currentUData.email || resolvedUser?.data?.email || '',
                userUid: resolvedUser.uid,
                timestamp: Date.now()
              };

              const sanitizedPrevHistory = (currentUData.depositHistory || [])
                .filter((item: any) => item.id !== txId)
                .map((item: any) => ({
                  ...item,
                  image: (item.image && typeof item.image === 'string' && item.image.startsWith('data:')) ? '' : (item.image || ''),
                  photoUrl: (item.photoUrl && typeof item.photoUrl === 'string' && item.photoUrl.startsWith('data:')) ? '' : (item.photoUrl || ''),
                }));
              const updatedHistory = [newDeposit, ...sanitizedPrevHistory].slice(0, 30);

              const notifTitle = 'Selamat, Setoran Diterima! 🎉';
              const notifMsg = `Pengajuan setoran Anda telah diterima oleh ${resolvedPartnerName}: ${finalItems.map((i) => `${i.name || i.category} ${i.weight}kg`).join(', ')}. Total berat ${finalTotalWeight} kg. Anda mendapatkan +${finalTotalPoints.toLocaleString()} NeuroPoints.`;

              const newTxNotif = {
                id: 'notif_' + Math.random().toString(36).substr(2, 9),
                title: notifTitle,
                message: notifMsg,
                date: new Date().toLocaleString('id-ID'),
                type: 'success' as const,
                isRead: false,
                depositId: txId,
                totalPoints: finalTotalPoints,
                totalWeight: finalTotalWeight,
                partnerName: resolvedPartnerName,
                items: finalItems,
                timestamp: Date.now()
              };

              await updateDoc(userDocRef, {
                points: updatedPoints,
                depositHistory: updatedHistory,
                notifications: [newTxNotif, ...existingNotifs],
                latestApprovedDeposit: newDeposit
              });
            }
          }
        } catch (notifErr) {
          console.warn('Gagal menambahkan notifikasi / kredit poin ke user:', notifErr);
        }
      }

      setSuccessInfo({
        title: isUnapproved ? 'Menunggu Review Admin' : 'Setoran Dicatat',
        message: isUnapproved
          ? 'Bank sampah belum terdaftar. Setoran menunggu verifikasi admin.'
          : `Setoran berhasil diajukan. Total: ${finalTotalWeight} kg • ${finalTotalPoints.toLocaleString()} NP.`,
        bankName: partnerName || 'Bank Sampah',
        items: finalItems,
        totalWeight: finalTotalWeight,
        totalPoints: finalTotalPoints
      });
    } catch (e: any) {
      await logError({
        severity: 'ERROR',
        type: 'partner_transaction_submit_failed',
        message: e?.message || 'Gagal mengirim setoran partner',
        context: 'partner_transaction_submit',
        functionName: 'submit',
        stack: e instanceof Error ? e.stack : undefined,
        metadata: { category, weight: finalTotalWeight, points: finalTotalPoints, partnerUid, userToken: trimmedToken }
      });
      feedback.toast.error('Gagal mengirim setoran: ' + e.message);
    } finally {
      isSubmittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (successInfo) {
    return (
      <div className="fixed inset-0 bg-stone-900/60 flex items-center justify-center z-[100] p-6">
        <div className="bg-white rounded-[40px] p-8 max-w-md w-full text-center">
          <Check size={48} className="text-emerald-600 mx-auto mb-4" />
          <h3 className="font-black text-2xl mb-2">{successInfo.title}</h3>
          <p className="mb-4">{successInfo.message}</p>
          {successInfo.items && successInfo.items.length > 0 && (
            <div className="bg-stone-50 border border-stone-100 rounded-2xl p-3 mb-4 text-left">
              {successInfo.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-xs py-1">
                  <span>{item.name || item.category}: {item.weight} kg</span>
                  <span className="text-emerald-600 font-bold">+{item.points} NP</span>
                </div>
              ))}
              <div className="border-t pt-2 mt-2 font-bold">Total: {successInfo.totalWeight} kg • {successInfo.totalPoints?.toLocaleString()} NP</div>
            </div>
          )}
          <button onClick={() => onDone ? onDone() : onClose()} className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold">Selesai</button>
        </div>
      </div>
    );
  }

  if (partnerStatus === 'suspended') {
    return (
      <div className="fixed inset-0 bg-stone-900/60 flex items-center justify-center z-[100] p-6">
        <div className="bg-white rounded-[40px] p-8 w-full max-w-md max-h-[90vh] flex flex-col text-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle size={32} />
          </div>
          <h3 className="font-black text-xl mb-2 text-stone-900">Akun Disuspend</h3>
          <p className="text-stone-500 text-sm mb-6 leading-relaxed">
            Akun partner Anda sedang disuspend oleh admin. Anda tidak dapat mencatat setoran sampah baru.
          </p>
          <button onClick={onClose} className="w-full py-4 bg-stone-100 text-stone-700 rounded-2xl font-bold hover:bg-stone-200 transition-all">
            Tutup
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Modal Scanner QR Terpisah & Diperbesar */}
      {showScanner && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 bg-stone-900/80 backdrop-blur-sm z-[110] flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-[32px] p-5 sm:p-6 w-full max-w-2xl shadow-2xl flex flex-col border border-stone-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <QrCode size={22} />
                </div>
                <div>
                  <h4 className="font-black text-lg text-stone-900">Pindai QR Nasabah</h4>
                  <p className="text-xs text-stone-500">Arahkan kamera ke QR Code (beri sedikit jarak agar tepi putih terlihat)</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup Scanner"
                onClick={() => setShowScanner(false)}
                className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
                title="Tutup Scanner"
              >
                <X size={18} />
              </button>
            </div>

            {cameras.length > 1 && (
              <div className="mb-3 flex items-center gap-2">
                <label className="text-[10px] font-black uppercase tracking-wider text-stone-500 shrink-0">
                  Kamera:
                </label>
                <select
                  value={selectedCameraId || activeCameraId}
                  onChange={(e) => setSelectedCameraId(e.target.value)}
                  className="flex-1 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  {cameras.map((cam, idx) => (
                    <option key={cam.id} value={cam.id}>
                      {cam.label || `Kamera ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="relative w-full rounded-2xl overflow-hidden bg-stone-950 min-h-[380px] sm:min-h-[440px] flex items-center justify-center shadow-inner">
              <div id="reader" className="w-full text-stone-100" />
              {!scannerStarting && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-64 h-64 sm:w-72 sm:h-72 border-2 border-emerald-400/70 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.20)]" />
                </div>
              )}
              {scannerStarting && (
                <div className="absolute inset-0 bg-stone-950/80 flex flex-col items-center justify-center gap-2 text-stone-200">
                  <Loader2 size={28} className="animate-spin text-emerald-400" />
                  <span className="text-xs font-semibold">Menyalakan kamera...</span>
                </div>
              )}
            </div>

            {scannerError && (
              <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-start gap-2">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>{scannerError}</span>
              </div>
            )}

            <input
              ref={qrFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleQrImageUpload}
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => qrFileInputRef.current?.click()}
                className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileImage size={14} />
                <span>Pilih Gambar QR</span>
              </button>
              <button
                type="button"
                onClick={() => setShowScanner(false)}
                className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold rounded-xl transition-colors cursor-pointer ml-auto"
              >
                Tutup Kamera
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Input Setoran Sampah Utama */}
      <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center z-[100] p-4 md:p-6">
        <div className="bg-white rounded-[36px] p-6 md:p-8 w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-black text-xl text-stone-900">Input Setoran Sampah</h3>
              <p className="text-stone-400 text-xs">Catat transaksi setoran sampah dan verifikasi nasabah</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 flex items-center justify-center transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {/* Input Token & Pindai QR */}
            <div className="bg-stone-50 p-4 rounded-2xl border border-stone-100">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-black uppercase tracking-wider text-stone-600">
                  Identitas Nasabah (QR Token)
                </label>
                {userToken && (
                  <button
                    type="button"
                    onClick={() => { setUserToken(''); setScannedUser(null); }}
                    className="text-[10px] font-bold text-stone-400 hover:text-red-500 transition-colors"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  placeholder="Scan QR atau ketik token user..."
                  className="flex-1 p-3 bg-white border border-stone-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                  value={userToken}
                  onChange={e => setUserToken(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowScanner(true)}
                  className="px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
                >
                  <QrCode size={16} />
                  <span>Pindai QR</span>
                </button>
              </div>

              {loadingUser && (
                <div className="mt-2.5 p-2.5 bg-white border border-stone-200 rounded-xl flex items-center gap-2 text-xs text-stone-500">
                  <Loader2 size={14} className="animate-spin text-emerald-600" />
                  <span>Memverifikasi akun nasabah...</span>
                </div>
              )}

              {!loadingUser && scannedUser && (
                <div className="mt-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                      {(scannedUser.displayName || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-stone-900 truncate flex items-center gap-1">
                        <span>{scannedUser.displayName || 'Nasabah'}</span>
                        <span className="text-[10px] bg-emerald-200 text-emerald-800 font-bold px-1.5 py-0.5 rounded-full">Terdaftar</span>
                      </p>
                      <p className="text-[10px] text-stone-500 truncate">{scannedUser.email || scannedUser.qrToken}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] uppercase font-bold text-stone-400 block">Saldo NP</span>
                    <span className="font-black text-xs text-emerald-700">{Number(scannedUser.points || 0).toLocaleString()} NP</span>
                  </div>
                </div>
              )}

              {tokenError && (
                <div className="mt-2.5 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-1.5">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{tokenError}</span>
                </div>
              )}

              {!loadingUser && !scannedUser && !tokenError && userToken.trim().length > 0 && (
                <div className="mt-2.5 p-2 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 flex items-center gap-1.5">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>Token manual dimasukkan (belum terhubung ke akun terdaftar).</span>
                </div>
              )}
            </div>

            {/* List Item Setoran */}
            {itemsList.length > 0 && (
              <div className="space-y-2">
                <div className="text-[10px] font-black uppercase text-stone-500">Daftar Sampah Ditambahkan</div>
                {itemsList.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                    <div>
                      <p className="font-bold text-sm text-stone-800">{item.categoryName} • {item.weight} kg</p>
                      <p className="text-[10px] text-emerald-600 font-bold">+{item.points.toLocaleString()} NP</p>
                    </div>
                    <button type="button" onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-700 p-1 font-bold text-xs">✕</button>
                  </div>
                ))}
                <div className="flex justify-between text-xs font-bold border-t border-stone-200 pt-2 px-1">
                  <span>Total Setoran: {totalWeight.toFixed(1)} kg</span>
                  <span className="text-emerald-600 font-black">{totalPoints.toLocaleString()} NP</span>
                </div>
              </div>
            )}

            {/* Form Input Sampah */}
            <div className="space-y-3 bg-stone-50 p-4 rounded-2xl border border-stone-100">
              <div>
                <label className="text-[10px] font-black uppercase mb-1 block text-stone-600">Kategori Sampah</label>
                <select
                  className="w-full p-3 bg-white border border-stone-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  {WASTE_CATEGORIES.map(c => (
                    <option key={c.id} value={c.id}>{c.name} ({c.pointsPerKg.toLocaleString()} Pts/kg)</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase mb-1 block text-stone-600">Berat (kg)</label>
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  className="w-full p-3 bg-white border border-stone-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  value={weight}
                  onChange={e => setWeight(parseFloat(e.target.value) || 0)}
                />
              </div>

              <button
                type="button"
                onClick={addItem}
                disabled={weight <= 0}
                className="w-full py-2.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 rounded-xl font-bold text-xs disabled:opacity-50 transition-colors"
              >
                + Tambah ke Daftar Setoran
              </button>
            </div>

            {/* Bukti Foto */}
            <div>
              <label className="text-[10px] font-black uppercase mb-1.5 block text-stone-600">Bukti Foto Sampah</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="border-2 border-dashed border-stone-200 hover:border-emerald-500 rounded-2xl p-3.5 flex flex-col items-center justify-center transition-colors"
                >
                  <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={e => setPhoto(e.target.files?.[0] || null)} />
                  <CameraIcon size={20} className="text-stone-500 mb-1" />
                  <p className="text-[11px] font-bold text-stone-700">Ambil Foto</p>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="border-2 border-dashed border-stone-200 hover:border-emerald-500 rounded-2xl p-3.5 flex flex-col items-center justify-center transition-colors"
                >
                  <input ref={galleryInputRef} type="file" accept="image/*" className="hidden" onChange={e => setPhoto(e.target.files?.[0] || null)} />
                  <FileImage size={20} className="text-stone-500 mb-1" />
                  <p className="text-[11px] font-bold text-stone-700">Pilih Galeri</p>
                </button>
              </div>
              {photo && (
                <div className="mt-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl flex items-center justify-between">
                  <span className="truncate inline-flex items-center gap-1.5">
                    <CameraIcon size={13} className="shrink-0" />
                    <span className="truncate">{photo.name}</span>
                  </span>
                  <button type="button" onClick={() => setPhoto(null)} aria-label="Hapus foto" className="text-stone-400 hover:text-red-500 font-bold ml-2">
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Footer Action */}
          <div className="flex gap-3 mt-4 pt-3 border-t border-stone-100">
            <button
              onClick={submit}
              disabled={submitting}
              className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-sm disabled:opacity-50 transition-all shadow-md shadow-emerald-600/20"
            >
              {submitting ? 'Menyimpan...' : 'Kirim Setoran'}
            </button>
            <button
              onClick={onClose}
              disabled={submitting}
              className="py-3.5 px-6 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-2xl font-bold text-sm transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default PartnerTransactionSubmit;