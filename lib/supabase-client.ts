import { createClient } from "@supabase/supabase-js";
import { Session } from "next-auth";

export const getSupabaseClient = (session: Session | null) => {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      realtime: {
        params: {
          eventsPerSecond: 10
        }
      }
    }
  );

  // Set auth token for realtime if session exists
  if ((session as any)?.supabaseAccessToken) {
    supabase.realtime.setAuth((session as any).supabaseAccessToken as string);
  }

  return supabase;
};
