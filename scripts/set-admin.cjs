const { cert, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

async function main() {
  const uid = process.argv[2];
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!uid || !projectId || !clientEmail || !privateKey) {
    throw new Error("Usage: npm run admin:set -- FIREBASE_AUTH_UID (with Firebase Admin credentials configured)");
  }
  const app = initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
  const auth = getAuth(app);\n  const user = await auth.getUser(uid);\n  await auth.setCustomUserClaims(uid, { ...(user.customClaims || {}), admin: true });
  console.log(`Granted admin custom claim to Firebase user ${uid} in project ${projectId}.`);
}

main().catch(error => {
  console.error(error.message || error);
  process.exitCode = 1;
});
