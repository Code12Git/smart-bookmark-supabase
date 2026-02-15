import NextAuth, { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import jwt from "jsonwebtoken";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],

  callbacks: {
    async jwt({ token, user, account }) {
 

      if (user) {
         token.id = user.id;

        try {
 
          const supabaseToken = jwt.sign(
            {
              sub: user.id,
              email: user.email,
              role: "authenticated",
              aud: "authenticated",
              exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7, // 7 days
            },
            process.env.SUPABASE_JWT_SECRET!,
            { algorithm: "HS256" }
          );

           token.supabaseAccessToken = supabaseToken;
        } catch (error) {
          console.error(" Error generating Supabase JWT:", error);
        }
      }

      return token;
    },

    async session({ session, token }) {


      if (session.user) {

        (session.user as any).id = token.id;
        (session as any).supabaseAccessToken = token.supabaseAccessToken;
      }

      return session;
    },
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };