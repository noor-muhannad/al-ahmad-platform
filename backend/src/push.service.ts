import { Body, Controller, Delete, Get, HttpCode, Injectable, Logger, Post } from "@nestjs/common";
import webpush from "web-push";
import { z } from "zod";
import { Allow, CurrentUser, Role, STAFF, TEAM, User } from "./auth";
import { config } from "./config";
import { Db } from "./db.service";
import { ApiError, parse } from "./errors";

// Only the browsers' own push services, so the server cannot be pointed at other addresses.
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const endpoint = z.string().max(2048).refine((value) => {
  try { const url = new URL(value); return url.protocol === "https:" && !url.port && PUSH_HOSTS.test(url.hostname); } catch { return false; }
}, "invalid_push_subscription");
const Subscription = z.object({ endpoint, keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }) });

@Injectable()
export class PushService {
  private readonly log = new Logger("Push");
  readonly enabled = Boolean(config.vapid.publicKey && config.vapid.privateKey && config.vapid.subject);

  constructor(private readonly db: Db) {
    if (this.enabled) webpush.setVapidDetails(config.vapid.subject, config.vapid.publicKey, config.vapid.privateKey);
  }

  async send(message: { campaignId: string; roles?: Role[]; admins?: boolean; exceptId?: string; onlyId?: string; title: string; body: string; tag: string }) {
    if (!this.enabled) return;
    try {
      const targets = await this.db.many(
        `SELECT p.* FROM push_subscriptions p JOIN accounts a ON a.id = p.account_id
         WHERE a.active AND a.id IS DISTINCT FROM $4 AND ($5::uuid IS NULL OR a.id = $5) AND ((a.campaign_id = $1 AND a.role = ANY($2)) OR ($3 AND a.role = 'admin'))`,
        [message.campaignId, message.roles || TEAM, Boolean(message.admins), message.exceptId || null, message.onlyId || null]);
      const payload = JSON.stringify({ title: message.title, body: message.body, tag: message.tag, url: "/?screen=dashboard" });
      await Promise.all(targets.map((target) =>
        webpush.sendNotification({ endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } }, payload, { TTL: 3600, urgency: "high", timeout: 10000 })
          .catch(async (error: any) => {
            if (error.statusCode === 404 || error.statusCode === 410) await this.db.pool.query("DELETE FROM push_subscriptions WHERE endpoint = $1", [target.endpoint]);
            else this.log.error(`Push failed: ${error.statusCode || error.message}`);
          })));
    } catch (error: any) {
      this.log.error(`Push failed: ${error.message}`);
    }
  }
}

@Controller("push") @Allow(...STAFF)
export class PushController {
  constructor(private readonly db: Db, private readonly push: PushService) {}

  @Get("public-key")
  key() {
    if (!this.push.enabled) throw new ApiError(503, "push_not_configured");
    return { ok: true, publicKey: config.vapid.publicKey };
  }

  @Post("subscription") @HttpCode(200)
  async subscribe(@CurrentUser() user: User, @Body() body: unknown) {
    const input = parse(Subscription, body);
    await this.db.pool.query(
      `INSERT INTO push_subscriptions (endpoint, account_id, p256dh, auth) VALUES ($1,$2,$3,$4)
       ON CONFLICT (endpoint) DO UPDATE SET account_id=$2, p256dh=$3, auth=$4, updated_at=now()`, [input.endpoint, user.id, input.keys.p256dh, input.keys.auth]);
    return { ok: true };
  }

  @Delete("subscription")
  async unsubscribe(@CurrentUser() user: User, @Body() body: unknown) {
    const input = parse(z.object({ endpoint: z.string().max(2048) }), body);
    await this.db.pool.query("DELETE FROM push_subscriptions WHERE endpoint = $1 AND account_id = $2", [input.endpoint, user.id]);
    return { ok: true };
  }
}
