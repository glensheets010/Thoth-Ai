"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot" | "update";

const copy: Record<Mode, { title: string; description: string; button: string }> = {
  login: { title: "Welcome back", description: "Sign in to continue to your private workspace.", button: "Sign in" },
  signup: { title: "Create your account", description: "Start building your Thoth-Ai workspace.", button: "Create account" },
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

  async function handleGoogleSignIn() {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          queryParams: { access_type: "online", prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in could not be started.");
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
          },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/dashboard");
          router.refresh();
          return;
        }
        setMessage("Check your email for a confirmation link to finish creating your account.");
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
      <div className="eyebrow">PRIVATE WORKSPACE</div>
      <h1>{text.title}</h1>
      <p className="muted">{text.description}</p>

      {(mode === "login" || mode === "signup") && (
        <>
          <button className="button full" type="button" onClick={handleGoogleSignIn} disabled={busy}>
            {busy ? "Connecting to Google…" : "Continue with Google"}
          </button>
          <div className="auth-divider"><span>or use email</span></div>
        </>
      )}

      <form onSubmit={handleSubmit} className="auth-form">
        {mode !== "update" && (
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </label>
        )}

        {(mode === "login" || mode === "signup" || mode === "update") && (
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

        <button className="button primary full" type="submit" disabled={busy}>
          {busy ? "Please wait…" : text.button}
        </button>
      </form>

      <div className="auth-links">
        {mode === "login" && (
          <>
            <Link href="/forgot-password">Forgot password?</Link>
            <span>New here? <Link href="/signup">Create an account</Link></span>
          </>
        )}
        {mode === "signup" && <span>Already registered? <Link href="/login">Sign in</Link></span>}
        {(mode === "forgot" || mode === "update") && <Link href="/login">Back to sign in</Link>}
      </div>
    </section>
  );
}
