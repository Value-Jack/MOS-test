export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function jsonResp(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

export function handleOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.byteLength !== bb.byteLength) return false;
  return crypto.subtle.timingSafeEqual(ab, bb);
}

export function checkAdmin(request, env) {
  const expected = (env.ADMIN_TOKEN || '').trim();
  if (!expected) {
    return { ok: false, status: 500, error: 'ADMIN_TOKEN is not configured in Cloudflare Pages environment variables.' };
  }
  const url = new URL(request.url);
  const qToken = (url.searchParams.get('token') || '').trim();
  const auth = (request.headers.get('Authorization') || '').trim();
  const bToken = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  if (timingSafeEqualStr(qToken, expected) || timingSafeEqualStr(bToken, expected)) {
    return { ok: true };
  }
  return { ok: false, status: 401, error: 'Unauthorized: invalid admin token.' };
}

export async function sha256Short(text) {
  const buf = new TextEncoder().encode(String(text || ''));
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function notifyFeishu(env, title, lines) {
  const webhook = (env.FEISHU_WEBHOOK || '').trim();
  if (!webhook) return;
  try {
    await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        msg_type: 'text',
        content: { text: `${title}\n${lines.join('\n')}` },
      }),
    });
  } catch {
    // Non-fatal: never block or fail a rating submission if notification fails
  }
}

export function csvEscape(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}
