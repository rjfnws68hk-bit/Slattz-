import { json, requireReadyProfile } from "@/lib/auth";
import { ensureIncomingRequests, listChats, listRequests, openChatWith } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  await ensureIncomingRequests(ready.session.ownerKey, ready.profile);
  const chats = await listChats(ready.profile);
  const requests = await listRequests(ready.profile);
  return json({ chats, requests });
}

export async function POST(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const body = (await request.json().catch(() => null)) as { targetId?: string } | null;
  if (!body?.targetId) return json({ error: "Missing profile" }, 400);
  const result = await openChatWith(ready.profile, body.targetId);
  if ("error" in result) return json(result, 400);
  return json(result);
}
