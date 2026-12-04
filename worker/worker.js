// Идеал · сервер уведомлений (Cloudflare Worker).
// Перед этим кодом должен стоять wear.js — кнопка «Скопировать код сервера» в приложении склеивает их сама.
// Нужно: KV-привязка KV, Cron Trigger «*/5 * * * *». Инструкция — worker/README.md.
//
// GET  /ping            — проверка, {ok, subs}
// GET  /vapid           — публичный ключ для подписки на уведомления
// POST /sub {sub, cfg}  — подписка устройства и его настройки (город, время, пороги одежды)
// POST /unsub {endpoint}
// POST /test {endpoint} — прислать утреннее уведомление сейчас
// Заголовок X-Key — ключ из приложения; сервер запоминает первый присланный (KV cfg:key).

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,X-Key' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' } });
const W = globalThis.WEAR;

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (!env.KV) return J({ error: 'Нет привязки KV (Settings → Bindings → KV namespace, имя KV)' }, 500);
    if (!W) return J({ error: 'Код сервера неполный: скопируйте его кнопкой в приложении' }, 500);
    const url = new URL(req.url), p = url.pathname;
    const key = req.headers.get('X-Key') || '';
    let saved = await env.KV.get('cfg:key');
    if (!saved) {
      if (key.length < 16) return J({ error: 'Нужен ключ из приложения' }, 401);
      await env.KV.put('cfg:key', key); saved = key;
    }
    if (key !== saved) return J({ error: 'Неверный ключ. Скопируйте ключ с устройства, где уведомления уже включены' }, 403);
    try {
      if (p === '/ping') return J({ ok: true, v: 1, subs: (await getSubs(env)).length });
      if (p === '/vapid') return J({ key: (await vapid(env)).pub });
      const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
      if (p === '/sub' && req.method === 'POST') {
        const s = body.sub;
        if (!s || !s.endpoint || !s.keys || !s.keys.p256dh || !s.keys.auth) return J({ error: 'Нет подписки' }, 400);
        const subs = await getSubs(env), old = subs.find(x => x.sub.endpoint === s.endpoint);
        const cfg = cleanCfg(body.cfg || {});
        if (old) { old.sub = s; old.cfg = cfg; } else subs.push({ sub: s, cfg, st: {}, at: Date.now() });
        await env.KV.put('subs', JSON.stringify(subs));
        return J({ ok: true });
      }
      if (p === '/unsub' && req.method === 'POST') {
        const subs = (await getSubs(env)).filter(x => x.sub.endpoint !== body.endpoint);
        await env.KV.put('subs', JSON.stringify(subs));
        return J({ ok: true });
      }
      if (p === '/test' && req.method === 'POST') {
        const s = (await getSubs(env)).find(x => x.sub.endpoint === body.endpoint);
        if (!s) return J({ error: 'Устройство не подписано — выключите и включите уведомления' }, 404);
        const m = await model(s.cfg, {});
        const now = W.nowIn(s.cfg.tz);
        const msg = morning(s.cfg, m, now);
        const st = await send(env, s, msg, 600);
        if (st >= 400) return J({ error: 'Сервис уведомлений ответил ' + st }, 502);
        return J({ ok: true });
      }
      return J({ error: 'Нет такого адреса' }, 404);
    } catch (e) {
      return J({ error: String(e && e.message || e) }, 500);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(tick(env));
  }
};

function cleanCfg(c) {
  const t = /^\d\d:\d\d$/.test(c.time) ? c.time : '07:10';
  return { name: String(c.name || '').slice(0, 60), lat: +c.lat || 41.2995, lon: +c.lon || 69.2401, tz: String(c.tz || 'Asia/Tashkent').slice(0, 60),
    time: t, rain: c.rain !== false, cold: c.cold !== false, air: c.air !== false, s: c.s && typeof c.s === 'object' ? c.s : {}, app: String(c.app || '').slice(0, 200) };
}
async function getSubs(env) { return (await env.KV.get('subs', 'json')) || []; }

/* прогноз: один запрос на город за запуск */
async function model(cfg, cache) {
  const k = cfg.lat + ',' + cfg.lon;
  if (cache[k]) return cache[k];
  const c = { lat: cfg.lat, lon: cfg.lon };
  const [fc, aq] = await Promise.all([
    fetch(W.fcUrl(c)).then(r => { if (!r.ok) throw new Error('Open-Meteo ' + r.status); return r.json(); }),
    fetch(W.aqUrl(c)).then(r => r.ok ? r.json() : null).catch(() => null)
  ]);
  return (cache[k] = W.parse(fc, aq, Date.now()));
}
function morning(cfg, m, now) {
  const a = W.advise(m, now.slice(0, 10), cfg.s, now);
  const t = W.notifText(a);
  const city = cfg.name && cfg.name !== 'Ташкент' ? cfg.name + ': ' : '';
  return { title: city + 'Сегодня ' + t.title, body: t.body, tag: 'am', url: './#today', aqi: a && a.air ? a.air.cur : null };
}

/* каждые 5 минут: утреннее уведомление и важные предупреждения днём */
async function tick(env) {
  const subs = await getSubs(env);
  if (!subs.length) return;
  const cache = {};
  let changed = false;
  const keep = [];
  for (const s of subs) {
    const c = s.cfg, st = s.st || (s.st = {});
    const now = W.nowIn(c.tz), date = now.slice(0, 10), hm = now.slice(11, 16), h = +now.slice(11, 13), min = +now.slice(14, 16);
    let gone = false;
    try {
      // утро: в выбранное время (раз в день, не позже полудня)
      if (hm >= c.time && hm < '12:00' && st.am !== date) {
        const m = await model(c, cache);
        const msg = morning(c, m, now);
        const code = await send(env, s, msg, 3 * 3600);
        if (code === 404 || code === 410) gone = true;
        st.am = date; st.amAqi = msg.aqi; changed = true;
      }
      // днём, раз в 15 минут, в часы «на улице»
      const set = W.cfg(c.s);
      if (!gone && min % 15 < 5 && h >= set.from && h <= set.to && (c.rain || c.cold || c.air)) {
        const m = await model(c, cache);
        const alerts = [];
        if (c.rain && (!st.rain || Date.now() - st.rain > 3 * 3600e3)) {
          const r = W.rainSoon(m, now);
          if (r) { alerts.push({ title: 'Через ~' + r.min + ' минут дождь', body: 'Возьмите зонт или переждите.', tag: 'rain' }); st.rain = Date.now(); }
        }
        if (c.cold && st.cold !== date) {
          const r = W.coldSoon(m, now);
          if (r) { alerts.push({ title: 'Резко холодает', body: 'В ближайшие часы станет холоднее на ' + r.drop + '° — оденьтесь теплее.', tag: 'cold' }); st.cold = date; }
        }
        if (c.air && st.air !== date && m.air && m.air.cur && m.air.cur.aqi != null) {
          const aqi = Math.round(m.air.cur.aqi), lim = set.th.mask;
          if (aqi >= lim && (st.amAqi == null || st.amAqi < lim)) {
            const lv = W.aqiLevel(aqi);
            alerts.push({ title: 'Воздух стал вредным (AQI ' + aqi + ')', body: lv.tip + '.', tag: 'air' }); st.air = date;
          }
        }
        for (const a of alerts) {
          a.url = './#today';
          const code = await send(env, s, a, 1800);
          if (code === 404 || code === 410) { gone = true; break; }
          changed = true;
        }
      }
    } catch (e) {
      st.err = String(e && e.message || e).slice(0, 200); changed = true;
    }
    if (gone) changed = true; else keep.push(s);
  }
  if (changed) await env.KV.put('subs', JSON.stringify(keep));
}

/* ---------- Web Push: VAPID (RFC 8292) + шифрование aes128gcm (RFC 8291) ---------- */
const te = new TextEncoder();
function b64u(buf) { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function cat(...parts) { const n = parts.reduce((x, p) => x + p.length, 0), r = new Uint8Array(n); let o = 0; for (const p of parts) { r.set(p, o); o += p.length; } return r; }
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}
async function vapid(env) {
  let v = await env.KV.get('cfg:vapid', 'json');
  if (!v) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    v = { jwk: await crypto.subtle.exportKey('jwk', k.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', k.publicKey)) };
    await env.KV.put('cfg:vapid', JSON.stringify(v));
  }
  return v;
}
async function vapidAuth(env, endpoint, sub) {
  const v = await vapid(env);
  const h = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64u(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: /^https:\/\//.test(sub) ? sub : 'https://github.com' })));
  const key = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(h + '.' + p));
  return 'vapid t=' + h + '.' + p + '.' + b64u(sig) + ', k=' + v.pub;
}
async function encrypt(sub, text) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));
  const ikm = await hmac(await hmac(auth, ecdh), cat(te.encode('WebPush: info\0'), uaPub, asPub, [1]));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(te.encode('Content-Encoding: aes128gcm\0'), [1]))).slice(0, 16);
  const nonce = (await hmac(prk, cat(te.encode('Content-Encoding: nonce\0'), [1]))).slice(0, 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, cat(te.encode(text), [2])));
  const head = new Uint8Array(21);
  head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
  return cat(head, asPub, ct);
}
async function send(env, s, msg, ttl) {
  const body = await encrypt(s.sub, JSON.stringify({ title: msg.title, body: msg.body, tag: msg.tag, url: msg.url }));
  const r = await fetch(s.sub.endpoint, {
    method: 'POST',
    headers: { Authorization: await vapidAuth(env, s.sub.endpoint, s.cfg.app), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl || 3600), Urgency: 'high' },
    body
  });
  if (r.status >= 400) (s.st || (s.st = {})).err = 'push ' + r.status + ' ' + (await r.text()).slice(0, 120);
  else if (s.st) delete s.st.err;
  return r.status;
}
