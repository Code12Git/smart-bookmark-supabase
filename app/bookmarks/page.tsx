import Link from "next/link";
import getUserSession from "@/lib/getUserSession";
import BookmarksUI from "../components/BookmarksUI";
import SignOutButton from "../components/SignOutButton";

export default async function BookmarksPage() {
  const session = await getUserSession();

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-100 dark:bg-zinc-900">
        <p className="text-zinc-600 dark:text-zinc-400">Sign in to view your bookmarks.</p>
        <Link
          href="/"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
        >
          Go to home
        </Link>
      </div>
    );
  }

  return (
    <div>
      <nav className="border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-800">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <Link
            href="/"
            className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            ← Home
          </Link>
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            {session.user?.email}
          </span>
          <SignOutButton />
        </div>
      </nav>
      <BookmarksUI session={session} />
    </div>
  );
}
