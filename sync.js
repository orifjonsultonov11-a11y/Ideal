/* Идеал · синхронизация телефона и компьютера через свой сервер (Cloudflare Worker пользователя, worker/sync.js).
   Первое устройство: адрес сервера → приложение создаёт ключ сервера и ключ шифрования. Второе — код IDL1: с первого.
   Шифрование на устройстве: gzip + AES-256-GCM, ключ — 32 случайных байта. Сервер видит только шифр. */
(function(I){
'use strict';
var A=I.A,UI=I.UI,ic=I.ic,esc=I.esc;
var SY=load(),busy=false,T=null;
function load(){try{return JSON.parse(localStorage.getItem('ideal-sync'))||{}}catch(e){return{}}}
function store(){try{localStorage.setItem('ideal-sync',JSON.stringify(SY))}catch(e){}}
function on(){return !!(SY.u&&SY.k&&SY.ek)}

/* код подключения: IDL1:base64({u: адрес, k: ключ сервера, e: ключ шифрования}) */
function parse(s){s=String(s||'').trim().replace(/\s+/g,'');var m=s.match(/IDL1:([A-Za-z0-9+/]+)/);if(!m)return null;
  try{var o=JSON.parse(decodeURIComponent(escape(atob(m[1]+'==='.slice((m[1].length+3)%4)))));return o&&o.u&&o.k&&o.e&&/^https:\/\//.test(o.u)?o:null}catch(e){return null}}
function code(){return 'IDL1:'+btoa(unescape(encodeURIComponent(JSON.stringify({u:SY.u,k:SY.k,e:SY.ek})))).replace(/=+$/,'')}
function rnd(n){return u8b64(crypto.getRandomValues(new Uint8Array(n)))}
function urlOf(s){s=String(s||'').trim();if(!/^https?:\/\//i.test(s)&&/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s))s='https://'+s;
  try{var u=new URL(s);return u.protocol==='https:'?u.origin:null}catch(e){return null}}
function u8b64(u){var s='';for(var i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
function b64u8(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function key(){return crypto.subtle.importKey('raw',b64u8(SY.ek),'AES-GCM',false,['encrypt','decrypt'])}
function gz(u,dir){return new Response(new Blob([u]).stream().pipeThrough(dir?new CompressionStream('gzip'):new DecompressionStream('gzip'))).arrayBuffer().then(function(b){return new Uint8Array(b)})}
function enc(obj){var raw=new TextEncoder().encode(JSON.stringify(obj)),z=!!window.CompressionStream;
  return (z?gz(raw,true):Promise.resolve(raw)).then(function(p){var iv=crypto.getRandomValues(new Uint8Array(12));
    return key().then(function(k){return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,p)}).then(function(ct){return JSON.stringify({a:'aes-gcm',z:z?1:0,iv:u8b64(iv),ct:u8b64(new Uint8Array(ct))})})})}
function dec(blob){if(!blob)return Promise.resolve(null);var o=JSON.parse(blob);
  return key().then(function(k){return crypto.subtle.decrypt({name:'AES-GCM',iv:b64u8(o.iv)},k,b64u8(o.ct))}).catch(function(){throw new Error('wrongkey')})
    .then(function(pt){pt=new Uint8Array(pt);return o.z?gz(pt,false):pt}).then(function(pt){return JSON.parse(new TextDecoder().decode(pt))})}
function api(path,opt){opt=opt||{};opt.headers=Object.assign({'X-Key':SY.k},opt.headers||{});opt.cache='no-store';
  return fetch(SY.u.replace(/\/+$/,'')+path,opt).then(function(r){if(r.status===401)throw new Error('key');if(r.status===404)throw new Error('old');
    if(!r.ok&&r.status!==409)throw new Error('http '+r.status);return r.json().then(function(j){j._s=r.status;return j})})}
/* сравнение без учёта порядка записей */
function canon(P){var o=I.clone(P);o.items=(o.items||[]).slice().sort(function(a,b){return a.id<b.id?-1:1});return stable(o)}
function stable(v){if(Array.isArray(v))return '['+v.map(stable).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().filter(function(k){return v[k]!==undefined}).map(function(k){return JSON.stringify(k)+':'+stable(v[k])}).join(',')+'}';return JSON.stringify(v)}
function errText(e){var m=e&&e.message;return m==='key'?'Сервер не принял ключ — вставьте код с другого устройства заново':m==='old'?'old':m==='wrongkey'?'wrongkey':navigator.onLine===false?'Нет интернета':'Нет связи с сервером'}

/* одна синхронизация: версия → если изменилась или есть свои изменения — скачать, объединить, отправить */
function now(opt){
  opt=opt||{};if(!on()||busy||navigator.onLine===false||!I.mvSync)return Promise.resolve();busy=true;
  var S=I.mvSync,m0=I.mut,rv=0;
  return api('/sync/ver').then(function(ver){
    if(ver.v===SY.v&&!SY.dirty&&!opt.force)return;
    var get=function(){return api('/sync').then(function(g){rv=g.v||0;return dec(g.blob)})};
    return (ver.v&&!opt.overwrite?get():Promise.resolve(null).then(function(r){rv=ver.v||0;return r})).then(function step(R,tries){
      tries=tries||0;var L=S.out(),M=R?S.merge(L,R):L;
      var send=!R||canon(M)!==canon(R);
      return (send?enc(M).then(function(b){return api('/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({base:rv,blob:b,force:!!opt.overwrite})})}):Promise.resolve(null))
        .then(function(res){
          if(res&&res._s===409){if(tries>3)throw new Error('conflict');return get().then(function(R2){return step(R2,tries+1)})}
          if(res)rv=res.v;
          if(I.mut!==m0){SY.dirty=true;soon(1500);return}
          if(R&&canon(M)!==canon(L))S.apply(M);
          SY.v=rv;SY.dirty=false;SY.err=null;SY.last=Date.now()});
    });
  }).then(function(){if(!SY.dirty){SY.err=null;SY.last=SY.last||Date.now()}},function(e){SY.err=errText(e)})
  .then(function(){busy=false;store();if(UI.tab==='set')I.render()});
}
function soon(ms){clearTimeout(T);T=setTimeout(now,ms==null?3000:ms)}

/* ---------- настройки ---------- */
function status(){if(!on())return 'Выключена — телефон и компьютер не связаны';if(SY.err)return '<span class="neg">'+(SY.err==='old'?'Не тот сервер':SY.err==='wrongkey'?'Другой код шифрования':esc(SY.err))+'</span>';
  var t=SY.last?new Date(SY.last):null;return '<span class="pos">Включена</span>'+(t?' · '+(t.toDateString()===new Date().toDateString()?'сегодня':I.dmy(t.toISOString().slice(0,10)))+' в '+t.toTimeString().slice(0,5):'')}
function view(){
  var h=I.back('Синхронизация');
  if(!on()){
    h+='<div class="card"><p class="small" style="margin-top:0">Фильмы, оценки, отзывы и ключи сервисов будут одинаковыми на телефоне и компьютере. Работает через ваш сервер синхронизации в Cloudflare. Данные шифруются на устройстве, сервер их прочитать не может.</p>'+
      '<ol class="notes"><li><b>Первое устройство:</b> вставьте адрес сервера (https://…workers.dev) и нажмите «Подключить».</li><li><b>Второе устройство:</b> на первом нажмите «Код для другого устройства» → «Скопировать», здесь вставьте код IDL1:… и нажмите «Подключить».</li></ol>'+
      '<textarea class="in mt2" data-k="sycode" rows="3" placeholder="https://…workers.dev или IDL1:…" autocomplete="off" spellcheck="false" style="min-height:80px;font-family:ui-monospace,Menlo,monospace;font-size:13px">'+esc(I.draft('sycode',''))+'</textarea>'+
      '<div class="btns mt"><button class="btn ghost" data-act="syPaste">'+ic('clipboard-paste')+'Вставить</button><button class="btn" data-act="syJoin">Подключить</button></div></div>'+
      '<p class="small">Нет сервера? Инструкция — в файле worker/README.md репозитория «Идеала» (Cloudflare, 10 минут, бесплатно).</p>';
    return h;
  }
  h+='<div class="card"><div class="row first"><span>Состояние</span><span style="text-align:right">'+status()+'</span></div>'+
    '<div class="row"><span>Сервер</span><span class="small" style="margin:0;text-align:right;word-break:break-all">'+esc(SY.u.replace(/^https:\/\//,''))+'</span></div>';
  if(SY.err==='old')h+='<div class="warnbox mt">По этому адресу не сервер синхронизации «Идеала». Проверьте адрес или код сервера (worker/sync.js).</div>';
  if(SY.err==='wrongkey')h+='<div class="warnbox mt">Данные на сервере зашифрованы другим кодом. Вставьте код с другого устройства или начните заново с этого устройства.</div><button class="btn ghost danger block mt" data-act="syOverwrite">Начать заново с этого устройства</button>';
  h+=(UI.syShow?'<div class="small mt2" style="margin-bottom:6px">Код для другого устройства — в нём ключ к вашим данным, никому не пересылайте:</div><div class="in" style="font-family:ui-monospace,Menlo,monospace;font-size:12px;word-break:break-all;height:auto;padding:10px 12px;user-select:all">'+esc(code())+'</div><button class="btn block mt" data-act="syCopy">'+ic('copy')+'Скопировать код</button>':
    '<button class="btn ghost block mt2" data-act="syShow">Код для другого устройства</button>');
  h+='<button class="btn block mt" data-act="syNow">'+ic('refresh-cw')+'Синхронизировать сейчас</button><button class="btn ghost danger block mt" data-act="syOff">Отключить на этом устройстве</button></div>';
  h+='<p class="small">Синхронизация — при запуске, при возвращении в приложение, раз в минуту и через 3 секунды после изменений. Кэш (рекомендации, серии фильмов) у каждого устройства свой.</p>';
  return h;
}
A.syPaste=function(){if(!navigator.clipboard||!navigator.clipboard.readText){I.toast('Вставьте вручную');return 'none'}navigator.clipboard.readText().then(function(t){UI.d.sycode=t||'';I.render()},function(){I.toast('Нет доступа к буферу — вставьте вручную')});return 'none'};
A.syJoin=function(){var t=I.draft('sycode',''),o=parse(t),u=o?null:urlOf(t);
  if(!o&&!u){I.toast('Нужен адрес сервера (https://…) или код IDL1:…');return 'none'}
  SY=o?{u:o.u.replace(/\/+$/,''),k:o.k,ek:o.e,v:0,dirty:true}:{u:u,k:rnd(24).replace(/[+/=]/g,''),ek:rnd(32),v:0,dirty:true,first:1};
  store();UI.d={};UI.syShow=false;I.toast('Подключаю…');I.render();
  now({force:true}).then(function(){if(SY.err==='Сервер не принял ключ — вставьте код с другого устройства заново'&&SY.first){SY={};store();I.render();I.toast('Этот сервер уже подключён — вставьте код IDL1: с другого устройства');return}
    delete SY.first;store();if(!SY.err)I.toast('Синхронизация включена')});return 'none'};
A.syShow=function(){UI.syShow=true};
A.syCopy=function(){var c=code();(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(c):Promise.reject()).then(function(){I.toast('Код скопирован')},function(){I.toast('Выделите код и скопируйте вручную')});return 'none'};
A.syNow=function(){now({force:true}).then(function(){I.toast(SY.err?'Не получилось':'Готово')});return 'none'};
A.syOff=function(){if(!confirm('Отключить синхронизацию на этом устройстве? Данные останутся здесь.'))return 'none';SY={};UI.syShow=false;store()};
A.syOverwrite=function(){if(!confirm('Заменить данные на сервере данными этого устройства?'))return 'none';SY.v=0;SY.dirty=true;store();now({overwrite:true,force:true});return 'none'};

I.syncNow=now;
I.register({id:'sync',order:5,
  init:function(){now();setInterval(function(){if(!document.hidden)now()},60e3)},
  onShow:function(){now()},
  onSave:function(k){if(k==='movies'&&on()){SY.dirty=true;store();soon()}},
  setRows:function(){return [I.navRow('Синхронизация',on()?status():'Телефон и компьютер — через ваш сервер','setView','sync:main')]},
  setView:view,
  svc:function(){return [{name:'Синхронизация',st:!on()?'off':SY.err?'err':SY.last?'ok':'wait',note:SY.err?(SY.err==='old'?'По адресу не сервер синхронизации':SY.err==='wrongkey'?'Другой код шифрования':SY.err):''}]}});
})(IDEAL);
