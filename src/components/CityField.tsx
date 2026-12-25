"use client";

import { useEffect, useState } from "react";

export type PlacePick = { city: string; lat: number; lng: number; label: string };

async function api<T>(url: string): Promise<T> {
  const response = await fetch(url, { credentials: "include" });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

export function CityField({
  city,
  shareLocation,
  onCity,
  onShare,
}: {
  city: string;
  shareLocation: boolean;
  onCity: (place: PlacePick) => void;
  onShare: (value: boolean) => void;
}) {
  const [query, setQuery] = useState(city);
  const [open, setOpen] = useState(false);
  const [places, setPlaces] = useState<PlacePick[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setQuery(city), [city]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      api<{ places: PlacePick[] }>(`/api/places?q=${encodeURIComponent(query)}`)
        .then((data) => setPlaces(data.places))
        .catch(() => setPlaces([]));
    }, 180);
    return () => window.clearTimeout(handle);
  }, [query]);

  async function detectPreciseLocation() {
    setBusy(true);
    setError("");
    if (!navigator.geolocation) {
      setError("Location is not available in this browser");
      setBusy(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const data = await api<{ place: PlacePick }>(
            `/api/places?lat=${position.coords.latitude}&lng=${position.coords.longitude}`,
          );
          setQuery(data.place.city);
          onCity({ ...data.place, lat: position.coords.latitude, lng: position.coords.longitude });
          setOpen(false);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not read your location");
        } finally {
          setBusy(false);
        }
      },
      () => {
        setError("Allow location access to use your precise location");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <div className="city-field">
      <input
        className="field"
        value={query}
        placeholder="Your city"
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          onCity({ city: event.target.value, lat: Number.NaN, lng: Number.NaN, label: event.target.value });
        }}
      />
      {open && places.length > 0 ? (
        <div className="city-suggest">
          {places.map((place) => (
            <button
              key={`${place.label}-${place.lat}`}
              type="button"
              onClick={() => {
                setQuery(place.city);
                onCity(place);
                setOpen(false);
              }}
            >
              {place.label}
            </button>
          ))}
        </div>
      ) : null}
      <button className="ghost" type="button" disabled={busy} onClick={() => void detectPreciseLocation()}>
        {busy ? "Finding you…" : "Use my precise location"}
      </button>
      <button
        className={`miles-toggle ${shareLocation ? "on" : ""}`}
        type="button"
        aria-pressed={shareLocation}
        onClick={() => onShare(!shareLocation)}
      >
        Share my location on map
        <span>{shareLocation ? "On" : "Off"}</span>
      </button>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
