/* Идеал · «Сегодня»: что надеть, воздух, прогноз на 7 дней, утренние уведомления */
(function(I){
'use strict';
var W=WEAR,A=I.A,UI=I.UI,ic=I.ic,esc=I.esc;
var TASH={id:'tash',name:'Ташкент',lat:41.2995,lon:69.2401,admin:'Узбекистан'};
var M=null,MS={},loading=false,err=null,lastTry=0;
UI.tday=null;

function T(){return I.data.today}
function fix(d){d=d||{};if(!d.cities||!d.cities.length)d.cities=[TASH];if(!d.city||!d.cities.some(function(c){return c.id===d.city}))d.city=d.cities[0].id;
  d.s=d.s||{};d.fb=d.fb||{};d.push=d.push||{};if(!d.push.time)d.push.time='07:10';
  ['rain','cold','air'].forEach(function(k){if(d.push[k]==null)d.push[k]=true});return d}
function city(){var t=T();return t.cities.filter(function(c){return c.id===t.city})[0]||t.cities[0]}
function cfg(){return W.cfg(T().s)}
function nowCity(){return W.nowIn(M&&M.tz)}

/* ---------- загрузка прогноза ---------- */
function load(force){
  var c=city();if(loading)return;
  if(!force&&M&&M.cid===c.id&&Date.now()-M.at<30*60e3)return;
  if(!force&&Date.now()-lastTry<20e3&&M&&M.cid===c.id)return;
  loading=true;lastTry=Date.now();if(force)I.render();
  Promise.all([fetch(W.fcUrl(c)).then(function(r){if(!r.ok)throw new Error('Погода: ошибка '+r.status);return r.json()}),
    fetch(W.aqUrl(c)).then(function(r){return r.ok?r.json():null}).catch(function(){return null})])
  .then(function(x){var raw={fc:x[0],aq:x[1],at:Date.now()};I.cachePut('wx:'+c.id,raw);setModel(c,raw);err=null})
  .catch(function(e){err=navigator.onLine===false?'Нет интернета — показан последний прогноз':e.message||'Не удалось загрузить прогноз'})
  .then(function(){loading=false;if(UI.tab==='today'||UI.sv)I.render()});
}
function setModel(c,raw){M=W.parse(raw.fc,raw.aq,raw.at);M.cid=c.id;MS[c.id]=M}
function init(){var c=city();I.cacheGet('wx:'+c.id).then(function(raw){if(raw&&raw.fc&&!M){setModel(c,raw);I.render()}load()});setInterval(function(){if(!document.hidden)load()},10*60e3)}

/* ---------- рендер ---------- */
function tempS(x){return x==null?'—':W.fmtT(x)}
function hm(t){return t?t.slice(11,16):'—'}
function wearGrid(a,big){
  return '<div class="wear">'+W.ORDER.filter(function(k){return k!=='mask'||a.air}).map(function(k){
    var it=a.items.filter(function(x){return x.k===k})[0]||{on:false};
    var icn={hat:'hat',jacket:'jacket',sport:'hoodie',tee:'shirt',boots:'boots',umbrella:'umbrella',mask:'mask'}[k];
    var name=W.ITEM[k];if(k==='jacket'&&it.on)name=it.note.indexOf('тёплая')===0?'Тёплая':'Лёгкая';
    var note=k==='jacket'&&it.on?(it.note.indexOf('днём')>0?'днём снять':'куртка'):it.note;
    return '<div class="wi '+k+(it.on?' on':'')+'"><span class="yn">'+(it.on?'ДА':'НЕТ')+'</span>'+ic(icn)+'<b>'+name+'</b><i>'+esc(it.on?note||'':'не нужно')+'</i></div>'}).join('')+'</div>';
}
function render(){
  var t=T(),c=city(),h='';
  if(!M||M.cid!==c.id){
    if(MS[c.id])M=MS[c.id];
    else return '<h1>Сегодня</h1><div class="sub">'+esc(c.name)+'</div><div class="card empty">'+ic(err?'triangle-alert':'cloud-sun')+'<div>'+(err?esc(err):'Загружаю прогноз…')+'</div>'+(err?'<button class="btn sm mt2" data-act="wxReload">Повторить</button>':'')+'</div>';
  }
  var s=cfg(),now=nowCity(),td=now.slice(0,10),main=W.mainDay(M,s,now);
  var days=M.days.map(function(d){return d.d}).filter(function(d){return d>=td}).slice(0,7);
  var sel=UI.tday&&days.indexOf(UI.tday)>=0?UI.tday:main;
  var a=W.advise(M,sel,s,now);
  /* дни */
  h+='<div class="topbar"><h1>'+(sel===td?'Сегодня':sel===W.addD(td,1)?'Завтра':I.cap(I.WDL[I.wdi(sel)]))+'</h1>'+
    '<button class="icon solid" data-act="wxReload" aria-label="Обновить">'+ic(loading?'hourglass':'refresh-cw')+'</button></div>';
  h+='<div class="sub">'+I.dmy(sel)+(sel===main&&sel!==td?' · после '+s.to+':00 показываю завтра':'')+'</div>';
  h+='<div class="chips scroll daytabs">'+days.map(function(d){var lab=d===td?'Сегодня':d===W.addD(td,1)?'Завтра':I.WD[I.wdi(d)]+' '+(+d.slice(8));
    return '<button class="chip'+(d===sel?' on':'')+'" data-act="tday" data-a="'+d+'">'+lab+'</button>'}).join('')+'</div>';
  if(err)h+='<div class="warnbox" style="margin-bottom:12px">'+esc(err)+'</div>';
  if(!a)return h+'<div class="card empty">Нет данных на этот день</div>';
  /* герой: погода + что надеть */
  var day=a.day||{},isT=sel===td&&M.cur;
  h+='<div class="card hero"><button class="place" data-act="cityPick">'+ic('map-pin')+esc(c.name)+ic('chevron-down')+'</button>';
  h+='<div class="now">'+ic(W.codeIcon(isT?M.cur.code:day.code,isT?M.cur.day:1))+'<div><div class="temp num">'+(isT?tempS(M.cur.T):tempS(day.tmax))+'</div>'+
    '<div class="cond">'+(isT?W.codeName(M.cur.code)+' · ощущается '+tempS(M.cur.F):W.codeName(day.code)+' · ночью '+tempS(day.tmin))+'</div></div></div>';
  h+='<div class="small" style="margin-top:8px">С '+a.from+':00 до '+a.to+':00: '+tempS(a.tmin)+(a.tmin!==a.tmax?'…'+tempS(a.tmax):'')+', ощущается '+tempS(a.fmin-(a.off||0))+(a.fmin!==a.fmax?'…'+tempS(a.fmax-(a.off||0)):'')+
    (a.off?' <span data-tip="Поправка по вашим ответам «холодно / жарко»: советы считаются так, будто на улице на '+Math.abs(a.off)+'° '+(a.off<0?'холоднее':'теплее')+'.">· поправка '+(a.off>0?'+':'−')+Math.abs(a.off)+'°</span>':'')+'</div>';
  if(a.cmp!=null)h+='<div class="cmp '+(a.cmp<=-2?'cold':a.cmp>=2?'warm':'')+'">'+ic(a.cmp<=-2?'arrow-down':a.cmp>=2?'arrow-up':'check')+
    (Math.abs(a.cmp)<2?'Примерно как '+(sel===td?'вчера':'накануне'):(a.cmp<0?'Холоднее':'Теплее')+', чем '+(sel===td?'вчера':'накануне')+', на '+Math.abs(a.cmp)+'°')+'</div>';
  h+=wearGrid(a);
  if(a.warn.length)h+='<div class="warns">'+a.warn.filter(function(w){return w.k!=='air'}).map(function(w){return '<div class="wn">'+ic(w.icon)+'<span>'+esc(w.t)+'</span></div>'}).join('')+'</div>';
  if(a.rainSum>0&&!a.items.filter(function(x){return x.k==='umbrella'&&x.on}).length)h+='<p class="small">Возможны небольшие осадки ('+a.rainSum.toString().replace('.',',')+' мм) — зонт по желанию.</p>';
  h+='</div>';
  /* воздух */
  h+=airCard(a,sel,td);
  /* части дня */
  if(a.parts.length)h+='<div class="card"><div class="label" style="margin-bottom:10px">По времени дня</div><div class="parts">'+a.parts.map(function(p){
    return '<div class="part"><span>'+p.name+'</span>'+ic(W.codeIcon(p.code,p.day))+'<b class="num">'+tempS(p.T)+'</b><i>'+(p.pp>=30&&p.pr>0?ic('umbrella','')+'':'')+(p.pp>=30&&p.pr>0?p.pp+'%':'ощущ. '+tempS(p.F))+'</i></div>'}).join('')+'</div>'+
    partsNote(a)+'</div>';
  /* по часам */
  h+=hoursCard(sel,now);
  /* 7 дней */
  h+='<div class="card"><div class="label" style="margin-bottom:4px">Прогноз на неделю</div><div class="days">'+days.map(function(d){
    var x=M.days.filter(function(y){return y.d===d})[0],ad=W.advise(M,d,s,now);if(!x||!ad)return '';
    var on=ad.items.filter(function(it){return it.on&&it.k!=='mask'});
    var aq=ad.air?'<span class="aqdot aq-'+ad.air.lvl.k+'" data-tip="Воздух: '+ad.air.lvl.name.toLowerCase()+', AQI до '+ad.air.max+'"></span>':'';
    return '<button class="dayrow'+(d===sel?' sel':'')+'" data-act="tday" data-a="'+d+'"><span class="dn"><b>'+(d===td?'Сегодня':d===W.addD(td,1)?'Завтра':I.WD[I.wdi(d)])+'</b><span>'+(+d.slice(8))+' '+I.MONS[+d.slice(5,7)-1]+'</span></span>'+
      ic(W.codeIcon(x.code,1))+'<span class="mini">'+on.map(function(it){return ic({hat:'hat',jacket:'jacket',sport:'hoodie',tee:'shirt',boots:'boots',umbrella:'umbrella'}[it.k])}).join('')+(ad.items.some(function(it){return it.k==='mask'&&it.on})?ic('mask'):'')+aq+'</span>'+
      '<span class="tt num">'+tempS(x.tmax)+'<span>'+tempS(x.tmin)+'</span></span></button>'}).join('')+'</div>'+
    '<p class="small">Иконки — что надеть в этот день. Цветная точка — качество воздуха (прогноз на 4–5 дней).</p></div>';
  /* солнце */
  if(day.rise)h+='<div class="card"><div class="sunrow"><div>'+ic('sunrise')+'<b class="num">'+hm(day.rise)+'</b><span>Восход</span></div><div>'+ic('sunset')+'<b class="num">'+hm(day.set)+'</b><span>Закат</span></div><div>'+ic('clock')+'<b class="num">'+lightS(day.light)+'</b><span>Световой день'+lightDiff(sel)+'</span></div></div></div>';
  /* отзыв о дне */
  h+=fbCard(td,now);
  var age=Math.round((Date.now()-M.at)/60e3);
  h+='<p class="small" style="text-align:center">Прогноз Open-Meteo · обновлён '+(age<1?'только что':age<60?age+' мин назад':I.dmy(new Date(M.at).toISOString().slice(0,10))+' в '+new Date(M.at).toTimeString().slice(0,5))+'</p>';
  return h;
}
function lightS(sec){if(sec==null)return '—';var m=Math.round(sec/60);return Math.floor(m/60)+' ч '+m%60+' м'}
function lightDiff(d){var x=M.days.filter(function(y){return y.d===d})[0],p=M.days.filter(function(y){return y.d===W.addD(d,-1)})[0];if(!x||!p||x.light==null||p.light==null)return '';
  var df=Math.round((x.light-p.light)/60);return df?' ('+(df>0?'+':'−')+Math.abs(df)+' мин)':''}
function partsNote(a){var p=a.parts;if(p.length<2)return '';var lo=Math.min.apply(null,p.map(function(x){return x.F})),hi=Math.max.apply(null,p.map(function(x){return x.F}));
  var j=a.items.filter(function(x){return x.k==='jacket'&&x.on})[0];
  if(hi-lo>=8)return '<p class="small">Перепад за день '+(hi-lo)+'°'+(j?' — утром куртка, днём её можно снять.':'.')+'</p>';return ''}
function hoursCard(sel,now){
  var td=now.slice(0,10),H=M.hours.filter(function(x){return sel===td?x.t.slice(0,13)>=now.slice(0,13):x.t.slice(0,10)===sel&&+x.t.slice(11,13)>=6}).slice(0,sel===td?24:18);
  if(!H.length)return '';
  return '<div class="card"><div class="label" style="margin-bottom:8px">По часам</div><div class="hours">'+H.map(function(x,i){
    return '<div class="hcell'+(sel===td&&i===0?' now':'')+'">'+(sel===td&&i===0?'Сейчас':x.t.slice(11,13))+ic(W.codeIcon(x.code,x.day))+'<b class="num">'+tempS(x.T)+'</b><i>'+(x.pp>=20&&x.pr>0?x.pp+'%':'')+'</i></div>'}).join('')+'</div></div>';
}
function airCard(a,sel,td){
  if(!M.air)return '';
  if(!a.air)return '<div class="card"><div class="label">Качество воздуха</div><p class="small">Прогноз воздуха есть только на ближайшие 4–5 дней.</p></div>';
  var x=a.air,isT=sel===td&&x.cur!=null,v=isT?x.cur:x.max,lv=isT?x.curLvl:x.lvl;
  var h='<div class="card"><div class="aqhead"><div class="aqv aq-'+lv.k+'"><div>'+v+'<small>AQI</small></div></div><div style="flex:1;min-width:0">'+
    '<div class="label">Качество воздуха'+(isT?' сейчас':' (худшее за день)')+'</div><h3 style="margin-top:2px">'+lv.name+'</h3>'+
    '<div class="small" style="margin-top:3px">'+esc(lv.tip)+'</div></div></div>';
  var adv=[];
  if(isT&&x.max>x.cur+15)adv.push('Днём хуже — до AQI '+x.max+' ('+x.lvl.name.toLowerCase()+').');
  if(x.mask)adv.push('Наденьте маску FFP2/N95 — обычная медицинская от мелкой пыли почти не защищает.');
  if(x.best)adv.push('Лучшее время выйти на улицу — около '+W.hh(x.best.h)+' (AQI '+x.best.aqi+').');
  if(adv.length)h+='<ul class="notes">'+adv.map(function(t){return '<li>'+esc(t)+'</li>'}).join('')+'</ul>';
  /* столбики по часам */
  var AH=M.air.hours.filter(function(y){return y.t.slice(0,10)===sel&&y.aqi!=null});
  if(AH.length){var mx=Math.max(150,Math.max.apply(null,AH.map(function(y){return y.aqi})));
    h+='<div class="aqbar">'+AH.map(function(y){var l=W.aqiLevel(y.aqi);return '<i class="aq-'+l.k+'" style="height:'+Math.max(4,Math.round(y.aqi/mx*100))+'%" data-tip="'+y.t.slice(11,16)+' — AQI '+Math.round(y.aqi)+'"></i>'}).join('')+'</div><div class="aqlab"><span>0:00</span><span>6:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>'}
  h+='<p class="small">PM2.5 до '+(x.pm25!=null?x.pm25:'—')+' мкг/м³. Шкала US AQI: до 50 — хорошо, больше 100 — меньше гулять, больше 150 — маска. Данные — модель CAMS, не датчики на улице.</p></div>';
  return h;
}
function fbCard(td,now){
  var t=T(),v=t.fb[td],hour=+now.slice(11,13);
  if(v==null&&hour<16)return '';
  var b=function(val,lab,icn){return '<button class="'+(v===val?'on':'')+'" data-act="wxFb" data-a="'+val+'">'+ic(icn)+lab+'</button>'};
  return '<div class="card"><h3>Как было сегодня по одежде?</h3><p class="small">По ответам приложение подстраивает советы под вас. Сейчас поправка: '+(t.s.off?(t.s.off>0?'+':'−')+Math.abs(t.s.off)+'°':'нет')+'.</p>'+
    '<div class="fb">'+b(-1,'Холодно','snowflake')+b(0,'Нормально','smile')+b(1,'Жарко','flame')+'</div></div>';
}

/* ---------- действия ---------- */
A.tday=function(d){UI.tday=d};
A.wxReload=function(){load(true);return 'none'};
A.wxFb=function(v){var t=T(),td=nowCity().slice(0,10);v=+v;var old=t.fb[td];
  var off=+t.s.off||0;if(old!=null)off-=old;off+=v;off=Math.max(-5,Math.min(5,off));t.s.off=off;t.fb[td]=v;
  var keys=Object.keys(t.fb).sort();while(keys.length>60)delete t.fb[keys.shift()];
  I.save('today');pushSoon();I.toast(v===0?'Отлично, оставляю как есть':v<0?'Учту: буду советовать теплее':'Учту: буду советовать легче')};

/* ---------- город ---------- */
A.cityPick=function(){I.open({m:'today',k:'city'});return 'none'};
A.citySet=function(id){var t=T();t.city=id;I.save('today');M=MS[id]||null;UI.tday=null;I.close();
  var c=city();if(!M)I.cacheGet('wx:'+id).then(function(raw){if(raw&&raw.fc){setModel(c,raw);I.render()}load(true)});else load();pushSoon()};
A.cityDel=function(id){var t=T();if(t.cities.length<2)return 'none';t.cities=t.cities.filter(function(c){return c.id!==id});if(t.city===id)A.citySet(t.cities[0].id);I.save('today');return 'ov'};
var geoT=null;
A.citySearch=function(q){clearTimeout(geoT);q=(q||'').trim();if(q.length<2){UI.ov.res=null;return 'ov'}
  geoT=setTimeout(function(){fetch(W.geoUrl(q)).then(function(r){return r.json()}).then(function(j){if(!UI.ov)return;UI.ov.res=(j.results||[]).map(function(x){return{id:'g'+x.id,name:x.name,lat:+x.latitude.toFixed(4),lon:+x.longitude.toFixed(4),admin:[x.admin1,x.country].filter(Boolean).join(', ')}});I.renderOv(false);var inp=document.querySelector('[data-k=cityq]');if(inp){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length)}}).catch(function(){})},350);return 'none'};
A.cityAdd=function(i){var c=UI.ov.res[+i],t=T();if(!t.cities.some(function(x){return x.id===c.id}))t.cities.push(c);I.save('today');A.citySet(c.id)};
A.cityGeo=function(){if(!navigator.geolocation){I.toast('Геолокация недоступна');return 'none'}
  navigator.geolocation.getCurrentPosition(function(p){var t=T(),c={id:'here',name:'Моё место',lat:+p.coords.latitude.toFixed(3),lon:+p.coords.longitude.toFixed(3),admin:'по геолокации'};
    t.cities=t.cities.filter(function(x){return x.id!=='here'});t.cities.push(c);I.save('today');delete MS.here;A.citySet('here')},function(){I.toast('Не удалось определить место')},{timeout:15000,maximumAge:3600e3});return 'none'};
function citySheet(o){
  var t=T(),h='<div class="shead"><h2>Город</h2><button class="icon" data-act="ovClose">'+ic('x')+'</button></div>';
  h+=t.cities.map(function(c){return '<div class="row'+(c===t.cities[0]?' first':'')+'"><button class="navrow" style="border:0;padding:0" data-act="citySet" data-a="'+c.id+'"><span><b>'+esc(c.name)+(c.id===t.city?' ✓':'')+'</b><span class="small">'+esc(c.admin||'')+'</span></span></button>'+
    (t.cities.length>1?'<button class="icon" data-act="cityDel" data-a="'+c.id+'" aria-label="Удалить">'+ic('trash-2')+'</button>':'')+'</div>'}).join('');
  h+='<div class="field"><span class="label">Добавить город (для поездок)</span><input class="in" data-k="cityq" data-live="citySearch" placeholder="Например, Самарканд" value="'+esc(I.draft('cityq',''))+'" autocomplete="off"></div>';
  if(o.res)h+=o.res.length?o.res.map(function(c,i){return '<button class="navrow" data-act="cityAdd" data-a="'+i+'"><span><b>'+esc(c.name)+'</b><span class="small">'+esc(c.admin)+'</span></span>'+ic('plus')+'</button>'}).join(''):'<p class="small">Ничего не найдено</p>';
  h+='<button class="btn ghost block mt2" data-act="cityGeo">'+ic('locate-fixed')+'Моё местоположение</button>';
  return h;
}

/* ---------- настройки «Сегодня» ---------- */
function setRows(){var t=T(),s=cfg(),p=t.push;
  return [I.navRow('Что надеть',esc(city().name)+' · на улице с '+s.from+' до '+s.to+(s.off?' · поправка '+(s.off>0?'+':'−')+Math.abs(s.off)+'°':''),'setView','today:main'),
    I.navRow('Уведомления',p.on?'Каждый день в '+p.time:'Выключены','setView','today:push')]}
function setView(k){if(k==='push')return viewPush();
  var t=T(),s=cfg(),th=s.th;
  var num=function(k2,v){return '<input class="in sm" inputmode="numeric" data-chg="thSet" data-a="'+k2+'" value="'+v+'">'};
  var h=I.back('Что надеть');
  h+='<div class="card"><div class="row first"><span>Город</span><button class="chip" data-act="cityPick">'+ic('map-pin')+esc(city().name)+'</button></div>'+
    '<div class="row"><span>На улице<br><small>советы считаются по этим часам</small></span><span class="rng">с '+'<input class="in sm" inputmode="numeric" data-chg="hrSet" data-a="from" value="'+s.from+'"> до <input class="in sm" inputmode="numeric" data-chg="hrSet" data-a="to" value="'+s.to+'"></span></div>'+
    '<div class="row"><span>Поправка по ответам<br><small>«холодно / жарко» каждый вечер</small></span><span>'+(s.off?(s.off>0?'+':'−')+Math.abs(s.off)+'° ':'нет ')+(s.off?'<button class="chip" data-act="offReset">Сбросить</button>':'')+'</span></div></div>';
  h+='<div class="card"><h3>Когда что надевать</h3><p class="small">По температуре «ощущается как» в ваши часы на улице (самое холодное время дня).</p><div class="thgrid">'+
    '<label>Шапка — при ≤</label><span class="rng">'+num('hat',th.hat)+'°</span>'+
    '<label>Тёплая куртка — при ≤</label><span class="rng">'+num('warm',th.warm)+'°</span>'+
    '<label>Лёгкая куртка — при ≤</label><span class="rng">'+num('light',th.light)+'°</span>'+
    '<label>Спортивка — от</label><span class="rng">'+num('sportLo',th.sportLo)+'° до '+num('sportHi',th.sportHi)+'°</span>'+
    '<label>Футболка — днём от</label><span class="rng">'+num('tee',th.tee)+'°</span>'+
    '<label>Зонт — вероятность дождя от</label><span class="rng">'+num('umbrella',th.umbrella)+'%</span>'+
    '<label>Маска — AQI от</label><span class="rng">'+num('mask',th.mask)+'</span>'+
    '</div><p class="small">Сапоги — снег, гололёд, мороз от −5° или дождь при +5° и ниже. Шапка — ещё и при сильном ветре до +10°.</p>'+
    '<button class="btn ghost block mt2" data-act="thReset">Вернуть как было</button></div>';
  return h;
}
A.thSet=function(v,el){var t=T(),k=el.dataset.a;v=String(v).replace(',','.').replace('−','-').trim();t.s.th=t.s.th||{};if(v===''||isNaN(+v))delete t.s.th[k];else t.s.th[k]=+v;I.save('today');pushSoon()};
A.hrSet=function(v,el){var t=T(),n=Math.round(+v);if(isNaN(n)||n<0||n>23)return;t.s[el.dataset.a]=n;if((t.s.from||8)>(t.s.to||20)){var x=t.s.from;t.s.from=t.s.to;t.s.to=x}I.save('today');pushSoon()};
A.offReset=function(){T().s.off=0;I.save('today');pushSoon()};
A.thReset=function(){T().s.th={};I.save('today');pushSoon()};

/* ---------- уведомления: Web Push через свой Cloudflare Worker ---------- */
function P(){return T().push}
function b64u(buf){var s='';new Uint8Array(buf).forEach(function(b){s+=String.fromCharCode(b)});return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function unb64u(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function srv(path,body){var p=P();return fetch(p.url.replace(/\/+$/,'')+path,{method:body?'POST':'GET',headers:Object.assign({'X-Key':p.key},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined})
  .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw new Error(j.error||('Сервер: ошибка '+r.status));return j})})}
function pushCfg(){var p=P(),c=city();return{app:location.origin+location.pathname,name:c.name,lat:c.lat,lon:c.lon,tz:M&&M.tz||'Asia/Tashkent',time:p.time,rain:!!p.rain,cold:!!p.cold,air:!!p.air,s:T().s}}
var pushT=null;
function pushSoon(){var p=P();if(!p.on||!p.url)return;clearTimeout(pushT);pushT=setTimeout(function(){
  navigator.serviceWorker.ready.then(function(r){return r.pushManager.getSubscription()}).then(function(sub){if(!sub)return;return srv('/sub',{sub:sub.toJSON(),cfg:pushCfg()})}).then(function(){P().err=null;I.save('today')},function(e){P().err=e.message;I.save('today')})},1500)}
I.pushSoon=pushSoon;
function genKey(){var a=new Uint8Array(18);crypto.getRandomValues(a);return b64u(a)}
function viewPush(){
  var p=P(),h=I.back('Уведомления');
  if(!p.key){p.key=genKey();I.save('today')}
  var can='PushManager' in window&&'serviceWorker' in navigator&&'Notification' in window;
  h+='<div class="card"><p class="small" style="margin-top:0">Каждое утро в выбранное время — что надеть и какой воздух. Днём — только если важно: дождь через полчаса, резкое похолодание, воздух стал вредным.</p>';
  if(I.isIOS()&&!I.standalone())h+='<div class="warnbox mt">На iPhone уведомления работают, только если «Идеал» добавлен на экран «Домой» (Safari → «Поделиться» → «На экран «Домой»») и открыт оттуда.</div>';
  else if(!can)h+='<div class="warnbox mt">Этот браузер не поддерживает уведомления.</div>';
  h+='<div class="row mt"><span>Утром в</span><input class="in sm" type="time" data-chg="pushTime" value="'+esc(p.time)+'" style="width:130px"></div>'+
    '<div class="row"><span>Дождь через 30 минут</span>'+I.sw(p.rain,'pushTg',' data-a="rain"')+'</div>'+
    '<div class="row"><span>Резкое похолодание</span>'+I.sw(p.cold,'pushTg',' data-a="cold"')+'</div>'+
    '<div class="row"><span>Воздух стал вредным</span>'+I.sw(p.air,'pushTg',' data-a="air"')+'</div>';
  if(p.on)h+='<div class="btns mt2"><button class="btn ghost" data-act="pushTest">'+ic('bell-ring')+'Проверить</button><button class="btn ghost danger" data-act="pushOff">Выключить</button></div>'+(p.err?'<p class="small neg">'+esc(p.err)+'</p>':'<p class="small pos">Включены · '+esc(city().name)+'</p>');
  else h+='<button class="btn block mt2" data-act="pushOn"'+(!p.url||!can?' disabled':'')+'>'+ic('bell')+'Включить уведомления</button>'+(!p.url?'<p class="small">Сначала подключите сервер — ниже.</p>':'')+(p.err?'<p class="small neg">'+esc(p.err)+'</p>':'');
  h+='</div>';
  h+='<div class="card"><h3>Сервер</h3><p class="small">Уведомления присылает ваш собственный сервер Cloudflare (бесплатно). Он знает только координаты города и ваши настройки одежды.</p>'+
    '<div class="field"><span class="label">Адрес сервера</span><input class="in" data-chg="pushUrl" placeholder="https://ideal.….workers.dev" value="'+esc(p.url||'')+'" autocomplete="off" autocapitalize="off"></div>'+
    '<div class="field"><span class="label">Ключ — сервер запомнит его при первом подключении. На втором устройстве вставьте ключ с первого.</span><div class="between"><input class="in" data-chg="pushKey" value="'+esc(p.key)+'" autocomplete="off" autocapitalize="off" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:14px"><button class="icon" data-act="copy" data-a="'+esc(p.key)+'">'+ic('copy')+'</button></div></div>'+
    (p.url?'<button class="btn ghost block mt2" data-act="pushCheck">Проверить соединение</button>':'')+'</div>';
  h+=guide(!p.url);
  return h;
}
function guide(open){
  return '<details class="card"'+(open?' open':'')+'><summary><b>Как подключить сервер</b> <span class="small">· 10 минут, один раз</span></summary>'+
    '<ol class="notes"><li>Зайдите на <b>dash.cloudflare.com</b> (тот же аккаунт, что для «Бюджета», или новый — бесплатно).</li>'+
    '<li><b>Storage &amp; Databases → Workers KV → Create</b>: имя <code>ideal-kv</code>.</li>'+
    '<li><b>Workers &amp; Pages → Create → Start with Hello World</b>, имя <code>ideal</code> → <b>Deploy</b>.</li>'+
    '<li><b>Edit code</b>: удалите всё и вставьте код сервера (кнопка ниже) → <b>Deploy</b>.</li>'+
    '<li><b>Settings → Bindings → Add → KV namespace</b>: имя переменной <code>KV</code>, пространство <code>ideal-kv</code>.</li>'+
    '<li><b>Settings → Trigger Events → Add → Cron Triggers</b>: <code>*/5 * * * *</code> (каждые 5 минут).</li>'+
    '<li>Скопируйте адрес вида <code>https://ideal.имя.workers.dev</code> и вставьте выше.</li>'+
    '<li>Нажмите «Включить уведомления» и разрешите их.</li></ol>'+
    '<button class="btn ghost block mt2" data-act="copyServer">'+ic('copy')+'Скопировать код сервера</button></details>';
}
A.copy=function(v){copyText(v);return 'none'};
function copyText(v){(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(function(){I.toast('Скопировано')},function(){prompt('Скопируйте:',v)})}
I.copyText=copyText;
A.copyServer=function(){Promise.all(['wear.js','worker/worker.js'].map(function(f){return fetch(f,{cache:'no-cache'}).then(function(r){return r.text()})})).then(function(x){copyText(x[0]+'\n'+x[1])},function(){I.toast('Не удалось загрузить код')});return 'none'};
A.pushUrl=function(v){v=String(v).trim().replace(/\/+$/,'');if(v&&!/^https:\/\//.test(v))v='https://'+v;P().url=v;P().err=null;I.save('today')};
A.pushKey=function(v){v=String(v).trim();if(v.length<16){I.toast('Ключ — не короче 16 символов');return}P().key=v;P().err=null;I.save('today')};
A.pushTime=function(v){if(/^\d\d:\d\d$/.test(v)){P().time=v;I.save('today');pushSoon()}};
A.pushTg=function(k){P()[k]=!P()[k];I.save('today');pushSoon()};
A.pushCheck=function(){srv('/ping').then(function(j){I.toast(j.ok?'Сервер на связи':'Сервер ответил странно')},function(e){I.toast(e.message)});return 'none'};
A.pushOn=function(){var p=P();
  Notification.requestPermission().then(function(st){if(st!=='granted')throw new Error('Уведомления запрещены. Разрешите их в настройках '+(I.isIOS()?'iPhone → Уведомления → Идеал':'браузера')+'.');
    return srv('/vapid')}).then(function(j){if(!j.key)throw new Error('Сервер не дал ключ. Обновите код сервера.');
    return navigator.serviceWorker.ready.then(function(r){return r.pushManager.getSubscription().then(function(old){
      if(old&&old.options&&old.options.applicationServerKey&&b64u(old.options.applicationServerKey)!==j.key)return old.unsubscribe().then(function(){return null});return old})
      .then(function(old){return old||r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:unb64u(j.key)})})})})
  .then(function(sub){return srv('/sub',{sub:sub.toJSON(),cfg:pushCfg()})})
  .then(function(){p.on=true;p.err=null;I.save('today');I.toast('Уведомления включены');I.render()})
  .catch(function(e){p.err=e.message;I.save('today');I.render()});
  return 'none'};
A.pushOff=function(){var p=P();navigator.serviceWorker.ready.then(function(r){return r.pushManager.getSubscription()}).then(function(sub){if(!sub)return;var ep=sub.endpoint;return sub.unsubscribe().then(function(){return srv('/unsub',{endpoint:ep}).catch(function(){})})})
  .then(function(){p.on=false;p.err=null;I.save('today');I.render()},function(){p.on=false;I.save('today');I.render()});return 'none'};
A.pushTest=function(){navigator.serviceWorker.ready.then(function(r){return r.pushManager.getSubscription()}).then(function(sub){if(!sub)throw new Error('Подписки нет — выключите и включите уведомления');return srv('/test',{endpoint:sub.endpoint})})
  .then(function(){I.toast('Отправил — уведомление придёт через пару секунд')},function(e){I.toast(e.message)});return 'none'};

I.register({id:'today',tab:true,order:1,title:'Сегодня',icon:'cloud-sun',fix:fix,init:init,render:render,
  onShow:function(){load()},onTab:function(){load()},setRows:setRows,setView:setView,
  sheet:function(o){return o.k==='city'?citySheet(o):''},key:function(){return UI.tday||''}});
})(IDEAL);
