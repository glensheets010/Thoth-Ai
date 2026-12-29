import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ChatWorkspace from "./chat-workspace";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    redirect("/login");
  }

  const email = typeof data.claims.email === "string" ? data.claims.email : "Signed-in user";
  return <ChatWorkspace email={email} />;
}
