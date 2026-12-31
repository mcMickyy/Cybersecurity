const API = "https://api.aitunnel.ru/v1";
const PUBLIC_MODELS = "https://api.aitunnel.ru/public/aitunnel/models/videos";
function cors(origin, env) {
  const allowed = env.ALLOWED_ORIGIN || "*";
  return {
    "Access-Control-Allow-Origin": allowed === "*" ? "*" : origin === allowed ? origin : allowed,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data), {status,headers:{...headers,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin, env);
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (!env.AITUNNEL_API_KEY) return json({error:"На сервере не настроен секрет AITUNNEL_API_KEY."},500,headers);
    const url = new URL(request.url);
    if (url.pathname === "/api/models" && request.method === "GET") {
      const r = await fetch(PUBLIC_MODELS);
      return new Response(r.body,{status:r.status,headers:{...headers,"Content-Type":"application/json","Cache-Control":"public, max-age=300"}});
    }
    const match = url.pathname.match(/^\/api\/videos(?:\/([^/]+)(\/content)?)?$/);
    if (!match) return json({error:"Not found"},404,headers);
    const upstreamPath = match[1]
      ? `/videos/${encodeURIComponent(match[1])}${match[2] || ""}`
      : "/videos";
    const target = new URL(API + upstreamPath);
    if (match[2]) for (const [k,v] of url.searchParams) target.searchParams.set(k,v);
    const opts = {
      method: request.method,
      headers: {"Authorization":`Bearer ${env.AITUNNEL_API_KEY}`},
      redirect: "follow"
    };
    if (request.method === "POST") {
      opts.headers["Content-Type"] = "application/json";
      opts.body = await request.text();
    }
    const upstream = await fetch(target,opts);
    const contentType = upstream.headers.get("Content-Type") || "";
    if (!upstream.ok || contentType.includes("application/json")) {
      return new Response(upstream.body,{status:upstream.status,headers:{...headers,"Content-Type":contentType || "application/json","Cache-Control":"no-store"}});
    }
    return new Response(upstream.body,{status:upstream.status,headers:{...headers,"Content-Type":contentType,"Content-Disposition":upstream.headers.get("Content-Disposition") || "inline","Cache-Control":"no-store"}});
  }
};