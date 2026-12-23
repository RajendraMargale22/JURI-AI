import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const firebaseApp = () => {
  const existing = getApps().find(app => app.name === '[DEFAULT]');
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase Admin credentials are missing');
  }
  return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
};

export const verifyFirebaseIdToken = (idToken: string) => getAuth(firebaseApp()).verifyIdToken(idToken, true);
