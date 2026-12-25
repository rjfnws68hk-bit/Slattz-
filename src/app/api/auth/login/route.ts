import { authenticateEmail, cleanEmail, cleanPassword } from "@/lib/accounts";
import { json, loadViewer } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { createSession, sessionCookie } from "@/lib/session";
import { currentVerification } from "@/lib/verification";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await rateLimit(clientKey(request, "login"), 8, 60_000))) {
    return json({ error: "Too many attempts. Try again in a minute." }, 429);
  }
  const body = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = cleanEmail(body?.email);
  const password = cleanPassword(body?.password);
  if (!email || !password) return json({ error: "Email or password is incorrect" }, 401);
  if (!(await rateLimit(`login-email:${email}`, 8, 15 * 60_000))) {
    return json({ error: "Too many attempts. Try again later." }, 429);
  }
  const account = await authenticateEmail(email, password);
  if (!account) return json({ error: "Email or password is incorrect" }, 401);
  const token = await createSession(account.id);
  const profile = await loadViewer({
    accountId: account.id,
    email: account.email,
    ownerKey: `account:${account.id}`,
    emailVerified: account.emailVerified,
    authProvider: account.authProvider,
  });
  const verification = await currentVerification(account);
  return json({ authenticated: true, profile, ...verification }, 200, { "set-cookie": sessionCookie(token) });
}
