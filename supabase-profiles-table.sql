create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  title text not null,
  user_id text not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.bookmarks enable row level security;

-- Only users can see their own bookmarks
drop policy if exists "Users can view their own bookmarks" on public.bookmarks;
create policy "Users can view their own bookmarks"
  on public.bookmarks for select
  using (auth.uid()::text = user_id);

-- Only users can insert their own bookmarks
drop policy if exists "Users can insert their own bookmarks" on public.bookmarks;
create policy "Users can insert their own bookmarks"
  on public.bookmarks for insert
  with check (auth.uid()::text = user_id);

-- Only users can update their own bookmarks
drop policy if exists "Users can update their own bookmarks" on public.bookmarks;
create policy "Users can update their own bookmarks"
  on public.bookmarks for update
  using (auth.uid()::text = user_id);

-- Only users can delete their own bookmarks
drop policy if exists "Users can delete their own bookmarks" on public.bookmarks;
create policy "Users can delete their own bookmarks"
  on public.bookmarks for delete
  using (auth.uid()::text = user_id);

notify pgrst, 'reload schema';