import { appleAuthorizeUrl, appleConfigured, createAppleState } from "@/lib/apple";
import { cleanEmail, createDemoAppleAccount } from "@/lib/accounts";
import { json, loadViewer } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { createSession, sessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await rateLimit(clientKey(request, "apple-start"), 20, 60_000))) {
    return json({ error: "Too many attempts. Try again in a minute." }, 429);
  }
  if (!appleConfigured()) {
    return json({ demo: true, configured: false });
  }
  const state = await createAppleState();
  return json({ demo: false, configured: true, url: appleAuthorizeUrl(state) });
}

export async function POST(request: Request) {
  if (!(await rateLimit(clientKey(request, "apple"), 8, 60_000))) {
    return json({ error: "Too many attempts. Try again in a minute." }, 429);
  }
  if (appleConfigured()) {
    return json({ error: "Use Continue with Apple to finish real Apple sign-in" }, 400);
  }
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = cleanEmail(body?.email);
  if (email && !(await rateLimit(`apple-demo:${email}`, 6, 60_000))) {
    return json({ error: "Too many attempts. Try again in a minute." }, 429);
  }
  const account = await createDemoAppleAccount(email);
  const token = await createSession(account.id);
  const profile = await loadViewer({
    accountId: account.id,
    email: account.email,
    ownerKey: `account:${account.id}`,
    emailVerified: true,
    authProvider: account.authProvider,
  });
  return json(
    { authenticated: true, demo: true, emailVerified: true, profile },
    200,
    { "set-cookie": sessionCookie(token) },
  );
}
