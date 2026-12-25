import { json, loadViewer, requireVerifiedAccount } from "@/lib/auth";
import { cleanAge } from "@/lib/validate";
import { completeOnboarding, confirmAge, saveOnboarding } from "@/lib/store";
import { getSlimeState } from "@/lib/slime";
import { unreadTotal } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await requireVerifiedAccount(request);
  if (session instanceof Response) return session;
  await loadViewer(session);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return json({ error: "Invalid setup" }, 400);

  if (body.age !== undefined) {
    const rawAge = Number(body.age);
    if (Number.isInteger(rawAge) && rawAge < 13) {
      return json({ error: "Slattz is for ages 13 and up." }, 403);
    }
    const age = cleanAge(body.age);
    if (age === null) return json({ error: "Enter a valid age." }, 400);
    await confirmAge(session.ownerKey, age);
  }

  const saved = await saveOnboarding(session.ownerKey, body);
  if ("error" in saved) return json(saved, 400);

  if (body.complete === true) {
    const profile = await completeOnboarding(session.ownerKey);
    if ("error" in profile) return json(profile, 400);
    const unread = await unreadTotal(profile);
    const slime = await getSlimeState(profile);
    return json({ profile, unread, slime });
  }

  return json({ profile: saved });
}
