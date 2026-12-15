import { createClient } from "@supabase/supabase-js";

async function main() {
  const userId = process.argv[2];
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!userId || !supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Usage: npm run admin:set -- SUPABASE_AUTH_USER_ID (with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set)"
    );
  }

  // This script must only run in a trusted administrative environment.
  // Never expose the service-role key to client code or commit it.
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await supabase.auth.admin.getUserById(userId);
  if (error) throw new Error(`Could not retrieve Supabase user: ${error.message}`);
  if (!data.user) throw new Error("Supabase user was not found.");

  const { error: updateError } = await supabase.auth.admin.updateUserById(userId, {
    app_metadata: { ...data.user.app_metadata, role: "admin" },
  });
  if (updateError) throw new Error(`Could not grant admin role: ${updateError.message}`);

  console.log(`Granted Supabase admin app_metadata role to user ${userId}.`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
