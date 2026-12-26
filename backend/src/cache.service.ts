import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import Redis from "ioredis";
import { config } from "./config";

// Redis speeds things up and counts attempts. If it stops, every call here falls back,
// so alerts keep working from PostgreSQL alone.
@Injectable()
export class Cache implements OnModuleDestroy {
  private readonly log = new Logger("Redis");
  private readonly redis = new Redis(config.redisUrl, { maxRetriesPerRequest: 1, enableOfflineQueue: false, commandTimeout: 500 });
  private down = false;

  constructor() {
    this.redis.on("error", (error: Error) => {
      if (!this.down) this.log.error(`Redis unavailable: ${error.message}`);
      this.down = true;
    });
    this.redis.on("ready", () => { this.down = false; });
  }

  private async safe<T>(work: () => Promise<T>, fallback: T): Promise<T> {
    try { return await work(); } catch { return fallback; }
  }

  ping() { return this.safe(async () => (await this.redis.ping()) === "PONG", false); }

  async get<T>(key: string): Promise<T | null> {
    const value = await this.safe(() => this.redis.get(key), null);
    return value ? JSON.parse(value) : null;
  }

  set(key: string, value: unknown, seconds: number) { return this.safe(() => this.redis.set(key, JSON.stringify(value), "EX", seconds), null); }
  delete(...keys: string[]) { return keys.length ? this.safe(() => this.redis.del(...keys), 0) : Promise.resolve(0); }

  // True the first time a key is seen within the period.
  first(key: string, seconds: number) { return this.safe(async () => (await this.redis.set(key, "1", "EX", seconds, "NX")) === "OK", true); }

  count(key: string) { return this.safe(async () => Number(await this.redis.get(key)) || 0, 0); }

  increase(key: string, seconds: number) {
    return this.safe(async () => {
      const total = await this.redis.incr(key);
      if (total === 1) await this.redis.expire(key, seconds);
      return total;
    }, 0);
  }

  async onModuleDestroy() { this.redis.disconnect(); }
}
