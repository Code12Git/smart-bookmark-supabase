# Smart Bookmark App

A simple app to save and manage your bookmarks. Sign in with Google, add links with a title, edit or delete them. Everything is scoped to your account—you only see your own bookmarks.

**Stack:** Next.js (App Router), NextAuth (Google), Supabase for the DB, Tailwind for UI.

---

## Problems I ran into (and how I fixed them)

### 1. New bookmarks didn’t show up right away

After clicking Save, the list didn’t update until I refreshed. The create flow was: call server action → success → close modal, but the UI state wasn’t updated with the new row.

**Fix:** Use the server response. The create action already returns the inserted row from Supabase (from `.insert(...).select()`). On success I use that and prepend it to the list in state so the new bookmark appears immediately. No need to refetch or wait for realtime.

### 2. Two tabs with the same user didn’t stay in sync

I’d add or delete a bookmark in one tab and the other tab still showed the old list. Supabase Realtime can do this, but it needs the table in the Realtime publication and (depending on setup) the client to have the right auth context. I wanted something that worked without extra Realtime config.

**Fix:** `BroadcastChannel`. When any tab does add / edit / delete, it posts a message to a channel. Every tab (including others for the same user) listens and refetches when it gets that message. So all open tabs for that user stay in sync. Realtime is still there for server-push if you enable it; BroadcastChannel handles same-browser multi-tab.

## Running it locally

1. **Clone and install**

   ```bash
   git clone <repo-url>
   cd smart-bookmark-supabase
   npm install
   ```

2. **Env**

   Copy `.env.sample` to `.env` and fill in:

   - Google OAuth: create a project in Google Cloud Console, get client ID and secret, and set the redirect URI (e.g. `http://localhost:3000/api/auth/callback/google`).
   - NextAuth: `NEXTAUTH_URL` (e.g. `http://localhost:3000`), `NEXTAUTH_SECRET` (any random string).
   - Supabase: project URL, anon key, and service role key from the Supabase dashboard.

3. **Database**

   Create the `bookmarks` table (and `profiles` if you use it) in Supabase. The repo has SQL in `supabase-profiles-table.sql` and `supabase-bookmarks-table.sql`. Run the one that matches your schema (e.g. bookmarks with `user_id`, RLS so users only see their own rows). If you want live updates from Supabase, add the `bookmarks` table to the `supabase_realtime` publication in Database → Replication.

4. **Start**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000), sign in with Google, and add/edit/delete bookmarks.

---

## Scripts

- `npm run dev` – dev server
- `npm run build` – production build
- `npm run start` – run production build
- `npm run lint` – eslint

---

## Notes

- Bookmarks are stored in Supabase; auth is NextAuth with Google. Each user only sees and can change their own bookmarks (enforced in the DB with RLS and in the app by passing the session user id).
- The UI does optimistic updates where it makes sense (e.g. delete), and uses the create response for instant add so the list feels responsive without polling.