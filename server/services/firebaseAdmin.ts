import admin from 'firebase-admin';
import { config } from '../config.js';

let initialized = false;
let firestoreConfigured = false;

export function getFirebaseAdmin(): typeof admin {
  if (!config.firebase.configured) {
    throw new Error(
      'Firebase Admin is not configured. Set FIREBASE_PROJECT_ID and FIREBASE_STORAGE_BUCKET.'
    );
  }

  if (!initialized && admin.apps.length === 0) {
    if (
      config.firebase.projectId &&
      config.firebase.clientEmail &&
      config.firebase.privateKey
    ) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: config.firebase.projectId,
          clientEmail: config.firebase.clientEmail,
          privateKey: config.firebase.privateKey,
        }),
        projectId: config.firebase.projectId,
        storageBucket: config.firebase.storageBucket,
      });
    } else {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
        projectId: config.firebase.projectId,
        storageBucket: config.firebase.storageBucket,
      });
    }
    initialized = true;
  }

  return admin;
}

export function getFirestoreDb(): admin.firestore.Firestore {
  const fbAdmin = getFirebaseAdmin();
  const db = fbAdmin.firestore();
  if (!firestoreConfigured) {
    db.settings({ ignoreUndefinedProperties: true });
    firestoreConfigured = true;
  }
  return db;
}
