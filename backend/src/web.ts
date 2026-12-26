import fastifyStatic from "@fastify/static";
import type { FastifyInstance } from "fastify";

const POLICY = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

// The trial copy has no Nginx, so this server also hands out the app, with the same headers.
export async function serveWeb(server: FastifyInstance, folder: string) {
  await server.register(fastifyStatic as any, {
    root: folder,
    cacheControl: false,
    setHeaders: (reply: any) => {
      const versioned = /[?&]v=/.test(reply.request?.url || "");
      reply.header("Cache-Control", versioned ? "public, max-age=31536000, immutable" : "no-cache");
      reply.header("Content-Security-Policy", POLICY);
      reply.header("X-Frame-Options", "DENY");
      reply.header("Referrer-Policy", "no-referrer");
    }
  });
}
