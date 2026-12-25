import { getAccountById } from "@/lib/accounts";
import { json, loadViewer, requireAccount } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { getSession } from "@/lib/session";
import { confirmEmailCode, confirmEmailToken, currentVerification, issueVerification } from "@/lib/verification";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const result = await confirmEmailToken(token);
  const location = "error" in result ? "/?verify=error" : "/";
  return new Response(null, { status: 303, headers: { location } });
}

export async function POST(request: Request) {
  if (!(await rateLimit(clientKey(request, "verify"), 10, 60_000))) {
    return json({ error: "Too many attempts. Try again in a minute." }, 429);
  }
  const body = (await request.json().catch(() => null)) as { code?: unknown; token?: unknown; resend?: unknown } | null;
  const session = await getSession(request);

  if (body?.token) {
    const result = await confirmEmailToken(body.token);
    if ("error" in result) return json(result, 400);
    if (session && result.id !== session.accountId) {
      return json({ error: "That confirmation link is for a different account" }, 403);
    }
    if (!session) return json({ authenticated: false, emailVerified: true });
    const profile = await loadViewer({ ...session, emailVerified: true });
    return json({ authenticated: true, profile, emailVerified: true });
  }

  const authed = await requireAccount(request);
  if (authed instanceof Response) return authed;
  const account = await getAccountById(authed.accountId);
  if (!account) return json({ error: "Sign in to continue" }, 401);

  if (body?.resend === true) {
    if (!(await rateLimit(`verify-resend:${account.id}`, 3, 15 * 60_000))) {
      return json({ error: "Too many confirmation emails. Try again later." }, 429);
    }
    const verification = await issueVerification(account);
    return json({ ok: true, ...verification });
  }

  const result = await confirmEmailCode(account.id, body?.code);
  if ("error" in result) return json(result, 400);
  const profile = await loadViewer({ ...authed, emailVerified: true });
  return json({ authenticated: true, profile, ...(await currentVerification(result)), emailVerified: true });
}
