import { json, requireReadyProfile } from "@/lib/auth";
import { getMessages, getViewerProfile, sendMessage } from "@/lib/store";
import { getSlimeState } from "@/lib/slime";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const conversationId = new URL(request.url).searchParams.get("conversationId") ?? "";
  if (!conversationId) return json({ error: "Missing chat" }, 400);
  const result = await getMessages(ready.profile, conversationId);
  if ("error" in result) return json(result, 404);
  return json(result);
}

export async function POST(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const body = (await request.json().catch(() => null)) as {
    targetId?: string;
    body?: string;
    glow?: boolean;
  } | null;
  if (!body?.targetId) return json({ error: "Missing profile" }, 400);
  const result = await sendMessage(ready.profile, body.targetId, body.body, { glow: Boolean(body.glow) });
  if ("error" in result) return json(result, 400);
  const profile = (await getViewerProfile(ready.session.ownerKey)) ?? ready.profile;
  const slime = await getSlimeState(profile);
  return json({ ...result, profile, slime });
}
