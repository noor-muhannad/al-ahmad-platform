import { Controller, Get, Header, Param, Req } from "@nestjs/common";
import type { FastifyRequest } from "fastify";
import { Public } from "./auth";
import { Cache } from "./cache.service";
import { Db } from "./db.service";
import { StateService } from "./state.service";

const escape = (value: string) => value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
const LABELS: Record<string, string> = { maleGuide: "المرشد", femaleGuide: "المرشدة", contractor: "المتعهد" };

const page = (body: string) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>الأحمد</title><style>
body{margin:0;background:#f6f8f3;color:#10211d;font:20px/1.7 Arial,"Noto Sans Arabic",Tahoma,sans-serif;text-align:center}
header{background:#063b33;color:#fff7de;padding:28px 18px;border-radius:0 0 18px 18px}h1{margin:0;font-size:2rem}main{max-width:520px;margin:0 auto;padding:20px}
a{display:block;margin:16px 0;padding:22px;border-radius:12px;background:#b42318;color:#fff;font-weight:800;font-size:1.5rem;text-decoration:none}small{display:block;font-weight:400;font-size:1rem}
</style></head><body><header><h1>الأحمد</h1></header><main>${body}</main></body></html>`;

// Anyone who finds a lost pilgrim can open this. It never shows the pilgrim's name, health or location.
@Controller("b")
export class WristbandController {
  constructor(private readonly db: Db, private readonly cache: Cache, private readonly states: StateService) {}

  @Public() @Get(":code")
  @Header("Content-Type", "text/html; charset=utf-8") @Header("Cache-Control", "no-store") @Header("Referrer-Policy", "no-referrer")
  @Header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'")
  async show(@Param("code") code: string, @Req() request: FastifyRequest) {
    const unknown = page("<p>هذا الرمز غير صالح. خذ الحاج إلى أقرب نقطة إرشاد.</p><p dir=\"ltr\">This code is not valid. Please take the pilgrim to the nearest guidance point.</p>");
    if (await this.cache.increase(`band:${request.ip}`, 600) > 300) return unknown;
    const row = await this.db.one("SELECT a.campaign_id, a.gender FROM wristbands w JOIN accounts a ON a.id = w.account_id WHERE w.code = $1 AND a.active", [code.slice(0, 64)]);
    if (!row) return unknown;
    const contacts = await this.states.contacts(row.campaign_id || "", null, row.gender);
    const calls = contacts.slice(0, 3).map((contact) => `<a href="tel:${escape(contact.phone.replace(/[^+\d]/g, ""))}">اتصل بـ${LABELS[contact.role]}<small dir="ltr">Call the guide</small></a>`).join("");
    return page(`<p><strong>هذا الحاج قد يكون تائهاً. ابقَ معه واتصل بفريقه.</strong></p><p dir="ltr">This pilgrim may be lost. Please stay with them and call their team.</p>${calls || "<p>لا يوجد رقم مسجّل. خذ الحاج إلى أقرب نقطة إرشاد.</p>"}`);
  }
}
