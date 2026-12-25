import { canInteract, cohortRange } from "./age";
import { sql } from "./db";
import { discover, getViewerProfile, sendMessage } from "./store";
import type { Profile, SlimeState } from "./types";
import { newId } from "./validate";

export const SLIME_WELCOME = 150;
export const SLIME_DAILY = 50;
export const SLIME_COSTS = {
  boost: 50,
  glow: 25,
  shoutout: 75,
} as const;
export const SLIME_PACKS = [250, 700, 1500] as const;
export const BOOST_MINUTES = 30;

type TxRow = { id: string; amount: number; reason: string; created_at: string };

function sameUtcDay(value: string | null): boolean {
  if (!value) return false;
  const then = new Date(value);
  const now = new Date();
  return (
    then.getUTCFullYear() === now.getUTCFullYear() &&
    then.getUTCMonth() === now.getUTCMonth() &&
    then.getUTCDate() === now.getUTCDate()
  );
}

async function logTx(profileId: string, amount: number, reason: string): Promise<void> {
  await sql(
    "insert into slime_transactions (id, profile_id, amount, reason) values ($1, $2, $3, $4)",
    [newId("slime"), profileId, amount, reason],
  );
}

export async function grantWelcomeSlime(ownerKey: string): Promise<void> {
  const profile = await getViewerProfile(ownerKey);
  if (!profile) return;
  const rows = await sql<{ slime_welcome_granted: boolean }>(
    "select slime_welcome_granted from profiles where id = $1",
    [profile.id],
  );
  if (rows[0]?.slime_welcome_granted) return;
  await sql(
    `update profiles
     set slime_balance = slime_balance + $2,
         slime_welcome_granted = true,
         updated_at = now()
     where id = $1 and slime_welcome_granted = false`,
    [profile.id, SLIME_WELCOME],
  );
  await logTx(profile.id, SLIME_WELCOME, "welcome_bonus");
}

export async function spendSlime(
  profileId: string,
  amount: number,
  reason: string,
): Promise<{ balance: number } | { error: string }> {
  const updated = await sql<{ slime_balance: number }>(
    `update profiles
     set slime_balance = slime_balance - $2,
         updated_at = now()
     where id = $1 and slime_balance >= $2
     returning slime_balance`,
    [profileId, amount],
  );
  if (!updated[0]) return { error: "Not enough Slime" };
  await logTx(profileId, -amount, reason);
  return { balance: Number(updated[0].slime_balance) };
}

async function creditSlime(profileId: string, amount: number, reason: string): Promise<number> {
  const updated = await sql<{ slime_balance: number }>(
    `update profiles
     set slime_balance = slime_balance + $2,
         updated_at = now()
     where id = $1
     returning slime_balance`,
    [profileId, amount],
  );
  await logTx(profileId, amount, reason);
  return Number(updated[0]?.slime_balance ?? 0);
}

export async function getSlimeState(profile: Profile): Promise<SlimeState> {
  const fresh = (await getViewerProfileById(profile.id)) ?? profile;
  const transactions = await sql<TxRow>(
    `select id, amount, reason, created_at
     from slime_transactions
     where profile_id = $1
     order by created_at desc
     limit 20`,
    [profile.id],
  );
  return {
    balance: fresh.slimeBalance,
    lastDailySlimeAt: fresh.lastDailySlimeAt,
    dailyAvailable: !sameUtcDay(fresh.lastDailySlimeAt),
    boostUntil: fresh.boostUntil,
    boosted: fresh.boosted,
    transactions: transactions.map((row) => ({
      id: row.id,
      amount: Number(row.amount),
      reason: row.reason,
      createdAt: row.created_at,
    })),
  };
}

async function getViewerProfileById(id: string): Promise<Profile | null> {
  const { getProfileById } = await import("./store");
  return getProfileById(id);
}

export async function claimDailySlime(profile: Profile): Promise<SlimeState | { error: string }> {
  if (sameUtcDay(profile.lastDailySlimeAt)) return { error: "Daily Slime already claimed today" };
  const updated = await sql<{ id: string }>(
    `update profiles
     set slime_balance = slime_balance + $2,
         last_daily_slime_at = now(),
         updated_at = now()
     where id = $1
       and (last_daily_slime_at is null or last_daily_slime_at::date < (now() at time zone 'utc')::date)
     returning id`,
    [profile.id, SLIME_DAILY],
  );
  if (!updated[0]) return { error: "Daily Slime already claimed today" };
  await logTx(profile.id, SLIME_DAILY, "daily_claim");
  const fresh = await getViewerProfileById(profile.id);
  return getSlimeState(fresh ?? profile);
}

export async function demoTopUp(profile: Profile, pack: number): Promise<SlimeState | { error: string }> {
  if (!SLIME_PACKS.includes(pack as (typeof SLIME_PACKS)[number])) {
    return { error: "Pick a Slime pack" };
  }
  const claimed = await sql<{ id: string }>(
    `update profiles
     set last_demo_topup_at = now(),
         updated_at = now()
     where id = $1
       and (last_demo_topup_at is null or last_demo_topup_at::date < (now() at time zone 'utc')::date)
     returning id`,
    [profile.id],
  );
  if (!claimed[0]) return { error: "Free Demo Top-Up is available once per day" };
  await creditSlime(profile.id, pack, `demo_topup_${pack}`);
  const fresh = await getViewerProfileById(profile.id);
  return getSlimeState(fresh ?? profile);
}

export async function activateBoost(profile: Profile): Promise<SlimeState | { error: string }> {
  if (profile.boosted) return { error: "Boost is already active" };
  const spent = await spendSlime(profile.id, SLIME_COSTS.boost, "profile_boost");
  if ("error" in spent) return spent;
  await sql(
    `update profiles
     set boost_until = now() + ($2 || ' minutes')::interval,
         updated_at = now()
     where id = $1`,
    [profile.id, String(BOOST_MINUTES)],
  );
  const fresh = await getViewerProfileById(profile.id);
  return getSlimeState(fresh ?? profile);
}

export async function friendShoutout(
  profile: Profile,
): Promise<{ sent: number; slime: SlimeState } | { error: string }> {
  const range = cohortRange(profile.age);
  if (!range) return { error: "Age group unavailable" };
  const cards = (await discover(profile)).filter((card) => canInteract(profile.age, card.age)).slice(0, 3);
  if (cards.length === 0) return { error: "No one nearby in your age group right now" };
  const spent = await spendSlime(profile.id, SLIME_COSTS.shoutout, "friend_shoutout");
  if ("error" in spent) return spent;
  let sent = 0;
  for (const card of cards) {
    const result = await sendMessage(profile, card.id, "Hey! Want to be friends?");
    if (!("error" in result)) sent += 1;
  }
  const fresh = await getViewerProfileById(profile.id);
  return { sent, slime: await getSlimeState(fresh ?? profile) };
}
