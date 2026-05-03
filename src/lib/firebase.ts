import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// CRITICAL: Validate connection to Firestore
async function testConnection() {
  try {
    // Attempt to read a non-existent document to trigger a server check
    await getDocFromServer(doc(db, '_internal_', 'connection_test'));
    console.log('Firebase connected successfully');
  } catch (error: any) {
    if (error.message?.includes('offline')) {
      console.error('Firebase is offline. Check configuration.');
    }
  }
}

testConnection();
