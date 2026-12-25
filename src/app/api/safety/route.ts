import { canInteract } from "@/lib/age";
import { json, requireReadyProfile } from "@/lib/auth";
import { blockProfile, getProfileById, reportProfile, setMute } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const viewer = ready.profile;
  const body = (await request.json().catch(() => null)) as {
    targetId?: string;
    action?: string;
    muted?: boolean;
    reason?: string;
    details?: string;
  } | null;
  if (!body?.targetId || body.targetId === viewer.id) return json({ error: "Invalid request" }, 400);
  const target = await getProfileById(body.targetId);
  if (!target || !canInteract(viewer.age, target.age)) return json({ error: "Profile unavailable" }, 400);

  if (body.action === "mute") {
    await setMute(viewer, body.targetId, body.muted !== false);
    return json({ ok: true });
  }
  if (body.action === "unmute") {
    await setMute(viewer, body.targetId, false);
    return json({ ok: true });
  }
  if (body.action === "block") {
    await blockProfile(viewer, body.targetId);
    return json({ ok: true });
  }
  if (body.action === "report") {
    const result = await reportProfile(viewer, body.targetId, body.reason, body.details);
    if ("error" in result) return json(result, 400);
    return json(result);
  }
  return json({ error: "Unknown action" }, 400);
}
