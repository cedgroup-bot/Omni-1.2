export async function signOutEverywhere({ signOutClient, clearServerSession }) {
  // Always attempt to clear the HttpOnly cookie, even if Firebase's local
  // persistence has become unavailable or its signOut call throws.
  const clientSignedOut = await Promise.resolve()
    .then(signOutClient)
    .then(() => true, () => false);
  const response = await clearServerSession();
  if (!response || response.ok !== true) {
    throw new Error("The server session could not be cleared.");
  }
  return { clientSignedOut };
}
