import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function getSafeRedirect(next: string | null, origin: string): URL {
  const fallback = new URL("/dashboard", origin);

  // Only accept root-relative paths. Reject protocol-relative and backslash
  // variants, which browsers may normalize into external URLs.
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }

  try {
    const candidate = new URL(next, origin);
    return candidate.origin === origin ? candidate : fallback;
  } catch {
    return fallback;
  }
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");
  const safeRedirect = getSafeRedirect(next, url.origin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(safeRedirect);
  }

  return NextResponse.redirect(new URL("/login?error=auth_callback", url.origin));
}
