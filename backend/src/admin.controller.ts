import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from "@nestjs/common";
import { randomInt, randomUUID } from "node:crypto";
import QRCode from "qrcode";
import { z } from "zod";
import { Audit } from "./audit.service";
import { Allow, CurrentUser, Role, Sessions, User } from "./auth";
import { config } from "./config";
import { Db } from "./db.service";
import { ApiError, parse } from "./errors";
import { hashPassword, hashToken, open, randomToken, seal } from "./security";
import { campaignView } from "./state.service";
import { age, cleanName, coordinate, displayName, newPassword, normalizeUsername, role, text } from "./validation";

const PAGE = 50;
// An organizer runs the pilgrims and guides of one campaign. Organizers and admins are made by the admin only.
const ORGANIZER_MANAGES: Role[] = ["pilgrim", "maleGuide", "femaleGuide"];

const emptyToUndefined = (value: unknown) => (value === "" || value === null ? undefined : value);
const Fields = {
  displayName, phone: text(30), role, campaignId: text(80), age, gender: z.enum(["", "male", "female"], "invalid_gender"),
  illness: text(500), medications: text(500), password: z.preprocess(emptyToUndefined, newPassword.optional()), active: z.boolean()
};
const NewAccount = z.object({ ...Fields, username: z.string() }).partial();
const AccountPatch = z.object(Fields).partial();
const Campaign = z.object({
  name: text(120), code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,30}$/, "invalid_campaign_code"), hotel: text(200), gathering: text(200),
  hotelLatitude: coordinate(90), hotelLongitude: coordinate(180), gatheringLatitude: coordinate(90), gatheringLongitude: coordinate(180), active: z.boolean()
}).partial();
// Makkah and the holy sites only, so a swapped or mistyped number cannot send a pilgrim elsewhere.
const MedicalList = z.object({
  source: text(200).refine(Boolean, "source_required"),
  points: z.array(z.object({ name: text(120).refine(Boolean, "name_required"), lat: z.number().min(21.2).max(21.6), lng: z.number().min(39.6).max(40.2) })).max(400)
});
const COLUMNS: Record<string, string> = {
  name: "name", code: "code", hotel: "hotel", gathering: "gathering", hotelLatitude: "hotel_lat", hotelLongitude: "hotel_lng",
  gatheringLatitude: "gathering_lat", gatheringLongitude: "gathering_lng", active: "active"
};

const accountView = (row: any) => ({
  username: row.username, displayName: row.display_name, phone: row.phone, role: row.role, campaignId: row.campaign_id || "", age: row.age,
  gender: row.gender, illness: open(row.illness), medications: open(row.medications), active: row.active, mustChangePassword: row.must_change_password,
  hasPassword: Boolean(row.password_hash), hasCard: Boolean(row.has_card), lastLoginAt: row.last_login_at || "", createdAt: row.created_at
});

@Controller("admin")
@Allow("admin", "contractor")
export class AdminController {
  constructor(private readonly db: Db, private readonly sessions: Sessions, private readonly audit: Audit) {}

  @Get("accounts")
  async accounts(@CurrentUser() user: User, @Query() query: unknown) {
    const { q, offset } = parse(z.object({ q: text(100).default(""), offset: z.coerce.number().int().min(0).max(1_000_000).default(0) }), query);
    await this.audit.viewed(user, "view_accounts", user.campaignId || "all");
    return this.page(user, q, offset);
  }

  @Post("accounts")
  async create(@CurrentUser() user: User, @Body() body: unknown) {
    const input = parse(NewAccount, body);
    const newRole = input.role;
    if (!newRole) throw new ApiError(400, "invalid_role");
    if (!input.displayName) throw new ApiError(400, "display_name_required");
    // Pilgrims sign in with a card, so their username is made for them and a password is optional.
    const typed = input.username || (newRole === "pilgrim" ? `haj-${randomInt(10_000_000, 99_999_999)}` : "");
    if (!cleanName(typed)) throw new ApiError(400, "username_required");
    const username = normalizeUsername(typed);
    if (!username) throw new ApiError(400, "username_too_long");
    if (newRole !== "pilgrim" && !input.password) throw new ApiError(400, "weak_password", { min: config.passwordLength });
    if (user.role === "contractor" && !ORGANIZER_MANAGES.includes(newRole)) throw new ApiError(403, "role_not_allowed");
    const campaignId = await this.campaignFor(user, input.campaignId || "");
    const row = await this.db.one(
      `INSERT INTO accounts (username, display_name, phone, role, campaign_id, age, gender, illness, medications, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (username) DO NOTHING RETURNING username`,
      [username, input.displayName, input.phone || "", newRole, campaignId, input.age ?? null, input.gender || "", seal(input.illness || ""), seal(input.medications || ""),
        input.password ? await hashPassword(input.password) : null]);
    if (!row) throw new ApiError(409, "username_exists");
    await this.audit.write(user, "create_account", username, campaignId);
    return { username, ...(await this.page(user)) };
  }

  @Put("accounts/:username")
  async update(@CurrentUser() user: User, @Param("username") username: string, @Body() body: unknown) {
    const target = await this.target(user, username);
    const input = parse(AccountPatch, body);
    if (target.id === user.id && ((input.active === false) || (input.role && input.role !== "admin"))) throw new ApiError(409, "cannot_restrict_current_admin");
    if (user.role === "contractor" && input.role && !ORGANIZER_MANAGES.includes(input.role)) throw new ApiError(403, "role_not_allowed");
    const nextRole = input.role || target.role;
    if (nextRole !== "pilgrim" && !target.password_hash && !input.password) throw new ApiError(400, "weak_password", { min: config.passwordLength });
    const campaignId = input.campaignId === undefined || user.role === "contractor" ? target.campaign_id : await this.campaignFor(user, input.campaignId);
    const pick = <T>(value: T | undefined, current: T) => (value === undefined ? current : value);
    await this.db.pool.query(
      `UPDATE accounts SET display_name=$2, phone=$3, role=$4, campaign_id=$5, age=$6, gender=$7, illness=$8, medications=$9, active=$10, password_hash=$11, updated_at=now() WHERE id=$1`,
      [target.id, pick(input.displayName, target.display_name), pick(input.phone, target.phone), nextRole, campaignId, pick(input.age, target.age), pick(input.gender, target.gender),
        input.illness === undefined ? target.illness : seal(input.illness), input.medications === undefined ? target.medications : seal(input.medications),
        pick(input.active, target.active), input.password ? await hashPassword(input.password) : target.password_hash]);
    if (nextRole !== "pilgrim") await this.db.pool.query("DELETE FROM login_cards WHERE account_id = $1", [target.id]);
    // A new password, a new role or a suspension ends the open sessions. Other edits keep the phone signed in.
    if (input.password || nextRole !== target.role || input.active === false) await this.sessions.end(target.id);
    else await this.sessions.refresh([target.id]);
    await this.audit.write(user, "update_account", target.username, campaignId);
    return this.page(user);
  }

  @Delete("accounts/:username")
  async remove(@CurrentUser() user: User, @Param("username") username: string) {
    const target = await this.target(user, username);
    if (target.id === user.id) throw new ApiError(409, "cannot_delete_current_admin");
    await this.sessions.end(target.id);
    await this.db.pool.query("DELETE FROM accounts WHERE id = $1", [target.id]);
    await this.audit.write(user, "delete_account", target.username, target.campaign_id);
    return this.page(user);
  }

  // Prints a new sign-in card. The previous card stops working at once.
  @Post("accounts/:username/card")
  async card(@CurrentUser() user: User, @Param("username") username: string, @Body() body: unknown) {
    const { lost } = parse(z.object({ lost: z.boolean().default(false) }), body);
    const target = await this.target(user, username);
    if (target.role !== "pilgrim") throw new ApiError(400, "pilgrims_only");
    if (!target.active) throw new ApiError(400, "account_inactive");
    const token = randomToken(24);
    await this.db.pool.query(
      `INSERT INTO login_cards (account_id, token_hash) VALUES ($1,$2) ON CONFLICT (account_id) DO UPDATE SET token_hash=$2, created_at=now(), last_used_at=NULL`, [target.id, hashToken(token)]);
    // A lost card may have been used by someone else, so every open session is closed too.
    if (lost) await this.sessions.end(target.id);
    await this.db.pool.query("INSERT INTO wristbands (account_id, code) VALUES ($1,$2) ON CONFLICT DO NOTHING", [target.id, randomToken(12)]);
    const band = await this.db.one("SELECT code FROM wristbands WHERE account_id = $1", [target.id]);
    // After "#" the code never reaches server logs.
    const cardUrl = `${config.publicUrl}/#card=${token}`;
    const wristbandUrl = `${config.publicUrl}/b/${band.code}`;
    const qr = (value: string) => QRCode.toDataURL(value, { margin: 2, scale: 8, errorCorrectionLevel: "M" });
    await this.audit.write(user, lost ? "replace_lost_card" : "print_card", target.username, target.campaign_id);
    return { ok: true, name: target.display_name, cardUrl, cardQr: await qr(cardUrl), wristbandUrl, wristbandQr: await qr(wristbandUrl) };
  }

  @Get("campaigns") @Allow("admin")
  async campaigns() {
    return { ok: true, campaigns: (await this.db.many("SELECT * FROM campaigns ORDER BY active DESC, name")).map(campaignView) };
  }

  @Post("campaigns") @Allow("admin")
  async createCampaign(@CurrentUser() user: User, @Body() body: unknown) {
    const input = parse(Campaign, body);
    if (!input.name) throw new ApiError(400, "campaign_name_required");
    if (!input.code) throw new ApiError(400, "invalid_campaign_code");
    const row = await this.db.one(
      `INSERT INTO campaigns (id, name, code, hotel, gathering, hotel_lat, hotel_lng, gathering_lat, gathering_lng)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (code) DO NOTHING RETURNING id`,
      [`CMP-${randomUUID()}`, input.name, input.code, input.hotel || "", input.gathering || "", input.hotelLatitude ?? null, input.hotelLongitude ?? null, input.gatheringLatitude ?? null, input.gatheringLongitude ?? null]);
    if (!row) throw new ApiError(409, "campaign_code_exists");
    await this.audit.write(user, "create_campaign", input.code, row.id);
    return { id: row.id, ...(await this.campaigns()) };
  }

  @Put("campaigns/:id") @Allow("admin")
  async updateCampaign(@CurrentUser() user: User, @Param("id") id: string, @Body() body: unknown) {
    const input = parse(Campaign, body);
    if (input.name === "") throw new ApiError(400, "campaign_name_required");
    const changes = Object.entries(input).filter(([, value]) => value !== undefined);
    const set = changes.map(([key], index) => `${COLUMNS[key]} = $${index + 2}`).concat("updated_at = now()").join(", ");
    const row = await this.db.one(`UPDATE campaigns SET ${set} WHERE id = $1 RETURNING id`, [id, ...changes.map(([, value]) => value)])
      .catch((error) => { throw error.code === "23505" ? new ApiError(409, "campaign_code_exists") : error; });
    if (!row) throw new ApiError(404, "not_found");
    await this.audit.write(user, "update_campaign", id, id);
    return this.campaigns();
  }

  @Delete("campaigns/:id") @Allow("admin")
  async removeCampaign(@CurrentUser() user: User, @Param("id") id: string) {
    const members = await this.db.many("SELECT id FROM accounts WHERE campaign_id = $1", [id]);
    const row = await this.db.one("DELETE FROM campaigns WHERE id = $1 RETURNING code", [id]);
    if (!row) throw new ApiError(404, "not_found");
    await this.sessions.refresh(members.map((member) => member.id));
    await this.audit.write(user, "delete_campaign", row.code);
    return { ...(await this.campaigns()), accounts: (await this.page(user)).accounts };
  }

  @Put("medical-points") @Allow("admin")
  async medicalPoints(@CurrentUser() user: User, @Body() body: unknown) {
    const { points, source } = parse(MedicalList, body);
    const row = await this.db.one("UPDATE medical_list SET version = version + 1, source = $1, points = $2, updated_at = now() RETURNING version", [source, JSON.stringify(points)]);
    await this.audit.write(user, "replace_medical_points", `${points.length}`);
    return { ok: true, version: row.version };
  }

  @Get("audit") @Allow("admin")
  async auditLog(@Query() query: unknown) {
    const { before } = parse(z.object({ before: z.coerce.number().int().positive().optional() }), query);
    return { ok: true, entries: await this.db.many("SELECT * FROM audit_log WHERE $1::bigint IS NULL OR id < $1 ORDER BY id DESC LIMIT 100", [before ?? null]) };
  }

  private async page(user: User, q = "", offset = 0) {
    const all = user.role === "admin";
    if (!all && !user.campaignId) return { ok: true, accounts: [], total: 0 };
    const where = `(${all ? "$1::text IS NULL" : "a.campaign_id = $1 AND a.role = ANY('{pilgrim,maleGuide,femaleGuide}')"})
      AND ($2 = '' OR strpos(lower(a.display_name), lower($2)) > 0 OR strpos(a.username, lower($2)) > 0 OR strpos(a.phone, $2) > 0)`;
    const values = [all ? null : user.campaignId, q];
    const [rows, count] = await Promise.all([
      this.db.many(`SELECT a.*, c.account_id IS NOT NULL AS has_card FROM accounts a LEFT JOIN login_cards c ON c.account_id = a.id WHERE ${where}
        ORDER BY (a.role = 'admin') DESC, a.display_name, a.id LIMIT ${PAGE} OFFSET $3`, [...values, offset]),
      this.db.one(`SELECT count(*)::int AS total FROM accounts a WHERE ${where}`, values)
    ]);
    return { ok: true, accounts: rows.map(accountView), total: count.total };
  }

  // Someone outside the organizer's campaign looks exactly like someone who does not exist.
  private async target(user: User, username: string) {
    const row = await this.db.one("SELECT * FROM accounts WHERE username = $1", [normalizeUsername(username)]);
    const allowed = row && (user.role === "admin" || (Boolean(user.campaignId) && row.campaign_id === user.campaignId && ORGANIZER_MANAGES.includes(row.role)));
    if (!allowed) throw new ApiError(404, "not_found");
    return row;
  }

  private async campaignFor(user: User, requested: string): Promise<string | null> {
    if (user.role === "contractor") {
      if (!user.campaignId) throw new ApiError(400, "invalid_campaign");
      return user.campaignId;
    }
    if (!requested) return null;
    if (!(await this.db.one("SELECT id FROM campaigns WHERE id = $1", [requested]))) throw new ApiError(400, "invalid_campaign");
    return requested;
  }
}
