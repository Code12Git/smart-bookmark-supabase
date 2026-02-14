import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

/**
 * Auth options used by getServerSession and the NextAuth API route.
 * Supabase is imported dynamically inside signIn so this file stays safe for
 * client bundles (no pg / Node-only modules).
 */
export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      console.log("SignIn callback", user, account, profile);
      if (!user?.email) {
        return false;
      }
      try {
        const { createSupabaseAdmin } = await import("@/lib/supabase-server");
        const { ensureSupabaseProfilesTable } = await import("@/lib/supabase-ensure-table");
        const supabase = createSupabaseAdmin();
        if (!supabase) {
          console.warn(
            "Supabase sync skipped: add SUPABASE_SERVICE_ROLE_KEY to .env (Supabase Dashboard → Project Settings → API)"
          );
          return true;
        }
        const profileData = profile as { sub?: string; name?: string; picture?: string };
        const id =
          user.id ??
          profileData.sub ??
          account?.providerAccountId ??
          (profile?.email as string);
        await ensureSupabaseProfilesTable();
        await new Promise((r) => setTimeout(r, 1200));

        const row = {
          id,
          email: user.email ?? profile?.email,
          name: user.name ?? profileData.name ?? null,
          avatar_url: user.image ?? profileData.picture ?? null,
          updated_at: new Date().toISOString(),
        };

        let result = await supabase.from("profiles").upsert(row, { onConflict: "id" });

        if (result.error?.message?.includes("schema cache")) {
          await new Promise((r) => setTimeout(r, 2000));
          result = await supabase.from("profiles").upsert(row, { onConflict: "id" });
        }

        if (result.error) {
          console.error("Supabase profile sync error:", result.error.message, result.error.details);
        }
      } catch (err) {
        console.error("Supabase profile sync failed:", err);
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        (session.user as { id?: string }).id = token.id as string;
      }
      return session;
    },
  },
  debug: process.env.NODE_ENV === "development",
};
