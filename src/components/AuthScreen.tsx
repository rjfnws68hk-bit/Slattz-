"use client";

import { useState } from "react";
import type { Profile } from "@/lib/types";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: "include",
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

export function AuthScreen({
  appleConfigured,
  onAuthed,
}: {
  appleConfigured: boolean;
  onAuthed: (payload: {
    profile: Profile;
    emailVerified?: boolean;
    mailConfigured?: boolean;
    testCode?: string;
    testLink?: string;
    email?: string;
  }) => void;
}) {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [appleOpen, setAppleOpen] = useState(false);
  const [appleEmail, setAppleEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const data = await api<{
        profile: Profile;
        emailVerified?: boolean;
        mailConfigured?: boolean;
        testCode?: string;
        testLink?: string;
      }>(mode === "signup" ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      onAuthed({ ...data, email });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue");
    } finally {
      setBusy(false);
    }
  }

  async function continueApple() {
    if (appleConfigured) {
      setBusy(true);
      setError("");
      try {
        const data = await api<{ url?: string }>("/api/auth/apple");
        if (data.url) window.location.href = data.url;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Apple sign-in failed");
        setBusy(false);
      }
      return;
    }
    setAppleOpen(true);
  }

  async function finishAppleDemo() {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ profile: Profile; emailVerified?: boolean }>("/api/auth/apple", {
        method: "POST",
        body: JSON.stringify({ email: appleEmail }),
      });
      onAuthed({ ...data, emailVerified: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue with Apple");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <div className="phone gate auth-gate">
        <h1>Slattz</h1>
        <p>Make new friends nearby. Sign in to set up your profile, then browse people in your age group.</p>
        <div className="auth-toggle">
          <button className={mode === "signup" ? "on" : ""} type="button" onClick={() => setMode("signup")}>
            Create account
          </button>
          <button className={mode === "login" ? "on" : ""} type="button" onClick={() => setMode("login")}>
            Log in
          </button>
        </div>
        <label className="age-entry">
          Email
          <input
            className="field"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@email.com"
          />
        </label>
        <label className="age-entry">
          Password
          <input
            className="field"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <div className="stack">
          <button className="primary" disabled={busy} onClick={() => void submit()}>
            {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
          </button>
          <button className="apple-btn" disabled={busy} type="button" onClick={() => void continueApple()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.3 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.2-2.6-.1 0-2.4-.9-2.4-3.9zM14.7 6.3c.6-.8 1.1-1.9.9-3-1 .1-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.2-.6 2.9-1.4z" />
            </svg>
            {appleConfigured ? "Continue with Apple" : "Continue with Apple (Demo)"}
          </button>
        </div>
        {appleOpen ? (
          <div className="sheet" onClick={() => setAppleOpen(false)}>
            <div className="sheet-card" onClick={(event) => event.stopPropagation()}>
              <strong>Continue with Apple (Demo)</strong>
              <p className="muted">Apple keys are not configured yet, so this demo creates an Apple-linked Slattz session you can test right away.</p>
              <input
                className="field"
                type="email"
                value={appleEmail}
                onChange={(event) => setAppleEmail(event.target.value)}
                placeholder="Apple email (optional)"
              />
              <button className="primary" disabled={busy} onClick={() => void finishAppleDemo()}>
                Continue demo
              </button>
              <button className="ghost" type="button" onClick={() => setAppleOpen(false)}>Cancel</button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
