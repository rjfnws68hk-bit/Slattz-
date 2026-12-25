import { canInteract, clampPrefsToCohort, cohortForAge, cohortRange } from "./age";
import { sql } from "./db";
import { coordsForCity } from "./places";
import { findCity, fuzzCoords, milesBetween, sampleCoordsAround } from "./geo";
import type { ChatMessage, ChatPreview, ChatRequest, MapPin, Profile } from "./types";
import {
  asPrompts,
  asStringArray,
  cleanAge,
  cleanGender,
  cleanPhoto,
  cleanText,
  isUploadedPhoto,
  isValidImageDataUrl,
  newId,
  pairIds,
} from "./validate";

type ProfileRow = {
  id: string;
  owner_key: string | null;
  is_sample: boolean;
  display_name: string;
  age: number;
  bio: string;
  city: string;
  vibe: string;
  distance_miles: number | null;
  interests: unknown;
  prompts: unknown;
  photo: string;
  pref_min_age: number;
  pref_max_age: number;
  pref_max_distance: number;
  pref_interests: unknown;
  show_miles_on_cards: boolean;
  age_confirmed: boolean;
  onboarded: boolean;
  onboarding_complete: boolean;
  photo_chosen: boolean;
  slime_balance: number;
  last_daily_slime_at: string | null;
  boost_until: string | null;
  lat: number | string | null;
  lng: number | string | null;
  share_location: boolean;
  gender: string;
  photo_verified: boolean;
};

const SAMPLE_REPLIES: Record<string, string[]> = {
  "sample-maya": ["Yes, friend request accepted.", "Thrift run this weekend?"],
  "sample-jordan": ["Bet.", "Co-op tonight if you're around?"],
  "sample-priya": ["Hi!", "What are you watching right now?"],
  "sample-leo": ["I'm down.", "Skate park or a show?"],
  "sample-amara": ["Let's go.", "Gym buddy hours are open."],
  "sample-noah": ["Say less.", "Anime or ranked first?"],
  "sample-sofia": ["Sounds good.", "Movie night if you want in."],
  "sample-eli": ["I'm in.", "Gym or a hike this weekend?"],
  "sample-hana": ["Hey!", "Cafe sketch session sometime?"],
  "sample-marcus": ["Respect.", "Pickup game or a food run?"],
  "sample-lena": ["Yes please.", "There's a show I think you'd like."],
  "sample-owen": ["Maple says hi.", "Trail this weekend?"],
  "sample-aisha": ["Okay I like your energy.", "Market hang this weekend?"],
  "sample-diego": ["Rematch accepted.", "Food after, obviously."],
  "sample-chloe": ["Plans that actually happen.", "Want the ticket link?"],
  "sample-samira": ["Coffee run sounds perfect.", "Gym then a show?"],
  "sample-teen-mina": ["Yes!", "Playlist swap this week?"],
  "sample-teen-jay": ["I'm down.", "Hoops or a game after school?"],
  "sample-teen-rio": ["Bet.", "Boba and a new episode?"],
  "sample-teen-nia": ["Sounds fun.", "Cafe sketch session sometime?"],
  "sample-teen-omar": ["I'm in.", "Soccer or games this weekend?"],
  "sample-teen-lulu": ["Let's go.", "Skate park after school?"],
  "sample-teen-kai": ["Say less.", "Skate then co-op?"],
  "sample-teen-zoe": ["Yes please.", "Boba and art this week?"],
  "sample-teen-ash": ["I'm down.", "Pickup game after school?"],
  "sample-teen-remy": ["Sounds good.", "Cafe hang if you're free?"],
  "sample-teen-bea": ["Yes!", "Park sketch then a short skate?"],
  "sample-teen-nico": ["I'm in.", "Co-op night if people are free?"],
};

function asCoord(value: unknown): number | null {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function resolveCoords(
  city: string,
  latRaw: unknown,
  lngRaw: unknown,
  current: Profile,
): { lat: number | null; lng: number | null } {
  const lat = asCoord(latRaw);
  const lng = asCoord(lngRaw);
  if (lat != null && lng != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0)) {
    return { lat, lng };
  }
  const fromCity = coordsForCity(city);
  if (fromCity) return fromCity;
  return { lat: current.lat, lng: current.lng };
}

export function publicProfile(profile: Profile): Profile {
  return { ...profile, lat: null, lng: null };
}

function viewerPoint(viewer: Profile): { lat: number; lng: number } | null {
  if (viewer.lat != null && viewer.lng != null) return { lat: viewer.lat, lng: viewer.lng };
  const city = findCity(viewer.city);
  return city ? { lat: city.lat, lng: city.lng } : null;
}

function pointForProfile(profile: Profile, viewer: Profile): { lat: number; lng: number } | null {
  const origin = viewerPoint(viewer);
  if (profile.isSample && origin) return sampleCoordsAround(origin.lat, origin.lng, profile.id);
  if (profile.lat != null && profile.lng != null) return { lat: profile.lat, lng: profile.lng };
  const city = findCity(profile.city);
  return city ? { lat: city.lat, lng: city.lng } : null;
}

function withDistance(viewer: Profile, profile: Profile): Profile {
  const origin = viewerPoint(viewer);
  const point = pointForProfile(profile, viewer);
  if (!origin || !point) return publicProfile(profile);
  return {
    ...publicProfile(profile),
    distanceMiles: Math.round(milesBetween(origin.lat, origin.lng, point.lat, point.lng) * 10) / 10,
  };
}

function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    displayName: row.display_name,
    age: row.age,
    bio: row.bio,
    city: row.city,
    vibe: row.vibe,
    distanceMiles: row.distance_miles,
    interests: asStringArray(row.interests),
    prompts: asPrompts(row.prompts),
    photo: row.photo,
    prefMinAge: row.pref_min_age,
    prefMaxAge: row.pref_max_age,
    prefMaxDistance: row.pref_max_distance,
    prefInterests: asStringArray(row.pref_interests),
    showMilesOnCards: Boolean(row.show_miles_on_cards),
    ageConfirmed: row.age_confirmed,
    onboarded: row.onboarded,
    onboardingComplete: Boolean(row.onboarding_complete),
    photoChosen: Boolean(row.photo_chosen),
    slimeBalance: Number(row.slime_balance ?? 0),
    lastDailySlimeAt: row.last_daily_slime_at,
    boostUntil: row.boost_until,
    boosted: Boolean(row.boost_until && new Date(row.boost_until).getTime() > Date.now()),
    isSample: row.is_sample,
    lat: row.lat == null ? null : Number(row.lat),
    lng: row.lng == null ? null : Number(row.lng),
    shareLocation: Boolean(row.share_location),
    gender: row.gender ?? "",
    photoVerified: Boolean(row.photo_verified),
  };
}

export async function getProfileById(id: string): Promise<Profile | null> {
  const rows = await sql<ProfileRow>("select * from profiles where id = $1", [id]);
  return rows[0] ? mapProfile(rows[0]) : null;
}

export async function getViewerProfile(ownerKey: string): Promise<Profile | null> {
  const rows = await sql<ProfileRow>("select * from profiles where owner_key = $1", [ownerKey]);
  return rows[0] ? mapProfile(rows[0]) : null;
}

export async function ensureViewer(ownerKey: string, accountId: string): Promise<Profile> {
  const existing = await getViewerProfile(ownerKey);
  if (existing) return existing;
  const id = newId("user");
  await sql(
    `insert into profiles (
      id, owner_key, account_id, is_sample, display_name, age, bio, city, vibe, distance_miles,
      interests, prompts, photo, pref_min_age, pref_max_age, pref_max_distance,
      pref_interests, age_confirmed, onboarded, onboarding_complete, photo_chosen
    ) values (
      $1, $2, $3, false, '', 13, '', '', '', null,
      '{}', '[]'::jsonb, '', 13, 15, 25,
      '{}', false, false, false, false
    )`,
    [id, ownerKey, accountId],
  );
  const created = await getViewerProfile(ownerKey);
  if (!created) return createdProfileOrThrow(ownerKey);
  return created;
}

async function createdProfileOrThrow(ownerKey: string): Promise<Profile> {
  const created = await getViewerProfile(ownerKey);
  if (!created) throw new Error("Could not create profile");
  return created;
}

export async function confirmAge(ownerKey: string, age: number): Promise<Profile> {
  const range = cohortRange(age);
  if (!range) throw new Error("Age confirmation failed");
  const current = await getViewerProfile(ownerKey);
  if (!current) throw new Error("Profile missing");
  if (current.ageConfirmed) return current;

  await sql(
    `update profiles
     set age = $2,
         age_confirmed = true,
         pref_min_age = $3,
         pref_max_age = $4,
         updated_at = now()
     where owner_key = $1 and age_confirmed = false`,
    [ownerKey, age, range.min, range.max],
  );
  const profile = await getViewerProfile(ownerKey);
  if (!profile || !profile.ageConfirmed || !cohortForAge(profile.age)) {
    throw new Error("Age confirmation failed");
  }
  return profile;
}

export async function saveOnboarding(
  ownerKey: string,
  input: Record<string, unknown>,
): Promise<Profile | { error: string }> {
  const current = await getViewerProfile(ownerKey);
  if (!current) return { error: "Profile missing" };
  if (current.onboardingComplete) return current;

  const displayName =
    input.displayName === undefined ? current.displayName : cleanText(input.displayName, 24);
  const city = input.city === undefined ? current.city : cleanText(input.city, 40);
  const interests =
    input.interests === undefined
      ? current.interests
      : asStringArray(input.interests).map((item) => cleanText(item, 20)).filter(Boolean).slice(0, 6);
  const photo = input.photo === undefined ? current.photo : cleanPhoto(input.photo);
  const shareLocation = input.shareLocation === undefined ? current.shareLocation : Boolean(input.shareLocation);
  const coords = resolveCoords(city, input.lat, input.lng, current);
  const gender = input.gender === undefined ? current.gender : cleanGender(input.gender) ?? "";
  let nextPhoto = photo;
  let photoVerified = current.photoVerified;
  let verificationPhoto = "";

  if (input.displayName !== undefined && !displayName) return { error: "Add your name" };
  if (input.city !== undefined && !city) return { error: "Add your city" };
  if (input.gender !== undefined && !gender) return { error: "Add your gender" };
  if (input.photo !== undefined) {
    if (!photo || !isUploadedPhoto(photo) || !isValidImageDataUrl(photo)) {
      return { error: "Upload a photo from your device" };
    }
    nextPhoto = photo;
    photoVerified = false;
  }
  if (input.verificationPhoto !== undefined) {
    if (!isValidImageDataUrl(input.verificationPhoto)) {
      return { error: "Upload a clear verification selfie" };
    }
    if (!nextPhoto || !isValidImageDataUrl(nextPhoto)) {
      return { error: "Upload a profile photo first" };
    }
    verificationPhoto = String(input.verificationPhoto);
    photoVerified = true;
  }

  await sql(
    `update profiles
     set display_name = $2,
         city = $3,
         interests = $4,
         photo = $5,
         photo_chosen = $6,
         lat = $7,
         lng = $8,
         share_location = $9,
         gender = $10,
         photo_verified = $11,
         verification_photo = case when $12 = '' then verification_photo else $12 end,
         updated_at = now()
     where owner_key = $1 and onboarding_complete = false`,
    [
      ownerKey,
      displayName,
      city,
      interests,
      nextPhoto ?? "",
      Boolean(nextPhoto),
      coords.lat,
      coords.lng,
      shareLocation,
      gender,
      photoVerified,
      verificationPhoto,
    ],
  );
  const updated = await getViewerProfile(ownerKey);
  if (!updated) return { error: "Could not save profile" };
  return updated;
}

export async function completeOnboarding(ownerKey: string): Promise<Profile | { error: string }> {
  const current = await getViewerProfile(ownerKey);
  if (!current) return { error: "Profile missing" };
  if (current.onboardingComplete) return current;
  if (!current.displayName) return { error: "Add your name" };
  if (!current.city) return { error: "Add your city" };
  if (!current.ageConfirmed || !cohortForAge(current.age)) return { error: "Confirm your age first" };
  if (current.interests.length < 1) return { error: "Pick at least 1 interest" };
  if (!current.gender) return { error: "Add your gender" };
  if (!current.photoChosen || !isValidImageDataUrl(current.photo)) {
    return { error: "Upload a profile photo from your device" };
  }
  if (!current.photoVerified) return { error: "Verify your photo first" };

  await sql(
    `update profiles
     set onboarded = true,
         onboarding_complete = true,
         updated_at = now()
     where owner_key = $1`,
    [ownerKey],
  );
  const { grantWelcomeSlime } = await import("./slime");
  await grantWelcomeSlime(ownerKey);
  const profile = await getViewerProfile(ownerKey);
  if (!profile?.onboardingComplete) return { error: "Could not finish setup" };
  if (profile.age >= 18) await seedSocial(ownerKey, profile);
  else await ensureIncomingRequests(ownerKey, profile);
  return profile;
}

async function seedSocial(ownerKey: string, viewer: Profile): Promise<void> {
  const seeded = await sql<{ owner_key: string }>("select owner_key from social_seeds where owner_key = $1", [
    ownerKey,
  ]);
  if (seeded[0]) return;
  if (viewer.age < 18) {
    await ensureIncomingRequests(ownerKey, viewer);
    return;
  }
  const viewerId = viewer.id;

  const threads: { other: string; lines: { fromOther: boolean; body: string; minutesAgo: number }[] }[] = [
    {
      other: "sample-maya",
      lines: [
        { fromOther: true, body: "Saw we both like coffee and concerts.", minutesAgo: 48 },
        { fromOther: false, body: "Yes! Any shows coming up?", minutesAgo: 41 },
        { fromOther: true, body: "There's a cheap one in Bushwick Friday.", minutesAgo: 36 },
      ],
    },
    {
      other: "sample-jordan",
      lines: [
        { fromOther: true, body: "Need a fourth for co-op this week.", minutesAgo: 18 },
        { fromOther: false, body: "I'm in if the snacks are serious.", minutesAgo: 12 },
      ],
    },
  ];

  for (const thread of threads) {
    const conversationId = await ensureConversation(viewerId, thread.other);
    for (const line of thread.lines) {
      await sql(
        `insert into messages (id, conversation_id, sender_id, body, created_at)
         values ($1, $2, $3, $4, now() - ($5 || ' minutes')::interval)`,
        [newId("msg"), conversationId, line.fromOther ? thread.other : viewerId, line.body, String(line.minutesAgo)],
      );
    }
    await sql("update conversations set last_message_at = now() - interval '6 minutes' where id = $1", [
      conversationId,
    ]);
    await markRead(conversationId, thread.other);
    await markRead(conversationId, viewerId);
  }

  await sql("insert into social_seeds (owner_key) values ($1) on conflict do nothing", [ownerKey]);
  await ensureIncomingRequests(ownerKey, viewer);
}

const INCOMING_REQUESTS: Record<string, { other: string; body: string; minutesAgo: number }[]> = {
  "13-15": [
    { other: "sample-teen-mina", body: "Want to swap playlists and draw at the park?", minutesAgo: 8 },
    { other: "sample-teen-jay", body: "Pickup basketball or a co-op game after school?", minutesAgo: 16 },
    { other: "sample-teen-rio", body: "Boba run and a new anime episode if you're free.", minutesAgo: 27 },
    { other: "sample-teen-lulu", body: "Skate session after school, then a snack?", minutesAgo: 41 },
  ],
  "16-17": [
    { other: "sample-teen-kai", body: "Skate after school, then co-op if people are around.", minutesAgo: 8 },
    { other: "sample-teen-zoe", body: "Boba and an art hang this week if you want in.", minutesAgo: 16 },
    { other: "sample-teen-ash", body: "Pickup basketball and food after. You in?", minutesAgo: 27 },
    { other: "sample-teen-bea", body: "Sketch at the park, then a short skate?", minutesAgo: 41 },
  ],
  "18+": [
    { other: "sample-priya", body: "Anime night this week if you want to join.", minutesAgo: 8 },
    { other: "sample-leo", body: "Saw you like coffee and games. Skate session or a show this weekend?", minutesAgo: 16 },
    { other: "sample-hana", body: "Hey! Want to sketch at a cafe sometime?", minutesAgo: 27 },
    { other: "sample-noah", body: "Looking for people nearby for co-op and anime hangs.", minutesAgo: 41 },
    { other: "sample-aisha", body: "Market and a small show this weekend if you want in.", minutesAgo: 55 },
  ],
};

export async function ensureIncomingRequests(ownerKey: string, viewer: Profile): Promise<void> {
  const seeded = await sql<{ owner_key: string }>("select owner_key from request_seeds where owner_key = $1", [
    ownerKey,
  ]);
  if (seeded[0]) return;

  const cohort = cohortForAge(viewer.age);
  const incoming = cohort ? INCOMING_REQUESTS[cohort] ?? [] : [];
  let created = 0;
  for (const request of incoming) {
    if (created >= 4) break;
    const other = await getProfileById(request.other);
    if (!other || !canInteract(viewer.age, other.age)) continue;
    const [profileA, profileB] = pairIds(viewer.id, request.other);
    const existing = await sql<{ id: string }>(
      "select id from conversations where profile_a = $1 and profile_b = $2",
      [profileA, profileB],
    );
    if (existing[0]) continue;
    const conversationId = await ensureConversation(viewer.id, request.other, {
      status: "pending",
      requestedBy: request.other,
    });
    await sql(
      `insert into messages (id, conversation_id, sender_id, body, created_at)
       values ($1, $2, $3, $4, now() - ($5 || ' minutes')::interval)`,
      [newId("msg"), conversationId, request.other, request.body, String(request.minutesAgo)],
    );
    await sql("update conversations set last_message_at = now() - ($2 || ' minutes')::interval where id = $1", [
      conversationId,
      String(request.minutesAgo),
    ]);
    await markRead(conversationId, request.other);
    created += 1;
  }

  await sql("insert into request_seeds (owner_key) values ($1) on conflict do nothing", [ownerKey]);
}

export async function updateViewer(
  ownerKey: string,
  input: Record<string, unknown>,
): Promise<Profile | { error: string }> {
  const current = await getViewerProfile(ownerKey);
  if (!current) return { error: "Profile missing" };
  if (!current.onboardingComplete) return { error: "Finish setting up your profile first" };

  const displayName = input.displayName === undefined ? current.displayName : cleanText(input.displayName, 24);
  const age = input.age === undefined ? current.age : cleanAge(input.age);
  const bio = input.bio === undefined ? current.bio : cleanText(input.bio, 180);
  const city = input.city === undefined ? current.city : cleanText(input.city, 40);
  const vibe = input.vibe === undefined ? current.vibe : cleanText(input.vibe, 24);
  const photo = input.photo === undefined ? current.photo : cleanPhoto(input.photo);
  const interests =
    input.interests === undefined
      ? current.interests
      : asStringArray(input.interests).map((item) => cleanText(item, 20)).filter(Boolean).slice(0, 6);
  const prompts = input.prompts === undefined ? current.prompts : asPrompts(input.prompts);
  let prefMinAge = input.prefMinAge === undefined ? current.prefMinAge : cleanAge(input.prefMinAge);
  let prefMaxAge = input.prefMaxAge === undefined ? current.prefMaxAge : cleanAge(input.prefMaxAge);
  const prefMaxDistance =
    input.prefMaxDistance === undefined ? current.prefMaxDistance : Number(input.prefMaxDistance);
  const prefInterests =
    input.prefInterests === undefined
      ? current.prefInterests
      : asStringArray(input.prefInterests).map((item) => cleanText(item, 20)).filter(Boolean).slice(0, 6);
  const showMilesOnCards =
    input.showMilesOnCards === undefined ? current.showMilesOnCards : Boolean(input.showMilesOnCards);
  const shareLocation = input.shareLocation === undefined ? current.shareLocation : Boolean(input.shareLocation);
  const coords = resolveCoords(city, input.lat, input.lng, current);
  const gender = input.gender === undefined ? current.gender : cleanGender(input.gender);

  if (!displayName) return { error: "Add a display name" };
  if (age === null) return { error: "Age must be 13 or older" };
  if (!canInteract(current.age, age)) return { error: "Age must stay in your age group" };
  if (!photo) return { error: "Photo must be a smaller JPG, PNG, WebP, or illustrated avatar" };
  if (!gender) return { error: "Add your gender" };
  if (prefMinAge === null || prefMaxAge === null) return { error: "Filter ages must stay in your age group" };
  if (prefMinAge > prefMaxAge) return { error: "Minimum age cannot be above maximum age" };
  const range = cohortRange(current.age);
  if (!range) return { error: "Age group unavailable" };
  if (current.age < 18) {
    if (prefMinAge !== range.min || prefMaxAge !== range.max) {
      return { error: `Age range locked to ${range.min}–${range.max}` };
    }
  } else if (prefMinAge < range.min || prefMaxAge > range.max) {
    return { error: "Adult filters stay at 18 and up" };
  }
  const clamped = clampPrefsToCohort(current.age, prefMinAge, prefMaxAge);
  if (!clamped) return { error: "Age group unavailable" };
  prefMinAge = clamped.prefMinAge;
  prefMaxAge = clamped.prefMaxAge;
  if (!Number.isInteger(prefMaxDistance) || prefMaxDistance < 1 || prefMaxDistance > 100) {
    return { error: "Distance must be between 1 and 100 miles" };
  }

  await sql(
    `update profiles set
      display_name = $2, age = $3, bio = $4, city = $5, vibe = $6, photo = $7,
      interests = $8, prompts = $9::jsonb, pref_min_age = $10, pref_max_age = $11,
      pref_max_distance = $12, pref_interests = $13, show_miles_on_cards = $14,
      lat = $15, lng = $16, share_location = $17, gender = $18, updated_at = now()
     where owner_key = $1`,
    [
      ownerKey,
      displayName,
      age,
      bio,
      city,
      vibe,
      photo,
      interests,
      JSON.stringify(prompts),
      prefMinAge,
      prefMaxAge,
      prefMaxDistance,
      prefInterests,
      showMilesOnCards,
      coords.lat,
      coords.lng,
      shareLocation,
      gender,
    ],
  );
  const updated = await getViewerProfile(ownerKey);
  if (!updated) return { error: "Could not save profile" };
  return updated;
}

async function blockedIds(viewerId: string): Promise<Set<string>> {
  const rows = await sql<{ id: string }>(
    `select blocked_id as id from blocks where blocker_id = $1
     union
     select blocker_id as id from blocks where blocked_id = $1`,
    [viewerId],
  );
  return new Set(rows.map((row) => row.id));
}

export async function discover(viewer: Profile): Promise<Profile[]> {
  const range = cohortRange(viewer.age);
  if (!range) return [];
  const blocked = await blockedIds(viewer.id);
  const minAge = Math.max(range.min, viewer.prefMinAge);
  const maxAge = Math.min(range.max, viewer.prefMaxAge);
  const rows = await sql<ProfileRow>(
    `select p.*
     from profiles p
     where p.id <> $1
       and p.age >= $2
       and p.age <= $3
       and p.age >= $5
       and p.age <= $6
       and p.onboarded = true
       and (p.distance_miles is null or p.distance_miles <= $4)
       and not exists (
         select 1 from conversations c
         where (c.profile_a = $1 and c.profile_b = p.id)
            or (c.profile_b = $1 and c.profile_a = p.id)
       )
     order by (p.boost_until is not null and p.boost_until > now()) desc, p.is_sample desc, p.distance_miles nulls last, p.display_name
     limit 40`,
    [viewer.id, minAge, maxAge, viewer.prefMaxDistance, range.min, range.max],
  );
  return rows
    .map(mapProfile)
    .filter((profile) => !blocked.has(profile.id))
    .filter((profile) => canInteract(viewer.age, profile.age))
    .filter((profile) =>
      viewer.prefInterests.length === 0
        ? true
        : profile.interests.some((interest) => viewer.prefInterests.includes(interest)),
    )
    .map((profile) => withDistance(viewer, profile))
    .filter((profile) => profile.distanceMiles == null || profile.distanceMiles <= viewer.prefMaxDistance);
}

export async function listMapPins(viewer: Profile): Promise<{ center: { lat: number; lng: number }; pins: MapPin[] }> {
  const origin = viewerPoint(viewer) ?? { lat: 40.7128, lng: -74.006 };
  const range = cohortRange(viewer.age);
  if (!range) return { center: origin, pins: [] };
  const blocked = await blockedIds(viewer.id);
  const rows = await sql<ProfileRow>(
    `select p.*
     from profiles p
     where p.id <> $1
       and p.age >= $2
       and p.age <= $3
       and p.onboarded = true
       and p.share_location = true
     order by p.display_name
     limit 60`,
    [viewer.id, range.min, range.max],
  );
  const pins: MapPin[] = [];
  for (const row of rows) {
    const profile = mapProfile(row);
    if (blocked.has(profile.id) || !canInteract(viewer.age, profile.age)) continue;
    const point = pointForProfile(profile, viewer);
    if (!point) continue;
    const fuzzed = fuzzCoords(point.lat, point.lng, profile.id);
    pins.push({
      id: profile.id,
      displayName: profile.displayName,
      age: profile.age,
      city: profile.city,
      photo: profile.photo,
      gender: profile.gender,
      photoVerified: profile.photoVerified,
      distanceMiles: Math.round(milesBetween(origin.lat, origin.lng, point.lat, point.lng) * 10) / 10,
      lat: fuzzed.lat,
      lng: fuzzed.lng,
    });
  }
  return { center: origin, pins };
}

export async function swipe(
  viewer: Profile,
  targetId: string,
  action: "like" | "pass" | "superlike",
): Promise<{ ok: true } | { error: string }> {
  if (targetId === viewer.id) return { error: "You cannot swipe on yourself" };
  const target = await getProfileById(targetId);
  if (!target || !canInteract(viewer.age, target.age)) return { error: "Profile unavailable" };
  const blocked = await blockedIds(viewer.id);
  if (blocked.has(targetId)) return { error: "Profile unavailable" };
  await sql(
    `insert into swipes (id, actor_id, target_id, action)
     values ($1, $2, $3, $4)
     on conflict (actor_id, target_id) do update set action = excluded.action, created_at = now()`,
    [newId("swipe"), viewer.id, targetId, action],
  );
  return { ok: true };
}

export async function undoPass(viewer: Profile): Promise<Profile | null> {
  const rows = await sql<{ id: string; target_id: string; action: string }>(
    `select id, target_id, action from swipes
     where actor_id = $1
     order by created_at desc
     limit 1`,
    [viewer.id],
  );
  const last = rows[0];
  if (!last || last.action !== "pass") return null;
  await sql("delete from swipes where id = $1 and actor_id = $2", [last.id, viewer.id]);
  const restored = await getProfileById(last.target_id);
  return restored ? publicProfile(restored) : null;
}

export async function resetDeck(viewer: Profile): Promise<void> {
  await sql("delete from swipes where actor_id = $1 and action = 'pass'", [viewer.id]);
}

export async function ensureConversation(
  a: string,
  b: string,
  options?: { status?: "pending" | "accepted"; requestedBy?: string },
): Promise<string> {
  const [profileA, profileB] = pairIds(a, b);
  const existing = await sql<{ id: string }>(
    "select id from conversations where profile_a = $1 and profile_b = $2",
    [profileA, profileB],
  );
  if (existing[0]) return existing[0].id;
  const id = newId("chat");
  await sql(
    `insert into conversations (id, profile_a, profile_b, status, requested_by)
     values ($1, $2, $3, $4, $5)
     on conflict (profile_a, profile_b) do nothing`,
    [id, profileA, profileB, options?.status ?? "accepted", options?.requestedBy ?? null],
  );
  const created = await sql<{ id: string }>(
    "select id from conversations where profile_a = $1 and profile_b = $2",
    [profileA, profileB],
  );
  return created[0]?.id ?? id;
}

async function markRead(conversationId: string, profileId: string): Promise<void> {
  await sql(
    `insert into conversation_reads (conversation_id, profile_id, last_read_at)
     values ($1, $2, now())
     on conflict (conversation_id, profile_id) do update set last_read_at = now()`,
    [conversationId, profileId],
  );
}

async function conversationForViewer(viewerId: string, conversationId: string) {
  const rows = await sql<{
    id: string;
    profile_a: string;
    profile_b: string;
    status: string;
    requested_by: string | null;
  }>(
    "select id, profile_a, profile_b, status, requested_by from conversations where id = $1",
    [conversationId],
  );
  const row = rows[0];
  if (!row) return null;
  if (row.profile_a !== viewerId && row.profile_b !== viewerId) return null;
  return row;
}

type ConversationListRow = {
  id: string;
  profile_a: string;
  profile_b: string;
  status: string;
  requested_by: string | null;
  last_message_at: string;
  last_body: string | null;
  unread: string | number;
  muted: boolean;
  glow: boolean;
};

async function listConversationRows(viewerId: string): Promise<ConversationListRow[]> {
  return sql<ConversationListRow>(
    `select c.id, c.profile_a, c.profile_b, c.status, c.requested_by, c.glow, c.last_message_at,
            (
              select m.body from messages m
              where m.conversation_id = c.id
              order by m.created_at desc
              limit 1
            ) as last_body,
            (
              select count(*) from messages m
              where m.conversation_id = c.id
                and m.sender_id <> $1
                and m.created_at > coalesce(
                  (select r.last_read_at from conversation_reads r
                   where r.conversation_id = c.id and r.profile_id = $1),
                  'epoch'::timestamptz
                )
            ) as unread,
            exists (
              select 1 from mutes mu
              where mu.muter_id = $1
                and mu.muted_id = case when c.profile_a = $1 then c.profile_b else c.profile_a end
            ) as muted
     from conversations c
     where (c.profile_a = $1 or c.profile_b = $1)
       and c.status <> 'declined'
     order by c.last_message_at desc`,
    [viewerId],
  );
}

export async function listChats(viewer: Profile): Promise<ChatPreview[]> {
  const blocked = await blockedIds(viewer.id);
  const rows = await listConversationRows(viewer.id);
  const chats: ChatPreview[] = [];
  for (const row of rows) {
    const otherId = row.profile_a === viewer.id ? row.profile_b : row.profile_a;
    if (blocked.has(otherId)) continue;
    const incomingPending = row.status === "pending" && row.requested_by !== viewer.id;
    if (incomingPending) continue;
    const other = await getProfileById(otherId);
    if (!other || !canInteract(viewer.age, other.age)) continue;
    const requestSent = row.status === "pending" && row.requested_by === viewer.id;
    chats.push({
      id: row.id,
      other: {
        id: other.id,
        displayName: other.displayName,
        age: other.age,
        photo: other.photo,
        city: other.city,
        vibe: other.vibe,
        gender: other.gender,
        photoVerified: other.photoVerified,
      },
      lastMessage: row.last_body ?? "",
      lastMessageAt: row.last_message_at,
      unread: row.muted || requestSent ? 0 : Number(row.unread) || 0,
      muted: Boolean(row.muted),
      status: requestSent ? "pending" : "accepted",
      requestSent,
      glow: Boolean(row.glow),
    });
  }
  return chats;
}

export async function listRequests(viewer: Profile): Promise<ChatRequest[]> {
  const blocked = await blockedIds(viewer.id);
  const rows = await listConversationRows(viewer.id);
  const requests: ChatRequest[] = [];
  for (const row of rows) {
    if (row.status !== "pending" || row.requested_by === viewer.id) continue;
    const otherId = row.profile_a === viewer.id ? row.profile_b : row.profile_a;
    if (blocked.has(otherId)) continue;
    const other = await getProfileById(otherId);
    if (!other || !canInteract(viewer.age, other.age)) continue;
    requests.push({
      id: row.id,
      other: publicProfile(other),
      openingMessage: row.last_body ?? "",
      createdAt: row.last_message_at,
      glow: Boolean(row.glow),
    });
  }
  return requests;
}

export async function respondToRequest(
  viewer: Profile,
  conversationId: string,
  action: "accept" | "decline",
): Promise<{ conversationId: string; status: "accepted" | "declined" } | { error: string }> {
  const conversation = await conversationForViewer(viewer.id, conversationId);
  if (!conversation) return { error: "Request unavailable" };
  if (conversation.status !== "pending" || conversation.requested_by === viewer.id) {
    return { error: "Request unavailable" };
  }
  const otherId = conversation.profile_a === viewer.id ? conversation.profile_b : conversation.profile_a;
  const blocked = await blockedIds(viewer.id);
  if (blocked.has(otherId)) return { error: "Request unavailable" };
  const other = await getProfileById(otherId);
  if (!other || !canInteract(viewer.age, other.age)) return { error: "Request unavailable" };

  if (action === "decline") {
    await sql("update conversations set status = 'declined' where id = $1", [conversationId]);
    return { conversationId, status: "declined" };
  }

  await sql("update conversations set status = 'accepted' where id = $1", [conversationId]);
  await markRead(conversationId, viewer.id);
  return { conversationId, status: "accepted" };
}

async function maybeSampleReply(viewerId: string, other: Profile, conversationId: string): Promise<void> {
  if (!other.isSample) return;
  const recent = await sql<{ id: string; sender_id: string; created_at: string }>(
    `select id, sender_id, created_at from messages
     where conversation_id = $1
     order by created_at desc
     limit 1`,
    [conversationId],
  );
  const last = recent[0];
  if (!last || last.sender_id !== viewerId) return;
  const ageMs = Date.now() - new Date(last.created_at).getTime();
  if (ageMs < 900) return;
  const claimed = await sql<{ replied_to_message_id: string }>(
    `insert into sample_replies (replied_to_message_id, conversation_id)
     values ($1, $2)
     on conflict do nothing
     returning replied_to_message_id`,
    [last.id, conversationId],
  );
  if (!claimed[0]) return;
  const replies = SAMPLE_REPLIES[other.id] ?? ["Hey, good to hear from you."];
  const count = await sql<{ n: string }>(
    "select count(*)::text as n from messages where conversation_id = $1 and sender_id = $2",
    [conversationId, other.id],
  );
  const body = replies[Number(count[0]?.n ?? 0) % replies.length];
  await sql(
    "insert into messages (id, conversation_id, sender_id, body) values ($1, $2, $3, $4)",
    [newId("msg"), conversationId, other.id, body],
  );
  await sql("update conversations set last_message_at = now() where id = $1", [conversationId]);
}

export async function getMessages(
  viewer: Profile,
  conversationId: string,
): Promise<{ other: Profile; messages: ChatMessage[]; muted: boolean } | { error: string }> {
  const conversation = await conversationForViewer(viewer.id, conversationId);
  if (!conversation) return { error: "Chat unavailable" };
  if (conversation.status === "declined") return { error: "Chat unavailable" };
  if (conversation.status === "pending" && conversation.requested_by !== viewer.id) {
    return { error: "Accept this request first" };
  }
  const otherId = conversation.profile_a === viewer.id ? conversation.profile_b : conversation.profile_a;
  const blocked = await blockedIds(viewer.id);
  if (blocked.has(otherId)) return { error: "Chat unavailable" };
  const other = await getProfileById(otherId);
  if (!other || !canInteract(viewer.age, other.age)) return { error: "Chat unavailable" };
  if (conversation.status === "accepted") {
    await maybeSampleReply(viewer.id, other, conversationId);
  }
  const rows = await sql<{ id: string; sender_id: string; body: string; created_at: string }>(
    `select id, sender_id, body, created_at from messages
     where conversation_id = $1
     order by created_at asc
     limit 200`,
    [conversationId],
  );
  await markRead(conversationId, viewer.id);
  const muted = await sql<{ muted_id: string }>(
    "select muted_id from mutes where muter_id = $1 and muted_id = $2",
    [viewer.id, otherId],
  );
  return {
    other: publicProfile(other),
    muted: Boolean(muted[0]),
    messages: rows.map((row) => ({
      id: row.id,
      senderId: row.sender_id,
      body: row.body,
      createdAt: row.created_at,
      mine: row.sender_id === viewer.id,
    })),
  };
}

export async function sendMessage(
  viewer: Profile,
  targetId: string,
  bodyRaw: unknown,
  options?: { glow?: boolean },
): Promise<{ conversationId: string; status: "accepted" | "pending"; requestSent: boolean; glow: boolean } | { error: string }> {
  const body = cleanText(bodyRaw, 500);
  if (!body) return { error: "Write a message first" };
  if (targetId === viewer.id) return { error: "You cannot message yourself" };
  const target = await getProfileById(targetId);
  if (!target || !canInteract(viewer.age, target.age) || !target.onboarded) {
    return { error: "Profile unavailable" };
  }
  const blocked = await blockedIds(viewer.id);
  if (blocked.has(targetId)) return { error: "Profile unavailable" };

  const [profileA, profileB] = pairIds(viewer.id, targetId);
  const existing = await sql<{ id: string; status: string; requested_by: string | null; glow: boolean }>(
    "select id, status, requested_by, glow from conversations where profile_a = $1 and profile_b = $2",
    [profileA, profileB],
  );
  const current = existing[0];
  if (current?.status === "declined") return { error: "This request was declined" };
  if (current?.status === "pending" && current.requested_by !== viewer.id) {
    return { error: "Accept this request first" };
  }

  const wantsGlow = Boolean(options?.glow) && (!current || current.status === "pending");
  if (wantsGlow) {
    const { spendSlime, SLIME_COSTS } = await import("./slime");
    const spent = await spendSlime(viewer.id, SLIME_COSTS.glow, "glow_request");
    if ("error" in spent) return spent;
  }

  const conversationId =
    current?.id ??
    (await ensureConversation(viewer.id, targetId, { status: "pending", requestedBy: viewer.id }));
  await sql(
    "insert into messages (id, conversation_id, sender_id, body) values ($1, $2, $3, $4)",
    [newId("msg"), conversationId, viewer.id, body],
  );
  await sql(
    "update conversations set last_message_at = now(), glow = case when $2 then true else glow end where id = $1",
    [conversationId, wantsGlow],
  );
  await markRead(conversationId, viewer.id);
  const status = current?.status === "accepted" ? "accepted" : "pending";
  return { conversationId, status, requestSent: status === "pending", glow: wantsGlow || Boolean(current?.glow) };
}

export async function openChatWith(
  viewer: Profile,
  targetId: string,
): Promise<{ conversationId: string } | { error: string }> {
  const target = await getProfileById(targetId);
  if (!target || !canInteract(viewer.age, target.age)) return { error: "Profile unavailable" };
  const blocked = await blockedIds(viewer.id);
  if (blocked.has(targetId)) return { error: "Profile unavailable" };
  const [profileA, profileB] = pairIds(viewer.id, targetId);
  const existing = await sql<{ id: string; status: string }>(
    "select id, status from conversations where profile_a = $1 and profile_b = $2",
    [profileA, profileB],
  );
  if (!existing[0] || existing[0].status !== "accepted") return { error: "Chat unavailable" };
  return { conversationId: existing[0].id };
}

export async function setMute(viewer: Profile, targetId: string, muted: boolean): Promise<void> {
  if (muted) {
    await sql(
      "insert into mutes (muter_id, muted_id) values ($1, $2) on conflict do nothing",
      [viewer.id, targetId],
    );
  } else {
    await sql("delete from mutes where muter_id = $1 and muted_id = $2", [viewer.id, targetId]);
  }
}

export async function blockProfile(viewer: Profile, targetId: string): Promise<void> {
  await sql(
    "insert into blocks (blocker_id, blocked_id) values ($1, $2) on conflict do nothing",
    [viewer.id, targetId],
  );
}

export async function reportProfile(
  viewer: Profile,
  targetId: string,
  reasonRaw: unknown,
  detailsRaw: unknown,
): Promise<{ ok: true } | { error: string }> {
  const reason = cleanText(reasonRaw, 40);
  const allowed = ["Spam", "Harassment", "Fake profile", "Underage concern", "Other"];
  if (!allowed.includes(reason)) return { error: "Pick a report reason" };
  const target = await getProfileById(targetId);
  if (!target || !canInteract(viewer.age, target.age)) return { error: "Profile unavailable" };
  await sql(
    "insert into reports (id, reporter_id, reported_id, reason, details) values ($1, $2, $3, $4, $5)",
    [newId("report"), viewer.id, targetId, reason, cleanText(detailsRaw, 240)],
  );
  await blockProfile(viewer, targetId);
  return { ok: true };
}

export async function unreadTotal(viewer: Profile): Promise<number> {
  const chats = await listChats(viewer);
  const requests = await listRequests(viewer);
  return chats.reduce((sum, chat) => sum + chat.unread, 0) + requests.length;
}
