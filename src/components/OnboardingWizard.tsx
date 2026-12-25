"use client";

import { useState } from "react";
import { AVATAR_CHOICES, INTERESTS, type Profile, type SlimeState } from "@/lib/types";
import { fileToPhoto, photoSrc } from "@/lib/photo";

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

const STEPS = ["Name & city", "Age", "Interests", "Picture"] as const;

export function OnboardingWizard({
  profile,
  onComplete,
  onBlocked,
}: {
  profile: Profile;
  onComplete: (profile: Profile, unread: number, slime: SlimeState | null) => void;
  onBlocked: () => void;
}) {
  const [step, setStep] = useState(() => {
    if (!profile.displayName || !profile.city) return 0;
    if (!profile.ageConfirmed) return 1;
    if (profile.interests.length < 1) return 2;
    return 3;
  });
  const [name, setName] = useState(profile.displayName);
  const [city, setCity] = useState(profile.city);
  const [age, setAge] = useState(profile.ageConfirmed ? String(profile.age) : "");
  const [interests, setInterests] = useState(profile.interests);
  const [photo, setPhoto] = useState(profile.photoChosen ? profile.photo : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(body: Record<string, unknown>) {
    return api<{ profile: Profile; unread?: number; slime?: SlimeState }>("/api/onboarding", {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  async function next() {
    setBusy(true);
    setError("");
    try {
      if (step === 0) {
        if (!name.trim() || !city.trim()) throw new Error("Name and city are required");
        await save({ displayName: name, city });
        setStep(1);
      } else if (step === 1) {
        const value = Number(age);
        if (!Number.isInteger(value)) throw new Error("Enter your age to continue");
        if (value < 13) {
          onBlocked();
          return;
        }
        await save({ age: value });
        setStep(2);
      } else if (step === 2) {
        if (interests.length < 1) throw new Error("Pick at least 1 interest");
        await save({ interests });
        setStep(3);
      } else {
        if (!photo) throw new Error("Add a profile picture or pick an avatar");
        const data = await save({ photo, complete: true });
        onComplete(data.profile, data.unread ?? 0, data.slime ?? null);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not continue";
      if (message.includes("13 and up")) onBlocked();
      else setError(message);
    } finally {
      setBusy(false);
    }
  }

  function toggleInterest(value: string) {
    setInterests((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value].slice(0, 6),
    );
  }

  return (
    <div className="shell">
      <div className="phone onboard">
        <div className="onboard-head">
          <div className="brand">Slattz</div>
          <p className="muted">Set up your profile before you browse.</p>
          <div className="progress">
            {STEPS.map((label, index) => (
              <span key={label} className={index <= step ? "on" : ""}>{index + 1}</span>
            ))}
          </div>
          <strong>{STEPS[step]}</strong>
        </div>
        {step === 0 ? (
          <div className="form-grid">
            <input className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" />
            <input className="field" value={city} onChange={(event) => setCity(event.target.value)} placeholder="Your city" />
          </div>
        ) : null}
        {step === 1 ? (
          <label className="age-entry">
            Your age
            <input
              className="field"
              type="number"
              inputMode="numeric"
              min={1}
              max={99}
              value={age}
              onChange={(event) => setAge(event.target.value)}
              placeholder="13+"
            />
          </label>
        ) : null}
        {step === 2 ? (
          <div className="chips" style={{ marginTop: 16 }}>
            {INTERESTS.map((interest) => (
              <button
                key={interest}
                className={interests.includes(interest) ? "on" : ""}
                type="button"
                onClick={() => toggleInterest(interest)}
              >
                {interest}
              </button>
            ))}
          </div>
        ) : null}
        {step === 3 ? (
          <div className="form-grid">
            <img className="photo-edit" src={photoSrc(photo)} alt="" />
            <label className="ghost" style={{ display: "inline-block", textAlign: "center" }}>
              Upload a photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  void fileToPhoto(file).then(setPhoto).catch((err: Error) => setError(err.message));
                }}
              />
            </label>
            <div className="muted">Or pick an illustrated avatar</div>
            <div className="avatar-grid">
              {AVATAR_CHOICES.map((avatar) => (
                <button
                  key={avatar}
                  type="button"
                  className={photo === avatar ? "on" : ""}
                  onClick={() => setPhoto(avatar)}
                >
                  <img src={avatar} alt="" />
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {error ? <p className="error">{error}</p> : null}
        <div className="stack">
          {step > 0 ? (
            <button className="ghost" type="button" onClick={() => setStep((current) => current - 1)}>Back</button>
          ) : null}
          <button className="primary" disabled={busy} onClick={() => void next()}>
            {busy ? "Saving…" : step === 3 ? "Finish setup" : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
