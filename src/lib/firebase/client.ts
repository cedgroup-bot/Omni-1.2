import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const config = {
  // Firebase web config is public client configuration. Keep safe defaults here
  // so the browser bundle still initializes if Cloudflare build vars are absent.
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBOJ5aSo_5V9ONLUfLDjV2WmMbRs34OQt0",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "omni-1-4d3c7.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "omni-1-4d3c7",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:323075292006:web:3dc14f401558652f51a6a7",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "323075292006",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
};

export function getFirebaseApp() {
  if (!config.apiKey || !config.authDomain || !config.projectId || !config.appId) {
    throw new Error("Firebase web configuration is incomplete. Set the NEXT_PUBLIC_FIREBASE_* variables.");
  }
  return getApps().length ? getApp() : initializeApp(config);
}

export const firebaseAuth = () => getAuth(getFirebaseApp());
export const firestore = () => getFirestore(getFirebaseApp());
