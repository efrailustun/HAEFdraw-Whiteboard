import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

export const auth = getAuth(app);

// Attempt anonymous authentication so client has a valid user credential
signInAnonymously(auth).catch((error) => {
  // Silent catch: unauthenticated mode also permitted by firestore.rules
  console.info('Firebase auth note:', error?.message || error);
});

// Verify connection on startup without blocking
(async function testConnection() {
  try {
    const probe = getDocFromServer(doc(db, '_connection_test', 'status'));
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000));
    await Promise.race([probe, timeout]);
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline or network is unreachable.');
    }
  }
})();

