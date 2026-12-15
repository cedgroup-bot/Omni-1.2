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
  "usage_events: server admin insert succeeds; authenticated direct insert is denied",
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
    assert.ok(authData.user, "test user must authenticate");
    const userId = authData.user.id;
    const model = `integration-${randomUUID()}`;

    try {
      // Trusted server path: service-role writes are permitted and the row is
      // assigned to the authenticated user's verified UUID.
      const adminInsert = await adminClient
        .from("usage_events")
        .insert({
          user_id: userId,
          provider: "integration-test",
          model,
          status_code: 200,
          input_characters: 17,
        })
        .select("id,user_id,provider,model,status_code,input_characters")
        .single();

      assert.ifError(adminInsert.error);
      assert.ok(adminInsert.data?.id, "admin insert should return a persisted row id");
      assert.equal(adminInsert.data.user_id, userId);
      assert.equal(adminInsert.data.model, model);
      assert.equal(adminInsert.data.status_code, 200);

      // Untrusted client path: same user JWT must not be able to create a row.
      const directInsert = await userClient.from("usage_events").insert({
        user_id: userId,
        provider: "forged-client",
        model: `forged-${model}`,
        status_code: 200,
        input_characters: 999,
      });

      assert.ok(directInsert.error, "authenticated direct INSERT must be rejected");
      assert.equal(
        directInsert.error.code,
        "42501",
        `expected PostgreSQL insufficient_privilege (42501), got ${directInsert.error.code}: ${directInsert.error.message}`,
      );
    } finally {
      // Cleanup only test rows, via trusted admin client.
      await adminClient.from("usage_events").delete().eq("user_id", userId).eq("model", model);
      await userClient.auth.signOut();
    }
  },
);
