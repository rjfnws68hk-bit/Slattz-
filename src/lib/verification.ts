import { getAccountById, markEmailVerified, type Account } from "./accounts";
import { sql } from "./db";
import { mailConfigured, sendVerificationEmail } from "./mail";
import { hashToken, randomToken } from "./password";
import { newId } from "./validate";

export type VerificationChallenge = {
  emailVerified: boolean;
  mailConfigured: boolean;
  testCode?: string;
  testLink?: string;
};

function sixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function issueVerification(account: Account): Promise<VerificationChallenge> {
  if (account.emailVerified || account.authProvider !== "email") {
    return { emailVerified: true, mailConfigured: mailConfigured() };
  }
  const code = sixDigitCode();
  const token = randomToken(24);
  const demo = !mailConfigured();
  await sql("update email_verifications set consumed_at = now() where account_id = $1 and consumed_at is null", [
    account.id,
  ]);
  await sql(
    `insert into email_verifications (
      id, account_id, code_hash, token_hash, demo_code, demo_token, expires_at
    ) values ($1, $2, $3, $4, $5, $6, now() + interval '30 minutes')`,
    [
      newId("verify"),
      account.id,
      hashToken(code),
      hashToken(token),
      demo ? code : null,
      demo ? token : null,
    ],
  );
  if (!demo) await sendVerificationEmail(account.email, code);
  return {
    emailVerified: false,
    mailConfigured: !demo,
    ...(demo ? { testCode: code, testLink: `/?verify=${encodeURIComponent(token)}` } : {}),
  };
}

export async function currentVerification(account: Account): Promise<VerificationChallenge> {
  if (account.emailVerified || account.authProvider !== "email") {
    return { emailVerified: true, mailConfigured: mailConfigured() };
  }
  if (mailConfigured()) return { emailVerified: false, mailConfigured: true };
  const rows = await sql<{ demo_code: string | null; demo_token: string | null }>(
    `select demo_code, demo_token
     from email_verifications
     where account_id = $1 and consumed_at is null and expires_at > now()
     order by created_at desc
     limit 1`,
    [account.id],
  );
  if (rows[0]?.demo_code && rows[0].demo_token) {
    return {
      emailVerified: false,
      mailConfigured: false,
      testCode: rows[0].demo_code,
      testLink: `/?verify=${encodeURIComponent(rows[0].demo_token)}`,
    };
  }
  return issueVerification(account);
}

export async function confirmEmailCode(accountId: string, codeRaw: unknown): Promise<Account | { error: string }> {
  const code = String(codeRaw ?? "").trim();
  if (!/^\d{6}$/.test(code)) return { error: "Enter the 6-digit confirmation code" };
  const rows = await sql<{ id: string }>(
    `update email_verifications
     set consumed_at = now()
     where account_id = $1
       and code_hash = $2
       and consumed_at is null
       and expires_at > now()
     returning id`,
    [accountId, hashToken(code)],
  );
  if (!rows[0]) return { error: "That confirmation code is invalid or expired" };
  return markEmailVerified(accountId);
}

export async function confirmEmailToken(tokenRaw: unknown): Promise<Account | { error: string }> {
  const token = String(tokenRaw ?? "").trim();
  if (!token) return { error: "Missing confirmation link" };
  const rows = await sql<{ account_id: string }>(
    `update email_verifications
     set consumed_at = now()
     where token_hash = $1
       and consumed_at is null
       and expires_at > now()
     returning account_id`,
    [hashToken(token)],
  );
  if (!rows[0]) return { error: "That confirmation link is invalid or expired" };
  return markEmailVerified(rows[0].account_id);
}

export async function accountNeedsVerification(accountId: string): Promise<boolean> {
  const account = await getAccountById(accountId);
  return Boolean(account && account.authProvider === "email" && !account.emailVerified);
}
