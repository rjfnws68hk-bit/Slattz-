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

export function ConfirmEmail({
  email,
  mailConfigured,
  testCode,
  testLink,
  onConfirmed,
  onSignOut,
}: {
  email: string;
  mailConfigured: boolean;
  testCode?: string;
  testLink?: string;
  onConfirmed: (profile: Profile) => void;
  onSignOut: () => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [bannerCode, setBannerCode] = useState(testCode ?? "");
  const [bannerLink, setBannerLink] = useState(testLink ?? "");

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ profile: Profile }>("/api/auth/verify", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      onConfirmed(data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm email");
    } finally {
      setBusy(false);
    }
  }

  async function confirmLink() {
    if (!bannerLink) return;
    const token = new URL(bannerLink, window.location.origin).searchParams.get("verify") ?? "";
    setBusy(true);
    setError("");
    try {
      const data = await api<{ profile: Profile }>("/api/auth/verify", {
        method: "POST",
        body: JSON.stringify({ token }),
      });
      onConfirmed(data.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm email");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ testCode?: string; testLink?: string }>("/api/auth/verify", {
        method: "POST",
        body: JSON.stringify({ resend: true }),
      });
      setBannerCode(data.testCode ?? "");
      setBannerLink(data.testLink ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <div className="phone gate auth-gate">
        <h1>Slattz</h1>
        <p>Confirm {email} before you set up a profile or message anyone.</p>
        {!mailConfigured && bannerCode ? (
          <div className="verify-banner">
            <strong>Test confirmation</strong>
            <span>No email provider is configured yet, so use this code or link to finish testing.</span>
            <code>{bannerCode}</code>
            {bannerLink ? (
              <button className="ghost" type="button" onClick={() => void confirmLink()}>
                Open test confirmation link
              </button>
            ) : null}
          </div>
        ) : (
          <p className="muted">Check your email for a 6-digit confirmation code.</p>
        )}
        <label className="age-entry">
          Confirmation code
          <input
            className="field"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit code"
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <div className="stack">
          <button className="primary" disabled={busy} onClick={() => void confirm()}>
            {busy ? "Please wait…" : "Confirm email"}
          </button>
          <button className="ghost" disabled={busy} type="button" onClick={() => void resend()}>
            Resend code
          </button>
          <button className="ghost" type="button" onClick={onSignOut}>
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
