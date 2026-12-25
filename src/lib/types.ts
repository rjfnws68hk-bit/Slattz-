export type Prompt = { question: string; answer: string };

export type Profile = {
  id: string;
  displayName: string;
  age: number;
  bio: string;
  city: string;
  vibe: string;
  distanceMiles: number | null;
  interests: string[];
  prompts: Prompt[];
  photo: string;
  prefMinAge: number;
  prefMaxAge: number;
  prefMaxDistance: number;
  prefInterests: string[];
  showMilesOnCards: boolean;
  ageConfirmed: boolean;
  onboarded: boolean;
  onboardingComplete: boolean;
  photoChosen: boolean;
  slimeBalance: number;
  lastDailySlimeAt: string | null;
  boostUntil: string | null;
  boosted: boolean;
  isSample: boolean;
  lat: number | null;
  lng: number | null;
  shareLocation: boolean;
  gender: string;
  photoVerified: boolean;
};

export type MapPin = {
  id: string;
  displayName: string;
  age: number;
  city: string;
  photo: string;
  gender: string;
  photoVerified: boolean;
  distanceMiles: number;
  lat: number;
  lng: number;
};

export type SlimeState = {
  balance: number;
  lastDailySlimeAt: string | null;
  dailyAvailable: boolean;
  boostUntil: string | null;
  boosted: boolean;
  transactions: { id: string; amount: number; reason: string; createdAt: string }[];
};

export const AVATAR_CHOICES = [
  "/avatars/teen-viewer.svg",
  "/avatars/teen-mina.svg",
  "/avatars/teen-jay.svg",
  "/avatars/teen-rio.svg",
  "/avatars/teen-nia.svg",
  "/avatars/teen-kai.svg",
  "/avatars/teen-zoe.svg",
  "/avatars/teen-ash.svg",
  "/avatars/teen-lulu.svg",
  "/avatars/teen-omar.svg",
  "/avatars/teen-remy.svg",
  "/avatars/teen-bea.svg",
  "/avatars/teen-nico.svg",
] as const;

export type ChatPreview = {
  id: string;
  other: Pick<Profile, "id" | "displayName" | "age" | "photo" | "city" | "vibe" | "gender" | "photoVerified">;
  lastMessage: string;
  lastMessageAt: string;
  unread: number;
  muted: boolean;
  status: "accepted" | "pending";
  requestSent: boolean;
  glow: boolean;
};

export type ChatRequest = {
  id: string;
  other: Profile;
  openingMessage: string;
  createdAt: string;
  glow: boolean;
};

export type ChatMessage = {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  mine: boolean;
};

export const GENDER_OPTIONS = ["Female", "Male", "Non-binary", "Custom"] as const;

export const INTERESTS = [
  "Music",
  "Concerts",
  "Gaming",
  "Thrifting",
  "Gym",
  "Coffee",
  "Boba",
  "Skate",
  "Sports",
  "Anime",
  "Art",
  "Food",
  "Hiking",
  "Movies",
] as const;

export const ICEBREAKERS = [
  { label: "Hey 👋", text: "Hey! Want to be friends?" },
  { label: "Coffee run?", text: "Coffee run this week if you're free?" },
  { label: "Same interests", text: "Looks like we like some of the same stuff." },
  { label: "Hang soon?", text: "Down to hang nearby sometime?" },
] as const;
