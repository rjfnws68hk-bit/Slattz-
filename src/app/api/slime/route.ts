import { json, requireReadyProfile } from "@/lib/auth";
import {
  activateBoost,
  claimDailySlime,
  demoTopUp,
  friendShoutout,
  getSlimeState,
} from "@/lib/slime";
import { getViewerProfile } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  return json({ slime: await getSlimeState(ready.profile), profile: ready.profile });
}

export async function POST(request: Request) {
  const ready = await requireReadyProfile(request);
  if (ready instanceof Response) return ready;
  const body = (await request.json().catch(() => null)) as { action?: string; pack?: number } | null;
  const action = body?.action;
  let result:
    | Awaited<ReturnType<typeof getSlimeState>>
    | { sent: number; slime: Awaited<ReturnType<typeof getSlimeState>> }
    | { error: string };

  if (action === "daily") result = await claimDailySlime(ready.profile);
  else if (action === "topup") result = await demoTopUp(ready.profile, Number(body?.pack));
  else if (action === "boost") result = await activateBoost(ready.profile);
  else if (action === "shoutout") result = await friendShoutout(ready.profile);
  else return json({ error: "Unknown Slime action" }, 400);

  if ("error" in result) return json(result, 400);
  const profile = (await getViewerProfile(ready.session.ownerKey)) ?? ready.profile;
  if ("slime" in result) return json({ ...result, profile });
  return json({ slime: result, profile });
}
