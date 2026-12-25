import { json, requireReadyProfile } from "@/lib/auth";
import { updateViewer } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: "Invalid profile" }, 400);
  const result = await updateViewer(ready.session.ownerKey, body);
  if ("error" in result) return json(result, 400);
  return json({ profile: result });
}
