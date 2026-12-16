import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "omni-1-2.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "omni-1-2",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
};

export function getFirebaseApp() {
  if (config.projectId !== "omni-1-2") {
    throw new Error("Omni authentication is pinned to the omni-1-2 Firebase project.");
  }
  if (!config.apiKey || !config.authDomain || !config.appId || !config.messagingSenderId) {
    throw new Error("Firebase web configuration is incomplete. Set the NEXT_PUBLIC_FIREBASE_* variables for omni-1-2.");
  }
  return getApps().length ? getApp() : initializeApp(config);
}

export const firebaseAuth = () => getAuth(getFirebaseApp());
export const firestore = () => getFirestore(getFirebaseApp());
