import { MAX_AGE, MIN_AGE } from "./age";

const PHOTO_PREFIXES = ["data:image/jpeg;base64,", "data:image/png;base64,", "data:image/webp;base64,"];
const SAFE_PHOTO = /^\/(photos\/[a-z0-9-]+\.jpg|avatars\/[a-z0-9-]+\.svg)$/;

export function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string");
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function asPrompts(value: unknown): { question: string; answer: string }[] {
  const raw = typeof value === "string" ? safeJson(value) : value;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is { question: unknown; answer: unknown } => !!item && typeof item === "object")
    .map((item) => ({
      question: String(item.question ?? "").slice(0, 80),
      answer: String(item.answer ?? "").slice(0, 180),
    }))
    .filter((item) => item.question && item.answer)
    .slice(0, 3);
}

function safeJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function cleanText(value: unknown, max: number): string {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function cleanAge(value: unknown): number | null {
  const age = Number(value);
  if (!Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) return null;
  return age;
}

const MAX_PHOTO_CHARS = 120_000;

export const GENDERS = ["Female", "Male", "Non-binary"] as const;

export function cleanGender(value: unknown): string | null {
  const gender = cleanText(value, 24);
  if (!gender) return null;
  return gender;
}

export function isUploadedPhoto(value: unknown): boolean {
  return typeof value === "string" && PHOTO_PREFIXES.some((prefix) => value.startsWith(prefix));
}

export function isValidImageDataUrl(value: unknown): boolean {
  if (!isUploadedPhoto(value) || typeof value !== "string") return false;
  const comma = value.indexOf(",");
  if (comma < 0) return false;
  try {
    const bytes = Buffer.from(value.slice(comma + 1), "base64");
    if (bytes.length < 24) return false;
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const webp = bytes.slice(0, 4).toString("ascii") === "RIFF" && bytes.slice(8, 12).toString("ascii") === "WEBP";
    return jpeg || png || webp;
  } catch {
    return false;
  }
}

export function cleanPhoto(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  if (SAFE_PHOTO.test(value)) return value;
  if (value.length > MAX_PHOTO_CHARS) return null;
  const prefix = PHOTO_PREFIXES.find((item) => value.startsWith(item));
  if (!prefix) return null;
  const payload = value.slice(prefix.length);
  if (payload.length < 32 || payload.length > MAX_PHOTO_CHARS) return null;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) return null;
  return value;
}

export function pairIds(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}
