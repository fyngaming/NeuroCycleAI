const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

admin.initializeApp();

async function requireAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Login admin diperlukan.');
  }

  const db = admin.firestore();
  const uid = request.auth.uid;

  const [superAdminDoc, userDoc] = await Promise.all([
    db.doc(`superAdmins/${uid}`).get(),
    db.doc(`users/${uid}`).get(),
  ]);

  const isAdmin = userDoc.exists && userDoc.data()?.role === 'admin';
  if (!superAdminDoc.exists && !isAdmin) {
    throw new HttpsError('permission-denied', 'Hanya admin yang dapat menghapus akun UMKM.');
  }
}

exports.deleteOrphanUmkmAuth = onCall(
  { region: 'asia-southeast1' },
  async (request) => {
    await requireAdmin(request);

    const internalEmail = String(request.data?.internalEmail || '').trim().toLowerCase();
    if (!internalEmail) {
      throw new HttpsError('invalid-argument', 'Email internal UMKM diperlukan.');
    }

    let authUser;
    try {
      authUser = await admin.auth().getUserByEmail(internalEmail);
    } catch (error) {
      if (error?.code === 'auth/user-not-found') {
        return { deleted: false, reason: 'user-not-found' };
      }
      throw new HttpsError('internal', `Gagal mencari akun Firebase Auth: ${error?.message || error}`);
    }

    const db = admin.firestore();
    const ownerQuery = await db.collection('umkm_partners').where('ownerUid', '==', authUser.uid).limit(1).get();
    if (!ownerQuery.empty) {
      throw new HttpsError('already-exists', 'Username masih dimiliki oleh UMKM aktif.');
    }

    await admin.auth().deleteUser(authUser.uid);
    return { deleted: true, deletedUid: authUser.uid };
  },
);

exports.deleteUmkmAccount = onCall(
  { region: 'asia-southeast1' },
  async (request) => {
    await requireAdmin(request);

    const umkmId = String(request.data?.umkmId || '').trim();
    const ownerUid = String(request.data?.ownerUid || '').trim();

    if (!umkmId) {
      throw new HttpsError('invalid-argument', 'ID UMKM diperlukan.');
    }

    const db = admin.firestore();
    const umkmRef = db.doc(`umkm_partners/${umkmId}`);
    const umkmDoc = await umkmRef.get();

    if (!umkmDoc.exists) {
      throw new HttpsError('not-found', 'Profil UMKM tidak ditemukan.');
    }

    const umkm = umkmDoc.data() || {};
    const uidToDelete = ownerUid || String(umkm.ownerUid || '').trim();

    if (!uidToDelete) {
      throw new HttpsError('failed-precondition', 'UID akun Firebase UMKM tidak ditemukan.');
    }

    try {
      await admin.auth().deleteUser(uidToDelete);
    } catch (error) {
      if (error?.code !== 'auth/user-not-found') {
        throw new HttpsError('internal', `Gagal menghapus akun Firebase Auth: ${error?.message || error}`);
      }
    }

    return { deletedUid: uidToDelete };
  },
);
