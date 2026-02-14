import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";

/**
 * Returns the current user's id from the session, or null if not signed in.
 * Use this in API routes to scope data: only read/write bookmarks where user_id = this id.
 */
export async function getCurrentUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id ?? null;
  return id;
}

/**
 * Returns the current user's id or throws. Use in API routes that require auth.
 */
export async function requireCurrentUserId(): Promise<string> {
  const id = await getCurrentUserId();
  if (!id) {
    throw new Error("Unauthorized");
  }
  return id;
}
