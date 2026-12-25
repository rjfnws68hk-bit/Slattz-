import { appleConfigured } from "@/lib/apple";
import { json, loadViewer } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { getSlimeState } from "@/lib/slime";
import { ensureIncomingRequests, unreadTotal } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return json({ authenticated: false, appleConfigured: appleConfigured() });
  }
  const profile = await loadViewer(session);
  if (profile.onboardingComplete) await ensureIncomingRequests(session.ownerKey, profile);
  const unread = profile.onboardingComplete ? await unreadTotal(profile) : 0;
  const slime = profile.onboardingComplete ? await getSlimeState(profile) : null;
  return json({
    authenticated: true,
    email: session.email,
    profile,
    unread,
    slime,
    appleConfigured: appleConfigured(),
  });
}
