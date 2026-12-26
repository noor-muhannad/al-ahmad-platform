import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from "@nestjs/common";
import { z } from "zod";
import { Alerts } from "./alerts.service";
import { Audit } from "./audit.service";
import { Allow, CurrentUser, Public, Sessions, STAFF, User } from "./auth";
import { Cache } from "./cache.service";
import { Db } from "./db.service";
import { ApiError, parse } from "./errors";
import { Live } from "./live.service";
import { seal } from "./security";
import { alertView, StateService } from "./state.service";
import { deviceTime, position, text } from "./validation";

const NewAlert = z.object({
  id: z.string().optional(), type: z.enum(["lost", "medical"], "invalid_type"), notes: text(500).default(""), location: text(200).default(""),
  locationCoords: z.any().optional(), createdAt: z.any().optional()
});
const AlertPatch = z.object({ stage: z.number().int().min(0).max(3).optional(), resolved: z.boolean().optional(), locationCoords: z.any().optional() });
const Profile = z.object({ nameAr: text(100).default(""), nameEn: text(100).default(""), phone: text(30).default(""), passport: text(40).default(""), room: text(30).default(""), conditions: text(500).default("") });
const Report = z.object({ id: z.string().optional(), pilgrim: z.string().min(1).max(200), type: z.enum(["lost", "medical"], "invalid_type"), notes: text(500).default(""), locationCoords: z.any().optional(), createdAt: z.any().optional() });

@Controller()
export class AppController {
  constructor(
    private readonly db: Db, private readonly cache: Cache, private readonly states: StateService,
    private readonly alerts: Alerts, private readonly live: Live, private readonly audit: Audit, private readonly sessions: Sessions
  ) {}

  @Public() @Get("health")
  async health() {
    const [database, redis] = await Promise.all([this.db.one("SELECT 1 AS ok").then(() => true, () => false), this.cache.ping()]);
    if (!database) throw new ApiError(503, "database_unavailable", { redis });
    return { ok: true, database, redis };
  }

  @Get("state")
  state(@CurrentUser() user: User) { return this.states.forUser(user); }

  @Post("alerts") @Allow("pilgrim")
  async create(@CurrentUser() user: User, @Body() body: unknown) {
    const input = parse(NewAlert, body);
    await this.alerts.create(user, { ...input, place: position(input.locationCoords), pressedAt: deviceTime(input.createdAt) });
    return this.states.forUser(user);
  }

  // A guide reports for a pilgrim who has no phone or cannot use it.
  @Post("alerts/report") @Allow(...STAFF)
  async report(@CurrentUser() user: User, @Body() body: unknown) {
    const input = parse(Report, body);
    const pilgrim = await this.db.one(
      `SELECT a.id, a.display_name, a.campaign_id, a.gender, lp.lat, lp.lng, lp.accuracy, lp.captured_at FROM accounts a LEFT JOIN last_places lp ON lp.account_id = a.id
       WHERE a.username = $1 AND a.role = 'pilgrim' AND a.active`, [input.pilgrim]);
    if (!pilgrim || !(user.role === "admin" || (user.campaignId && pilgrim.campaign_id === user.campaignId))) throw new ApiError(404, "not_found");
    // The guide's own place only when the pilgrim is beside them; otherwise the last place the pilgrim's phone sent.
    const place = position(input.locationCoords) ||
      (pilgrim.captured_at ? { lat: pilgrim.lat, lng: pilgrim.lng, accuracy: pilgrim.accuracy, capturedAt: pilgrim.captured_at.toISOString() } : null);
    const alert = await this.alerts.create(
      { id: pilgrim.id, displayName: pilgrim.display_name, campaignId: pilgrim.campaign_id || "", gender: pilgrim.gender },
      { ...input, location: "", place, pressedAt: deviceTime(input.createdAt), reporter: user });
    await this.audit.write(user, "report_alert", alert.id, pilgrim.campaign_id);
    return this.states.forUser(user);
  }

  @Post("alerts/:id/accept") @Allow(...STAFF) @HttpCode(200)
  async accept(@CurrentUser() user: User, @Param("id") id: string, @Body() body: unknown) {
    const { takeOver } = parse(z.object({ takeOver: z.boolean().default(false) }), body);
    return { ok: true, alert: alertView(await this.alerts.accept(user, id, takeOver)) };
  }

  @Post("alerts/:id/assign") @Allow("contractor", "admin") @HttpCode(200)
  async assign(@CurrentUser() user: User, @Param("id") id: string, @Body() body: unknown) {
    const { username } = parse(z.object({ username: z.string().min(1).max(200) }), body);
    return { ok: true, alert: alertView(await this.alerts.assign(user, id, username)) };
  }

  @Put("alerts/:id")
  async update(@CurrentUser() user: User, @Param("id") id: string, @Body() body: unknown) {
    const input = parse(AlertPatch, body);
    await this.alerts.update(user, id, { ...input, place: position(input.locationCoords) });
    return this.states.forUser(user);
  }

  @Get("places/medical")
  async medical() {
    return this.db.one("SELECT version, source, points FROM medical_list");
  }

  // Sent when the pilgrim opens the app. Only the newest place is kept.
  @Post("place") @Allow("pilgrim") @HttpCode(200)
  async place(@CurrentUser() user: User, @Body() body: unknown) {
    const place = position((body as any)?.locationCoords);
    if (!place?.capturedAt) throw new ApiError(400, "invalid_coordinates");
    await this.db.pool.query(
      `INSERT INTO last_places (account_id, lat, lng, accuracy, captured_at) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (account_id) DO UPDATE SET lat=$2, lng=$3, accuracy=$4, captured_at=$5 WHERE last_places.captured_at < $5`, [user.id, place.lat, place.lng, place.accuracy, place.capturedAt]);
    await this.live.publish({ event: "place", campaignId: user.campaignId, ownerId: user.id, data: { username: user.username, place } });
    return { ok: true };
  }

  @Delete("place") @Allow("pilgrim")
  async forgetPlace(@CurrentUser() user: User) {
    await this.db.pool.query("DELETE FROM last_places WHERE account_id = $1", [user.id]);
    await this.live.publish({ event: "place", campaignId: user.campaignId, ownerId: user.id, data: { username: user.username, place: null } });
    return { ok: true };
  }

  @Post("profiles") @HttpCode(200)
  async profile(@CurrentUser() user: User, @Body() body: unknown) {
    const input = parse(Profile, body);
    await this.db.pool.query(
      `INSERT INTO profiles (account_id, name_ar, name_en, contact_phone, passport, room, conditions) VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (account_id) DO UPDATE SET name_ar=$2, name_en=$3, contact_phone=$4, passport=$5, room=$6, conditions=$7, updated_at=now()`,
      [user.id, input.nameAr, input.nameEn, input.phone, seal(input.passport), input.room, seal(input.conditions)]);
    return this.states.forUser(user);
  }

  @Post("reads") @HttpCode(200)
  async read(@CurrentUser() user: User, @Body() body: unknown) {
    const { id } = parse(z.object({ id: z.string().min(1).max(80) }), body);
    await this.db.pool.query("INSERT INTO announcement_reads (account_id, announcement_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [user.id, id]);
    return this.states.forUser(user);
  }

  @Delete("account")
  async remove(@CurrentUser() user: User) {
    if (user.role === "admin") throw new ApiError(409, "admin_cannot_self_delete");
    await this.sessions.end(user.id);
    await this.db.pool.query("DELETE FROM accounts WHERE id = $1", [user.id]);
    await this.audit.write(user, "delete_own_account", user.username);
    return { ok: true };
  }
}
