"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { MapPin } from "@/lib/types";
import { photoSrc } from "@/lib/photo";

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

export function MapView({
  onToast,
  onRequested,
}: {
  onToast: (value: string) => void;
  onRequested: () => void;
}) {
  const mapNode = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const lineRef = useRef<import("leaflet").Polyline | null>(null);
  const [pins, setPins] = useState<MapPin[]>([]);
  const [center, setCenter] = useState({ lat: 40.7128, lng: -74.006 });
  const [active, setActive] = useState<MapPin | null>(null);
  const [draft, setDraft] = useState("Hey! Want to be friends?");

  useEffect(() => {
    api<{ center: { lat: number; lng: number }; pins: MapPin[] }>("/api/map")
      .then((data) => {
        setCenter(data.center);
        setPins(data.pins);
      })
      .catch((err: Error) => onToast(err.message));
  }, [onToast]);

  useEffect(() => {
    let cancelled = false;
    async function setup() {
      if (!mapNode.current) return;
      const L = await import("leaflet");
      if (cancelled || !mapNode.current) return;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      const map = L.map(mapNode.current, { zoomControl: false }).setView([center.lat, center.lng], 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);
      for (const pin of pins) {
        const marker = L.circleMarker([pin.lat, pin.lng], {
          radius: 9,
          color: "#041204",
          weight: 2,
          fillColor: "#39ff14",
          fillOpacity: 0.95,
        }).addTo(map);
        marker.on("click", () => setActive(pin));
      }
      mapRef.current = map;
    }
    void setup();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [center, pins]);

  async function sendRequest() {
    if (!active) return;
    try {
      await api("/api/messages", {
        method: "POST",
        body: JSON.stringify({ targetId: active.id, body: draft }),
      });
      onToast("Chat request sent");
      onRequested();
      setActive(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not send request");
    }
  }

  async function previewRoute() {
    if (!active || !mapRef.current) return;
    const L = await import("leaflet");
    lineRef.current?.remove();
    lineRef.current = L.polyline(
      [
        [center.lat, center.lng],
        [active.lat, active.lng],
      ],
      { color: "#39ff14", weight: 4 },
    ).addTo(mapRef.current);
    mapRef.current.fitBounds(lineRef.current.getBounds(), { padding: [40, 40] });
  }

  const mapsUrl = active
    ? `https://www.google.com/maps/dir/?api=1&destination=${active.lat},${active.lng}`
    : "";
  const appleUrl = active ? `https://maps.apple.com/?daddr=${active.lat},${active.lng}` : "";

  return (
    <div className="map-panel">
      <div className="map-head">
        <h1>Map</h1>
        <p className="muted">Approximate pins for people in your age group who share location.</p>
      </div>
      <div className="map-canvas" ref={mapNode} />
      {active ? (
        <div className="map-sheet">
          <img src={photoSrc(active.photo)} alt="" />
          <div>
            <strong>
              {active.displayName}, {active.age}
              {active.photoVerified ? <span className="verified-badge">Verified</span> : null}
            </strong>
            <p className="muted">
              {active.gender ? `${active.gender} · ` : ""}
              {active.city} · {active.distanceMiles} mi away
            </p>
            <input className="field" value={draft} onChange={(event) => setDraft(event.target.value)} />
            <div className="map-actions">
              <button className="primary" type="button" onClick={() => void sendRequest()}>Send chat request</button>
              <button className="ghost" type="button" onClick={() => void previewRoute()}>Directions / Navigate</button>
            </div>
            <div className="map-links">
              <a href={mapsUrl} target="_blank" rel="noreferrer">Google Maps</a>
              <a href={appleUrl} target="_blank" rel="noreferrer">Apple Maps</a>
            </div>
          </div>
          <button className="icon-btn" type="button" onClick={() => setActive(null)} aria-label="Close">×</button>
        </div>
      ) : null}
    </div>
  );
}
