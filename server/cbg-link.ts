import type { IncomingMessage, ServerResponse } from "node:http";
import { CbgLinkError, parseCbgEquipUrl, parseCbgPayload } from "../src/utils/cbg-link.ts";

const cache = new Map<string, { expires: number; body: string; status: number }>();

function send(response: ServerResponse, status: number, value: unknown) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.end(JSON.stringify(value));
}

export async function handleCbgLink(request: IncomingMessage, response: ServerResponse) {
  const requestUrl = new URL(request.url ?? "/", "http://127.0.0.1");
  const input = requestUrl.searchParams.get("url") ?? "";
  try {
    const link = parseCbgEquipUrl(input);
    const cacheKey = `${link.serverId}/${link.orderSn}`;
    const cached = cache.get(cacheKey);
    if (cached && cached.expires > Date.now()) {
      response.statusCode = cached.status;
      response.setHeader("Content-Type", "application/json; charset=utf-8");
      response.setHeader("Cache-Control", "no-store");
      response.end(cached.body);
      return;
    }

    const apiUrl = new URL("https://xyq-m.cbg.163.com/cgi/api/get_equip_detail");
    apiUrl.searchParams.set("serverid", link.serverId);
    apiUrl.searchParams.set("ordersn", link.orderSn);
    const upstream = await fetch(apiUrl, {
      headers: {
        Accept: "application/json",
        Referer: link.canonicalUrl,
        "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36",
      },
      signal: AbortSignal.timeout(12_000),
    });
    if (!upstream.ok) throw new CbgLinkError(`藏宝阁返回 HTTP ${upstream.status}`, "UPSTREAM");
    const payload = await upstream.json() as unknown;
    const pet = parseCbgPayload(payload, link);
    const body = JSON.stringify({ pet, notice: "已读取该分享页公开详情；请在购买前打开原链接复核属性。" });
    cache.set(cacheKey, { expires: Date.now() + 5 * 60_000, body, status: 200 });
    response.statusCode = 200;
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.setHeader("Cache-Control", "no-store");
    response.end(body);
  } catch (reason) {
    const error = reason instanceof CbgLinkError ? reason : new CbgLinkError("藏宝阁页面读取超时，请稍后重试或改用手动导入", "UPSTREAM");
    const status = error.code === "INVALID_URL" ? 400 : error.code === "EXPIRED" ? 410 : error.code === "NOT_PET" ? 422 : 502;
    const body = JSON.stringify({ error: error.message, code: error.code });
    if (error.code === "EXPIRED") {
      try {
        const link = parseCbgEquipUrl(input);
        cache.set(`${link.serverId}/${link.orderSn}`, { expires: Date.now() + 60_000, body, status });
      } catch {
        // Invalid links are intentionally not cached.
      }
    }
    send(response, status, { error: error.message, code: error.code });
  }
}
