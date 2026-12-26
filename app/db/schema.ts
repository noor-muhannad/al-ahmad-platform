import { index, integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  phone: text("phone").primaryKey(),
  role: text("role").notNull(),
  lastLoginAt: text("last_login_at").notNull(),
  groupCode: text("group_code")
});

export const accounts = sqliteTable("accounts", {
  username: text("username").primaryKey(),
  displayName: text("display_name").notNull(),
  phone: text("phone").notNull().default(""),
  role: text("role").notNull(),
  campaignId: text("campaign_id"),
  age: integer("age"),
  gender: text("gender").notNull().default(""),
  illness: text("illness").notNull().default(""),
  medications: text("medications").notNull().default(""),
  passwordSalt: text("password_salt").notNull(),
  passwordHash: text("password_hash").notNull(),
  mustChangePassword: integer("must_change_password", { mode: "boolean" }).notNull().default(false),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  failedLoginAttempts: integer("failed_login_attempts").notNull().default(0),
  lockedUntil: integer("locked_until"),
  sessionVersion: integer("session_version").notNull().default(0),
  lastLoginAt: text("last_login_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull()
}, (table) => [
  index("idx_accounts_role").on(table.role),
  index("idx_accounts_active").on(table.active),
  index("idx_accounts_campaign_id").on(table.campaignId)
]);

export const pushSubscriptions = sqliteTable("push_subscriptions", {
  endpoint: text("endpoint").primaryKey(),
  username: text("username").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull()
}, (table) => [
  index("idx_push_subscriptions_username").on(table.username)
]);

export const campaigns = sqliteTable("campaigns", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  hotel: text("hotel").notNull().default(""),
  gathering: text("gathering").notNull().default(""),
  hotelLatitude: real("hotel_latitude"),
  hotelLongitude: real("hotel_longitude"),
  gatheringLatitude: real("gathering_latitude"),
  gatheringLongitude: real("gathering_longitude"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull()
}, (table) => [
  index("idx_campaigns_active").on(table.active),
  index("idx_campaigns_code").on(table.code)
]);

export const profiles = sqliteTable("profiles", {
  phone: text("phone").primaryKey(),
  contactPhone: text("contact_phone").notNull().default(""),
  nameAr: text("name_ar").notNull().default(""),
  nameEn: text("name_en").notNull().default(""),
  passport: text("passport").notNull().default(""),
  room: text("room").notNull().default(""),
  conditions: text("conditions").notNull().default(""),
  updatedAt: text("updated_at").notNull()
});

export const alerts = sqliteTable("alerts", {
  id: text("id").primaryKey(),
  ownerPhone: text("owner_phone").notNull(),
  campaignId: text("campaign_id"),
  type: text("type").notNull(),
  person: text("person").notNull(),
  notes: text("notes").notNull().default(""),
  stage: integer("stage").notNull().default(0),
  resolved: integer("resolved", { mode: "boolean" }).notNull().default(false),
  location: text("location").notNull().default(""),
  latitude: real("latitude"),
  longitude: real("longitude"),
  accuracy: real("accuracy"),
  locationCapturedAt: text("location_captured_at"),
  pressedAt: text("pressed_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at")
}, (table) => [
  index("idx_alerts_owner_phone").on(table.ownerPhone),
  index("idx_alerts_campaign_id").on(table.campaignId),
  index("idx_alerts_created_at").on(table.createdAt)
]);

export const reads = sqliteTable("reads", {
  phone: text("phone").notNull(),
  announcementId: text("announcement_id").notNull(),
  readAt: text("read_at").notNull()
}, (table) => [
  primaryKey({ columns: [table.phone, table.announcementId] }),
  index("idx_reads_phone").on(table.phone)
]);
