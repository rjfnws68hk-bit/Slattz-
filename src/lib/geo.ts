export type CityRecord = {
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
};

export const CITIES: CityRecord[] = [
  { name: "New York", region: "NY", country: "USA", lat: 40.7128, lng: -74.006 },
  { name: "Brooklyn", region: "NY", country: "USA", lat: 40.6782, lng: -73.9442 },
  { name: "Queens", region: "NY", country: "USA", lat: 40.7282, lng: -73.7949 },
  { name: "Manhattan", region: "NY", country: "USA", lat: 40.7831, lng: -73.9712 },
  { name: "Bronx", region: "NY", country: "USA", lat: 40.8448, lng: -73.8648 },
  { name: "Jersey City", region: "NJ", country: "USA", lat: 40.7178, lng: -74.0431 },
  { name: "Hoboken", region: "NJ", country: "USA", lat: 40.744, lng: -74.0324 },
  { name: "Los Angeles", region: "CA", country: "USA", lat: 34.0522, lng: -118.2437 },
  { name: "San Francisco", region: "CA", country: "USA", lat: 37.7749, lng: -122.4194 },
  { name: "San Diego", region: "CA", country: "USA", lat: 32.7157, lng: -117.1611 },
  { name: "San Jose", region: "CA", country: "USA", lat: 37.3382, lng: -121.8863 },
  { name: "Oakland", region: "CA", country: "USA", lat: 37.8044, lng: -122.2712 },
  { name: "Sacramento", region: "CA", country: "USA", lat: 38.5816, lng: -121.4944 },
  { name: "Chicago", region: "IL", country: "USA", lat: 41.8781, lng: -87.6298 },
  { name: "Houston", region: "TX", country: "USA", lat: 29.7604, lng: -95.3698 },
  { name: "Dallas", region: "TX", country: "USA", lat: 32.7767, lng: -96.797 },
  { name: "Austin", region: "TX", country: "USA", lat: 30.2672, lng: -97.7431 },
  { name: "San Antonio", region: "TX", country: "USA", lat: 29.4241, lng: -98.4936 },
  { name: "Phoenix", region: "AZ", country: "USA", lat: 33.4484, lng: -112.074 },
  { name: "Philadelphia", region: "PA", country: "USA", lat: 39.9526, lng: -75.1652 },
  { name: "Miami", region: "FL", country: "USA", lat: 25.7617, lng: -80.1918 },
  { name: "Orlando", region: "FL", country: "USA", lat: 28.5383, lng: -81.3792 },
  { name: "Tampa", region: "FL", country: "USA", lat: 27.9506, lng: -82.4572 },
  { name: "Atlanta", region: "GA", country: "USA", lat: 33.749, lng: -84.388 },
  { name: "Boston", region: "MA", country: "USA", lat: 42.3601, lng: -71.0589 },
  { name: "Seattle", region: "WA", country: "USA", lat: 47.6062, lng: -122.3321 },
  { name: "Denver", region: "CO", country: "USA", lat: 39.7392, lng: -104.9903 },
  { name: "Washington", region: "DC", country: "USA", lat: 38.9072, lng: -77.0369 },
  { name: "Baltimore", region: "MD", country: "USA", lat: 39.2904, lng: -76.6122 },
  { name: "Detroit", region: "MI", country: "USA", lat: 42.3314, lng: -83.0458 },
  { name: "Minneapolis", region: "MN", country: "USA", lat: 44.9778, lng: -93.265 },
  { name: "Nashville", region: "TN", country: "USA", lat: 36.1627, lng: -86.7816 },
  { name: "Charlotte", region: "NC", country: "USA", lat: 35.2271, lng: -80.8431 },
  { name: "Raleigh", region: "NC", country: "USA", lat: 35.7796, lng: -78.6382 },
  { name: "Portland", region: "OR", country: "USA", lat: 45.5152, lng: -122.6784 },
  { name: "Las Vegas", region: "NV", country: "USA", lat: 36.1699, lng: -115.1398 },
  { name: "Salt Lake City", region: "UT", country: "USA", lat: 40.7608, lng: -111.891 },
  { name: "Kansas City", region: "MO", country: "USA", lat: 39.0997, lng: -94.5786 },
  { name: "St. Louis", region: "MO", country: "USA", lat: 38.627, lng: -90.1994 },
  { name: "Indianapolis", region: "IN", country: "USA", lat: 39.7684, lng: -86.1581 },
  { name: "Columbus", region: "OH", country: "USA", lat: 39.9612, lng: -82.9988 },
  { name: "Cleveland", region: "OH", country: "USA", lat: 41.4993, lng: -81.6944 },
  { name: "Cincinnati", region: "OH", country: "USA", lat: 39.1031, lng: -84.512 },
  { name: "Pittsburgh", region: "PA", country: "USA", lat: 40.4406, lng: -79.9959 },
  { name: "New Orleans", region: "LA", country: "USA", lat: 29.9511, lng: -90.0715 },
  { name: "Honolulu", region: "HI", country: "USA", lat: 21.3069, lng: -157.8583 },
  { name: "Anchorage", region: "AK", country: "USA", lat: 61.2181, lng: -149.9003 },
  { name: "Toronto", region: "ON", country: "Canada", lat: 43.6532, lng: -79.3832 },
  { name: "Vancouver", region: "BC", country: "Canada", lat: 49.2827, lng: -123.1207 },
  { name: "Montreal", region: "QC", country: "Canada", lat: 45.5019, lng: -73.5674 },
  { name: "London", region: "England", country: "UK", lat: 51.5074, lng: -0.1278 },
  { name: "Manchester", region: "England", country: "UK", lat: 53.4808, lng: -2.2426 },
  { name: "Paris", region: "Ile-de-France", country: "France", lat: 48.8566, lng: 2.3522 },
  { name: "Berlin", region: "Berlin", country: "Germany", lat: 52.52, lng: 13.405 },
  { name: "Madrid", region: "Madrid", country: "Spain", lat: 40.4168, lng: -3.7038 },
  { name: "Barcelona", region: "Catalonia", country: "Spain", lat: 41.3874, lng: 2.1686 },
  { name: "Rome", region: "Lazio", country: "Italy", lat: 41.9028, lng: 12.4964 },
  { name: "Amsterdam", region: "North Holland", country: "Netherlands", lat: 52.3676, lng: 4.9041 },
  { name: "Dublin", region: "Leinster", country: "Ireland", lat: 53.3498, lng: -6.2603 },
  { name: "Lisbon", region: "Lisbon", country: "Portugal", lat: 38.7223, lng: -9.1393 },
  { name: "Tokyo", region: "Tokyo", country: "Japan", lat: 35.6762, lng: 139.6503 },
  { name: "Osaka", region: "Osaka", country: "Japan", lat: 34.6937, lng: 135.5023 },
  { name: "Seoul", region: "Seoul", country: "South Korea", lat: 37.5665, lng: 126.978 },
  { name: "Sydney", region: "NSW", country: "Australia", lat: -33.8688, lng: 151.2093 },
  { name: "Melbourne", region: "VIC", country: "Australia", lat: -37.8136, lng: 144.9631 },
  { name: "Mexico City", region: "CDMX", country: "Mexico", lat: 19.4326, lng: -99.1332 },
  { name: "Sao Paulo", region: "SP", country: "Brazil", lat: -23.5558, lng: -46.6396 },
  { name: "Buenos Aires", region: "CABA", country: "Argentina", lat: -34.6037, lng: -58.3816 },
  { name: "Mumbai", region: "Maharashtra", country: "India", lat: 19.076, lng: 72.8777 },
  { name: "Delhi", region: "Delhi", country: "India", lat: 28.6139, lng: 77.209 },
  { name: "Singapore", region: "Singapore", country: "Singapore", lat: 1.3521, lng: 103.8198 },
  { name: "Dubai", region: "Dubai", country: "UAE", lat: 25.2048, lng: 55.2708 },
  { name: "Lagos", region: "Lagos", country: "Nigeria", lat: 6.5244, lng: 3.3792 },
  { name: "Cape Town", region: "Western Cape", country: "South Africa", lat: -33.9249, lng: 18.4241 },
  { name: "Cairo", region: "Cairo", country: "Egypt", lat: 30.0444, lng: 31.2357 },
];

export function cityLabel(city: CityRecord): string {
  return city.region ? `${city.name}, ${city.region}` : city.name;
}

export function searchCities(query: string, limit = 8): CityRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return CITIES.slice(0, limit);
  return CITIES.filter((city) =>
    `${city.name} ${city.region} ${city.country}`.toLowerCase().includes(q),
  ).slice(0, limit);
}

export function findCity(name: string): CityRecord | null {
  const q = name.trim().toLowerCase();
  if (!q) return null;
  return (
    CITIES.find((city) => city.name.toLowerCase() === q) ??
    CITIES.find((city) => cityLabel(city).toLowerCase() === q) ??
    CITIES.find((city) => city.name.toLowerCase().startsWith(q)) ??
    null
  );
}

export function nearestCity(lat: number, lng: number): CityRecord {
  return CITIES.reduce((best, city) =>
    milesBetween(lat, lng, city.lat, city.lng) < milesBetween(lat, lng, best.lat, best.lng) ? city : best,
  );
}

export function milesBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function hashId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return hash;
}

export function offsetAround(lat: number, lng: number, seed: string, miles: number): { lat: number; lng: number } {
  const hash = hashId(seed);
  const angle = ((hash % 360) * Math.PI) / 180;
  const dist = miles * (0.35 + ((hash % 65) / 100));
  const dLat = (dist / 69) * Math.cos(angle);
  const dLng = (dist / (69 * Math.cos((lat * Math.PI) / 180) || 1)) * Math.sin(angle);
  return { lat: lat + dLat, lng: lng + dLng };
}

export function fuzzCoords(lat: number, lng: number, seed: string): { lat: number; lng: number } {
  return offsetAround(lat, lng, `fuzz:${seed}`, 0.4);
}

export function sampleCoordsAround(viewerLat: number, viewerLng: number, sampleId: string): { lat: number; lng: number } {
  return offsetAround(viewerLat, viewerLng, sampleId, 2.2);
}
