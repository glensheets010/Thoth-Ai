"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot" | "update";

const copy: Record<Mode, { title: string; description: string; button: string }> = {
  login: { title: "Owner sign in", description: "Sign in with the configured owner account.", button: "Sign in" },
  signup: { title: "Account creation disabled", description: "Thoth is a private owner workspace.", button: "Unavailable" },
  forgot: { title: "Reset your password", description: "We'll send you a secure password reset link.", button: "Send reset link" },
  update: { title: "Choose a new password", description: "Use a strong password you haven't used elsewhere.", button: "Update password" },
};

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "signup") {
      setError("Account creation is disabled for this private workspace.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");

    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
        });
        if (error) throw error;
        setMessage("If an account exists for that email, a password reset link is on its way.");
        return;
      }

      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMessage("Password updated. Taking you to your workspace…");
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const text = copy[mode];

  return (
    <section className="auth-card">
      <Link href="/" className="brand-mark">THOTH<span>·</span>AI</Link>
      <div className="eyebrow">PRIVATE OWNER WORKSPACE</div>
      <h1>{text.title}</h1>
      <p className="muted">{text.description}</p>

      <form onSubmit={handleSubmit} className="auth-form">
        {mode !== "update" && (
          <label>
            Owner email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Owner email"
            />
          </label>
        )}

        {(mode === "login" || mode === "update") && (
          <label>
            {mode === "update" ? "New password" : "Password"}
            <input
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
            />
          </label>
        )}

        {error && <p className="notice error" role="alert">{error}</p>}
        {message && <p className="notice success" role="status">{message}</p>}

        <button className="button primary full" type="submit" disabled={busy || mode === "signup"}>
          {busy ? "Please wait…" : text.button}
        </button>
      </form>

      <div className="auth-links">
        {mode === "login" && <Link href="/forgot-password">Forgot password?</Link>}
        {(mode === "forgot" || mode === "update") && <Link href="/login">Back to sign in</Link>}
      </div>
    </section>
  );
}
