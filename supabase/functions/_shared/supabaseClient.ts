import { createClient, SupabaseClient, User } from "supabase";
import { Database } from "./supabaseTypes.ts";

export type TypedSupabaseClient = SupabaseClient<Database>;

// Config object for Supabase environment variables
export const config = {
  url: Deno.env.get("SUPABASE_URL") ?? "",
  anonKey: Deno.env.get("SUPABASE_ANON_KEY") ?? "",
  serviceRoleKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  baseUrl: Deno.env.get("APP_BASE_URL") ?? "",
};

// Validate that all required Supabase environment variables are present
export const validateSupabaseConfig = () => {
  const missing = Object.entries(config)
    .filter(([_, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `Missing Supabase Environment Variables: ${missing.join(", ")}`,
    );
  }
};

/**
 * Creates a Supabase client scoped to the user's JWT.
 * Verifies the user exists. Throws error if unauthorized.
 */
export const getAuthenticatedClient = async (
  req: Request,
): Promise<{ supabase: TypedSupabaseClient; user: User }> => {
  validateSupabaseConfig();
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    throw new Error("Missing Authorization header");
  }

  const supabase = createClient<Database>(
    config.url,
    config.anonKey,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    throw new Error("Unauthorized");
  }

  return { supabase, user };
};

/**
 * Creates a Supabase Admin client (Service Role).
 * Use this for webhooks where there is no logged-in user.
 */
export const getAdminClient = (): TypedSupabaseClient => {
  validateSupabaseConfig();
  return createClient<Database>(
    config.url,
    config.serviceRoleKey,
  );
};
