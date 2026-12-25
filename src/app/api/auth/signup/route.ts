import { cleanEmail, cleanPassword, createEmailAccount } from "@/lib/accounts";
import { json, loadViewer } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { createSession, sessionCookie } from "@/lib/session";
import { issueVerification } from "@/lib/verification";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await rateLimit(clientKey(request, "signup"), 5, 60_000))) {
    return json({ error: "Too many attempts. Try again in a minute." }, 429);
  }
  const body = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = cleanEmail(body?.email);
  const password = cleanPassword(body?.password);
  if (!email) return json({ error: "Enter a valid email" }, 400);
  if (!password) return json({ error: "Password must be 8 to 72 characters" }, 400);
  if (!(await rateLimit(`signup-email:${email}`, 3, 60 * 60_000))) {
    return json({ error: "Too many attempts. Try again later." }, 429);
  }
  const account = await createEmailAccount(email, password);
  if ("error" in account) return json(account, 409);
  const token = await createSession(account.id);
  const profile = await loadViewer({
    accountId: account.id,
    email: account.email,
    ownerKey: `account:${account.id}`,
    emailVerified: false,
    authProvider: "email",
  });
  const verification = await issueVerification(account);
  return json({ authenticated: true, profile, ...verification }, 200, { "set-cookie": sessionCookie(token) });
}
