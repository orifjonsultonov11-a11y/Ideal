// Идеал · сервер синхронизации (Cloudflare Worker). Отдельный от «Бюджета».
// Нужно: KV-привязка с именем KV (Settings → Bindings → KV namespace). Инструкция — worker/README.md.
//
// GET  /ping       — проверка {ok}
// GET  /sync/ver   — номер версии {v}
// GET  /sync       — зашифрованные данные {v, blob} (ключ шифрования только на устройствах — сервер их прочитать не может)
// POST /sync       — {base, blob}: сохранить, если base совпадает с текущей версией, иначе 409 {v}; {force:true} — перезаписать
// POST /sync/clear — удалить данные
// Заголовок X-Key — ключ из приложения; сервер запоминает первый присланный (от 16 символов, KV cfg:key).

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,X-Key', 'Access-Control-Max-Age': '86400' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const MAX = 20 * 1024 * 1024;

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (!env.KV) return J({ error: 'Нет привязки KV (Settings → Bindings → KV namespace, имя KV)' }, 500);
    const p = new URL(req.url).pathname.replace(/\/+$/, '') || '/';
    const key = req.headers.get('X-Key') || '';
    let saved = await env.KV.get('cfg:key');
    if (!saved) {
      if (key.length < 16) return J({ error: 'Нужен ключ из приложения' }, 401);
      await env.KV.put('cfg:key', key); saved = key;
    }
    if (key !== saved) return J({ error: 'Неверный ключ' }, 401);
    const ver = async () => +(await env.KV.get('sync:ver')) || 0;
    if (p === '/ping') return J({ ok: true, app: 'ideal', v: await ver() });
    if (p === '/sync/ver' && req.method === 'GET') return J({ v: await ver() });
    if (p === '/sync' && req.method === 'GET') {
      const d = await env.KV.get('sync:data', 'json');
      return J(d ? { v: d.v, blob: d.blob } : { v: await ver(), blob: null });
    }
    if (p === '/sync' && req.method === 'POST') {
      const b = await req.json().catch(() => null);
      if (!b || typeof b.blob !== 'string' || !b.blob) return J({ error: 'Нет данных' }, 400);
      if (b.blob.length > MAX) return J({ error: 'Слишком большие данные' }, 413);
      const cur = await ver();
      if (!b.force && +b.base !== cur) return J({ v: cur }, 409);
      const v = cur + 1;
      await env.KV.put('sync:data', JSON.stringify({ v, blob: b.blob, t: Date.now() }));
      await env.KV.put('sync:ver', String(v));
      return J({ v });
    }
    if (p === '/sync/clear' && req.method === 'POST') {
      await env.KV.delete('sync:data');
      await env.KV.put('sync:ver', String((await ver()) + 1));
      return J({ ok: true });
    }
    return J({ error: 'Нет такого адреса' }, 404);
  },
};
