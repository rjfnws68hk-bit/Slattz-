"use client";

import { useState } from "react";
import { CityField, type PlacePick } from "@/components/CityField";
import { fileToPhoto, photoSrc } from "@/lib/photo";
import { GENDER_OPTIONS, INTERESTS, type Profile, type SlimeState } from "@/lib/types";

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

const SLIDES = ["Name", "Location", "Age", "Gender", "Interests", "Photo", "Verify"] as const;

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
    if (!profile.displayName) return 0;
    if (!profile.city) return 1;
    if (!profile.ageConfirmed) return 2;
    if (!profile.gender) return 3;
    if (profile.interests.length < 1) return 4;
    if (!profile.photoChosen) return 5;
    return 6;
  });
  const [name, setName] = useState(profile.displayName);
  const [city, setCity] = useState(profile.city);
  const [lat, setLat] = useState(profile.lat ?? 0);
  const [lng, setLng] = useState(profile.lng ?? 0);
  const [shareLocation, setShareLocation] = useState(profile.shareLocation);
  const [age, setAge] = useState(profile.ageConfirmed ? String(profile.age) : "");
  const [genderChoice, setGenderChoice] = useState(
    GENDER_OPTIONS.includes(profile.gender as (typeof GENDER_OPTIONS)[number]) ? profile.gender : profile.gender ? "Custom" : "",
  );
  const [customGender, setCustomGender] = useState(
    profile.gender && !["Female", "Male", "Non-binary"].includes(profile.gender) ? profile.gender : "",
  );
  const [interests, setInterests] = useState(profile.interests);
  const [photo, setPhoto] = useState(profile.photoChosen ? profile.photo : "");
  const [verifyPhoto, setVerifyPhoto] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const gender = genderChoice === "Custom" ? customGender : genderChoice;

  async function save(body: Record<string, unknown>) {
    return api<{ profile: Profile; unread?: number; slime?: SlimeState }>("/api/onboarding", {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  function pickPlace(place: PlacePick) {
    setCity(place.city);
    if (place.lat && place.lng) {
      setLat(place.lat);
      setLng(place.lng);
    }
  }

  async function next() {
    setBusy(true);
    setError("");
    try {
      if (step === 0) {
        if (!name.trim()) throw new Error("Add your name");
        await save({ displayName: name });
        setStep(1);
      } else if (step === 1) {
        if (!city.trim()) throw new Error("Add your city");
        await save({ city, lat: lat || undefined, lng: lng || undefined, shareLocation });
        setStep(2);
      } else if (step === 2) {
        const value = Number(age);
        if (!Number.isInteger(value)) throw new Error("Enter your age to continue");
        if (value < 13) {
          onBlocked();
          return;
        }
        await save({ age: value });
        setStep(3);
      } else if (step === 3) {
        if (!gender.trim()) throw new Error("Add your gender");
        await save({ gender });
        setStep(4);
      } else if (step === 4) {
        if (interests.length < 1) throw new Error("Pick at least 1 interest");
        await save({ interests });
        setStep(5);
      } else if (step === 5) {
        if (!photo.startsWith("data:image/")) throw new Error("Upload a photo from your device");
        await save({ photo });
        setStep(6);
      } else {
        if (!verifyPhoto.startsWith("data:image/")) throw new Error("Take or upload a verification selfie");
        const data = await save({ verificationPhoto: verifyPhoto, complete: true });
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
          <div className="progress-bar" aria-hidden="true">
            <span style={{ width: `${((step + 1) / SLIDES.length) * 100}%` }} />
          </div>
          <div className="progress-dots" aria-hidden="true">
            {SLIDES.map((label, index) => (
              <i key={label} className={index <= step ? "on" : ""} />
            ))}
          </div>
        </div>
        <div className="slide-window">
          <div className="slide-track" style={{ transform: `translateX(-${step * 100}%)` }}>
            <section className="slide">
              <h2>What should friends call you?</h2>
              <input className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" />
            </section>
            <section className="slide">
              <h2>Where are you based?</h2>
              <CityField city={city} shareLocation={shareLocation} onCity={pickPlace} onShare={setShareLocation} />
            </section>
            <section className="slide">
              <h2>How old are you?</h2>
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
            </section>
            <section className="slide">
              <h2>How do you identify?</h2>
              <div className="chips">
                {GENDER_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={genderChoice === option ? "on" : ""}
                    onClick={() => setGenderChoice(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {genderChoice === "Custom" ? (
                <input
                  className="field"
                  style={{ marginTop: 12 }}
                  value={customGender}
                  onChange={(event) => setCustomGender(event.target.value)}
                  placeholder="Your gender"
                />
              ) : null}
            </section>
            <section className="slide">
              <h2>What are you into?</h2>
              <div className="chips">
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
            </section>
            <section className="slide">
              <h2>Upload a profile photo</h2>
              <p className="muted">A real photo from your device is required.</p>
              <img className="photo-edit" src={photoSrc(photo)} alt="" />
              <label className="ghost" style={{ display: "inline-block", textAlign: "center", marginTop: 12 }}>
                Upload photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/*"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    void fileToPhoto(file).then(setPhoto).catch((err: Error) => setError(err.message));
                  }}
                />
              </label>
            </section>
            <section className="slide">
              <h2>Verify your photo</h2>
              <p className="muted">Take or upload a quick selfie showing a peace sign.</p>
              {verifyPhoto ? <img className="photo-edit" src={verifyPhoto} alt="" /> : null}
              <label className="ghost" style={{ display: "inline-block", textAlign: "center", marginTop: 12 }}>
                Take or upload selfie
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    void fileToPhoto(file).then(setVerifyPhoto).catch((err: Error) => setError(err.message));
                  }}
                />
              </label>
            </section>
          </div>
        </div>
        {error ? <p className="error">{error}</p> : null}
        <div className="stack">
          {step > 0 ? (
            <button className="ghost" type="button" onClick={() => setStep((current) => current - 1)}>Back</button>
          ) : null}
          <button className="primary" disabled={busy} onClick={() => void next()}>
            {busy ? "Saving…" : step === SLIDES.length - 1 ? "Finish setup" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
