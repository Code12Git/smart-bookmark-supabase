import Link from "next/link";
import getUserSession from "@/lib/getUserSession";
import SignInButton from "./components/SignInButton";
import SignOutButton from "./components/SignOutButton";
import BookmarksUI from "./components/BookmarksUI";

export default async function Home() {
  const session = await getUserSession();

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Navbar */}
      <nav className="sticky top-0 z-40 border-b border-zinc-200 bg-white/80 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="text-lg font-semibold tracking-tight text-zinc-800 dark:text-zinc-100"
          >
            Bookmarks
          </Link>
          <div className="flex items-center gap-3">
            {session ? (
              <>
                <span className="hidden max-w-[140px] truncate text-sm text-zinc-500 sm:block dark:text-zinc-400">
                  {session.user?.email}
                </span>
                <SignOutButton />
              </>
            ) : (
              <SignInButton />
            )}
          </div>
        </div>
      </nav>
      {session ? (
        <BookmarksUI session={session} />
      ) : (
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-12">
            <h2 className="text-xl font-semibold text-zinc-800 dark:text-zinc-100 sm:text-2xl">
              Save and manage your bookmarks
            </h2>
            <p className="mt-2 text-zinc-500 dark:text-zinc-400">
              Sign in to add, edit, and organize your links in one place.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
