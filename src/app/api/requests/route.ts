import { json, requireReadyProfile } from "@/lib/auth";
import { respondToRequest } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const body = (await request.json().catch(() => null)) as {
    conversationId?: string;
    action?: string;
  } | null;
  if (!body?.conversationId) return json({ error: "Missing request" }, 400);
  if (body.action !== "accept" && body.action !== "decline") return json({ error: "Pick accept or decline" }, 400);
  const result = await respondToRequest(ready.profile, body.conversationId, body.action);
  if ("error" in result) return json(result, 400);
  return json(result);
}
