import { json, requireReadyProfile } from "@/lib/auth";
import { swipe, undoPass } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const body = (await request.json().catch(() => null)) as { targetId?: string; action?: string } | null;
  const action = body?.action;
  if (!body?.targetId || (action !== "like" && action !== "pass" && action !== "superlike")) {
    return json({ error: "Invalid swipe" }, 400);
  }
  const result = await swipe(ready.profile, body.targetId, action);
  if ("error" in result) return json(result, 400);
  return json(result);
}

export async function DELETE(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const restored = await undoPass(ready.profile);
  return json({ restored });
}
