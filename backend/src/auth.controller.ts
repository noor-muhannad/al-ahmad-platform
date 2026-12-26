import { Body, Controller, HttpCode, Post, Req } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { z } from "zod";
import { Audit } from "./audit.service";
import { AllowDuringPasswordChange, CurrentUser, Public, Sessions, User } from "./auth";
import { Cache } from "./cache.service";
import { config } from "./config";
import { Db } from "./db.service";
import { ApiError, parse } from "./errors";
import { hashPassword, hashToken, verifyPassword } from "./security";
import { newPassword, normalizeUsername } from "./validation";

const WINDOW = 10 * 60;
const Login = z.object({ username: z.string().max(200).default(""), password: z.string().max(128).default("") });
const Card = z.object({ card: z.string().regex(/^[A-Za-z0-9_-]{20,64}$/, "invalid_card") });
const Change = z.object({ currentPassword: z.string().max(128).default(""), newPassword });

@Controller("auth")
export class AuthController {
  constructor(private readonly db: Db, private readonly cache: Cache, private readonly sessions: Sessions, private readonly audit: Audit) {}

  // Failures are counted per username AND address. Someone guessing elsewhere cannot lock a user out.
  @Public() @Post("login") @HttpCode(200)
  async login(@Body() body: unknown, @Req() request: FastifyRequest) {
    const input = parse(Login, body);
    const username = normalizeUsername(input.username);
    const pairKey = `login:${request.ip}:${username}`;
    const addressKey = `login:${request.ip}`;
    // The address limit is high because a whole hotel can share one address.
    // Counted before checking, so many guesses sent at once are limited too.
    if (await this.cache.increase(pairKey, WINDOW) > 8 || await this.cache.count(addressKey) >= 200) throw new ApiError(429, "account_locked", { retryAfter: WINDOW });
    // Short passwords are easy to guess from many addresses, so the whole account is limited too.
    const accountKey = `login-account:${username}`;
    const short = config.passwordLength < 8;
    if (short && await this.cache.count(accountKey) >= 30) throw new ApiError(429, "account_locked", { retryAfter: 3600 });
    const account = username ? await this.db.one("SELECT * FROM accounts WHERE username = $1 AND active", [username]) : undefined;
    if (!(await verifyPassword(input.password, account?.password_hash ?? null)) || !account) {
      await this.cache.increase(addressKey, WINDOW);
      if (short) await this.cache.increase(accountKey, 3600);
      throw new ApiError(401, "invalid_credentials");
    }
    await this.cache.delete(pairKey);
    return this.signedIn(account);
  }

  @Public() @Post("card") @HttpCode(200)
  async card(@Body() body: unknown, @Req() request: FastifyRequest) {
    const { card } = parse(Card, body);
    const key = `card:${request.ip}`;
    if (await this.cache.count(key) >= 200) throw new ApiError(429, "too_many_attempts", { retryAfter: WINDOW });
    const account = await this.db.one(
      `UPDATE login_cards c SET last_used_at = now() FROM accounts a
       WHERE c.token_hash = $1 AND a.id = c.account_id AND a.active AND a.role = 'pilgrim' RETURNING a.*`, [hashToken(card)]);
    if (!account) {
      await this.cache.increase(key, WINDOW);
      throw new ApiError(401, "invalid_card");
    }
    const result = await this.signedIn(account);
    await this.audit.write({ username: account.username, role: account.role, campaignId: account.campaign_id } as User, "card_sign_in", account.username);
    return result;
  }

  @AllowDuringPasswordChange() @Post("change-password") @HttpCode(200)
  async change(@CurrentUser() user: User, @Body() body: unknown) {
    const input = parse(Change, body);
    const key = `change:${user.id}`;
    if (await this.cache.increase(key, WINDOW) > 8) throw new ApiError(429, "account_locked", { retryAfter: WINDOW });
    const account = await this.db.one("SELECT password_hash FROM accounts WHERE id = $1", [user.id]);
    if (!(await verifyPassword(input.currentPassword, account?.password_hash ?? null))) {
      throw new ApiError(400, "invalid_current_password");
    }
    await this.db.pool.query("UPDATE accounts SET password_hash = $2, must_change_password = false, updated_at = now() WHERE id = $1", [user.id, await hashPassword(input.newPassword)]);
    await this.cache.delete(key);
    await this.sessions.end(user.id);
    await this.audit.write(user, "change_password", user.username);
    return { ok: true, token: await this.sessions.start(user.id, user.role) };
  }

  @AllowDuringPasswordChange() @Post("logout") @HttpCode(200)
  async logout(@CurrentUser() user: User) {
    await this.sessions.endOne(user.sessionHash);
    return { ok: true };
  }

  private async signedIn(account: any) {
    return {
      ok: true, token: await this.sessions.start(account.id, account.role), username: account.username,
      displayName: account.display_name, role: account.role, mustChangePassword: account.must_change_password
    };
  }
}
