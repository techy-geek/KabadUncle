import admin from 'firebase-admin';
import { env } from './env.js';

let firebaseApp = null;

export function getFirebaseAdmin() {
  if (!firebaseApp && env.firebase.projectId && env.firebase.clientEmail && env.firebase.privateKey) {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.firebase.projectId,
        clientEmail: env.firebase.clientEmail,
        privateKey: env.firebase.privateKey,
      }),
    });
  }
  return firebaseApp;
}

