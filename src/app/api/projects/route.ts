import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import { getVerifiedUser } from "@/lib/firebase/session";
import { hasJsonContentType, hasTrustedRequestOrigin } from "@/lib/security/request-origin.mjs";

export const dynamic = "force-dynamic";
const projectInput = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).default(""),
}).strict();

export async function GET() {
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const snapshot = await adminDb().collection("projects").where("ownerUid", "==", user.uid).limit(100).get();
  const projects = snapshot.docs.map(doc => ({
    id: doc.id, name: doc.get("name"), description: doc.get("description"),
    createdAt: doc.get("createdAt")?.toMillis?.() ?? 0,
    updatedAt: doc.get("updatedAt")?.toMillis?.() ?? 0,
  })).sort((a,b) => b.updatedAt-a.updatedAt);
  return NextResponse.json({ projects }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!hasTrustedRequestOrigin(request)) return NextResponse.json({ error: "Untrusted request origin." }, { status: 403 });
  if (!hasJsonContentType(request)) return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  const user = await getVerifiedUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const raw = await request.text();
  if (raw.length > 4096) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const parsed = projectInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Provide a project name up to 80 characters and description up to 500 characters." }, { status: 400 });
  const ref = await adminDb().collection("projects").add({
    ownerUid: user.uid, ...parsed.data,
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  return NextResponse.json({ project: { id: ref.id, ...parsed.data } }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
