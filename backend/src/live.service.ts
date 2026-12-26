import { Injectable, Logger, OnApplicationShutdown } from "@nestjs/common";
import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import Redis from "ioredis";
import { WebSocket, WebSocketServer } from "ws";
import { Sessions, TEAM, User } from "./auth";
import { config } from "./config";

const CHANNEL = "alahmad:live";
interface Message { event: "alert" | "place"; campaignId: string; ownerId: string; data: any }
interface Client extends WebSocket { user?: User; token?: string; alive?: boolean }

// Keeps a connection open to each phone, so an alert and its answer arrive in moments.
// Redis carries messages between several copies of the server. Without Redis each copy still serves
// its own phones, and the app's regular refresh covers the rest.
@Injectable()
export class Live implements OnApplicationShutdown {
  private readonly log = new Logger("Live");
  private readonly wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
  private readonly publisher = new Redis(config.redisUrl, { maxRetriesPerRequest: 1, enableOfflineQueue: false, commandTimeout: 500 });
  private readonly subscriber = new Redis(config.redisUrl);
  private listening = false;
  private timer?: NodeJS.Timeout;

  constructor(private readonly sessions: Sessions) {
    for (const redis of [this.publisher, this.subscriber]) redis.on("error", () => {});
    this.subscriber.on("close", () => { this.listening = false; });
    this.subscriber.on("ready", () => this.subscriber.subscribe(CHANNEL).then(() => { this.listening = true; }, () => {}));
    this.subscriber.on("message", (_channel, raw) => this.deliver(JSON.parse(raw)));
  }

  attach(server: Server) {
    server.on("upgrade", (request: IncomingMessage, socket: Duplex, head: Buffer) => {
      if (request.url?.split("?")[0] !== "/api/live") return socket.destroy();
      this.wss.handleUpgrade(request, socket, head, (client) => this.welcome(client as Client));
    });
    // A phone that left without saying goodbye is dropped, and ended sessions are closed.
    this.timer = setInterval(() => void this.sweep(), 30_000);
  }

  private welcome(client: Client) {
    client.alive = true;
    client.on("error", () => client.terminate());
    client.on("pong", () => { client.alive = true; });
    const deadline = setTimeout(() => { if (!client.user) client.close(4401); }, 5000);
    client.on("close", () => clearTimeout(deadline));
    // The session travels in the first message, so it never appears in an address or a log.
    client.once("message", async (raw) => {
      try {
        const token = String(JSON.parse(raw.toString()).token || "");
        const user = token ? await this.sessions.find(token) : null;
        if (!user || user.mustChangePassword) return client.close(4401);
        client.token = token;
        client.user = user;
        client.send('{"event":"ready"}');
      } catch {
        client.close(4400);
      }
    });
  }

  private async sweep() {
    for (const client of this.wss.clients as Set<Client>) {
      if (!client.alive) { client.terminate(); continue; }
      client.alive = false;
      client.ping();
    }
    for (const client of this.wss.clients as Set<Client>) {
      if (!client.token) continue;
      try {
        const user = await this.sessions.find(client.token);
        if (user) client.user = user;
        else client.close(4401);
      } catch { /* The database is away for a moment; keep the phone connected. */ }
    }
  }

  async publish(message: Message) {
    try {
      if (!this.listening) throw new Error("not listening");
      await this.publisher.publish(CHANNEL, JSON.stringify(message));
    } catch {
      this.deliver(message);
    }
  }

  private deliver(message: Message) {
    const raw = JSON.stringify({ event: message.event, data: message.data });
    for (const client of this.wss.clients as Set<Client>) {
      const user = client.user;
      if (!user || client.readyState !== WebSocket.OPEN) continue;
      const team = TEAM.includes(user.role) && Boolean(user.campaignId) && user.campaignId === message.campaignId;
      if ((user.id === message.ownerId && message.event === "alert") || user.role === "admin" || team) client.send(raw);
    }
  }

  onApplicationShutdown() {
    clearInterval(this.timer);
    for (const client of this.wss.clients) client.terminate();
    this.publisher.disconnect();
    this.subscriber.disconnect();
  }
}
