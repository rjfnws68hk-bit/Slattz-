import { appleConfigured } from "@/lib/apple";
import { getAccountById } from "@/lib/accounts";
import { json, loadViewer } from "@/lib/auth";
import { mailConfigured } from "@/lib/mail";
import { getSession } from "@/lib/session";
import { getSlimeState } from "@/lib/slime";
import { ensureIncomingRequests, unreadTotal } from "@/lib/store";
import { currentVerification } from "@/lib/verification";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) {
    return json({ authenticated: false, appleConfigured: appleConfigured(), mailConfigured: mailConfigured() });
  }
  const profile = await loadViewer(session);
  const account = await getAccountById(session.accountId);
  const verification = account ? await currentVerification(account) : { emailVerified: session.emailVerified, mailConfigured: mailConfigured() };
  if (profile.onboardingComplete && verification.emailVerified) {
    await ensureIncomingRequests(session.ownerKey, profile);
  }
  const unread = profile.onboardingComplete && verification.emailVerified ? await unreadTotal(profile) : 0;
  const slime = profile.onboardingComplete && verification.emailVerified ? await getSlimeState(profile) : null;
  return json({
    authenticated: true,
    email: session.email,
    profile,
    unread,
    slime,
    appleConfigured: appleConfigured(),
    ...verification,
  });
}
