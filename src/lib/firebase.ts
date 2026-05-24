import { initializeApp, getApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export async function getFirebaseConfig() {
  return firebaseConfig;
}

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let initialized = false;

export async function initFirebase() {
  if (initialized) return { db, auth };
  
  const config = await getFirebaseConfig();
  if (config) {
    try {
      app = getApps().length === 0 ? initializeApp(config) : getApp();
      db = getFirestore(app, config.firestoreDatabaseId);
      auth = getAuth(app);
    } catch (e) {
      console.error("Firebase init error: ", e);
    }
  }
  initialized = true;
  return { db, auth };
}

export function getDb() { return db; }
export function getAuthInstance() { return auth; }
export function isFirebaseReady() { return !!db && !!auth; }
