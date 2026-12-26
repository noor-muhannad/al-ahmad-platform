import { z } from "zod";
import { config } from "./config";

export function normalizeUsername(value: string): string {
  const username = value.trim().replace(/\s+/g, " ").toLocaleLowerCase("ar");
  return username.length >= 3 && username.length <= 60 && /^[\p{L}\p{N}._ -]+$/u.test(username) ? username : "";
}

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
