"use client";

import { useState } from "react";
import type { Profile, SlimeState } from "@/lib/types";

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

export function SlimePill({ balance, onClick }: { balance: number; onClick: () => void }) {
  return (
    <button className="slime-pill" type="button" onClick={onClick}>
      🟢 {balance} Slime
    </button>
  );
}

export function SlimeHub({
  slime,
  onClose,
  onUpdate,
}: {
  slime: SlimeState;
  onClose: () => void;
  onUpdate: (slime: SlimeState, profile?: Profile) => void;
}) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  async function run(action: string, extra?: Record<string, unknown>) {
    setBusy(action);
    setError("");
    setNote("");
    try {
      const data = await api<{ slime: SlimeState; profile: Profile; sent?: number }>("/api/slime", {
        method: "POST",
        body: JSON.stringify({ action, ...extra }),
      });
      onUpdate(data.slime, data.profile);
      if (action === "daily") setNote("+50 Slime claimed");
      if (action === "topup") setNote("Demo Slime added");
      if (action === "boost") setNote("Profile Boost is on");
      if (action === "shoutout") setNote(`Shoutout sent to ${data.sent ?? 0} people`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update Slime");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="sheet slime-sheet" onClick={onClose}>
      <div className="sheet-card slime-hub" onClick={(event) => event.stopPropagation()}>
        <div className="slime-hub-head">
          <strong>Slime Hub</strong>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="slime-balance-hero">🟢 {slime.balance} Slime</div>
        <p className="muted">Spend Slime on perks inside your locked age group. Free Demo Top-Up is available once per day and is not a real payment.</p>
        <button
          className="primary"
          disabled={!slime.dailyAvailable || busy !== ""}
          onClick={() => void run("daily")}
        >
          {slime.dailyAvailable ? "Claim +50 free Slime" : "Daily Slime claimed"}
        </button>
        <div className="slime-perk">
          <div>
            <strong>Profile Boost</strong>
            <span>50 Slime · 30 min neon boost in your age group</span>
          </div>
          <button className="ghost" disabled={busy !== "" || slime.boosted} onClick={() => void run("boost")}>
            {slime.boosted ? "Boost on" : "Boost"}
          </button>
        </div>
        <div className="slime-perk">
          <div>
            <strong>Slime Glow Request</strong>
            <span>25 Slime · toggle Glow on the Swipe chat bar</span>
          </div>
        </div>
        <div className="slime-perk">
          <div>
            <strong>Friend Shoutout</strong>
            <span>75 Slime · intro request to 3 people in your age group</span>
          </div>
          <button className="ghost" disabled={busy !== ""} onClick={() => void run("shoutout")}>Send</button>
        </div>
        <div className="muted">Free Demo Top-Up</div>
        <div className="slime-packs">
          {[250, 700, 1500].map((pack) => (
            <button
              key={pack}
              className="ghost"
              disabled={busy !== ""}
              onClick={() => void run("topup", { pack })}
            >
              {pack} Slime
              <small>Free Demo Top-Up</small>
            </button>
          ))}
        </div>
        {note ? <p className="slime-note">{note}</p> : null}
        {error ? <p className="error">{error}</p> : null}
      </div>
    </div>
  );
}
