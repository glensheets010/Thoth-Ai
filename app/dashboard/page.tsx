import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

type TodoRow = {
  id: number;
  title: string;
  created_at: string;
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    redirect("/login");
  }

  const email = typeof data.claims.email === "string" ? data.claims.email : "Signed-in user";
  const { data: todos, error: todosError } = await supabase
    .from("todos")
    .select("id, title, created_at")
    .order("id", { ascending: true })
    .limit(5);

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
            <strong>Authentication active</strong>
            <p className="muted">{email}</p>
          </div>
        </div>
        <section className="status-panel" aria-labelledby="database-heading">
          <div>
            <div className="eyebrow">LIVE CONNECTION CHECK</div>
            <h2 id="database-heading">Supabase database</h2>
            {todosError ? (
              <p className="muted">The database query could not be completed. Check the table grants and RLS policy.</p>
            ) : todos?.length ? (
              <ul>
                {todos.map((todo: TodoRow) => (
                  <li key={todo.id}>{todo.title}</li>
                ))}
              </ul>
            ) : (
              <p className="muted">Connected, but no test records were returned.</p>
            )}
          </div>
        </section>
        <p className="muted small-copy">Your dashboard verifies your signed-in session and reads the connection-test record from Supabase on the server.</p>
      </section>
    </main>
  );
}
