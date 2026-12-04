/* Идеал · «Что надеть»: погода и воздух → советы. Чистая логика без DOM.
   Работает в приложении (window), в service worker и в Cloudflare Worker (код сервера склеивается с этим файлом). */
(function(G){
'use strict';
var W={};

/* ---------- источники: Open-Meteo, бесплатно, без ключа ---------- */
var HOURLY='temperature_2m,apparent_temperature,precipitation_probability,precipitation,rain,showers,snowfall,snow_depth,weather_code,wind_speed_10m,wind_gusts_10m,uv_index,is_day';
var DAILY='weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,daylight_duration,uv_index_max,precipitation_sum,precipitation_probability_max,wind_gusts_10m_max';
W.fcUrl=function(c){return 'https://api.open-meteo.com/v1/forecast?latitude='+c.lat+'&longitude='+c.lon+'&hourly='+HOURLY+'&daily='+DAILY+
  '&minutely_15=precipitation&current=temperature_2m,apparent_temperature,weather_code,is_day&timezone=auto&past_days=1&forecast_days=8&wind_speed_unit=ms'};
W.aqUrl=function(c){return 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude='+c.lat+'&longitude='+c.lon+'&hourly=us_aqi,pm2_5,pm10&current=us_aqi,pm2_5&timezone=auto&past_days=1&forecast_days=5'};
W.geoUrl=function(q){return 'https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=8&language=ru&format=json'};

/* ответы API → модель {hours, days, m15, cur, air, tz, at} */
W.parse=function(fc,aq,at){
  var h=fc.hourly||{},d=fc.daily||{},m={tz:fc.timezone||'',at:at||Date.now(),hours:[],days:[],m15:[],cur:null,air:null};
  for(var i=0;i<(h.time||[]).length;i++)m.hours.push({t:h.time[i],T:h.temperature_2m[i],F:h.apparent_temperature[i],pp:h.precipitation_probability[i],
    pr:h.precipitation[i],rain:(h.rain[i]||0)+(h.showers[i]||0),snow:h.snowfall[i],sd:h.snow_depth?h.snow_depth[i]:0,code:h.weather_code[i],
    wind:h.wind_speed_10m[i],gust:h.wind_gusts_10m[i],uv:h.uv_index[i],day:h.is_day[i]});
  for(i=0;i<(d.time||[]).length;i++)m.days.push({d:d.time[i],code:d.weather_code[i],tmax:d.temperature_2m_max[i],tmin:d.temperature_2m_min[i],
    fmax:d.apparent_temperature_max[i],fmin:d.apparent_temperature_min[i],rise:d.sunrise[i],set:d.sunset[i],light:d.daylight_duration[i],
    uv:d.uv_index_max[i],pr:d.precipitation_sum[i],pp:d.precipitation_probability_max[i],gust:d.wind_gusts_10m_max[i]});
  var q=fc.minutely_15;if(q&&q.time)for(i=0;i<q.time.length;i++)m.m15.push({t:q.time[i],pr:q.precipitation[i]});
  if(fc.current)m.cur={t:fc.current.time,T:fc.current.temperature_2m,F:fc.current.apparent_temperature,code:fc.current.weather_code,day:fc.current.is_day};
  if(aq&&aq.hourly){var a=aq.hourly,ah=[];for(i=0;i<a.time.length;i++)ah.push({t:a.time[i],aqi:a.us_aqi[i],pm25:a.pm2_5[i],pm10:a.pm10[i]});
    m.air={hours:ah,cur:aq.current?{t:aq.current.time,aqi:aq.current.us_aqi,pm25:aq.current.pm2_5}:null}}
  return m;
};

/* ---------- настройки по умолчанию ---------- */
W.DEF={from:8,to:20,off:0,
  th:{hat:5,warm:0,light:15,sportLo:10,sportHi:20,tee:20,umbrella:40,mask:151}};
W.cfg=function(s){s=s||{};var o={from:s.from!=null?s.from:8,to:s.to!=null?s.to:20,off:+s.off||0,th:{}};
  for(var k in W.DEF.th)o.th[k]=s.th&&s.th[k]!=null&&s.th[k]!==''?+s.th[k]:W.DEF.th[k];return o};

/* ---------- погодные коды WMO ---------- */
var CODES={0:['Ясно','sun'],1:['Почти ясно','sun'],2:['Переменная облачность','cloud-sun'],3:['Пасмурно','cloud'],45:['Туман','cloud-fog'],48:['Туман, иней','cloud-fog'],
  51:['Слабая морось','cloud-drizzle'],53:['Морось','cloud-drizzle'],55:['Сильная морось','cloud-drizzle'],56:['Ледяная морось','cloud-hail'],57:['Ледяная морось','cloud-hail'],
  61:['Небольшой дождь','cloud-rain'],63:['Дождь','cloud-rain'],65:['Сильный дождь','cloud-rain'],66:['Ледяной дождь','cloud-hail'],67:['Ледяной дождь','cloud-hail'],
  71:['Небольшой снег','cloud-snow'],73:['Снег','cloud-snow'],75:['Сильный снег','cloud-snow'],77:['Снежная крупа','cloud-snow'],
  80:['Ливень','cloud-rain'],81:['Ливень','cloud-rain'],82:['Сильный ливень','cloud-rain'],85:['Снегопад','cloud-snow'],86:['Сильный снегопад','cloud-snow'],
  95:['Гроза','cloud-lightning'],96:['Гроза с градом','cloud-lightning'],99:['Гроза с градом','cloud-lightning']};
W.codeName=function(c){return (CODES[c]||['—'])[0]};
W.codeIcon=function(c,day){var i=(CODES[c]||[0,'cloud'])[1];if(day===0){if(i==='sun')return 'moon';if(i==='cloud-sun')return 'cloud-moon'}return i};
var FREEZE={56:1,57:1,66:1,67:1};
/* «тяжесть» кода — чтобы выбрать главный за отрезок дня */
function sev(c){if(c>=95)return 9;if(FREEZE[c])return 8;if(c>=71&&c<=77||c===85||c===86)return 7;if(c>=61&&c<=67||c>=80&&c<=82)return 6;if(c>=51)return 5;if(c===45||c===48)return 4;return c}

/* ---------- воздух (US AQI, по мелкой пыли PM2.5) ---------- */
var AQL=[[50,'Хороший','good','Воздух чистый — гуляйте спокойно'],
  [100,'Умеренный','mod','Чувствительным людям лучше меньше гулять'],
  [150,'Вредный для чувствительных','bad1','Меньше гулять, не бегать на улице'],
  [200,'Вредный','bad2','Маска FFP2/N95, меньше гулять, закрыть окна'],
  [300,'Очень вредный','bad3','Маска, не гулять, закрыть окна, включить очиститель'],
  [1e9,'Опасный','bad4','Не выходить без необходимости, маска, окна закрыты']];
W.aqiLevel=function(a){if(a==null)return null;for(var i=0;i<AQL.length;i++)if(a<=AQL[i][0])return{i:i,name:AQL[i][1],k:AQL[i][2],tip:AQL[i][3]};return null};

/* ---------- утилиты ---------- */
function hr(t){return +t.slice(11,13)}
function dOf(t){return t.slice(0,10)}
function addD(s,n){var a=s.split('-');var x=new Date(Date.UTC(+a[0],a[1]-1,+a[2])+n*864e5);return x.toISOString().slice(0,10)}
W.addD=addD;
function mx(a,f){var r=null;for(var i=0;i<a.length;i++){var v=f(a[i]);if(v!=null&&(r===null||v>r))r=v}return r}
function mn(a,f){var r=null;for(var i=0;i<a.length;i++){var v=f(a[i]);if(v!=null&&(r===null||v<r))r=v}return r}
function sum(a,f){var r=0;for(var i=0;i<a.length;i++)r+=+f(a[i])||0;return r}
function avg(a,f){return a.length?sum(a,f)/a.length:null}
function r0(x){return x==null?null:Math.round(x)}
W.hh=function(h){return (h<10?'0':'')+h+':00'};
/* текущее время в часовом поясе прогноза: 'YYYY-MM-DDTHH:MM' */
W.nowIn=function(tz,t){t=t||Date.now();try{var p=new Intl.DateTimeFormat('en-CA',{timeZone:tz||undefined,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t)),o={};
  p.forEach(function(x){o[x.type]=x.value});return o.year+'-'+o.month+'-'+o.day+'T'+o.hour+':'+o.minute}catch(e){var D=new Date(t);return D.toISOString().slice(0,16)}};

function hoursOf(m,date,from,to){return m.hours.filter(function(x){return dOf(x.t)===date&&hr(x.t)>=from&&hr(x.t)<=to})}
function airOf(m,date,from,to){return m.air?m.air.hours.filter(function(x){return dOf(x.t)===date&&hr(x.t)>=from&&hr(x.t)<=to&&x.aqi!=null}):[]}
W.hoursOf=hoursOf;

/* какой день показывать главным: вечером (после «до») — завтра */
W.mainDay=function(m,s,now){s=W.cfg(s);now=now||W.nowIn(m.tz);var d=dOf(now);return hr(now)>s.to?addD(d,1):d};

/* ---------- главный расчёт: совет на день ---------- */
/* now — 'YYYY-MM-DDTHH:MM' в поясе города; для сегодняшнего дня берутся оставшиеся часы */
W.advise=function(m,date,s,now){
  s=W.cfg(s);var th=s.th,off=s.off;now=now||W.nowIn(m.tz);
  var isToday=dOf(now)===date,from=s.from,to=s.to;
  if(isToday&&hr(now)>from&&hr(now)<=to)from=hr(now);
  var H=hoursOf(m,date,from,to);
  if(!H.length)H=hoursOf(m,date,0,23);
  if(!H.length)return null;
  var F=function(x){return x.F==null?null:x.F+off};
  var fmin=mn(H,F),fmax=mx(H,F),tmin=mn(H,function(x){return x.T}),tmax=mx(H,function(x){return x.T});
  var gust=mx(H,function(x){return x.gust}),uv=mx(H,function(x){return x.uv});
  var rainH=H.filter(function(x){return (x.pp||0)>=th.umbrella&&(x.rain>0||x.pr>0&&x.T>1)});
  var rainSum=sum(H,function(x){return x.rain});
  var snowSum=sum(H,function(x){return x.snow}),snowDepth=mx(H,function(x){return x.sd})||0;
  /* гололёд: ледяные осадки, или было мокро и потом мороз */
  var ice=H.some(function(x){return FREEZE[x.code]});
  if(!ice){var start=date+'T'+W.hh(from).slice(0,2),before=m.hours.filter(function(x){return x.t<=H[H.length-1].t&&x.t>=prevT(start,12)});
    var wet=false;for(var i=0;i<before.length;i++){var x=before[i];if((x.pr||0)>0.1&&x.T>-1)wet=true;if(wet&&x.T<=0&&x.t>=start){ice=true;break}}}
  var items=[];
  function add(k,on,note){items.push({k:k,on:!!on,note:note||''})}
  var warm=fmin<=th.warm,light=!warm&&fmin<=th.light;
  add('hat',fmin<=th.hat||(gust>=10&&fmin<=10),fmin<=th.hat?'':(gust>=10&&fmin<=10?'ветер':''));
  add('jacket',warm||light,warm?'тёплая':light?'лёгкая'+(fmax>=th.light+3?', днём можно снять':''):'');
  add('sport',fmin>=th.sportLo&&fmin<=th.sportHi||(light&&fmin>=th.sportLo-2),'');
  add('tee',fmax>=th.tee,fmin<th.tee&&fmax>=th.tee?'днём':'');
  var boots=snowSum>0.2||snowDepth>0.01||ice||fmin<=-5||(rainSum>=2&&tmin<=5);
  add('boots',boots,snowSum>0.2||snowDepth>0.01?'снег':ice?'скользко':fmin<=-5?'мороз':boots?'мокро':'');
  var rf=rainH.length?hr(rainH[0].t):null;
  add('umbrella',rainH.length>0&&rainSum>=0.2,rf!=null&&rf>from?'с '+W.hh(rf):'');
  /* воздух */
  var AH=airOf(m,date,from,to),air=null;
  if(AH.length){var amax=mx(AH,function(x){return x.aqi}),aavg=avg(AH,function(x){return x.aqi});
    var acur=isToday&&m.air.cur&&m.air.cur.aqi!=null?m.air.cur.aqi:null;
    var best=null;AH.forEach(function(x){if(!best||x.aqi<best.aqi)best=x});
    var lv=W.aqiLevel(amax);
    air={max:r0(amax),avg:r0(aavg),cur:acur!=null?r0(acur):null,lvl:lv,curLvl:acur!=null?W.aqiLevel(acur):null,
      pm25:r0(mx(AH,function(x){return x.pm25})),best:best&&amax-best.aqi>=25?{h:hr(best.t),aqi:r0(best.aqi)}:null,
      lessWalk:amax>100,mask:amax>=th.mask};
    add('mask',air.mask,air.mask?'AQI '+air.max:'');
  }
  /* предупреждения */
  var warn=[];
  if(ice)warn.push({k:'ice',icon:'snowflake',t:'Гололёд — нескользкая обувь, осторожно на дороге'});
  if(gust>=12)warn.push({k:'wind',icon:'wind',t:'Сильный ветер, порывы до '+r0(gust)+' м/с'});
  if(uv>=6)warn.push({k:'uv',icon:'sun',t:'Сильное солнце (УФ '+r0(uv)+') — крем от загара и очки'});
  else if(uv>=3&&H.filter(function(x){return x.code<=2}).length>=H.length/2)warn.push({k:'glasses',icon:'glasses',t:'Солнечно (УФ '+r0(uv)+') — солнцезащитные очки'});
  if(air&&air.lessWalk)warn.push({k:'air',icon:'wind',t:air.lvl.tip});
  /* сравнение со вчера: средняя «ощущается» за те же часы */
  var yH=hoursOf(m,addD(date,-1),from,to),cmp=null;
  if(yH.length){var dd=avg(H,function(x){return x.F})-avg(yH,function(x){return x.F});cmp=Math.round(dd)}
  /* части дня */
  var parts=[['Утро',6,11],['День',12,17],['Вечер',18,22]].map(function(p){var ph=hoursOf(m,date,p[1],p[2]);if(!ph.length)return null;
    var c=ph.reduce(function(a,x){return sev(x.code)>sev(a.code)?x:a},ph[0]);
    return{name:p[0],from:p[1],to:p[2],T:r0(avg(ph,function(x){return x.T})),F:r0(avg(ph,function(x){return x.F})),code:c.code,day:p[1]<18?1:0,
      pp:mx(ph,function(x){return x.pp})||0,pr:Math.round(sum(ph,function(x){return x.pr})*10)/10}}).filter(Boolean);
  var day=m.days.filter(function(x){return x.d===date})[0]||null;
  return{date:date,from:from,to:to,today:isToday,fmin:r0(fmin),fmax:r0(fmax),tmin:r0(tmin),tmax:r0(tmax),gust:r0(gust),uv:r0(uv),
    rainFrom:rf,rainSum:Math.round(rainSum*10)/10,snow:Math.round(snowSum*10)/10,ice:ice,items:items,warn:warn,air:air,cmp:cmp,parts:parts,day:day,off:off};
};
function prevT(t,hrs){var d=t.slice(0,10),h=+t.slice(11,13)-hrs;while(h<0){h+=24;d=addD(d,-1)}return d+'T'+(h<10?'0':'')+h}

W.ITEM={hat:'Шапка',jacket:'Куртка',sport:'Спортивка',tee:'Футболка',boots:'Сапоги',umbrella:'Зонт',mask:'Маска'};
W.ORDER=['hat','jacket','sport','tee','boots','umbrella','mask'];

/* дождь скоро: по 15-минутным данным, для уведомления «дождь через 30 минут» */
W.rainSoon=function(m,now){now=now||W.nowIn(m.tz);var q=m.m15.filter(function(x){return x.t>=now.slice(0,16)}).slice(0,4);
  if(q.length<3)return null;if((q[0].pr||0)>0.05)return null;for(var i=1;i<q.length;i++)if((q[i].pr||0)>=0.1)return{min:i*15};return null};
/* резкое похолодание в ближайшие 4 часа (по «ощущается») */
W.coldSoon=function(m,now){now=now||W.nowIn(m.tz);var h=m.hours.filter(function(x){return x.t.slice(0,13)>=now.slice(0,13)}).slice(0,5);
  if(h.length<2)return null;var d=h[0].F-mn(h.slice(1),function(x){return x.F});return d>=6?{drop:Math.round(d)}:null};

/* ---------- текст утреннего уведомления ---------- */
W.notifText=function(a){
  if(!a)return{title:'Идеал',body:'Откройте приложение — прогноз на сегодня'};
  var on=a.items.filter(function(x){return x.on}).map(function(x){var n=W.ITEM[x.k];if(x.k==='jacket'&&x.note)n=x.note.split(',')[0]==='тёплая'?'Тёплая куртка':'Лёгкая куртка';
    if(x.k==='umbrella'&&x.note)n+=' ('+x.note+')';return n});
  var t=(a.tmin===a.tmax?fmtT(a.tmax):fmtT(a.tmin)+'…'+fmtT(a.tmax))+', '+(a.day?W.codeName(a.day.code).toLowerCase():'');
  var b=[];
  if(on.length)b.push(on.join(', ')+'.');
  if(a.cmp!=null&&Math.abs(a.cmp)>=3)b.push((a.cmp<0?'Холоднее':'Теплее')+', чем вчера, на '+Math.abs(a.cmp)+'°.');
  if(a.air&&a.air.lessWalk)b.push('Воздух: '+a.air.lvl.name.toLowerCase()+' (AQI '+a.air.max+') — '+a.air.lvl.tip.charAt(0).toLowerCase()+a.air.lvl.tip.slice(1)+'.');
  a.warn.forEach(function(w){if(w.k!=='air'&&w.k!=='glasses')b.push(w.t+'.')});
  return{title:t,body:b.join(' ')||'Можно одеваться как обычно.'};
};
function fmtT(x){x=Math.round(x);return (x>0?'+':x<0?'−':'')+Math.abs(x)+'°'}
W.fmtT=fmtT;

G.WEAR=W;
})(typeof self!=='undefined'?self:this);
