import Link from "next/link";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero">
        <div className="eyebrow">A new intelligence is taking shape</div>
        <h1>THOTH<span>·</span>AI</h1>
        <p className="lead">
          A private, evolving workspace for reasoning, memory, and modular intelligence.
        </p>
        <div className="actions">
          <Link className="button primary" href="/signup">Create account</Link>
          <Link className="button secondary" href="/login">Sign in</Link>
        </div>
        <div className="hero-foot">BUILT WITH INTENTION. DESIGNED TO GROW.</div>
      </section>
    </main>
  );
}
