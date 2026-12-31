import { createClient } from "@/lib/supabase/server";
import { isOwnerEmail } from "@/lib/supabase/owner";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    redirect("/login");
  }

  const email = typeof data.claims.email === "string" ? data.claims.email : undefined;
  if (!isOwnerEmail(email)) {
    await supabase.auth.signOut();
    redirect("/login?error=owner_only");
  }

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
        <p className="lead">Where Wisdom Comes From.</p>
        <div className="status-panel">
          <div className="status-dot" />
          <div>
            <strong>Owner authentication active</strong>
            <p className="muted">{email}</p>
          </div>
        </div>
        <p className="muted small-copy">Your private workspace is ready. More Thoth capabilities are coming online as we build.</p>
      </section>
    </main>
  );
}
