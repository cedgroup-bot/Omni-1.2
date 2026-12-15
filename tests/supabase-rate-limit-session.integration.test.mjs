import { randomUUID } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_TEST_USER_EMAIL",
  "SUPABASE_TEST_USER_PASSWORD",
];
const missing = required.filter((name) => !process.env[name]);

test(
  "authenticated rate-limit RPC succeeds and RLS hides another user's rate-limit row",
  { skip: missing.length ? `Set integration secrets: ${missing.join(", ")}` : false },
  async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const userClient = createClient(url, publishableKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const adminClient = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: authData, error: authError } = await userClient.auth.signInWithPassword({
      email: process.env.SUPABASE_TEST_USER_EMAIL,
      password: process.env.SUPABASE_TEST_USER_PASSWORD,
    });
    assert.ifError(authError);
    assert.ok(authData.session?.access_token, "sign-in must return a real access token");
    assert.ok(authData.user?.id, "sign-in must identify the authenticated user");

    const userId = authData.user.id;
    const otherEmail = `rate-limit-isolation-${randomUUID()}@example.com`;
    let otherUserId;

    try {
      const { data: currentUser, error: currentUserError } = await userClient.auth.getUser();
      assert.ifError(currentUserError);
      assert.equal(currentUser.user.id, userId, "requests must use the signed-in user's session");

      // Exercise the SECURITY INVOKER RPC through PostgREST with the user's
      // actual access token, not a manually forged JWT claim.
      const rpcResult = await userClient.rpc("consume_ai_rate_limit");
      assert.ifError(rpcResult.error);
      assert.equal(rpcResult.data, true, "the authenticated user's rate-limit RPC should succeed");

      const ownRow = await userClient
        .from("ai_rate_limits")
        .select("user_id,request_count")
        .eq("user_id", userId)
        .single();
      assert.ifError(ownRow.error);
      assert.equal(ownRow.data.user_id, userId);
      assert.ok(ownRow.data.request_count >= 1);

      // Create a second real Auth identity and seed its row using the trusted
      // service-role client. The signed-in user must not be able to see it.
      const created = await adminClient.auth.admin.createUser({
        email: otherEmail,
        password: `T${randomUUID()}!a9`,
        email_confirm: true,
      });
      assert.ifError(created.error);
      otherUserId = created.data.user.id;

      const seeded = await adminClient.from("ai_rate_limits").upsert({
        user_id: otherUserId,
        window_started_at: new Date().toISOString(),
        request_count: 7,
        updated_at: new Date().toISOString(),
      });
      assert.ifError(seeded.error);

      const crossUserRead = await userClient
        .from("ai_rate_limits")
        .select("user_id,request_count")
        .eq("user_id", otherUserId);
      assert.ifError(crossUserRead.error);
      assert.deepEqual(
        crossUserRead.data,
        [],
        "RLS must return no rows when one authenticated user queries another user's rate-limit row",
      );
    } finally {
      if (otherUserId) {
        await adminClient.from("ai_rate_limits").delete().eq("user_id", otherUserId);
        await adminClient.auth.admin.deleteUser(otherUserId);
      }
      await userClient.auth.signOut();
    }
  },
);
