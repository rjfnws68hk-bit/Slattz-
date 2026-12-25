import { sql } from "./db";
import { hashToken, randomToken } from "./password";
import { newId } from "./validate";

export const SESSION_COOKIE = "slattz_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

export type AccountSession = {
  accountId: string;
  email: string;
  ownerKey: string;
  emailVerified: boolean;
  authProvider: string;
};

type SessionRow = {
  account_id: string;
  email: string;
  email_verified: boolean;
  auth_provider: string;
};

export function ownerKeyForAccount(accountId: string): string {
  return `account:${accountId}`;
}

export function readCookie(request: Request, name: string): string {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}

function cookieSecureFlag(): string {
  // Published hosting is HTTPS. Local `next start` is HTTP, so Secure would drop the session cookie.
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "" ? "; Secure" : "";
}

export function sessionCookie(token: string, maxAge = SESSION_MAX_AGE): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${cookieSecureFlag()}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${cookieSecureFlag()}`;
}

export async function createSession(accountId: string): Promise<string> {
  const token = randomToken();
  const expires = new Date(Date.now() + SESSION_MAX_AGE * 1000).toISOString();
  await sql(
    `insert into sessions (id, account_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [newId("sess"), accountId, hashToken(token), expires],
  );
  await sql("delete from sessions where expires_at < now()");
  return token;
}

export async function destroySession(request: Request): Promise<void> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return;
  await sql("delete from sessions where token_hash = $1", [hashToken(token)]);
}

export async function getSession(request: Request): Promise<AccountSession | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const rows = await sql<SessionRow>(
    `select s.account_id, a.email, a.email_verified, a.auth_provider
     from sessions s
     join accounts a on a.id = s.account_id
     where s.token_hash = $1
       and s.expires_at > now()`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    accountId: row.account_id,
    email: row.email,
    ownerKey: ownerKeyForAccount(row.account_id),
    emailVerified: Boolean(row.email_verified) || row.auth_provider !== "email",
    authProvider: row.auth_provider,
  };
}
