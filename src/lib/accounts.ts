import { sql } from "./db";
import { hashPassword, randomToken, verifyPassword } from "./password";
import { newId } from "./validate";

export type Account = {
  id: string;
  email: string;
  passwordHash: string | null;
  passwordSalt: string | null;
  appleSub: string | null;
  authProvider: string;
  emailVerified: boolean;
};

type AccountRow = {
  id: string;
  email: string;
  password_hash: string | null;
  password_salt: string | null;
  apple_sub: string | null;
  auth_provider: string;
  email_verified: boolean;
};

function mapAccount(row: AccountRow): Account {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    passwordSalt: row.password_salt,
    appleSub: row.apple_sub,
    authProvider: row.auth_provider,
    emailVerified: Boolean(row.email_verified),
  };
}

export async function getAccountById(id: string): Promise<Account | null> {
  const rows = await sql<AccountRow>("select * from accounts where id = $1", [id]);
  return rows[0] ? mapAccount(rows[0]) : null;
}

export async function markEmailVerified(accountId: string): Promise<Account> {
  await sql("update accounts set email_verified = true where id = $1", [accountId]);
  const account = await getAccountById(accountId);
  if (!account) throw new Error("Account missing");
  return account;
}

export function cleanEmail(value: unknown): string | null {
  const email = String(value ?? "")
    .trim()
    .toLowerCase();
  if (email.length < 5 || email.length > 120) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function cleanPassword(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length < 8 || value.length > 72) return null;
  return value;
}

export async function getAccountByEmail(email: string): Promise<Account | null> {
  const rows = await sql<AccountRow>("select * from accounts where lower(email) = $1", [email]);
  return rows[0] ? mapAccount(rows[0]) : null;
}

export async function getAccountByAppleSub(appleSub: string): Promise<Account | null> {
  const rows = await sql<AccountRow>("select * from accounts where apple_sub = $1", [appleSub]);
  return rows[0] ? mapAccount(rows[0]) : null;
}

export async function createEmailAccount(email: string, password: string): Promise<Account | { error: string }> {
  const existing = await getAccountByEmail(email);
  if (existing) return { error: "An account with that email already exists" };
  const { salt, hash } = await hashPassword(password);
  const id = newId("acct");
  try {
    await sql(
      `insert into accounts (id, email, password_hash, password_salt, auth_provider)
       values ($1, $2, $3, $4, 'email')`,
      [id, email, hash, salt],
    );
  } catch {
    return { error: "An account with that email already exists" };
  }
  const created = await getAccountByEmail(email);
  if (!created) return { error: "Could not create account" };
  return created;
}

export async function authenticateEmail(email: string, password: string): Promise<Account | null> {
  const account = await getAccountByEmail(email);
  if (!account?.passwordHash || !account.passwordSalt) return null;
  const ok = await verifyPassword(password, account.passwordSalt, account.passwordHash);
  return ok ? account : null;
}

export async function upsertVerifiedAppleAccount(appleSub: string, email: string): Promise<Account> {
  const bySub = await getAccountByAppleSub(appleSub);
  if (bySub) return bySub;
  const byEmail = email ? await getAccountByEmail(email) : null;
  if (byEmail && byEmail.authProvider !== "apple_demo") {
    await sql(
      "update accounts set apple_sub = $2, email_verified = true where id = $1 and apple_sub is null",
      [byEmail.id, appleSub],
    );
    const linked = await getAccountByAppleSub(appleSub);
    if (linked) return linked;
  }
  const id = newId("acct");
  const resolvedEmail =
    email && !(await getAccountByEmail(email))
      ? email
      : `${appleSub.replace(/[^a-z0-9]/gi, "").slice(0, 24)}@privaterelay.appleid.com`;
  try {
    await sql(
      `insert into accounts (id, email, apple_sub, auth_provider, email_verified)
       values ($1, $2, $3, 'apple', true)`,
      [id, resolvedEmail, appleSub],
    );
  } catch {
    // Another request created the same Apple or email account first.
  }
  const created = (await getAccountByAppleSub(appleSub)) ?? (await getAccountByEmail(resolvedEmail));
  if (!created) throw new Error("Could not create Apple account");
  return created;
}

export async function createDemoAppleAccount(requestedEmail: string | null): Promise<Account> {
  if (requestedEmail) {
    const existingDemo = await getAccountByAppleSub(`demo:${requestedEmail}`);
    if (existingDemo?.authProvider === "apple_demo") return existingDemo;
  }
  const taken = requestedEmail ? await getAccountByEmail(requestedEmail) : null;
  const email =
    requestedEmail && !taken ? requestedEmail : `demo.${randomToken(8)}@privaterelay.appleid.com`;
  const appleSub = requestedEmail && !taken ? `demo:${requestedEmail}` : `demo:${randomToken(12)}`;
  const id = newId("acct");
  await sql(
    `insert into accounts (id, email, apple_sub, auth_provider, email_verified)
     values ($1, $2, $3, 'apple_demo', true)`,
    [id, email, appleSub],
  );
  const created = await getAccountByAppleSub(appleSub);
  if (!created) throw new Error("Could not create Apple demo account");
  return created;
}
