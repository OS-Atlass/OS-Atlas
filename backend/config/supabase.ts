import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn("⚠️  WARNING: Supabase credentials not set. Supabase Auth will not work.");
  console.warn("   Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your .env file");
}

// Server-side Supabase client with service role key (for admin operations)
export const supabaseAdmin =
  supabaseUrl && supabaseServiceKey
    ? createClient(supabaseUrl, supabaseServiceKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

// Client-side Supabase client (for frontend)
export const getSupabaseClient = (accessToken?: string) => {
  if (!supabaseUrl) {
    throw new Error("SUPABASE_URL is not set");
  }

  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseAnonKey) {
    throw new Error("SUPABASE_ANON_KEY is not set");
  }

  const client = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false, // We'll handle session in our own way
    },
  });

  // If access token is provided, set it
  if (accessToken) {
    client.auth.setSession({
      access_token: accessToken,
      refresh_token: "",
    } as any);
  }

  return client;
};

export default supabaseAdmin;
