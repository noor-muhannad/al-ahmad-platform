import { z } from "zod";
import { config } from "./config";

export const NAME_LENGTH = 100;
// Control characters break storage, and invisible direction marks would make two different names look the same.
const HIDDEN = /[\p{Cc}\u061C\u200B\u200E\u200F\u2028-\u202E\u2060\u2066-\u2069\uFEFF]/gu;

// Any visible text is a valid name: Arabic, emojis, @ and other symbols. Returns "" when nothing visible is left.
export function cleanName(value: string): string {
  const name = value.replace(HIDDEN, "").normalize("NFC").trim();
  return /[^\s\p{Default_Ignorable_Code_Point}]/u.test(name) ? name : "";
}

// Stored and compared in lower case, so "Ali@x" and "ali@X" are the same user. Returns "" for an empty or too long name.
export function normalizeUsername(value: string): string {
  const username = cleanName(value).toLocaleLowerCase("ar").normalize("NFC");
  return username.length <= NAME_LENGTH ? username : "";
}

export const displayName = z.string().transform(cleanName).refine(Boolean, "display_name_required").refine((value) => value.length <= NAME_LENGTH, "display_name_too_long");
export const text = (max: number) => z.string().transform((value) => value.trim().slice(0, max));
const COMMON = new Set(["12345678", "123456789", "1234567890", "password", "11111111", "00000000", "qwertyui", "87654321", "0000", "1111", "1234", "4321", "1212"]);
export const newPassword = z.string("weak_password").min(config.passwordLength, "weak_password").max(128, "weak_password").refine((value) => !COMMON.has(value.toLowerCase()), "weak_password");
export const role = z.enum(["pilgrim", "contractor", "maleGuide", "femaleGuide", "admin"], "invalid_role");
export const age = z.preprocess((value) => (value === "" || value === null ? null : Number(value)), z.number("invalid_age").int("invalid_age").min(1, "invalid_age").max(120, "invalid_age").nullable());
export const coordinate = (limit: number) =>
  z.preprocess((value) => (value === "" || value === null ? null : Number(value)), z.number("invalid_coordinates").min(-limit, "invalid_coordinates").max(limit, "invalid_coordinates").nullable());

// Device clocks can be wrong, so timestamps from the phone are checked before they are stored.
export function deviceTime(value: unknown): string | null {
  const time = Date.parse(String(value || ""));
  const now = Date.now();
  return time > now - 7 * 86400_000 && time < now + 5 * 60_000 ? new Date(time).toISOString() : null;
}

export interface Position { lat: number; lng: number; accuracy: number; capturedAt: string | null }

export function position(value: any): Position | null {
  if (!Number.isFinite(value?.lat) || !Number.isFinite(value?.lng) || Math.abs(value.lat) > 90 || Math.abs(value.lng) > 180) return null;
  return { lat: value.lat, lng: value.lng, accuracy: Number.isFinite(value.accuracy) ? Math.max(0, value.accuracy) : 0, capturedAt: deviceTime(value.capturedAt) };
}
