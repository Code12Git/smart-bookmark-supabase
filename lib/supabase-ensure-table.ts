import pg from "pg";

const PROFILES_TABLE_SQL = `
create table if not exists public.profiles (
  id text primary key,
  email text,
  name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by anyone" on public.profiles;
create policy "Profiles are viewable by anyone"
  on public.profiles for select
  using (true);

notify pgrst, 'reload schema';
`;

/**
 * Creates the public.profiles table in Supabase if it doesn't exist, and reloads the schema cache.
 * Requires SUPABASE_DATABASE_URL in .env (Supabase Dashboard → Project Settings → Database → Connection string URI).
 */
export async function ensureSupabaseProfilesTable(): Promise<boolean> {
  const connectionString = process.env.SUPABASE_DATABASE_URL;
  if (!connectionString) {
    console.warn(
      "Supabase table auto-create skipped: add SUPABASE_DATABASE_URL to .env (Supabase Dashboard → Project Settings → Database → Connection string)"
    );
    return false;
  }

  const client = new pg.Client({
    connectionString,
    ssl: connectionString.includes("supabase.co") ? { rejectUnauthorized: false } : undefined,
  });

  try {
    await client.connect();
    await client.query(PROFILES_TABLE_SQL);
    return true;
  } catch (err) {
    console.error("Supabase ensure profiles table failed:", err);
    return false;
  } finally {
    await client.end();
  }
}
