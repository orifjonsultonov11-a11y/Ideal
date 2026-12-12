/* Идеал — основа: утилиты, хранение, вкладки, рендер, настройки, обновление.
   Каждый раздел (today.js, movies.js) регистрирует себя в IDEAL.mods и хранит свои данные отдельно. */
var IDEAL=(function(){
'use strict';
var APP_VERSION='10'; /* = version в version.json и CACHE в sw.js */
var I={v:APP_VERSION,mods:{},A:{},UI:{tab:'',sv:null,ov:null,d:{}},data:{},mut:0};
var UI=I.UI,A=I.A;
var app,ov,tipEl,toastEl;

/* ---------- утилиты ---------- */
function pad(n){return String(n).padStart(2,'0')}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function ic(n,cls){var p=ICONS[n]||ICONS['info'];return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"'+(cls?' class="'+cls+'"':'')+'>'+p+'</svg>'}
function today(){var D=new Date();return D.getFullYear()+'-'+pad(D.getMonth()+1)+'-'+pad(D.getDate())}
function U(s){var a=s.split('-').map(Number);return Date.UTC(a[0],(a[1]||1)-1,a[2]||1)}
function addDays(s,n){return new Date(U(s)+n*864e5).toISOString().slice(0,10)}
function wdi(s){return (new Date(U(s)).getUTCDay()+6)%7}
var MONG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
var MONS=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
var MON=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
var WDL=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'],WD=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
function dayName(s){var t=today();if(s===t)return 'Сегодня';if(s===addDays(t,1))return 'Завтра';if(s===addDays(t,-1))return 'Вчера';return WDL[wdi(s)]}
function dmy(s){var a=s.split('-');return +a[2]+' '+MONG[+a[1]-1]+(a[0]!==today().slice(0,4)?' '+a[0]:'')}
function plural(n,a,b,c){n=Math.abs(n)%100;var n1=n%10;if(n>10&&n<20)return c;if(n1>1&&n1<5)return b;if(n1===1)return a;return c}
function newId(){return Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4)}
function clone(o){return JSON.parse(JSON.stringify(o))}
function draft(k,def){return UI.d[k]!==undefined?UI.d[k]:def}
function cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):s}
function toast(t){toastEl.textContent=t;toastEl.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(function(){toastEl.classList.remove('show')},2400)}
function sw(on,act,extra){return '<button class="sw'+(on?' on':'')+'" data-act="'+act+'"'+(extra||'')+' aria-pressed="'+!!on+'"></button>'}
function navRow(title,sub,act,arg){return '<button class="navrow" data-act="'+act+'"'+(arg!=null?' data-a="'+esc(arg)+'"':'')+'><span><b>'+title+'</b>'+(sub?'<span class="small">'+sub+'</span>':'')+'</span>'+ic('chevron-right')+'</button>'}
function back(title,act){return '<div class="topbar"><button class="icon solid" data-act="'+(act||'setBack')+'" aria-label="Назад">'+ic('chevron-left')+'</button><h2 style="flex:1">'+title+'</h2></div>'}
I.dev=(function(){try{var d=localStorage.getItem('ideal-dev');if(!d){d=newId();localStorage.setItem('ideal-dev',d)}return d}catch(e){return 'x'}})();
Object.assign(I,{pad:pad,esc:esc,ic:ic,today:today,U:U,addDays:addDays,wdi:wdi,MONG:MONG,MONS:MONS,MON:MON,WD:WD,WDL:WDL,dayName:dayName,dmy:dmy,
  plural:plural,newId:newId,clone:clone,draft:draft,cap:cap,toast:toast,sw:sw,navRow:navRow,back:back});

/* ---------- хранение: IndexedDB «ideal», store kv; запасной вариант — localStorage ---------- */
var db=null,saveT={};
function idbOpen(){return new Promise(function(res){try{var r=indexedDB.open('ideal',1);r.onupgradeneeded=function(){r.result.createObjectStore('kv')};r.onsuccess=function(){res(r.result)};r.onerror=function(){res(null)};r.onblocked=function(){res(null)}}catch(e){res(null)}})}
function idbGet(k){return new Promise(function(res){if(!db)return res(null);try{var q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=function(){res(q.result==null?null:q.result)};q.onerror=function(){res(null)}}catch(e){res(null)}})}
function idbPut(k,v){return new Promise(function(res,rej){if(!db)return rej();try{var t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=function(){res()};t.onerror=function(){rej()}}catch(e){rej(e)}})}
function lsGet(k){try{var s=localStorage.getItem('ideal-'+k);return s?JSON.parse(s):null}catch(e){return null}}
function lsPut(k,v){try{localStorage.setItem('ideal-'+k,JSON.stringify(v))}catch(e){}}
I.load=function(k){return idbGet(k).then(function(v){return v!=null?v:lsGet(k)})};
/* сохранить раздел k (данные I.data[k]) — с задержкой */
I.save=function(k,now){if(!now){I.mut++;for(var hk in I.mods)if(I.mods[hk].onSave)I.mods[hk].onSave(k)}clearTimeout(saveT[k]);var go=function(){delete saveT[k];var v=I.data[k];if(v==null)return;v=clone(v);idbPut(k,v).then(function(){try{localStorage.removeItem('ideal-'+k)}catch(e){}},function(){lsPut(k,v)})};if(now)go();else saveT[k]=setTimeout(go,150)};
I.flush=function(){for(var k in saveT){clearTimeout(saveT[k]);I.save(k,true)}};
/* кэш (погода и т. п.) — не в резервной копии */
I.cacheGet=function(k){return idbGet('c:'+k).then(function(v){return v!=null?v:lsGet('c:'+k)})};
I.cachePut=function(k,v){return idbPut('c:'+k,v).catch(function(){lsPut('c:'+k,v)})};

/* ---------- рендер ---------- */
var TABS=[];
I.register=function(m){I.mods[m.id]=m;if(m.tab)TABS.push(m)};
function tabbar(){var t=TABS.slice().sort(function(a,b){return a.order-b.order});t.push({id:'set',title:'Настройки',icon:'settings'});
  return '<nav class="tabbar">'+t.map(function(m){return '<button class="'+(UI.tab===m.id?'on':'')+'" data-act="tab" data-a="'+m.id+'">'+ic(m.icon)+'<span>'+m.title+'</span>'+(m.id==='set'&&I.upd?'<i class="dot"></i>':'')+'</button>'}).join('')+'</nav>'}
/* перерисовка заменяет поля — возвращаем фокус и курсор в поле, где печатали */
function focusKeep(){var el=document.activeElement;if(!el||!/^(INPUT|TEXTAREA)$/.test(el.tagName))return null;
  var sel=null;try{sel=[el.selectionStart,el.selectionEnd]}catch(e){}
  var q=el.dataset.k!=null?'[data-k="'+el.dataset.k+'"]':el.dataset.chg&&el.dataset.a?'[data-chg="'+el.dataset.chg+'"][data-a="'+el.dataset.a+'"]':null;
  return q?{q:q,sel:sel,inOv:!!el.closest('#ov')}:null}
function focusBack(f){if(!f)return;var el=document.querySelector((f.inOv?'#ov ':'#app ')+f.q);if(!el||el===document.activeElement)return;
  el.focus({preventScroll:true});if(f.sel&&f.sel[0]!=null)try{el.setSelectionRange(f.sel[0],f.sel[1])}catch(e){}}
I.render=function(){
  if(!app)return;var fk=focusKeep();
  var y=window.scrollY,key=UI.tab+'|'+(UI.sv||'')+'|'+(I.mods[UI.tab]&&I.mods[UI.tab].key?I.mods[UI.tab].key():'');
  var h;try{h=UI.tab==='set'?viewSettings():I.mods[UI.tab].render()}catch(e){console.error(e);h='<div class="card"><b>Ошибка</b><p class="small">'+esc(e.message)+'</p></div>'}
  app.innerHTML='<div class="wrap">'+h+'</div>'+tabbar()+(UI.tab!=='set'&&I.mods[UI.tab]&&I.mods[UI.tab].fab?I.mods[UI.tab].fab():'');
  if(key===I.lastKey)window.scrollTo(0,y);else window.scrollTo(0,0);I.lastKey=key;
  I.renderOv(false);focusBack(fk);
};
/* оверлей (шторка): UI.ov = {m: модуль, ...}; анимация — только при открытии */
I.renderOv=function(anim){
  var fk=anim?null:focusKeep();
  if(!UI.ov){ov.innerHTML='';ov.className='';document.body.style.overflow='';return}
  var m=UI.ov.m==='set'?{sheet:setSheet}:I.mods[UI.ov.m],h='';
  try{h=m.sheet(UI.ov)}catch(e){console.error(e);h='<b>Ошибка</b><p class="small">'+esc(e.message)+'</p>'}
  var sc=ov.querySelector('.sheet'),st=sc?sc.scrollTop:0;
  ov.className=anim?'anim':'';
  ov.innerHTML='<div class="sheet-bg" data-act="ovClose"></div><div class="sheet'+(UI.ov.full?' full':'')+'"><div class="grab"></div>'+h+'</div>';
  document.body.style.overflow='hidden';
  if(!anim){sc=ov.querySelector('.sheet');if(sc)sc.scrollTop=st}
  focusBack(fk);
};
I.open=function(o){UI.ov=o;UI.d={};I.renderOv(true)};
I.close=function(){UI.ov=null;UI.d={};I.renderOv()};
A.ovClose=function(){I.close()};
A.tab=function(a){if(UI.tab===a&&!UI.sv){window.scrollTo({top:0,behavior:'smooth'});return 'none'}UI.tab=a;UI.sv=null;var m=I.mods[a];if(m&&m.onTab)m.onTab()};
A.setBack=function(){UI.sv=null};
A.setView=function(a){UI.sv=a;UI.d={}};

/* события — делегированием: data-act → A[...]; результат 'ov' — перерисовать только шторку, 'none' — ничего */
function handle(e){
  var el=e.target.closest('[data-act]');if(!el)return;
  if(el.tagName==='INPUT'&&el.type!=='checkbox'&&e.type==='click')return;
  var f=A[el.dataset.act];if(!f)return;
  var r=f(el.dataset.a,el,e);
  if(r&&typeof r.then==='function')return;
  if(r==='none')return;
  if(r==='ov')I.renderOv(false);else I.render();
}
function onInput(e){var el=e.target;
  if(el.dataset.k!=null){UI.d[el.dataset.k]=el.type==='checkbox'?el.checked:el.value;if(el.dataset.live){var f=A[el.dataset.live];if(f){var r=f(el.value,el);if(r==='ov')I.renderOv(false);else if(r!=='none')I.render()}}}
}
function onChange(e){var el=e.target;if(el.dataset.chg){var f=A[el.dataset.chg];if(f){var r=f(el.value,el);if(r==='ov')I.renderOv(false);else if(r!=='none')I.render()}}}
/* подсказки data-tip */
function tip(e){var el=e.target.closest('[data-tip]');if(!el){tipEl.classList.remove('show');return}
  tipEl.textContent=el.dataset.tip;var r=el.getBoundingClientRect();tipEl.classList.add('show');
  var w=tipEl.offsetWidth,h=tipEl.offsetHeight,x=Math.min(window.innerWidth-w-8,Math.max(8,r.left+r.width/2-w/2)),y=r.top-h-8;if(y<8)y=r.bottom+8;
  tipEl.style.left=x+'px';tipEl.style.top=y+'px';clearTimeout(tip.t);tip.t=setTimeout(function(){tipEl.classList.remove('show')},2600)}

/* ---------- сервисы: работает ли и сколько лимита осталось ---------- */
/* модуль отдаёт svc(): [{name, st:'ok'|'err'|'off'|'wait', note, used, lim}] */
function svcCard(){
  var L=[];Object.keys(I.mods).forEach(function(k){if(I.mods[k].svc)L=L.concat(I.mods[k].svc())});
  if(!L.length)return '';
  return '<div class="card"><h3>Сервисы</h3>'+L.map(function(s,i){
    var st={ok:['ok','Работает'],err:['err','Ошибка'],off:['off','Не подключено'],wait:['wait','Ещё не проверялось']}[s.st]||['off',''];
    var h='<div class="svc'+(i?'':' first')+'"><div class="between"><b>'+esc(s.name)+'</b><span class="sst '+st[0]+'"><i></i>'+st[1]+'</span></div>';
    if(s.lim){var left=Math.max(0,s.lim-(s.used||0)),f=left/s.lim,c=f>.3?'g':f>.1?'y':'r';
      h+='<div class="lim"><i class="'+c+'" style="width:'+Math.max(2,Math.round(f*100))+'%"></i></div><div class="small" style="margin-top:4px">Осталось сегодня '+left+' из '+s.lim+(s.reset?' · '+s.reset:'')+'</div>'}
    else if(s.used!=null)h+='<div class="lim"><i class="g" style="width:100%"></i></div><div class="small" style="margin-top:4px">Сегодня '+s.used+' '+plural(s.used,'запрос','запроса','запросов')+' · дневного лимита нет</div>';
    if(s.note)h+='<div class="small'+(s.st==='err'?' neg':'')+'" style="margin-top:4px">'+esc(s.note)+'</div>';
    return h+'</div>'}).join('')+'</div>';
}

/* ---------- настройки ---------- */
function viewSettings(){
  if(UI.sv){var p=UI.sv.split(':'),m=I.mods[p[0]];if(m&&m.setView)return m.setView(p[1]);if(UI.sv==='backup')return viewBackup();if(UI.sv==='lic')return viewLic()}
  var h='<h1>Настройки</h1><div class="sub">Идеал · версия '+APP_VERSION+'</div>';
  h+=svcCard();
  if(I.upd)h+='<div class="card"><div class="between"><h3>Доступно обновление · версия '+esc(I.upd.version)+'</h3></div>'+
    (I.upd.releases||[]).filter(function(r){return I.vcmp(r.v,APP_VERSION)>0}).slice(0,5).map(function(r){return '<div class="small"><b>Версия '+esc(r.v)+'</b></div><ul class="notes">'+r.notes.map(function(n){return '<li>'+esc(n)+'</li>'}).join('')+'</ul>'}).join('')+
    '<button class="btn block mt2" data-act="update">'+ic('refresh-cw')+'Обновить</button></div>';
  var rows=[];
  Object.keys(I.mods).map(function(k){return I.mods[k]}).sort(function(a,b){return (a.order||9)-(b.order||9)}).forEach(function(m){if(m.setRows)rows=rows.concat(m.setRows())});
  h+='<div class="card">'+rows.join('')+'</div>';
  h+='<div class="card">'+navRow('Резервная копия',I.data.meta&&I.data.meta.lastBackup?'Последняя: '+dmy(I.data.meta.lastBackup):'Ещё не сохранялась','setView','backup')+
    (isIOS()&&!standalone()?navRow('Установка','Добавить на экран «Домой»','howInstall'):'')+
    navRow('Лицензии','Иконки Lucide, данные о погоде и фильмах','setView','lic')+'</div>';
  h+='<p class="small" style="text-align:center">Версия '+APP_VERSION+'</p>';
  return h;
}
function isIOS(){return /iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1}
function standalone(){return window.navigator.standalone||window.matchMedia&&matchMedia('(display-mode: standalone)').matches}
I.isIOS=isIOS;I.standalone=standalone;
A.howInstall=function(){I.open({m:'set',k:'install'});return 'none'};
function setSheet(o){
  if(o.k==='install')return '<div class="shead"><h2>Установка на iPhone</h2><button class="icon" data-act="ovClose">'+ic('x')+'</button></div><ol class="notes"><li>Откройте этот сайт в Safari.</li><li>Нажмите «Поделиться» внизу.</li><li>Выберите «На экран «Домой»».</li><li>Запускайте «Идеал» с иконки — так работают уведомления.</li></ol>';
  return '';
}
function viewLic(){return back('Лицензии')+'<div class="card"><p class="small">Иконки — <b>Lucide</b> (лицензия ISC), шапка, спортивка, сапоги и маска нарисованы в том же стиле.</p>'+
  '<p class="small">Погода и качество воздуха — <b>Open-Meteo</b> (CC BY 4.0), данные о воздухе — модель CAMS (Copernicus).</p>'+
  '<p class="small">Данные о фильмах — <b>TMDB</b>. This product uses the TMDB API but is not endorsed or certified by TMDB.</p>'+
  '<p class="small">Рейтинги IMDb, Rotten Tomatoes и Metacritic — через <b>OMDb API</b>; рейтинг Кинопоиска — через <b>poiskkino.dev</b>.</p></div>'}

/* ---------- резервная копия ---------- */
function viewBackup(){
  var h=back('Резервная копия')+'<div class="card"><p class="small" style="margin-top:0">Все данные «Идеала» хранятся только на '+(isIOS()?'этом телефоне':'этом устройстве')+'. Сохраняйте копию время от времени — в «Файлы» или в Telegram «Избранное».</p>'+
    '<button class="btn block mt2" data-act="backupSave">'+ic('download')+'Сохранить копию</button>'+
    '<button class="btn ghost block mt" data-act="backupLoad">'+ic('upload')+'Восстановить из копии</button><input type="file" id="bkfile" accept=".json,application/json" hidden></div>';
  return h;
}
I.backupData=function(){var o={};TABS.forEach(function(m){if(I.data[m.id]!=null)o[m.id]=I.data[m.id]});return{app:'ideal',v:1,exported:new Date().toISOString(),data:o}};
A.backupSave=function(){
  var b=I.backupData(),name='ideal-'+today()+'.json',blob=new Blob([JSON.stringify(b)],{type:'application/json'});
  var done=function(){I.data.meta=I.data.meta||{};I.data.meta.lastBackup=today();I.save('meta');I.render()};
  var file=null;try{file=new File([blob],name,{type:'application/json'})}catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&isIOS()){navigator.share({files:[file],title:name}).then(done,function(){})}
  else{var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},1000);done()}
  return 'none';
};
A.backupLoad=function(){var f=document.getElementById('bkfile');f.value='';f.onchange=function(){var file=f.files[0];if(!file)return;
  file.text().then(function(t){var b=JSON.parse(t);if(!b||b.app!=='ideal'||!b.data)throw new Error('Это не копия «Идеала»');
    if(!confirm('Заменить текущие данные данными из копии от '+String(b.exported||'').slice(0,10)+'?'))return;
    for(var k in b.data){if(I.mods[k]){I.data[k]=I.mods[k].fix?I.mods[k].fix(b.data[k]):b.data[k];I.save(k,true)}}
    toast('Данные восстановлены');I.render()}).catch(function(e){alert('Не удалось восстановить: '+e.message)})};f.click();return 'none'};

/* ---------- обновление: version.json не кэшируется ---------- */
I.vcmp=function(a,b){a=String(a).split('.');b=String(b).split('.');for(var i=0;i<Math.max(a.length,b.length);i++){var x=+(a[i]||0),y=+(b[i]||0);if(x!==y)return x-y}return 0};
var updT=0;
function checkUpdate(){if(Date.now()-updT<60e3)return;updT=Date.now();
  fetch('version.json?'+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(v){
    var was=!!I.upd;I.upd=v&&I.vcmp(v.version,APP_VERSION)>0?v:null;if(was!==!!I.upd)I.render()}).catch(function(){})}
A.update=function(){
  var go=function(){caches&&caches.keys?caches.keys().then(function(k){return Promise.all(k.filter(function(n){return n.indexOf('ideal-v')===0}).map(function(n){return caches.delete(n)}))}).then(function(){location.reload()}):location.reload()};
  if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration)navigator.serviceWorker.getRegistration().then(function(r){if(r)return r.update()}).then(go,go);else go();
  return 'none';
};

/* ---------- запуск ---------- */
I.start=function(){
  app=document.getElementById('app');ov=document.getElementById('ov');tipEl=document.getElementById('tip');toastEl=document.getElementById('toast');
  document.addEventListener('click',function(e){tip(e);handle(e)});
  document.addEventListener('input',onInput);document.addEventListener('change',onChange);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&UI.ov){I.close();return}if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.enter){e.preventDefault();var f=A[e.target.dataset.enter];if(f){var r=f(e.target.value,e.target);if(r==='ov')I.renderOv(false);else if(r!=='none')I.render()}}});
  document.addEventListener('gesturestart',function(e){e.preventDefault()});
  if(window.matchMedia&&matchMedia('(hover:hover)').matches)document.addEventListener('mouseover',function(e){if(e.target.closest('[data-tip]'))tip(e)});
  window.addEventListener('pagehide',I.flush);
  document.addEventListener('visibilitychange',function(){if(document.hidden){I.flush();I.hiddenAt=Date.now()}else{checkUpdate();for(var k in I.mods)if(I.mods[k].onShow)I.mods[k].onShow()}});
  idbOpen().then(function(d){db=d;
    var keys=['meta'].concat(TABS.map(function(m){return m.id}));
    return Promise.all(keys.map(function(k){return I.load(k)})).then(function(vals){
      keys.forEach(function(k,i){var m=I.mods[k];I.data[k]=m&&m.fix?m.fix(vals[i]):(vals[i]||{})});
    });
  }).then(function(){
    var h=location.hash.slice(1);if(I.mods[h]&&I.mods[h].tab)UI.tab=h;
    if(!I.mods[UI.tab]||!I.mods[UI.tab].tab)UI.tab=TABS.slice().sort(function(a,b){return a.order-b.order})[0].id;
    I.loaded=true;I.render();
    for(var k in I.mods)if(I.mods[k].init)I.mods[k].init();
    checkUpdate();setInterval(checkUpdate,120e3);
  });
  if('serviceWorker' in navigator&&location.hostname!=='localhost'||'serviceWorker' in navigator&&/[?&]sw=1/.test(location.search))navigator.serviceWorker.register('sw.js').catch(function(){});
};
return I;
})();
