import { Injectable, Logger } from "@nestjs/common";
import { Cache } from "./cache.service";
import { Db } from "./db.service";
import type { User } from "./auth";

@Injectable()
export class Audit {
  private readonly log = new Logger("Audit");
  constructor(private readonly db: Db, private readonly cache: Cache) {}

  async write(user: User, action: string, target = "", campaignId: string | null = user.campaignId || null) {
    await this.db.pool
      .query("INSERT INTO audit_log (actor, actor_role, action, target, campaign_id) VALUES ($1,$2,$3,$4,$5)", [user.username, user.role, action, target, campaignId])
      .catch((error) => this.log.error(`Could not record ${action}: ${error.message}`));
  }

  // Screens refresh every few seconds, so a view is recorded once an hour.
  async viewed(user: User, action: string, target = "") {
    if (await this.cache.first(`audit:${user.id}:${action}:${target}`, 3600)) await this.write(user, action, target);
  }
}
