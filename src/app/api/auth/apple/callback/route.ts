import { appleConfigured, consumeAppleState, exchangeAppleCode, verifyAppleIdToken } from "@/lib/apple";
import { upsertVerifiedAppleAccount } from "@/lib/accounts";
import { loadViewer } from "@/lib/auth";
import { createSession, sessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!appleConfigured()) {
    return Response.redirect(new URL("/?apple=demo", request.url), 303);
  }
  const form = await request.formData().catch(() => null);
  const code = String(form?.get("code") ?? "");
  const idToken = String(form?.get("id_token") ?? "");
  const state = String(form?.get("state") ?? "");
  try {
    if (!(await consumeAppleState(state))) throw new Error("Apple sign-in failed");
    const tokenValue = idToken || (code ? (await exchangeAppleCode(code)).idToken : "");
    if (!tokenValue) throw new Error("Apple sign-in failed");
    const apple = await verifyAppleIdToken(tokenValue);
    const account = await upsertVerifiedAppleAccount(apple.sub, apple.email);
    const session = await createSession(account.id);
    await loadViewer({
      accountId: account.id,
      email: account.email,
      ownerKey: `account:${account.id}`,
      emailVerified: true,
      authProvider: account.authProvider,
    });
    return new Response(null, {
      status: 303,
      headers: {
        location: "/",
        "set-cookie": sessionCookie(session),
      },
    });
  } catch {
    return Response.redirect(new URL("/?apple=error", request.url), 303);
  }
}
