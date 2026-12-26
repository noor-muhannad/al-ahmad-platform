import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from "@nestjs/common";
import type { FastifyReply } from "fastify";
import { z } from "zod";
import { config } from "./config";

export class ApiError extends HttpException {
  constructor(status: number, readonly code: string, readonly extra: Record<string, unknown> = {}) {
    super(code, status);
  }
}

export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    const code = result.error.issues[0]?.message || "invalid_input";
    throw new ApiError(400, code, code === "weak_password" ? { min: config.passwordLength } : {});
  }
  return result.data;
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly log = new Logger("Error");

  catch(error: any, host: ArgumentsHost) {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    if (error instanceof ApiError) return reply.status(error.getStatus()).send({ ok: false, error: error.code, ...error.extra });
    const status = error instanceof HttpException ? error.getStatus() : Number(error?.statusCode) || 500;
    if (status >= 500) this.log.error(error?.stack || String(error));
    return reply.status(status).send({ ok: false, error: status === 404 ? "not_found" : status >= 500 ? "server_error" : "invalid_input" });
  }
}
