import { appleAuthorizeUrl, appleConfigured } from "@/lib/apple";
import { cleanEmail, upsertAppleAccount } from "@/lib/accounts";
import { json, loadViewer } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { createSession, sessionCookie } from "@/lib/session";
import { randomToken } from "@/lib/password";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!appleConfigured()) {
    return json({ demo: true, configured: false });
  }
  const state = randomToken(16);
  return json({ demo: false, configured: true, url: appleAuthorizeUrl(state), state });
}

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "apple"), 10, 60_000)) {
    return json({ error: "Too many attempts. Try again in a minute." }, 429);
  }
  if (appleConfigured()) {
    return json({ error: "Use Continue with Apple to finish real Apple sign-in" }, 400);
  }
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = cleanEmail(body?.email) ?? `demo.${randomToken(6)}@privaterelay.appleid.com`;
  const account = await upsertAppleAccount(`demo:${email}`, email);
  const token = await createSession(account.id);
  const profile = await loadViewer({
    accountId: account.id,
    email: account.email,
    ownerKey: `account:${account.id}`,
  });
  return json(
    { authenticated: true, demo: true, profile },
    200,
    { "set-cookie": sessionCookie(token) },
  );
}
