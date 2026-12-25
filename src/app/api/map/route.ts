import { json, requireReadyProfile } from "@/lib/auth";
import { listMapPins } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  return json(await listMapPins(ready.profile));
}
