import { json, requireVerifiedAccount } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { reversePlace, suggestPlaces } from "@/lib/places";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireVerifiedAccount(request);
  if (session instanceof Response) return session;
  if (!(await rateLimit(clientKey(request, "places"), 30, 60_000))) {
    return json({ error: "Too many location lookups. Try again in a minute." }, 429);
  }
  const url = new URL(request.url);
  const latParam = url.searchParams.get("lat");
  const lngParam = url.searchParams.get("lng");
  const lat = Number(latParam);
  const lng = Number(lngParam);
  if (latParam != null && lngParam != null && Number.isFinite(lat) && Number.isFinite(lng)) {
    return json({ place: await reversePlace(lat, lng) });
  }
  const query = url.searchParams.get("q") ?? "";
  return json({ places: await suggestPlaces(query) });
}
