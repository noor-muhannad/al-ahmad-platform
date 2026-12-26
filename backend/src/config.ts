function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT || 8080),
  databaseUrl: required("DATABASE_URL"),
  redisUrl: required("REDIS_URL"),
  // 32 random bytes in base64. Losing it makes the sealed health fields unreadable.
  dataKey: Buffer.from(required("DATA_KEY"), "base64"),
  // Render gives the site address by itself.
  publicUrl: (process.env.PUBLIC_URL || required("RENDER_EXTERNAL_URL")).replace(/\/+$/, ""),
  // Set only when one container serves both the app and the API (the trial copy).
  webDir: process.env.WEB_DIR || "",
  locationDays: Number(process.env.LOCATION_RETENTION_DAYS || 30),
  // How long an alert waits for "I am on my way" before the whole team and the admin are told.
  escalateSeconds: Number(process.env.ESCALATE_SECONDS || 120),
  // The trial copy may allow short passwords (4). The real season keeps 8.
  passwordLength: Math.min(64, Math.max(4, Math.floor(Number(process.env.MIN_PASSWORD_LENGTH)) || 8)),
  poolSize: Number(process.env.DB_POOL_SIZE || 20),
  allowedOrigins: (process.env.ALLOWED_ORIGINS || "").split(",").map((value) => value.trim()).filter(Boolean),
  admin: { username: process.env.ADMIN_USERNAME || "", password: process.env.ADMIN_PASSWORD || "", displayName: process.env.ADMIN_DISPLAY_NAME || "" },
  vapid: { publicKey: process.env.VAPID_PUBLIC_KEY || "", privateKey: process.env.VAPID_PRIVATE_KEY || "", subject: process.env.VAPID_SUBJECT || "" }
};

if (config.dataKey.length !== 32) throw new Error("DATA_KEY must be 32 bytes in base64 (openssl rand -base64 32)");
