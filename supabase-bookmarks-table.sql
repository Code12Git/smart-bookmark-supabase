-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New query).
-- Step 1: Create the table (id is text for Google/NextAuth user ids)

create table if not exists public.bookmarks (
  id text primary key,  
  url: text not null,
  title: text not null,
  userId: 
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bookmarks enable row level security;

drop policy if exists "Profiles are viewable by anyone" on public.bookmarks;
create policy "Profiles are viewable by anyone"
  on public.bookmarks for select
  using (true);

-- Step 2: Enable Realtime for this table (so the app can show live CRUD updates per user)
-- In Supabase: Database → Replication → add "bookmarks" to supabase_realtime publication.
-- Or run:
-- alter publication supabase_realtime add table public.bookmarks;

-- Step 3: Refresh the schema cache so the API sees the table immediately
notify pgrst, 'reload schema';