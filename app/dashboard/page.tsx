import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    redirect("/login");
  }

  const email = typeof data.claims.email === "string" ? data.claims.email : "Signed-in user";

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <a className="brand-mark" href="/">THOTH<span>·</span>AI</a>
        <form action="/auth/signout" method="post">
          <button className="button secondary small" type="submit">Sign out</button>
        </form>
      </header>
      <section className="dashboard-content">
        <div className="eyebrow">YOUR PRIVATE WORKSPACE</div>
        <h1>Welcome to Thoth.</h1>
        <p className="lead">Your secure foundation is online.</p>
        <div className="status-panel">
          <div className="status-dot" />
          <div>
            <strong>Authentication active</strong>
            <p className="muted">{email}</p>
          </div>
        </div>
        <p className="muted small-copy">This dashboard is protected by server-verified Supabase claims. Your AI workspace modules will be built here next.</p>
      </section>
    </main>
  );
}
