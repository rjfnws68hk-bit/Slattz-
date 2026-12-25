import { cityLabel, findCity, nearestCity, searchCities, type CityRecord } from "./geo";

const NOMINATIM = "https://nominatim.openstreetmap.org";
const HEADERS = { "user-agent": "Slattz/1.0 (friend-finding app)", accept: "application/json" };

export type PlaceSuggestion = {
  label: string;
  city: string;
  lat: number;
  lng: number;
};

function fromCity(city: CityRecord): PlaceSuggestion {
  return { label: cityLabel(city), city: city.name, lat: city.lat, lng: city.lng };
}

export async function suggestPlaces(query: string): Promise<PlaceSuggestion[]> {
  const local = searchCities(query).map(fromCity);
  const q = query.trim();
  if (q.length < 2) return local;
  try {
    const url = `${NOMINATIM}/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(q)}`;
    const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(1800) });
    if (!response.ok) return local;
    const rows = (await response.json()) as Array<{
      display_name?: string;
      lat?: string;
      lon?: string;
      address?: { city?: string; town?: string; village?: string; state?: string };
    }>;
    const remote = rows
      .map((row) => {
        const lat = Number(row.lat);
        const lng = Number(row.lon);
        const city = row.address?.city || row.address?.town || row.address?.village || row.display_name?.split(",")[0] || "";
        if (!city || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        const region = row.address?.state;
        return { label: region ? `${city}, ${region}` : city, city, lat, lng };
      })
      .filter((item): item is PlaceSuggestion => Boolean(item));
    const seen = new Set(local.map((item) => item.city.toLowerCase()));
    return [...local, ...remote.filter((item) => !seen.has(item.city.toLowerCase()))].slice(0, 8);
  } catch {
    return local;
  }
}

export async function reversePlace(lat: number, lng: number): Promise<PlaceSuggestion> {
  try {
    const url = `${NOMINATIM}/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}`;
    const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(1800) });
    if (response.ok) {
      const row = (await response.json()) as {
        display_name?: string;
        address?: { city?: string; town?: string; village?: string };
      };
      const city = row.address?.city || row.address?.town || row.address?.village;
      if (city) return { label: row.display_name || city, city, lat, lng };
    }
  } catch {
    // Fall back to the built-in city list.
  }
  const city = nearestCity(lat, lng);
  return { label: cityLabel(city), city: city.name, lat, lng };
}

export function coordsForCity(cityName: string): { lat: number; lng: number } | null {
  const city = findCity(cityName);
  return city ? { lat: city.lat, lng: city.lng } : null;
}
