const endpoint = 'https://api.aitunnel.ru/v1/chat/completions';
const policy = 'Ты учебный помощник Киберкласса для школьников. Отвечай по-русски кратко и понятно. Помогай с защитой, безопасностью и пониманием теории. Не давай инструкций по взлому, обходу защиты и злоупотреблениям. Не проси персональных данных или секретов. Если вопрос вне курса, предложи задать вопрос по цифровой безопасности.';

async function digest(secret, kind, value) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = await crypto.subtle.sign('HMAC', key, enc.encode(kind + ':' + value));
  return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, '0')).join('');
}

async function smallJson(request) {
  const reader = request.body?.getReader();
  if (!reader) throw Error();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0, text = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode());
      size += value.byteLength;
      if (size > 8192) throw Error();
      text += decoder.decode(value, { stream: true });
    }
  } finally { await reader.cancel().catch(() => {}); }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
    const reply = (status, data) => Response.json(data, { status, headers });
    if (new URL(request.url).pathname !== '/chat' || origin !== env.SITE_ORIGIN) return reply(404, { error: 'unavailable' });
    Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST' || request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return reply(415, { error: 'invalid' });
    const ip = request.headers.get('CF-Connecting-IP');
    if (!ip || !env.QUOTA_KEY || !env.TURNSTILE_SECRET || !env.AITUNNEL_API_KEY || !env.AITUNNEL_MODEL || !env.DB) return reply(503, { error: 'unavailable' });
    let body;
    try { body = await smallJson(request); } catch { return reply(400, { error: 'invalid' }); }
    const { browser, question, challenge, topic = '' } = body || {};
    if (typeof browser !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(browser) ||
        typeof question !== 'string' || !question.trim() || question.length > 950 || typeof topic !== 'string' || topic.length > 150 ||
        typeof challenge !== 'string' || !challenge || challenge.length > 2048) return reply(400, { error: 'invalid' });
    try {
      const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: challenge, remoteip: ip }),
        redirect: 'error', signal: AbortSignal.timeout(6000)
      }).then(r => r.json());
      if (!verification.success || verification.hostname !== new URL(origin).hostname || verification.action !== 'cyberclass_chat') {
        return reply(403, { error: 'challenge' });
      }
      const day = new Date().toISOString().slice(0, 10);
      const [id, network] = await Promise.all([digest(env.QUOTA_KEY, 'browser', browser), digest(env.QUOTA_KEY, 'network:'+day, ip)]);
      const reserved = await env.DB.prepare(
        'INSERT OR IGNORE INTO usage (browser, network, day) SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM usage WHERE day = ?) < 30 AND (SELECT COUNT(*) FROM usage WHERE day = ? AND network = ?) < 5'
      ).bind(id, network, day, day, day, network).run();
      if (reserved.meta.changes !== 1) {
        const used = await env.DB.prepare('SELECT 1 FROM usage WHERE browser = ?').bind(id).first();
        return reply(429, { error: used ? 'used' : 'capacity' });
      }
      // A timeout or ambiguous provider failure may already be billable. Keep the reservation.
      const upstream = await fetch(endpoint, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(18000),
        headers: { Authorization: 'Bearer ' + env.AITUNNEL_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: env.AITUNNEL_MODEL, messages: [
          { role: 'system', content: policy }, { role: 'user', content: 'Тема: ' + topic + '\nВопрос: ' + question.trim() }
        ], max_tokens: 350, stream: false })
      });
      if (!upstream.ok) return reply(502, { error: 'provider' });
      const result = await upstream.json();
      const answer = result.choices?.[0]?.message?.content;
      return typeof answer === 'string' && answer.trim() ? reply(200, { answer: answer.slice(0, 4500) }) : reply(502, { error: 'provider' });
    } catch { return reply(503, { error: 'unavailable' }); }
  }
};
