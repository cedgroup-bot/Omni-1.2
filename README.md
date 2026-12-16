# OMNI 1.2

**Platform:** Web  
**Stack:** Next.js, TypeScript, Tailwind CSS, Firebase Authentication, Cloud Firestore, Cloudflare Workers  
**Firebase project:** `omni-1-2` (`311213153427`)

OMNI is a multi-user workspace. Each person creates an individual account and gets a private workspace. The project is independent; do not reuse PeopleHub, Bluebook Lite, or another project's Firebase configuration or credentials.

## Security model

- Users register with email/password, verify their email, and sign in to their own account.
- Server routes verify Firebase ID-token signatures against Google's published signing certificates using Web Crypto. No Firebase Admin SDK or service-account private key is required.
- The server session cookie is HttpOnly, SameSite=Lax, and limited to the remaining lifetime of the verified ID token (up to one hour).
- Firestore rules enforce owner-only access using the authenticated Firebase UID. A custom `admin` claim does not grant access to another user's private records.
- There is no universal admin account or forced admin dashboard.
- Project and conversation API routes check ownership before returning or changing private data.
- AI generation is deliberately disabled in the zero-billing baseline.
- Client-side usage-event reads and writes are disabled. Do not re-enable them until trusted server-side accounting exists.
- No Firebase service-account credentials are required or accepted by this architecture.

## Firebase Web App configuration

Create/register a Firebase Web App in the dedicated `omni-1-2` project. Enable Email/Password sign-in and email verification. Configure these GitHub Actions repository variables for production and matching local values in `.env.local`:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` = `omni-1-2.firebaseapp.com`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID` = `omni-1-2`
- `NEXT_PUBLIC_FIREBASE_APP_ID` = an app ID beginning `1:311213153427:`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` = `311213153427`

The production workflow validates that these values target OMNI's Firebase project before deployment. These are Firebase Web App configuration values, not service-account secrets. Do not create or add `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, or a Firebase Admin SDK dependency.

## Zero-billing constraints

- Do not enable Firebase Blaze, Cloud Storage billing, paid AI APIs, or paid Cloudflare products without explicit approval.
- AI generation and usage reporting are disabled.
- Firebase Storage upload code/rules are not a promise that uploads are available on the no-billing configuration. Keep uploads disabled unless the project's current Firebase plan explicitly supports the required bucket without billing.
- Use Firebase Authentication and Firestore within their current free-tier limits; monitor quotas and stop before any paid upgrade is required.

## Local development

1. Install Node.js 24 or newer.
2. Configure the Firebase Web App variables above in `.env.local`.
3. Install dependencies: `npm ci`.
4. Run the app: `npm run dev`.
5. Run security checks: `npm run test:security`.
6. Run Firebase emulator tests: `npm run test:emulators`.

Deploy Firestore rules only after reviewing the target project and confirming it is `omni-1-2`.

## Verification boundaries

A passing CI build, emulator suite, Cloudflare dry-run, local Worker preview, or `/api/health` response does **not** prove that live production registration, email verification, sign-in, session creation, or two-account isolation works. Those require end-to-end tests against the real OMNI Firebase project using two separate test accounts.

The production deployment workflow is separate from pull-request validation. Do not merge or deploy until the current pull-request checks pass and production configuration has been verified.
