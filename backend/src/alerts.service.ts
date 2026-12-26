import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { Audit } from "./audit.service";
import { Role, STAFF, User } from "./auth";
import { config } from "./config";
import { Db } from "./db.service";
import { ApiError } from "./errors";
import { Live } from "./live.service";
import { PushService } from "./push.service";
import { alertView } from "./state.service";
import type { Position } from "./validation";

const ALERTS_PER_TEN_MINUTES = 10;
const WOMEN_FIRST: Role[] = ["femaleGuide", "contractor"];
const SELECT = "SELECT al.*, a.username FROM alerts al JOIN accounts a ON a.id = al.account_id";

export interface NewAlert { id?: string; type: "lost" | "medical"; notes: string; location: string; place: Position | null; pressedAt: string | null; reporter?: User }
interface Pilgrim { id: string; displayName: string; campaignId: string; gender: string }

@Injectable()
export class Alerts implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger("Alerts");
  private timer?: NodeJS.Timeout;

  constructor(private readonly db: Db, private readonly live: Live, private readonly push: PushService, private readonly audit: Audit) {}

  onApplicationBootstrap() { this.timer = setInterval(() => void this.escalate(), 5000); }
  onApplicationShutdown() { clearInterval(this.timer); }

  async create(pilgrim: Pilgrim, input: NewAlert): Promise<any> {
    let id = /^[A-Za-z0-9-]{1,80}$/.test(input.id || "") ? input.id! : `AL-${randomUUID()}`;
    const recent = await this.db.one("SELECT count(*)::int AS total, bool_or(id = $2) AS sent FROM alerts WHERE account_id = $1 AND (created_at > now() - interval '10 minutes' OR id = $2)", [pilgrim.id, id]);
    // The phone resends when it did not hear the answer; the first copy is enough.
    if (recent.sent) return this.db.one(`${SELECT} WHERE al.id = $1`, [id]);
    if (recent.total >= ALERTS_PER_TEN_MINUTES) throw new ApiError(429, "too_many_alerts");

    const team = pilgrim.campaignId
      ? await this.db.one("SELECT count(*)::int AS total, count(*) FILTER (WHERE role = 'femaleGuide')::int AS women FROM accounts WHERE campaign_id = $1 AND active AND role IN ('contractor','maleGuide','femaleGuide')", [pilgrim.campaignId])
      : { total: 0, women: 0 };
    // A lost woman is offered to the female guides first. A medical alert goes to everyone at once.
    const audience = pilgrim.gender === "female" && input.type === "lost" && team.women > 0 && !input.reporter ? "women" : "team";
    // With no team to answer, the platform admin is told immediately.
    const nobody = team.total === 0;
    const insert = (key: string) => this.db.one(
      `INSERT INTO alerts (id, account_id, campaign_id, type, person, notes, location, lat, lng, accuracy, location_captured_at, pressed_at, reported_by, audience, escalate_at, escalated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14, CASE WHEN $15 THEN NULL ELSE now() + $16 * interval '1 second' END, CASE WHEN $15 THEN now() END)
       ON CONFLICT (id) DO NOTHING RETURNING id`,
      [key, pilgrim.id, pilgrim.campaignId || null, input.type, pilgrim.displayName, input.notes, input.place ? `${input.place.lat.toFixed(5)}, ${input.place.lng.toFixed(5)}` : input.location,
        input.place?.lat ?? null, input.place?.lng ?? null, input.place?.accuracy ?? null, input.place?.capturedAt ?? null, input.pressedAt,
        input.reporter?.displayName || "", audience, nobody, config.escalateSeconds]);
    let created = await insert(id);
    if (!created) {
      const owner = await this.db.one("SELECT account_id FROM alerts WHERE id = $1", [id]);
      // The same id from another pilgrim is a different alert and must never be dropped.
      if (owner?.account_id !== pilgrim.id) created = await insert((id = `AL-${randomUUID()}`));
    }
    const row = await this.db.one(`${SELECT} WHERE al.id = $1`, [id]);
    if (created) {
      await this.announce(row);
      const kind = input.type === "medical" ? "عارض صحي" : "بلاغ توهان";
      void this.push.send({
        campaignId: pilgrim.campaignId, roles: audience === "women" ? WOMEN_FIRST : undefined, admins: nobody, exceptId: input.reporter?.id,
        title: "تنبيه عاجل", body: `${kind} للحاج ${pilgrim.displayName}`, tag: `alert-${id}`
      });
    }
    return row;
  }

  async find(user: User, id: string) {
    const row = await this.db.one(`${SELECT} WHERE al.id = $1`, [id]);
    const team = STAFF.includes(user.role) && Boolean(user.campaignId) && row?.campaign_id === user.campaignId;
    if (!row || !(user.role === "admin" || row.account_id === user.id || team)) throw new ApiError(404, "not_found");
    return row;
  }

  // The first to accept is shown to the pilgrim. A colleague can take over, and the pilgrim sees the new name.
  async accept(user: User, id: string, takeOver: boolean) {
    await this.find(user, id);
    const row = await this.db.one(
      `UPDATE alerts SET responder_id = $2, responder_name = $3, responder_role = $4, accepted_at = COALESCE(accepted_at, now()), stage = GREATEST(stage, 1), escalate_at = NULL,
         assigned_id = NULL, assigned_username = '', assigned_name = '', assigned_role = '', updated_at = now()
       WHERE id = $1 AND NOT resolved AND (responder_id IS NULL OR responder_id = $2 OR assigned_id = $2 OR $5) RETURNING id`, [id, user.id, user.displayName, user.role, takeOver]);
    const alert = await this.find(user, id);
    if (!row) throw new ApiError(409, alert.resolved ? "already_resolved" : "already_accepted", { alert: alertView(alert) });
    await this.audit.write(user, "accept_alert", id, alert.campaign_id);
    await this.announce(alert);
    return alert;
  }

  // Asking is not accepting: the alert keeps waiting, and if this person stays silent it goes to everyone.
  async assign(user: User, id: string, username: string) {
    const alert = await this.find(user, id);
    const member = await this.db.one(
      "SELECT id, username, display_name, role FROM accounts WHERE username = $1 AND active AND campaign_id = $2 AND role IN ('contractor','maleGuide','femaleGuide')", [username, alert.campaign_id]);
    if (!member) throw new ApiError(400, "not_in_team");
    const row = await this.db.one(
      `UPDATE alerts SET assigned_id = $2, assigned_username = $3, assigned_name = $4, assigned_role = $5, updated_at = now(),
         escalate_at = CASE WHEN responder_id IS NULL AND stage = 0 THEN now() + $6 * interval '1 second' END
       WHERE id = $1 AND NOT resolved AND responder_id IS DISTINCT FROM $2 RETURNING id`,
      [id, member.id, member.username, member.display_name, member.role, config.escalateSeconds]);
    const current = await this.find(user, id);
    if (!row) throw new ApiError(409, current.resolved ? "already_resolved" : "already_accepted", { alert: alertView(current) });
    await this.audit.write(user, "assign_alert", `${id} ${member.username}`, alert.campaign_id);
    await this.announce(current);
    void this.push.send({
      campaignId: alert.campaign_id || "", onlyId: member.id, title: "أنت مكلَّف بهذا البلاغ",
      body: `${alert.type === "medical" ? "عارض صحي" : "بلاغ توهان"} للحاج ${alert.person}`, tag: `alert-${id}`
    });
    return current;
  }

  async update(user: User, id: string, patch: { stage?: number; resolved?: boolean; place: Position | null }) {
    const alert = await this.find(user, id);
    if (alert.account_id === user.id && patch.place && !alert.resolved) {
      await this.db.pool.query("UPDATE alerts SET lat=$2, lng=$3, accuracy=$4, location_captured_at=$5, location=$6, updated_at=now() WHERE id=$1",
        [id, patch.place.lat, patch.place.lng, patch.place.accuracy, patch.place.capturedAt, `${patch.place.lat.toFixed(5)}, ${patch.place.lng.toFixed(5)}`]);
    }
    if (patch.stage !== undefined || patch.resolved !== undefined) {
      if (!STAFF.includes(user.role)) throw new ApiError(403, "staff_required");
      await this.db.pool.query("UPDATE alerts SET stage = COALESCE($2, stage), resolved = COALESCE($3, resolved), escalate_at = CASE WHEN $3 OR $2 > 0 THEN NULL ELSE escalate_at END, updated_at = now() WHERE id = $1", [id, patch.stage ?? null, patch.resolved ?? null]);
      await this.audit.write(user, patch.resolved ? "resolve_alert" : "update_alert", id, alert.campaign_id);
    }
    await this.announce(await this.find(user, id));
  }

  // Runs in every copy of the server; SKIP LOCKED gives each alert to only one of them.
  // The due time lives in the database, so a restart does not forget anyone.
  async escalate() {
    try {
      const due = await this.db.many(
        `UPDATE alerts SET escalate_at = NULL, escalated_at = now(), audience = 'team',
           assigned_id = NULL, assigned_username = '', assigned_name = '', assigned_role = ''
         WHERE id IN (SELECT id FROM alerts WHERE escalate_at <= now() ORDER BY escalate_at LIMIT 100 FOR UPDATE SKIP LOCKED) AND NOT resolved RETURNING id`);
      for (const { id } of due) {
        const row = await this.db.one(`${SELECT} WHERE al.id = $1`, [id]);
        await this.announce(row);
        void this.push.send({
          campaignId: row.campaign_id || "", admins: true, title: "لم يستلم أحد البلاغ",
          body: `${row.type === "medical" ? "عارض صحي" : "بلاغ توهان"} للحاج ${row.person} ينتظر الرد`, tag: `alert-${id}`
        });
      }
    } catch (error: any) {
      this.log.error(`Escalation will be tried again: ${error.message}`);
    }
  }

  private announce(row: any) {
    return this.live.publish({ event: "alert", campaignId: row.campaign_id || "", ownerId: row.account_id, data: alertView(row) });
  }
}
