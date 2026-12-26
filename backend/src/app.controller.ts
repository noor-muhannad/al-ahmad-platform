import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Audit } from "./audit.service";
import { Allow, CurrentUser, Public, Sessions, STAFF, User } from "./auth";
import { Cache } from "./cache.service";
import { Db } from "./db.service";
import { ApiError, parse } from "./errors";
import { PushService } from "./push.service";
import { seal } from "./security";
import { StateService } from "./state.service";
import { deviceTime, position, text } from "./validation";

const NewAlert = z.object({
  id: z.string().optional(), type: z.enum(["lost", "medical"], "invalid_type"), notes: text(500).default(""), location: text(200).default(""),
  locationCoords: z.any().optional(), createdAt: z.any().optional()
});
const AlertPatch = z.object({ stage: z.number().int().min(0).max(3).optional(), resolved: z.boolean().optional(), locationCoords: z.any().optional() });
const Profile = z.object({ nameAr: text(100).default(""), nameEn: text(100).default(""), phone: text(30).default(""), passport: text(40).default(""), room: text(30).default(""), conditions: text(500).default("") });
const ALERTS_PER_TEN_MINUTES = 10;

@Controller()
export class AppController {
  constructor(
    private readonly db: Db, private readonly cache: Cache, private readonly states: StateService,
    private readonly push: PushService, private readonly audit: Audit, private readonly sessions: Sessions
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
    const place = position(input.locationCoords);
    let id = /^[A-Za-z0-9-]{1,80}$/.test(input.id || "") ? input.id! : `AL-${randomUUID()}`;
    const recent = await this.db.one("SELECT count(*)::int AS total, bool_or(id = $2) AS sent FROM alerts WHERE account_id = $1 AND (created_at > now() - interval '10 minutes' OR id = $2)", [user.id, id]);
    // The phone resends when it did not hear the answer; the first copy is enough.
    if (recent.sent) return this.states.forUser(user);
    if (recent.total >= ALERTS_PER_TEN_MINUTES) throw new ApiError(429, "too_many_alerts");
    const insert = (key: string) => this.db.one(
      `INSERT INTO alerts (id, account_id, campaign_id, type, person, notes, location, lat, lng, accuracy, location_captured_at, pressed_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING RETURNING id`,
      [key, user.id, user.campaignId || null, input.type, user.displayName, input.notes, input.location,
        place?.lat ?? null, place?.lng ?? null, place?.accuracy ?? null, place?.capturedAt ?? null, deviceTime(input.createdAt)]);
    let created = await insert(id);
    if (!created) {
      const owner = await this.db.one("SELECT account_id FROM alerts WHERE id = $1", [id]);
      // The same id from another pilgrim is a different alert and must never be dropped.
      if (owner?.account_id !== user.id) created = await insert((id = `AL-${randomUUID()}`));
    }
    if (created) void this.push.alertTeam(user, { id, type: input.type });
    return this.states.forUser(user);
  }

  @Put("alerts/:id")
  async update(@CurrentUser() user: User, @Param("id") id: string, @Body() body: unknown) {
    const input = parse(AlertPatch, body);
    const alert = await this.db.one("SELECT account_id, campaign_id, resolved FROM alerts WHERE id = $1", [id]);
    const staff = STAFF.includes(user.role);
    const owner = alert?.account_id === user.id;
    const inScope = user.role === "admin" || owner || (staff && Boolean(user.campaignId) && alert?.campaign_id === user.campaignId);
    if (!alert || !inScope) throw new ApiError(404, "not_found");
    const place = position(input.locationCoords);
    if (owner && place && !alert.resolved) {
      await this.db.pool.query("UPDATE alerts SET lat=$2, lng=$3, accuracy=$4, location_captured_at=$5, location=$6, updated_at=now() WHERE id=$1",
        [id, place.lat, place.lng, place.accuracy, place.capturedAt, `${place.lat.toFixed(5)}, ${place.lng.toFixed(5)}`]);
    }
    if (input.stage !== undefined || input.resolved !== undefined) {
      if (!staff) throw new ApiError(403, "staff_required");
      await this.db.pool.query("UPDATE alerts SET stage = COALESCE($2, stage), resolved = COALESCE($3, resolved), updated_at = now() WHERE id = $1", [id, input.stage ?? null, input.resolved ?? null]);
      await this.audit.write(user, input.resolved ? "resolve_alert" : "update_alert", id, alert.campaign_id);
    }
    return this.states.forUser(user);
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
