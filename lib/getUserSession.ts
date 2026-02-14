import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth-options";

export default async function getUserSession() {
  return await getServerSession(authOptions);
}
