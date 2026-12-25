export const MIN_AGE = 13;
export const MAX_AGE = 99;

export type AgeCohort = "13-15" | "16-17" | "18+";

export function cohortForAge(age: number): AgeCohort | null {
  if (!Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) return null;
  if (age <= 15) return "13-15";
  if (age <= 17) return "16-17";
  return "18+";
}

export function cohortRange(age: number): { min: number; max: number } | null {
  const cohort = cohortForAge(age);
  if (cohort === "13-15") return { min: 13, max: 15 };
  if (cohort === "16-17") return { min: 16, max: 17 };
  if (cohort === "18+") return { min: 18, max: MAX_AGE };
  return null;
}

export function sameCohort(a: number, b: number): boolean {
  const left = cohortForAge(a);
  return left !== null && left === cohortForAge(b);
}

export function cohortLabel(age: number): string {
  const cohort = cohortForAge(age);
  if (cohort === "13-15") return "Age range locked to 13–15";
  if (cohort === "16-17") return "Age range locked to 16–17";
  if (cohort === "18+") return "Age range locked to 18+";
  return "Age range unavailable";
}

export function clampPrefsToCohort(
  age: number,
  prefMinAge: number,
  prefMaxAge: number,
): { prefMinAge: number; prefMaxAge: number } | null {
  const range = cohortRange(age);
  if (!range) return null;
  const min = Math.max(range.min, prefMinAge);
  const max = Math.min(range.max, prefMaxAge);
  if (min > max) return { prefMinAge: range.min, prefMaxAge: range.max };
  return { prefMinAge: min, prefMaxAge: max };
}

export function viewerIsReady<T extends { ageConfirmed: boolean; age: number; onboardingComplete?: boolean; onboarded?: boolean }>(
  profile: T | null | undefined,
): profile is T {
  const complete = Boolean(profile?.onboardingComplete ?? profile?.onboarded);
  return Boolean(profile?.ageConfirmed && complete && cohortForAge(profile.age));
}

export function canInteract(viewerAge: number, otherAge: number): boolean {
  return sameCohort(viewerAge, otherAge);
}
