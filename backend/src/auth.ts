import { CanActivate, createParamDecorator, ExecutionContext, Injectable, SetMetadata } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Cache } from "./cache.service";
import { Db } from "./db.service";
import { ApiError } from "./errors";
import { hashToken, randomToken } from "./security";

export type Role = "pilgrim" | "contractor" | "maleGuide" | "femaleGuide" | "admin";
export const TEAM: Role[] = ["contractor", "maleGuide", "femaleGuide"];
export const STAFF: Role[] = ["admin", ...TEAM];

export interface User {
  id: string; username: string; displayName: string; phone: string; role: Role; campaignId: string;
  age: number | null; gender: string; mustChangePassword: boolean; sessionHash: string;
}

const DAY = 24 * 60 * 60;
const CACHE_SECONDS = 30;

@Injectable()
export class Sessions {
  constructor(private readonly db: Db, private readonly cache: Cache) {}

  async start(accountId: string, role: Role): Promise<string> {
    const token = randomToken(32);
    // A pilgrim must not be signed out in the middle of the trip.
    const seconds = role === "pilgrim" ? 45 * DAY : 7 * DAY;
    await this.db.pool.query("INSERT INTO sessions (token_hash, account_id, expires_at) VALUES ($1,$2, now() + $3 * interval '1 second')", [hashToken(token), accountId, seconds]);
    await this.db.pool.query("UPDATE accounts SET last_login_at = now() WHERE id = $1", [accountId]);
    return token;
  }

  async find(token: string): Promise<User | null> {
    const sessionHash = hashToken(token);
    const cached = await this.cache.get<User>(`session:${sessionHash}`);
    if (cached) return cached;
    const row = await this.db.one(
      `SELECT a.id, a.username, a.display_name, a.phone, a.role, a.campaign_id, a.age, a.gender, a.must_change_password
       FROM sessions s JOIN accounts a ON a.id = s.account_id
       WHERE s.token_hash = $1 AND s.expires_at > now() AND a.active`, [sessionHash]);
    if (!row) return null;
    const user: User = {
      id: row.id, username: row.username, displayName: row.display_name, phone: row.phone, role: row.role, campaignId: row.campaign_id || "",
      age: row.age, gender: row.gender, mustChangePassword: row.must_change_password, sessionHash
    };
    await this.cache.set(`session:${sessionHash}`, user, CACHE_SECONDS);
    return user;
  }

  // Forget cached copies after an account changes.
  async refresh(accountIds: string[]) {
    if (!accountIds.length) return;
    const rows = await this.db.many("SELECT token_hash FROM sessions WHERE account_id = ANY($1)", [accountIds]);
    await this.cache.delete(...rows.map((row) => `session:${row.token_hash}`));
  }

  async end(accountId: string) {
    const rows = await this.db.many("DELETE FROM sessions WHERE account_id = $1 RETURNING token_hash", [accountId]);
    await this.cache.delete(...rows.map((row) => `session:${row.token_hash}`));
  }

  async endOne(sessionHash: string) {
    await this.db.pool.query("DELETE FROM sessions WHERE token_hash = $1", [sessionHash]);
    await this.cache.delete(`session:${sessionHash}`);
  }
}

export const Public = () => SetMetadata("public", true);
export const Allow = (...roles: Role[]) => SetMetadata("roles", roles);
export const AllowDuringPasswordChange = () => SetMetadata("duringPasswordChange", true);
export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext): User => context.switchToHttp().getRequest().user);

// Every route is closed unless it is marked Public.
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly sessions: Sessions) {}

  async canActivate(context: ExecutionContext) {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>("public", targets)) return true;
    const request = context.switchToHttp().getRequest();
    const header = String(request.headers.authorization || "");
    const user = header.startsWith("Bearer ") ? await this.sessions.find(header.slice(7)) : null;
    if (!user) throw new ApiError(401, "unauthorized");
    if (user.mustChangePassword && !this.reflector.getAllAndOverride<boolean>("duringPasswordChange", targets)) throw new ApiError(403, "password_change_required");
    const roles = this.reflector.getAllAndOverride<Role[]>("roles", targets);
    if (roles && !roles.includes(user.role)) throw new ApiError(403, "forbidden");
    request.user = user;
    return true;
  }
}
