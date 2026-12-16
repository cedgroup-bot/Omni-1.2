import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const EXPECTED_PROJECT_ID = "omni-1-2";
const ADMIN_APP_NAME = "omni-1-2-admin";

function getAdminApp() {
  // Never reuse an arbitrary Firebase Admin app: a different app may belong
  // to another project in a warm Worker isolate.
  const existing = getApps().find((app) => app.name === ADMIN_APP_NAME);
  if (existing) {
    if (existing.options.projectId !== EXPECTED_PROJECT_ID) {
      throw new Error("Firebase Admin app is initialized for an unexpected project.");
    }
    return existing;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY
    ?.replace(/\\n/g, "\n")
    .replace(/\\r\\n/g, "\n")
    .trim();

  if (projectId !== EXPECTED_PROJECT_ID) {
    throw new Error("Firebase Admin project must be configured as omni-1-2.");
  }
  if (!clientEmail || !privateKey) {
    throw new Error("Firebase Admin credentials are not configured on the server. Configure FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY as Cloudflare Worker secrets.");
  }

  return initializeApp(
    {
      credential: cert({ projectId: EXPECTED_PROJECT_ID, clientEmail, privateKey }),
      projectId: EXPECTED_PROJECT_ID,
    },
    ADMIN_APP_NAME,
  );
}

export const adminAuth = () => getAuth(getAdminApp());
export const adminDb = () => getFirestore(getAdminApp());
