/* Идеал · «Фильмы»: просмотренное, «Хочу посмотреть», статистика.
   Данные о фильмах — TMDB (на русском), рейтинги — OMDb (IMDb, Rotten Tomatoes, Metacritic) и poiskkino.dev (бывший kinopoisk.dev). Ключи — в настройках. */
(function(I){
'use strict';
var A=I.A,UI=I.UI,ic=I.ic,esc=I.esc;
var IMG='https://image.tmdb.org/t/p/';
UI.mv='seen';UI.ms='my';UI.mf={};UI.mq='';UI.my='all';

function D(){return I.data.movies}
function fix(d){d=d||{};d.items=d.items||[];d.keys=d.keys||{};d.with=d.with||[];d.where=d.where||['Дома','Кинотеатр'];d.colls=d.colls||{};d.taste=d.taste||null;d.hide=d.hide||{};delete d.recs;d.news=d.news||null;d.chk=d.chk||{};d.del=d.del||{};d.kt=d.kt||0;d.kts=d.kts||{};Object.keys(d.keys).forEach(function(n){if(d.keys[n]&&!d.kts[n])d.kts[n]=d.kt||1});d.use=d.use||{};
  d.items.forEach(function(x){if(!x.u)x.u=x.added||1;x.views=x.views||[];x.sr=x.sr||{};x.r=x.r||{};x.genres=x.genres||[];x.cast=x.cast||[];x.dir=x.dir||[];x.countries=x.countries||[];x.lock=x.lock||{}});return d}
function save(){stamp();I.save('movies')}
/* время изменения u — для синхронизации: ставится при каждом сохранении, если запись поменялась */
var HS={};
function hsh(x){return JSON.stringify(x,function(k,v){return k==='u'||k==='err'?undefined:v})}
function hsBuild(){HS={};D().items.forEach(function(x){HS[x.id]=hsh(x)})}
function stamp(){var t=Date.now();D().items.forEach(function(x){var h=hsh(x);if(HS[x.id]!==h){if(HS[x.id]!==undefined||!x.u)x.u=t;HS[x.id]=h}})}
function byId(id){return D().items.filter(function(x){return x.id===id})[0]}
function byTmdb(kind,t){return D().items.filter(function(x){return x.tmdb===t&&x.kind===kind})[0]}
function hasKey(){return !!D().keys.tmdb}
function img(p,w){return p?IMG+(w||'w185')+p:''}
function posterH(x,cls){var u=img(x.poster,cls==='lg'?'w342':'w185');return u?'<img class="poster'+(cls?' '+cls:'')+'" src="'+u+'" loading="lazy" alt="">':'<span class="poster'+(cls?' '+cls:'')+'">'+ic(x.kind==='tv'?'tv':'film')+'</span>'}
function phH(p,cls){return p?'<img class="'+(cls||'ph')+'" src="'+IMG+'w185'+p+'" loading="lazy" alt="">':'<span class="'+(cls||'ph')+'">'+ic('user')+'</span>'}
function rc(r){return r==null?'none':'s'+r}
/* значки рейтингов */
var RT_F='<svg viewBox="0 0 16 16"><circle cx="8" cy="9.2" r="5.8" fill="#FA320A"/><path d="M4.6 3.6c1.3.1 2.3.7 3.4 1.8 1.1-1.1 2.1-1.7 3.4-1.8-.6 1.4-1.8 2.2-3.4 2.4-1.6-.2-2.8-1-3.4-2.4z" fill="#00912D"/></svg>';
/* логотип Кинопоиска — Simple Icons (CC0), цвет бренда #FF5500 */
var KP_L='<svg viewBox="0 0 24 24"><path fill="#FF5500" d="M12.049 0C5.45 0 .104 5.373.104 12S5.45 24 12.049 24c3.928 0 7.414-1.904 9.592-4.844l-9.803-5.174 6.256 6.418h-3.559l-4.373-6.086V20.4h-2.89V3.6h2.89v6.095L14.535 3.6h3.559l-6.422 6.627 9.98-5.368C19.476 1.911 15.984 0 12.05 0zm10.924 7.133-9.994 4.027 10.917-.713a11.963 11.963 0 0 0-.923-3.314zm-10.065 5.68 10.065 4.054c.458-1.036.774-2.149.923-3.314l-10.988-.74z"/></svg>';
var RT_R='<svg viewBox="0 0 16 16"><path d="M8 1.2l1.5 3 3.3-.9-.9 3.3 3 1.5-3 1.5.9 3.3-3.3-.9L8 15l-1.5-3-3.3.9.9-3.3-3-1.5 3-1.5-.9-3.3 3.3.9z" fill="#0AC855"/></svg>';
function mcC(v){return v>=61?'mc-g':v>=40?'mc-y':'mc-r'}
function badges(r,more){var b=[];r=r||{};
  if(r.imdb)b.push('<span class="rb imdb" data-tip="Рейтинг IMDb"><span class="lg">IMDb</span>'+n1(r.imdb)+'</span>');
  if(r.rt!=null)b.push('<span class="rb rt" data-tip="Rotten Tomatoes: '+(r.rt>=60?'«свежий» — понравился критикам':'«гнилой» — критикам не понравился')+'">'+(r.rt>=60?RT_F:RT_R)+r.rt+'%</span>');
  if(more&&r.meta!=null)b.push('<span class="rb mc" data-tip="Metacritic"><span class="lg '+mcC(r.meta)+'">MC</span>'+r.meta+'</span>');
  if(r.kp)b.push('<span class="rb kp" data-tip="Рейтинг Кинопоиска">'+KP_L+n1(r.kp)+'</span>');
  if(!b.length&&r.tmdb)b.push('<span class="rb tmdb" data-tip="Оценка зрителей TMDB"><span class="lg">TMDB</span>'+n1(r.tmdb)+'</span>');
  return b}
function n1(x){return x==null?'—':String(x).replace('.',',')}
function lastView(x){var v=x.views.map(function(y){return y.date}).sort();return v.length?v[v.length-1]:''}
function yearOf(x){return x.year||(x.date?+x.date.slice(0,4):null)}
function dur(m){return m<60?m+' мин':Math.floor(m/60)+' ч'+(m%60?' '+m%60+' мин':'')}
function kindName(x){return x.kind==='tv'?'сериал':'фильм'}

/* ---------- сеть: TMDB, OMDb, Кинопоиск ---------- */
/* счётчики запросов (сумма по всем устройствам — через синхронизацию) и состояние сервисов */
var LIM={omdb:1000,kp:200};
function dayFor(s){var t=Date.now();if(s==='omdb')return new Date(t).toISOString().slice(0,10);if(s==='kp')return new Date(t+3*3600e3).toISOString().slice(0,10);return I.today()}
function useOf(s){var u=D().use||{},n=0,d=dayFor(s);Object.keys(u).forEach(function(dev){var e=u[dev]&&u[dev][s];if(e&&e.d===d)n+=e.n||0});return n}
function bump(s,full){var d=D(),me=d.use[I.dev]=d.use[I.dev]||{},day=dayFor(s),e=me[s];if(!e||e.d!==day)e=me[s]={d:day,n:0};
  if(full)e.n+=Math.max(0,LIM[s]-useOf(s));else e.n++;clearTimeout(bump.t);bump.t=setTimeout(save,1500)}
var SV=(function(){try{return JSON.parse(localStorage.getItem('ideal-svc'))||{}}catch(e){return{}}})();
function svSet(s,ok,msg){var was=SV[s]&&SV[s].ok;SV[s]={ok:ok,t:Date.now(),msg:msg||''};try{localStorage.setItem('ideal-svc',JSON.stringify(SV))}catch(e){}if(was!==ok&&UI.tab==='set'&&!UI.sv)I.render()}
function netErr(e,name){return e&&/^(TMDB|OMDb|Кинопоиск)/.test(e.message)?e:new Error(name+': нет связи')}
function tmdb(path,params){
  var k=D().keys.tmdb;if(!k)return Promise.reject(new Error('Нет ключа TMDB'));bump('tmdb');
  var q=Object.assign({language:'ru-RU'},params||{}),v4=k.length>40,url='https://api.themoviedb.org/3'+path+'?'+Object.keys(q).map(function(n){return n+'='+encodeURIComponent(q[n])}).join('&')+(v4?'':'&api_key='+encodeURIComponent(k));
  return fetch(url,{headers:v4?{Authorization:'Bearer '+k,accept:'application/json'}:{accept:'application/json'}}).then(function(r){
    if(r.status===401)throw new Error('TMDB: неверный ключ');if(r.status===404)return r.json().catch(function(){return{}});if(!r.ok)throw new Error('TMDB: ошибка '+r.status);return r.json()})
    .then(function(j){svSet('tmdb',true);return j},function(e){e=netErr(e,'TMDB');svSet('tmdb',false,e.message);throw e});
}
function omdb(imdb){var k=D().keys.omdb;if(!k||!imdb)return Promise.resolve(null);
  if(useOf('omdb')>=LIM.omdb)return Promise.resolve(null);bump('omdb');
  return fetch('https://www.omdbapi.com/?i='+imdb+'&apikey='+encodeURIComponent(k)).then(function(r){return r.json()}).then(function(j){
    if(j.Response==='False'){var m=j.Error||'ошибка';
      if(/limit/i.test(m)){bump('omdb',true);svSet('omdb',false,'Лимит на сегодня исчерпан');return null}
      if(/key/i.test(m)){svSet('omdb',false,'Неверный ключ');throw new Error('OMDb: неверный ключ')}
      svSet('omdb',true);return null}
    svSet('omdb',true);return j},function(e){e=netErr(e,'OMDb');svSet('omdb',false,e.message);throw e})}
function kp(path){var k=D().keys.kp;if(!k)return Promise.resolve(null);
  if(useOf('kp')>=LIM.kp)return Promise.resolve(null);bump('kp');
  return fetch('https://api.poiskkino.dev'+path,{headers:{'X-API-KEY':k,accept:'application/json'}}).then(function(r){
    if(r.status===401){throw new Error('Кинопоиск: неверный ключ')}
    if(r.status===403||r.status===429){bump('kp',true);throw new Error('Кинопоиск: лимит на сегодня исчерпан')}
    if(!r.ok)throw new Error('Кинопоиск: ошибка '+r.status);return r.json()})
    .then(function(j){svSet('kp',true);return j},function(e){if(e instanceof TypeError&&navigator.onLine!==false)e=new Error('Кинопоиск: ключ не принят или сервис недоступен — проверьте ключ (бот @poiskkinodev_bot)');e=netErr(e,'Кинопоиск');svSet('kp',false,e.message);throw e})}
function svc(){var k=D().keys,st=function(s){return !k[s]?'off':SV[s]?(SV[s].ok?'ok':'err'):'wait'},note=function(s){return k[s]&&SV[s]&&!SV[s].ok?SV[s].msg:''};
  return [{name:'TMDB — фильмы, постеры, актёры',st:st('tmdb'),note:note('tmdb')||(k.tmdb?'':'Нужен ключ: Настройки → Фильмы'),used:k.tmdb?useOf('tmdb'):null},
    {name:'OMDb — IMDb, Rotten Tomatoes',st:st('omdb'),note:note('omdb')||(k.omdb?'':'Нужен ключ: Настройки → Фильмы'),used:k.omdb?useOf('omdb'):null,lim:k.omdb?LIM.omdb:0,reset:'обновится в 05:00'},
    {name:'Кинопоиск',st:st('kp'),note:note('kp')||(k.kp?'':'По желанию: рейтинг Кинопоиска — ключ в Настройки → Фильмы'),used:k.kp?useOf('kp'):null,lim:k.kp?LIM.kp:0,reset:'обновится в 02:00'}]}

/* результат поиска TMDB → черновик карточки */
function fromSearch(r){var kind=r.media_type==='tv'||r.first_air_date!=null&&r.title==null?'tv':'movie',date=kind==='tv'?r.first_air_date:r.release_date;
  return{kind:kind,tmdb:r.id,title:kind==='tv'?r.name:r.title,orig:kind==='tv'?r.original_name:r.original_title,date:date||'',year:date?+date.slice(0,4):null,poster:r.poster_path||null,pop:r.popularity||0,vote:r.vote_average,overview:r.overview||''}}
function search(q){
  var m=String(q).match(/^(.*?)[\s,(]*((?:19|20)\d\d)\)?\s*$/),year=m&&m[1].trim()?+m[2]:null,t=year?m[1].trim():String(q).trim();
  return tmdb('/search/multi',{query:t,include_adult:'false'}).then(function(j){
    var r=(j.results||[]).filter(function(x){return x.media_type==='movie'||x.media_type==='tv'}).map(fromSearch);
    if(year)r.sort(function(a,b){return (b.year===year)-(a.year===year)||(Math.abs((a.year||0)-year)<=1?-1:0)-(Math.abs((b.year||0)-year)<=1?-1:0)});
    return r.slice(0,12)});
}
/* ссылка IMDb / Кинопоиск / TMDB / Letterboxd → результат */
function fromLink(s){
  var m;
  if((m=s.match(/(tt\d{5,10})/)))return tmdb('/find/'+m[1],{external_source:'imdb_id'}).then(function(j){var r=(j.movie_results||[]).map(function(x){x.media_type='movie';return x}).concat((j.tv_results||[]).map(function(x){x.media_type='tv';return x}));return r.map(fromSearch)});
  if((m=s.match(/themoviedb\.org\/(movie|tv)\/(\d+)/)))return tmdb('/'+m[1]+'/'+m[2]).then(function(r){r.media_type=m[1];return [fromSearch(r)]});
  if((m=s.match(/kinopoisk\.ru\/(?:film|series)\/(\d+)/))){if(!D().keys.kp)return Promise.reject(new Error('Для ссылок Кинопоиска нужен ключ poiskkino.dev (Настройки → Фильмы)'));
    return kp('/v1.5/movie/'+m[1]).then(function(j){var e=j&&j.externalId||{};if(e.tmdb)return tmdb('/'+(j.isSeries?'tv':'movie')+'/'+e.tmdb).then(function(r){r.media_type=j.isSeries?'tv':'movie';return [fromSearch(r)]});
      if(e.imdb)return fromLink(e.imdb);return search((j.name||j.alternativeName||'')+(j.year?' '+j.year:''))})}
  if((m=s.match(/letterboxd\.com\/film\/([a-z0-9-]+)/i))){var sl=m[1].replace(/-(\d{4})$/,' $1').replace(/-/g,' ');return search(sl)}
  return null;
}
function isLink(s){return /tt\d{5,}|themoviedb\.org\/(movie|tv)\/\d|kinopoisk\.ru\/(film|series)\/\d|letterboxd\.com\/film\//i.test(s)}

/* полные данные: жанры, актёры, режиссёр, длительность, страны, трейлер, рейтинги */
var busy={};
function details(x,force){
  if(!hasKey()||!x.tmdb||busy[x.id])return Promise.resolve();
  if(!force&&x.at&&Date.now()-x.at<30*864e5)return ratings(x);
  busy[x.id]=1;
  var tv=x.kind==='tv';
  return tmdb('/'+x.kind+'/'+x.tmdb,{append_to_response:(tv?'aggregate_credits':'credits')+',videos,external_ids',include_video_language:'ru,en'}).then(function(j){
    var L=x.lock;
    if(!L.title)x.title=tv?j.name:j.title;x.orig=tv?j.original_name:j.original_title;
    var dt=tv?j.first_air_date:j.release_date;if(!L.year){x.date=dt||x.date||'';x.year=dt?+dt.slice(0,4):x.year}
    x.poster=j.poster_path||x.poster;x.backdrop=j.backdrop_path||null;
    if(!L.genres)x.genres=(j.genres||[]).map(function(g){return g.name.replace(/^./,function(c){return c.toUpperCase()})});
    x.runtime=tv?(j.episode_run_time&&j.episode_run_time[0])||(j.last_episode_to_air&&j.last_episode_to_air.runtime)||null:j.runtime||null;
    x.countries=(j.production_countries||[]).map(function(c){return c.iso_3166_1});
    x.overview=j.overview||x.overview||'';x.tagline=j.tagline||'';
    x.imdb=(j.external_ids&&j.external_ids.imdb_id)||j.imdb_id||x.imdb||null;
    var cr=tv?j.aggregate_credits:j.credits;
    x.cast=((cr&&cr.cast)||[]).slice(0,15).map(function(c){return{id:c.id,name:c.name,pic:c.profile_path||null,ch:tv?(c.roles&&c.roles[0]&&c.roles[0].character)||'':c.character||''}});
    x.dir=tv?(j.created_by||[]).map(function(c){return{id:c.id,name:c.name}}):((cr&&cr.crew)||[]).filter(function(c){return c.job==='Director'}).map(function(c){return{id:c.id,name:c.name}});
    if(!tv&&j.belongs_to_collection)x.coll={id:j.belongs_to_collection.id,name:j.belongs_to_collection.name};
    var v=((j.videos&&j.videos.results)||[]).filter(function(y){return y.site==='YouTube'&&(y.type==='Trailer'||y.type==='Teaser')});
    v.sort(function(a,b){return (b.iso_639_1==='ru')-(a.iso_639_1==='ru')||(b.type==='Trailer')-(a.type==='Trailer')});x.trailer=v[0]?v[0].key:null;
    if(tv){x.nSeasons=j.number_of_seasons;x.nEps=j.number_of_episodes;x.tvStatus=j.status;
      x.seasons=(j.seasons||[]).filter(function(s){return s.season_number>0}).map(function(s){return{n:s.season_number,eps:s.episode_count,air:s.air_date||''}});
      x.nextEp=j.next_episode_to_air?{s:j.next_episode_to_air.season_number,e:j.next_episode_to_air.episode_number,air:j.next_episode_to_air.air_date}:null;
      if(x.knownS==null)x.knownS=x.nSeasons}
    x.r.tmdb=j.vote_average?Math.round(j.vote_average*10)/10:null;
    x.at=Date.now();x.u=Date.now();
  }).then(function(){return ratings(x,true)}).catch(function(e){x.err=e.message}).then(function(){delete busy[x.id];save();I.render();if(UI.ov)I.renderOv(false)});
}
function ratings(x,force){
  if(!force&&x.rAt&&Date.now()-x.rAt<14*864e5)return Promise.resolve();
  var ps=[];
  if(x.imdb&&D().keys.omdb)ps.push(omdb(x.imdb).then(function(j){if(!j)return;
    x.r.imdb=j.imdbRating&&j.imdbRating!=='N/A'?+j.imdbRating:null;x.r.votes=j.imdbVotes&&j.imdbVotes!=='N/A'?+j.imdbVotes.replace(/\D/g,''):null;
    var rt=(j.Ratings||[]).filter(function(y){return y.Source==='Rotten Tomatoes'})[0];x.r.rt=rt?parseInt(rt.Value,10):null;
    x.r.meta=j.Metascore&&j.Metascore!=='N/A'?+j.Metascore:null;x.awards=j.Awards&&j.Awards!=='N/A'?j.Awards:null}).catch(function(e){x.err=e.message}));
  if(D().keys.kp&&(x.imdb||x.title))ps.push(kp(x.imdb?'/v1.5/movie?externalId.imdb='+x.imdb+'&selectFields=id&selectFields=rating&limit=1':'/v1.5/movie/search?limit=1&query='+encodeURIComponent(x.orig||x.title)).then(function(j){
    var d=j&&j.docs&&j.docs[0];if(d&&d.rating){x.r.kp=d.rating.kp?Math.round(d.rating.kp*10)/10:null;x.kpId=d.id;if(!x.r.imdb&&d.rating.imdb)x.r.imdb=d.rating.imdb}}).catch(function(){}));
  return Promise.all(ps).then(function(){if(ps.length)x.rAt=Date.now();save()});
}

/* ---------- добавление ---------- */
function addItem(r,st,view,extra){
  var x=byTmdb(r.kind,r.tmdb);
  if(!x){x={id:I.newId(),kind:r.kind,tmdb:r.tmdb||null,title:r.title,orig:r.orig||'',date:r.date||'',year:r.year||null,poster:r.poster||null,overview:r.overview||'',
    genres:[],cast:[],dir:[],countries:[],views:[],sr:{},r:{},lock:{},st:st,my:null,fav:false,review:'',added:Date.now(),u:Date.now()};D().items.unshift(x)}
  else if(st==='seen'||x.st==='want')x.st=st;
  if(extra)Object.assign(x,extra);
  if(view){x.views.push(Object.assign({id:I.newId()},view));if(x.st!=='watching')x.st='seen';remember(view)}
  x.u=Date.now();save();details(x);return x;
}
function remember(v){var d=D();(v.with||[]).forEach(function(n){d.with=[n].concat(d.with.filter(function(y){return y!==n})).slice(0,30)});
  if(v.where)d.where=[v.where].concat(d.where.filter(function(y){return y!==v.where})).slice(0,20)}

/* ---------- вкладка ---------- */
function render(){
  var d=D(),h='<div class="topbar"><h1>Фильмы</h1><button class="icon solid" data-act="mvAdd" aria-label="Добавить">'+ic('search')+'</button></div>';
  h+='<div class="seg"><button class="'+(UI.mv==='seen'?'on':'')+'" data-act="mvTab" data-a="seen">Смотрел</button><button class="'+(UI.mv==='want'?'on':'')+'" data-act="mvTab" data-a="want">Хочу</button><button class="'+(UI.mv==='stats'?'on':'')+'" data-act="mvTab" data-a="stats">Статистика</button></div>';
  if(!hasKey())h+='<div class="card"><h3>Подключите базу фильмов</h3><p class="small">Чтобы жанры, год, актёры, постеры и рейтинги подтягивались сами, нужен бесплатный ключ TMDB (5 минут, один раз). IMDb и Rotten Tomatoes — ещё один ключ OMDb.</p><button class="btn block mt2" data-act="setGo" data-a="movies:keys">'+ic('key')+'Подключить</button></div>';
  h+=banners();
  if(UI.mv==='seen')h+=viewSeen();else if(UI.mv==='want')h+=viewWant();else h+=viewStats();
  return h;
}
function banners(){var d=D(),td=I.today(),h='';
  d.items.forEach(function(x){
    if(x.kind==='tv'&&x.st!=='want'&&x.knownS!=null&&x.nSeasons>x.knownS)h+='<button class="banner" data-act="mvOpen" data-a="'+x.id+'">'+ic('tv-minimal-play')+'<span><b>Вышел '+x.nSeasons+' сезон</b>«'+esc(x.title)+'»</span></button>';
    if(x.st==='want'&&x.date&&x.date<=td&&x.date>=I.addDays(td,-60)&&x.relSeen!==x.date&&x.wasFuture)h+='<button class="banner" data-act="mvRel" data-a="'+x.id+'">'+ic('ticket')+'<span><b>Вышел «'+esc(x.title)+'»</b>'+I.dmy(x.date)+' — из вашего списка «Хочу»</span></button>';
  });return h}
function rowH(x,opt){
  var r=x.r||{},meta=[yearOf(x)].concat(x.kind==='tv'?['сериал']:[]).concat(x.genres.slice(0,2).map(function(g){return g.toLowerCase()})).filter(Boolean).join(' · ');
  var rates=badges(r);if(opt&&opt.sub)rates.push('<span>'+opt.sub+'</span>');
  var right=opt&&opt.right!=null?opt.right:x.st==='want'?'':'<span class="myr '+rc(x.my)+'">'+(x.my||'—')+'</span>';
  return '<button class="mrow" data-act="mvOpen" data-a="'+x.id+'">'+posterH(x)+'<span class="mt0"><b>'+(x.fav?'<span class="fav">♥</span> ':'')+esc(x.title)+'</b><span>'+esc(meta)+'</span>'+(rates.length?'<span class="rates">'+rates.join('')+'</span>':'')+'</span>'+right+'</button>';
}
var SORTS=[['my','Моя оценка'],['imdb','IMDb'],['rt','Rotten Tomatoes'],['seen','Дата просмотра'],['year','Год выхода'],['title','Название']];
function sorter(k){return function(a,b){
  var f={my:function(x){return x.my},imdb:function(x){return x.r.imdb},rt:function(x){return x.r.rt},seen:function(x){return lastView(x)||''},year:function(x){return yearOf(x)},title:function(x){return x.title}}[k];
  var va=f(a),vb=f(b);if(k==='title')return String(va).localeCompare(String(vb),'ru');
  if(va==null&&vb==null)return 0;if(va==null)return 1;if(vb==null)return -1;return va<vb?1:va>vb?-1:(b.my||0)-(a.my||0)}}
function decade(y){return y?Math.floor(y/10)*10:null}
var CN={US:'США',GB:'Великобритания',FR:'Франция',DE:'Германия',IT:'Италия',ES:'Испания',RU:'Россия',SU:'СССР',UZ:'Узбекистан',KR:'Южная Корея',JP:'Япония',CN:'Китай',IN:'Индия',CA:'Канада',AU:'Австралия',NZ:'Новая Зеландия',SE:'Швеция',DK:'Дания',NO:'Норвегия',TR:'Турция',MX:'Мексика',BR:'Бразилия',BE:'Бельгия',NL:'Нидерланды',IE:'Ирландия',HK:'Гонконг',TW:'Тайвань',PL:'Польша',CZ:'Чехия',AT:'Австрия',CH:'Швейцария',FI:'Финляндия',AR:'Аргентина',ZA:'ЮАР',IR:'Иран',KZ:'Казахстан',UA:'Украина',BY:'Беларусь',HU:'Венгрия',IL:'Израиль',TH:'Таиланд'};
function cname(c){return CN[c]||c}
function filtered(st){
  var f=UI.mf,q=UI.mq.trim().toLowerCase();
  return D().items.filter(function(x){
    if(st==='seen'?x.st==='want':x.st!=='want')return false;
    if(f.kind&&x.kind!==f.kind)return false;
    if(f.genre&&x.genres.indexOf(f.genre)<0)return false;
    if(f.dec&&decade(yearOf(x))!==+f.dec)return false;
    if(f.country&&x.countries.indexOf(f.country)<0)return false;
    if(f.with&&!x.views.some(function(v){return (v.with||[]).indexOf(f.with)>=0}))return false;
    if(f.where&&!x.views.some(function(v){return v.where===f.where}))return false;
    if(f.fav&&!x.fav)return false;
    if(q&&(x.title+' '+(x.orig||'')+' '+x.cast.map(function(c){return c.name}).join(' ')+' '+x.dir.map(function(c){return c.name}).join(' ')).toLowerCase().indexOf(q)<0)return false;
    return true});
}
function filterChips(){var f=UI.mf,ch=[];
  if(f.kind)ch.push(['kind',f.kind==='tv'?'Сериалы':'Фильмы']);if(f.genre)ch.push(['genre',f.genre]);if(f.dec)ch.push(['dec',f.dec+'-е']);if(f.country)ch.push(['country',cname(f.country)]);
  if(f.with)ch.push(['with','С кем: '+f.with]);if(f.where)ch.push(['where','Где: '+f.where]);if(f.fav)ch.push(['fav','Любимые']);
  return ch.map(function(c){return '<button class="chip on" data-act="mfClear" data-a="'+c[0]+'">'+esc(c[1])+ic('x')+'</button>'}).join('')}
function viewSeen(){
  var d=D(),h='';
  var watching=d.items.filter(function(x){return x.st==='watching'});
  if(watching.length)h+='<div class="card"><div class="label" style="margin-bottom:6px">Смотрю сейчас</div>'+watching.map(function(x){
    var p=x.prog||{s:1,e:0},ne=x.nextEp&&x.nextEp.air?'новая серия '+I.dmy(x.nextEp.air):'';
    return '<div class="between">'+rowH(x,{right:'',sub:'<em>'+p.s+' сезон, '+p.e+' серия</em>'+(ne?' · '+ne:'')})+'<button class="btn sm ghost" data-act="mvEp" data-a="'+x.id+'" style="flex:none">+1 серия</button></div>'}).join('')+'</div>';
  var list=filtered('seen').filter(function(x){return x.st==='seen'}).sort(sorter(UI.ms));
  var total=d.items.filter(function(x){return x.st==='seen'}).length;
  if(!total&&!watching.length)return h+'<div class="card empty">'+ic('clapperboard')+'<div>Здесь будут фильмы и сериалы, которые вы посмотрели.<br>Нажмите «+», чтобы добавить, или «Вставить список», чтобы перенести сразу много — например из Telegram.</div><button class="btn sm mt2" data-act="mvBulk">'+ic('clipboard-paste')+'Вставить список</button></div>';
  h+='<input class="in" style="background:var(--card);margin-bottom:10px" placeholder="Поиск: название, актёр, режиссёр" data-k="mq" data-live="mvQ" value="'+esc(UI.mq)+'">';
  h+='<div class="chips scroll" style="margin-bottom:8px">'+SORTS.map(function(s){return '<button class="chip'+(UI.ms===s[0]?' on':'')+'" data-act="mvSort" data-a="'+s[0]+'">'+s[1]+'</button>'}).join('')+'</div>';
  h+='<div class="chips" style="margin-bottom:12px"><button class="chip" data-act="mvFilter">'+ic('filter')+'Фильтры</button>'+filterChips()+'</div>';
  h+='<div class="card">'+(list.length?list.map(function(x){return rowH(x)}).join(''):'<p class="small" style="margin:0">Ничего не найдено</p>')+'</div>';
  h+='<p class="small" style="text-align:center">'+list.length+' из '+total+'</p>';
  return h;
}
function viewWant(){
  var d=D(),td=I.today(),h='';
  var all=d.items.filter(function(x){return x.st==='want'});
  var soon=all.filter(function(x){return x.date&&x.date>td}).sort(function(a,b){return a.date<b.date?-1:1});
  var list=filtered('want').filter(function(x){return !(x.date&&x.date>td)}).sort(function(a,b){return (b.r.imdb||0)-(a.r.imdb||0)||b.added-a.added});
  if(all.length)h+='<button class="btn block" data-act="mvPick" style="margin-bottom:12px">'+ic('shuffle')+'Что посмотреть сегодня?</button>';
  if(soon.length)h+='<div class="card"><div class="label" style="margin-bottom:6px">Скоро выйдет</div>'+soon.map(function(x){return rowH(x,{right:'<span class="tag acc">'+I.dmy(x.date)+'</span>'})}).join('')+'</div>';
  if(!all.length)h+='<div class="card empty">'+ic('bookmark')+'<div>Список «Хочу посмотреть» пуст.<br>Найдите фильм через «+» и выберите «Хочу».</div></div>';
  else{h+='<div class="chips" style="margin-bottom:12px"><button class="chip" data-act="mvFilter">'+ic('filter')+'Фильтры</button>'+filterChips()+'</div>';
    if(list.length||!soon.length)h+='<div class="card">'+(list.length?list.map(function(x){return rowH(x,{right:'<span class="icon" data-act="mvSeenNow" data-a="'+x.id+'" data-tip="Посмотрел">'+ic('check')+'</span>'})}).join(''):'<p class="small" style="margin:0">Ничего не найдено</p>')+'</div>'}
  h+=tasteCard()+newsCard();
  return h;
}

/* ---------- похожее на любимое: подбор по вашему вкусу ---------- */
function rated(S){return (S||D().items).filter(function(x){return x.st!=='want'&&x.my})}
function capF(s){return String(s||'').replace(/^./,function(c){return c.toUpperCase()})}
/* профиль вкуса: по жанрам, режиссёрам, актёрам, странам, десятилетиям — сумма, число, средняя оценка */
function tasteProfile(L){var m=L.length?L.reduce(function(s,x){return s+x.my},0)/L.length:7,P={m:m,n:L.length,g:{},d:{},a:{},c:{},dec:{}};
  function add(T,k,name,x,pic){var o=T[k]=T[k]||{k:k,name:name,n:0,sum:0,films:[]};o.n++;o.sum+=x.my;o.films.push(x);if(pic)o.pic=pic}
  L.forEach(function(x){x.genres.forEach(function(g){add(P.g,g,g,x)});x.dir.forEach(function(p){add(P.d,p.id,p.name,x)});
    x.cast.slice(0,6).forEach(function(p){add(P.a,p.id,p.name,x,p.pic)});(x.countries||[]).forEach(function(c){add(P.c,c,cname(c),x)});
    var dd=decade(yearOf(x));if(dd)add(P.dec,dd,dd+'-е',x)});
  return P}
/* насколько выше вашей средней (со сглаживанием: один фильм почти ничего не значит) */
function lift(o,m){return o?(o.sum-o.n*m)/(o.n+2):0}
function avgList(T,min){return Object.keys(T).map(function(k){var o=T[k];o.avg=o.sum/o.n;return o}).filter(function(o){return o.n>=min})}
function favSrc(L){var f=L.filter(function(x){return x.my>=9});if(f.length<2)f=L.filter(function(x){return x.my>=8});return f}
function tasteSig(L){return L.length+':'+L.reduce(function(s,x){return s+x.my*((x.tmdb||1)%97)},0)}
function tasteCard(){var d=D();if(!hasKey())return '';
  var L=rated().filter(function(x){return x.tmdb}),fav=favSrc(L);
  if(!fav.length)return '<div class="card"><h3>Похожее на любимое</h3><p class="small">Поставьте 9 или 10 хотя бы двум фильмам — подберу похожие по жанрам, режиссёрам и актёрам, которые вам нравятся.</p></div>';
  var t=d.taste,sig=tasteSig(L);
  if(!t||Date.now()-t.at>3*864e5||t.sig!==sig&&(Date.now()-t.at>6e5||!t.list.length))loadTaste();
  var hide=d.hide||{},k=UI.tk||'';
  var all=(t&&t.list||[]).filter(function(r){return !byTmdb(r.kind,r.tmdb)&&!hide[r.kind+':'+r.tmdb]}),list=all.filter(function(r){return !k||r.kind===k});
  var n=UI.more_taste?24:6;
  return '<div class="card"><div class="between"><h3>Похожее на любимое</h3><button class="icon" data-act="tasteReload" data-tip="Подобрать заново">'+ic('refresh-cw')+'</button></div>'+
    '<p class="small" style="margin-top:2px">По фильмам с вашей оценкой '+(fav[0].my>=9&&fav.every(function(x){return x.my>=9})?'9–10':'8–10')+': жанры, режиссёры и актёры, которые вам нравятся.</p>'+
    (all.some(function(r){return r.kind==='tv'})&&all.some(function(r){return r.kind==='movie'})?'<div class="chips" style="margin:8px 0 4px">'+[['','Всё'],['movie','Фильмы'],['tv','Сериалы']].map(function(c){return '<button class="chip'+(k===c[0]?' on':'')+'" data-act="tasteKind" data-a="'+c[0]+'">'+c[1]+'</button>'}).join('')+'</div>':'')+
    (list.length?list.slice(0,n).map(tasteRow).join('')+(list.length>6?'<button class="link" data-act="mvMore" data-a="more_taste">'+(UI.more_taste?'Свернуть':'Ещё '+(Math.min(list.length,24)-6))+'</button>':''):
      '<p class="small">'+(tasteBusy||!t?'Подбираю…':'Пока нечего предложить — оцените ещё несколько фильмов.')+'</p>')+'</div>';
}
function tasteRow(r){return '<div class="mrow sug">'+posterH(r)+'<span class="mt0"><b>'+esc(r.title)+'</b><span>'+[r.year,r.kind==='tv'?'сериал':'',(r.genres||[]).slice(0,2).join(', ').toLowerCase()].filter(Boolean).map(esc).join(' · ')+'</span>'+
  (r.vote?'<span class="rates">'+badges({tmdb:Math.round(r.vote*10)/10}).join('')+'</span>':'')+'</span>'+
  '<span class="sugb"><button class="btn sm ghost" data-act="sugWant" data-a="taste:'+r.kind+':'+r.tmdb+'">'+ic('plus')+'Хочу</button><button class="icon" data-act="tasteHide" data-a="'+r.kind+':'+r.tmdb+'" data-tip="Не интересно">'+ic('x')+'</button></span>'+
  (r.why&&r.why.length?'<span class="why">'+r.why.map(esc).join('<br>')+'</span>':'')+'</div>'}
var tasteBusy=false,newsBusy=false;
function sugRow(r,src){return '<div class="mrow">'+posterH(r)+'<span class="mt0"><b>'+esc(r.title)+'</b><span>'+[r.year,r.kind==='tv'?'сериал':'',r.why].filter(Boolean).map(esc).join(' · ')+'</span>'+(r.vote?'<span class="rates">'+badges({tmdb:Math.round(r.vote*10)/10}).join('')+'</span>':'')+'</span>'+
  '<button class="btn sm ghost" data-act="sugWant" data-a="'+src+':'+r.kind+':'+r.tmdb+'" style="flex:none">'+ic('plus')+'Хочу</button></div>'}
function loadTaste(){if(tasteBusy)return;tasteBusy=true;var d=D(),L=rated().filter(function(x){return x.tmdb}),P=tasteProfile(L),src=favSrc(L),C={};
  src.sort(function(a,b){return b.my-a.my||lastView(b).localeCompare(lastView(a))});src=src.slice(0,8);
  function cand(r,kind,pts,like,by){r.media_type=r.media_type||kind;var s=fromSearch(r);if(!s.tmdb||byTmdb(s.kind,s.tmdb)||s.date&&s.date>I.today())return;
    var k=s.kind+':'+s.tmdb,o=C[k]=C[k]||{r:s,src:0,like:[],by:[]};o.src+=pts;if(like&&o.like.indexOf(like)<0)o.like.push(like);if(by&&o.by.indexOf(by)<0)o.by.push(by)}
  var dirs=avgList(P.d,2).filter(function(o){return o.avg>=8}).sort(function(a,b){return b.avg-a.avg}).slice(0,4),jobs=[];
  src.forEach(function(x){['recommendations','similar'].forEach(function(t,ti){jobs.push(tmdb('/'+x.kind+'/'+x.tmdb+'/'+t).then(function(j){
    (j.results||[]).slice(0,ti?10:14).forEach(function(r,i){cand(r,x.kind,(x.my-P.m+1)*(ti?0.6:1)*(1-i/20),x.title)})}).catch(function(){}))})});
  dirs.forEach(function(p){jobs.push(tmdb('/person/'+p.k+'/combined_credits').then(function(j){(j.crew||[]).forEach(function(c){
    if((c.job==='Director'||c.job==='Creator')&&(c.vote_count||0)>=200)cand(c,c.media_type,1.5,null,p.name)})}).catch(function(){}))});
  Promise.all(jobs).then(function(){
    var top=Object.keys(C).map(function(k){return C[k]}).sort(function(a,b){return b.src-a.src}).slice(0,30);
    return Promise.all(top.map(function(o){var r=o.r,tv=r.kind==='tv';return tmdb('/'+r.kind+'/'+r.tmdb,{append_to_response:tv?'aggregate_credits':'credits'}).then(function(j){
      var cr=tv?j.aggregate_credits:j.credits;o.genres=(j.genres||[]).map(function(g){return capF(g.name)});o.votes=j.vote_count!=null?j.vote_count:null;o.vote=j.vote_average||r.vote;
      o.dir=tv?(j.created_by||[]).map(function(c){return{id:c.id,name:c.name}}):((cr&&cr.crew)||[]).filter(function(c){return c.job==='Director'}).map(function(c){return{id:c.id,name:c.name}});
      o.cast=((cr&&cr.cast)||[]).slice(0,8).map(function(c){return{id:c.id,name:c.name}})}).catch(function(){})})).then(function(){return top})})
  .then(function(top){d.taste={at:Date.now(),sig:tasteSig(L),list:top.map(function(o){return scoreCand(o,P)}).filter(Boolean).sort(function(a,b){return b.sc-a.sc}).slice(0,24)};save()})
  .then(function(){tasteBusy=false;I.render()},function(){tasteBusy=false;I.render()});
}
/* оценка кандидата: сколько любимых фильмов на него указывают + совпадение по жанрам, режиссёру, актёрам + оценка зрителей */
function scoreCand(o,P){var r=o.r,m=P.m,g=o.genres||r.genres||[],why=[];
  if(o.votes!=null&&o.votes<50||o.vote&&o.vote<6&&(o.votes==null||o.votes>300))return null;
  var G=0,gb=null;g.forEach(function(x){var l=lift(P.g[x],m);G+=l;if(l>0.3&&(!gb||l>gb.l))gb={n:x,l:l}});G=g.length?G/Math.sqrt(g.length):0;
  var Dl=0,db=null;(o.dir||[]).forEach(function(p){var e=P.d[p.id],l=lift(e,m);Dl+=l*1.5;if(e&&l>0&&(!db||l>db.l))db={e:e,l:l}});
  var Al=0,ab=null;(o.cast||[]).forEach(function(p){var e=P.a[p.id],l=lift(e,m);Al+=l*0.5;if(e&&e.n>=2&&l>0.3&&(!ab||l>ab.l))ab={e:e,l:l}});
  var Q=o.vote?(o.vote-7)*0.4:0,sc=Math.log(1+o.src)*1.6+G+Dl+Al+Q;
  if(o.like.length)why.push('как '+o.like.slice(0,2).map(function(t){return '«'+t+'»'}).join(' и '));
  if(db)why.push((r.kind==='tv'?'автор ':'режиссёр ')+db.e.name+' · ваша средняя '+n1(Math.round(db.e.sum/db.e.n*10)/10));
  else if(o.by.length)why.push('режиссёр '+o.by[0]);
  if(ab&&why.length<2)why.push(ab.e.name+' · ваша средняя '+n1(Math.round(ab.e.sum/ab.e.n*10)/10));
  if(gb&&why.length<2)why.push('ваш жанр: '+gb.n.toLowerCase());
  return{kind:r.kind,tmdb:r.tmdb,title:r.title,orig:r.orig,date:r.date,year:r.year,poster:r.poster,overview:r.overview,vote:o.vote,genres:g,why:why.slice(0,2),sc:Math.round(sc*100)/100}}
A.tasteReload=function(){D().taste=null;loadTaste();return 'none'};
A.tasteKind=function(a){UI.tk=a};
A.tasteHide=function(a){var d=D();d.hide=d.hide||{};d.hide[a]=Date.now();save();I.toast('Больше не покажу')};
/* ---------- новинки любимых актёров (#42) ---------- */
function favPeople(){var cnt={};
  D().items.filter(function(x){return x.st!=='want'}).forEach(function(x){x.cast.slice(0,8).forEach(function(c){var k='a'+c.id;cnt[k]=cnt[k]||{id:c.id,name:c.name,pic:c.pic,n:0,t:'a'};cnt[k].n++});
    x.dir.forEach(function(c){var k='d'+c.id;cnt[k]=cnt[k]||{id:c.id,name:c.name,n:0,t:'d'};cnt[k].n++})});
  return Object.keys(cnt).map(function(k){return cnt[k]}).filter(function(p){return p.n>=2}).sort(function(a,b){return b.n-a.n})}
function newsCard(){var d=D();if(!hasKey())return '';
  var fav=favPeople();if(!fav.length)return '';
  var ids=fav.slice(0,8).map(function(p){return p.id}).join(',');
  if(!d.news||Date.now()-d.news.at>3*864e5||d.news.ids!==ids)loadNews(fav.slice(0,8),ids);
  var L=(d.news&&d.news.list||[]).filter(function(r){return !byTmdb(r.kind,r.tmdb)}).slice(0,10);
  if(!L.length)return '';
  return '<div class="card"><h3>Новое у ваших любимых</h3><p class="small">Свежие и будущие фильмы актёров и режиссёров, которых вы смотрите чаще всего.</p>'+L.map(function(r){return sugRow(r,'news')}).join('')+'</div>';
}
function loadNews(people,ids){if(newsBusy)return;newsBusy=true;var d=D(),from=I.addDays(I.today(),-240),out={};
  Promise.all(people.map(function(p){return tmdb('/person/'+p.id+'/combined_credits').then(function(j){
    (p.t==='d'?(j.crew||[]).filter(function(c){return c.job==='Director'||c.job==='Creator'}):(j.cast||[]).filter(function(c){return (c.order==null||c.order<8)})).forEach(function(c){
      var s=fromSearch(c);if(!s.date||s.date<from||c.media_type==='tv'&&p.t==='a'&&(c.episode_count||0)<3)return;
      var k=s.kind+s.tmdb;if(!out[k]){s.why=(p.t==='d'?'режиссёр ':'')+p.name+(s.date>I.today()?' · выйдет '+I.dmy(s.date):'');out[k]=s}})}).catch(function(){})})).then(function(){
    d.news={at:Date.now(),ids:ids,list:Object.keys(out).map(function(k){return out[k]}).sort(function(a,b){return a.date<b.date?1:-1}).slice(0,30)};save()}).then(function(){newsBusy=false;I.render()});
}
A.sugWant=function(a){var p=a.split(':'),list=p[0]==='taste'?D().taste.list:D().news.list,r=list.filter(function(x){return x.kind===p[1]&&String(x.tmdb)===p[2]})[0];if(!r)return 'none';
  var x=addItem(r,'want');if(r.date>I.today())x.wasFuture=true;I.toast('Добавил в «Хочу»')};

/* ---------- статистика ---------- */
function inPeriod(v){return UI.my==='all'||String(v.date).slice(0,4)===UI.my}
function viewStats(){
  var d=D(),items=d.items.filter(function(x){return x.st!=='want'});
  if(!items.length)return '<div class="card empty">'+ic('chart-column')+'<div>Статистика появится, когда вы добавите просмотренные фильмы.</div></div>';
  var years={};items.forEach(function(x){x.views.forEach(function(v){years[String(v.date).slice(0,4)]=1})});
  var ys=Object.keys(years).filter(Boolean).sort().reverse();
  var h='<div class="chips scroll" style="margin-bottom:12px"><button class="chip'+(UI.my==='all'?' on':'')+'" data-act="myear" data-a="all">Всё время</button>'+ys.map(function(y){return '<button class="chip'+(UI.my===y?' on':'')+'" data-act="myear" data-a="'+y+'">'+y+'</button>'}).join('')+'</div>';
  /* что попало в период */
  var V=[],S=[];items.forEach(function(x){var vs=x.views.filter(inPeriod);if(vs.length||UI.my==='all'&&x.st==='watching'){S.push(x);vs.forEach(function(v){V.push({x:x,v:v})})}});
  var films=S.filter(function(x){return x.kind==='movie'}),series=S.filter(function(x){return x.kind==='tv'});
  var mins=V.reduce(function(s,o){return s+(o.x.kind==='movie'?o.x.runtime||0:0)},0)+series.reduce(function(s,x){var eps=x.st==='watching'&&x.prog?epsTo(x):x.nEps||0;return s+(x.runtime||0)*eps},0);
  h+='<div class="kpis" style="margin-bottom:12px"><div class="kpi"><span>Фильмов</span><b class="num">'+films.length+'</b></div><div class="kpi"><span>Сериалов</span><b class="num">'+series.length+'</b></div><div class="kpi"><span>Часов</span><b class="num">≈'+Math.round(mins/60)+'</b></div></div>';
  if(UI.my!=='all')h+=yearReview(S,V);
  /* по месяцам */
  if(UI.my!=='all'){var mm=[0,0,0,0,0,0,0,0,0,0,0,0],ap=0;V.forEach(function(o){if(o.v.approx){ap++;return}mm[+String(o.v.date).slice(5,7)-1]++});var mx=Math.max.apply(null,mm)||1;
    h+='<div class="card"><div class="label">Просмотров по месяцам</div><div class="mbars">'+mm.map(function(n,i){return '<div><em>'+(n||'')+'</em><i style="height:'+Math.round(n/mx*70)+'%"></i>'+I.MONS[i].slice(0,1).toUpperCase()+'</div>'}).join('')+'</div>'+(ap?'<p class="small">Ещё '+ap+' без точной даты.</p>':'')+'</div>'}
  /* вкусы в цифрах */
  h+=tasteStats(S)+vsImdb(S);
  /* люди */
  h+=peopleCard('Актёры, которых вы смотрели чаще всего',S,function(x){return x.cast.slice(0,10)},'a');
  h+=peopleCard('Режиссёры',S.filter(function(x){return x.kind==='movie'}),function(x){return x.dir},'d');
  /* жанры, десятилетия, страны */
  h+=barsCard('Жанры',count(S,function(x){return x.genres}),'genre');
  h+=barsCard('Десятилетия',count(S,function(x){var dd=decade(yearOf(x));return dd?[dd+'']:[]}).sort(function(a,b){return b.k-a.k}),'dec',function(k){return k+'-е'});
  h+=barsCard('Страны',count(S,function(x){return x.countries}),'country',cname);
  /* с кем и где */
  h+=barsCard('С кем вы смотрите',count(V,function(o){return o.v.with&&o.v.with.length?o.v.with:['Один']}),'with');
  h+=barsCard('Где',count(V,function(o){return o.v.where?[o.v.where]:[]}),'where');
  /* серии фильмов */
  h+=collCard(S);
  return h;
}
/* ---------- вкусы в цифрах ---------- */
function hc(r){return r>=9?'h9':r>=7?'h7':r>=5?'h5':'h1'}
function pearson(a,b){var n=a.length,ma=a.reduce(function(s,v){return s+v},0)/n,mb=b.reduce(function(s,v){return s+v},0)/n,c=0,va=0,vb=0;
  for(var i=0;i<n;i++){c+=(a[i]-ma)*(b[i]-mb);va+=(a[i]-ma)*(a[i]-ma);vb+=(b[i]-mb)*(b[i]-mb)}return va&&vb?c/Math.sqrt(va*vb):0}
function tasteStats(S){var L=rated(S);if(L.length<3)return '';
  var P=tasteProfile(L),m=P.m,srt=L.map(function(x){return x.my}).sort(function(a,b){return a-b}),med=srt.length%2?srt[(srt.length-1)/2]:(srt[srt.length/2-1]+srt[srt.length/2])/2;
  var hist=[0,0,0,0,0,0,0,0,0,0];L.forEach(function(x){hist[x.my-1]++});var mx=Math.max.apply(null,hist)||1,top=L.filter(function(x){return x.my>=9}).length;
  var I2=L.filter(function(x){return x.r.imdb}),r=I2.length>=5?pearson(I2.map(function(x){return x.my}),I2.map(function(x){return x.r.imdb})):null;
  var style=m>=8.3?'Щедрый зритель — фильмы вам чаще нравятся':m<=6.3?'Строгий критик — высокие оценки вы ставите редко':'Ровные оценки — без крайностей';
  var h='<div class="card"><div class="label">Ваши оценки</div><h3 style="margin-top:4px">'+style+'</h3>'+
    '<div class="kpis mt2"><div class="kpi"><span>Средняя</span><b class="num">'+n1(Math.round(m*10)/10)+'</b></div><div class="kpi"><span>Медиана</span><b class="num">'+n1(med)+'</b></div><div class="kpi"><span>Оценки 9–10</span><b class="num">'+Math.round(top/L.length*100)+'%</b></div></div>'+
    '<div class="mbars rh">'+hist.map(function(n,i){return '<div><em>'+(n||'')+'</em><i class="'+hc(i+1)+'" style="height:'+Math.round(n/mx*70)+'%"></i>'+(i+1)+'</div>'}).join('')+'</div>'+
    (r!=null?'<p class="small" style="margin-bottom:0">'+(r>=0.6?'Ваши оценки сильно совпадают с IMDb':r>=0.3?'С IMDb вы совпадаете лишь частично':'С IMDb вы почти не совпадаете — у вас свой вкус')+' (корреляция '+n1(Math.round(r*100)/100)+' по '+I2.length+' '+I.plural(I2.length,'фильму','фильмам','фильмам')+').</p>':'')+'</div>';
  /* жанры по средней оценке */
  var mn=L.length>=10?2:1,G=avgList(P.g,mn).sort(function(a,b){return b.avg-a.avg||b.n-a.n});
  if(G.length>=2){var best=G.slice(0,UI.more_tg?G.length:6),worst=G.length>8&&!UI.more_tg?G.slice(-3).reverse():[];
    var row=function(o){return '<button class="hbar avg" style="width:100%;border:0;background:none;padding:4px 0;text-align:left" data-act="mfGo" data-a="genre:'+esc(o.k)+'"><span>'+esc(o.name)+' <small>'+o.n+'</small></span><i class="'+hc(Math.round(o.avg))+'" style="width:'+Math.max(4,Math.round((o.avg-1)/9*100))+'%"></i><b>'+n1(Math.round(o.avg*10)/10)+'</b></button>'};
    h+='<div class="card"><div class="label" style="margin-bottom:8px">Жанры по вашей средней оценке</div>'+best.map(row).join('')+
      (worst.length?'<div class="small" style="margin:10px 0 4px"><b>Нравятся меньше всего</b></div>'+worst.map(row).join(''):'')+
      (G.length>6?'<button class="link" data-act="mvMore" data-a="more_tg">'+(UI.more_tg?'Свернуть':'Все жанры')+'</button>':'')+'<p class="small" style="margin-bottom:0">Маленькое число — сколько фильмов с оценкой.</p></div>'}
  /* люди с лучшими оценками */
  var ppl=function(T,t,title){var A2=avgList(T,2).sort(function(a,b){return b.avg-a.avg||b.n-a.n}).slice(0,5);if(!A2.length)return '';
    return '<div class="card toplist"><div class="label" style="margin-bottom:6px">'+title+'</div>'+A2.map(function(p,i){return '<button class="trow" data-act="mvPerson" data-a="'+p.k+'"><span class="n">'+(i+1)+'</span>'+phH(t==='a'?p.pic:null,'ph')+'<span style="min-width:0"><b>'+esc(p.name)+'</b><small>'+esc(p.films.map(function(x){return x.title}).slice(0,3).join(', '))+'</small></span><span class="myr sm '+rc(Math.round(p.avg))+'">'+n1(Math.round(p.avg*10)/10)+'</span></button>'}).join('')+'</div>'};
  h+=ppl(P.d,'d','Режиссёры с вашими лучшими оценками')+ppl(P.a,'a','Актёры с вашими лучшими оценками');
  /* десятилетия */
  var Dc=avgList(P.dec,mn).sort(function(a,b){return a.k-b.k});
  if(Dc.length>=3)h+='<div class="card"><div class="label">Десятилетия по оценке</div><div class="mbars rh">'+Dc.map(function(o){return '<div><em>'+n1(Math.round(o.avg*10)/10)+'</em><i class="'+hc(Math.round(o.avg))+'" style="height:'+Math.max(4,Math.round((o.avg-1)/9*80))+'%"></i>'+String(o.k).slice(2)+'-е</div>'}).join('')+'</div></div>';
  return h}
function epsTo(x){var p=x.prog||{s:1,e:0},n=0;(x.seasons||[]).forEach(function(s){if(s.n<p.s)n+=s.eps||0});return n+(p.e||0)}
function count(arr,f){var c={};arr.forEach(function(o){(f(o)||[]).forEach(function(k){c[k]=(c[k]||0)+1})});return Object.keys(c).map(function(k){return{k:k,n:c[k]}}).sort(function(a,b){return b.n-a.n})}
function barsCard(title,rows,fk,lab){if(!rows.length)return '';var mx=rows.reduce(function(m,r){return Math.max(m,r.n)},1),more=rows.length>8,key='more_'+fk;
  var show=UI[key]?rows:rows.slice(0,8);
  return '<div class="card"><div class="label" style="margin-bottom:8px">'+title+'</div>'+show.map(function(r){return '<button class="hbar" style="width:100%;border:0;background:none;padding:4px 0;text-align:left" data-act="mfGo" data-a="'+fk+':'+esc(r.k)+'"><span>'+esc(lab?lab(r.k):r.k)+'</span><i style="width:'+Math.max(3,Math.round(r.n/mx*100))+'%"></i><b>'+r.n+'</b></button>'}).join('')+
    (more?'<button class="link" data-act="mvMore" data-a="'+key+'">'+(UI[key]?'Свернуть':'Ещё '+(rows.length-8))+'</button>':'')+'</div>'}
A.mvMore=function(k){UI[k]=!UI[k]};
function peopleCard(title,S,f,t){var c={};S.forEach(function(x){(f(x)||[]).forEach(function(p){c[p.id]=c[p.id]||{id:p.id,name:p.name,pic:p.pic,n:0,films:[]};c[p.id].n++;c[p.id].films.push(x.title);if(p.pic)c[p.id].pic=p.pic})});
  var L=Object.keys(c).map(function(k){return c[k]}).filter(function(p){return p.n>=(S.length>5?2:1)}).sort(function(a,b){return b.n-a.n}).slice(0,UI['more_p'+t]?30:8);
  if(!L.length)return '';
  return '<div class="card toplist"><div class="label" style="margin-bottom:6px">'+title+'</div>'+L.map(function(p,i){return '<button class="trow" data-act="mvPerson" data-a="'+p.id+'"><span class="n">'+(i+1)+'</span>'+phH(t==='a'?p.pic:null,'ph')+'<span style="min-width:0"><b>'+esc(p.name)+'</b><small>'+esc(p.films.slice(0,3).join(', '))+'</small></span><b class="num">'+p.n+'</b></button>'}).join('')+
    '<button class="link" data-act="mvMore" data-a="more_p'+t+'">'+(UI['more_p'+t]?'Свернуть':'Показать больше')+'</button></div>'}
function vsImdb(S){var L=S.filter(function(x){return x.my&&x.r.imdb});if(L.length<3)return '';
  var df=L.map(function(x){return{x:x,d:x.my-x.r.imdb}}),avg=df.reduce(function(s,o){return s+o.d},0)/df.length;
  df.sort(function(a,b){return b.d-a.d});var up=df.filter(function(o){return o.d>=1}).slice(0,3),dn=df.filter(function(o){return o.d<=-1}).slice(-3).reverse();
  var a=Math.abs(avg).toFixed(1).replace('.',',');
  return '<div class="card"><div class="label">Вы и зрители IMDb</div><h3 style="margin-top:4px">'+(Math.abs(avg)<0.3?'Вы оцениваете почти как все':'Вы в среднем на '+a+' '+(avg<0?'строже':'мягче')+' зрителей IMDb')+'</h3>'+
    (up.length?'<div class="small" style="margin-top:12px"><b>Понравились вам больше, чем всем</b></div>'+up.map(function(o){return rowH(o.x,{right:'<span class="tag acc">+'+n1(Math.round(o.d*10)/10)+'</span>'})}).join(''):'')+
    (dn.length?'<div class="small" style="margin-top:12px"><b>Понравились меньше, чем всем</b></div>'+dn.map(function(o){return rowH(o.x,{right:'<span class="tag warn">−'+n1(Math.round(-o.d*10)/10)+'</span>'})}).join(''):'')+'</div>'}
function collCard(S){var d=D(),ids={};S.forEach(function(x){if(x.coll)ids[x.coll.id]=x.coll.name});var keys=Object.keys(ids);if(!keys.length)return '';
  var need=keys.filter(function(k){var c=d.colls[k];return !c||Date.now()-c.at>14*864e5}).slice(0,6);if(need.length&&hasKey())loadColls(need);
  var rows=keys.map(function(k){var c=d.colls[k];if(!c)return null;var parts=c.parts.filter(function(p){return p.date&&p.date<=I.today()}),seen=parts.filter(function(p){var x=byTmdb('movie',p.id);return x&&x.st!=='want'});
    return{k:k,name:c.name,n:seen.length,t:parts.length,next:parts.filter(function(p){var x=byTmdb('movie',p.id);return !x||x.st==='want'})[0]}}).filter(function(r){return r&&r.t>1}).sort(function(a,b){return (a.n===a.t)-(b.n===b.t)||b.n/b.t-a.n/a.t});
  if(!rows.length)return '';
  return '<div class="card"><div class="label" style="margin-bottom:6px">Серии фильмов</div>'+rows.map(function(r){return '<div class="row'+(r===rows[0]?' first':'')+'"><span style="min-width:0">'+esc(r.name.replace(/\s*\(Коллекция\)|\s*— Коллекция|\s*Коллекция$/i,''))+(r.next?'<br><small>Следующий: '+esc(r.next.title)+'</small>':'')+'</span><b class="num'+(r.n===r.t?' pos':'')+'">'+r.n+' из '+r.t+'</b></div>'}).join('')+'</div>'}
var collBusy=false;
function loadColls(ids){if(collBusy)return;collBusy=true;var d=D();Promise.all(ids.map(function(id){return tmdb('/collection/'+id).then(function(j){d.colls[id]={at:Date.now(),name:j.name,parts:(j.parts||[]).map(function(p){return{id:p.id,title:p.title,date:p.release_date||''}}).sort(function(a,b){return a.date<b.date?-1:1})}}).catch(function(){d.colls[id]={at:Date.now(),name:'',parts:[]}})}))
  .then(function(){collBusy=false;save();I.render()})}
function yearReview(S,V){if(S.length<3)return '';
  var best=S.filter(function(x){return x.my}).sort(function(a,b){return b.my-a.my||(b.r.imdb||0)-(a.r.imdb||0)})[0];
  var g=count(S,function(x){return x.genres})[0],w=count(V,function(o){return o.v.with||[]})[0],pl=count(V,function(o){return o.v.where?[o.v.where]:[]})[0];
  var ac={};S.forEach(function(x){x.cast.slice(0,10).forEach(function(c){ac[c.name]=(ac[c.name]||0)+1})});var a=Object.keys(ac).sort(function(p,q){return ac[q]-ac[p]})[0];
  var avg=S.filter(function(x){return x.my}),av=avg.length?avg.reduce(function(s,x){return s+x.my},0)/avg.length:null;
  var li=[];if(best)li.push(['trophy','Лучшее',best.title+' — '+best.my+'/10']);if(g)li.push(['clapperboard','Любимый жанр',g.k]);if(a&&ac[a]>1)li.push(['star','Чаще всего на экране',a+' — '+ac[a]+' '+I.plural(ac[a],'фильм','фильма','фильмов')]);
  if(w)li.push(['users','Чаще всего вместе с',w.k]);if(pl)li.push(['map-pin','Чаще всего',pl.k]);if(av)li.push(['medal','Средняя оценка',av.toFixed(1).replace('.',',')]);
  return '<div class="card"><h3>Итоги '+UI.my+' года</h3>'+li.map(function(r){return '<div class="row yrow'+(r===li[0]?' first':'')+'"><span class="muted">'+ic(r[0])+r[1]+'</span><b>'+esc(r[2])+'</b></div>'}).join('')+'</div>'}

/* ---------- действия списка ---------- */
A.mvTab=function(a){UI.mv=a;UI.mf={}};
A.mvSort=function(a){UI.ms=a};
A.mvQ=function(v){UI.mq=v;var el=document.activeElement;I.render();var inp=document.querySelector('[data-k=mq]');if(inp){inp.focus();inp.setSelectionRange(v.length,v.length)}return 'none'};
A.mfClear=function(k){delete UI.mf[k]};
A.mfGo=function(a){var i=a.indexOf(':'),k=a.slice(0,i),v=a.slice(i+1);if(k==='with'&&v==='Один')return 'none';UI.mf={};UI.mf[k]=v;UI.mv='seen'};
A.myear=function(a){UI.my=a};
A.mvFilter=function(){I.open({m:'movies',k:'filter'});return 'none'};
A.mfSet=function(a){var i=a.indexOf(':'),k=a.slice(0,i),v=a.slice(i+1);if(UI.mf[k]===v)delete UI.mf[k];else UI.mf[k]=v;I.render();return 'ov'};
function filterSheet(){var st=UI.mv==='want'?'want':'seen',L=D().items.filter(function(x){return st==='want'?x.st==='want':x.st!=='want'});
  var grp=function(title,k,vals,lab){if(!vals.length)return '';return '<div class="field"><span class="label">'+title+'</span><div class="chips">'+vals.map(function(v){return '<button class="chip'+(String(UI.mf[k])===String(v)?' on':'')+'" data-act="mfSet" data-a="'+k+':'+esc(v)+'">'+esc(lab?lab(v):v)+'</button>'}).join('')+'</div></div>'};
  var c=function(f){return count(L,f).map(function(r){return r.k})};
  return '<div class="shead"><h2>Фильтры</h2><button class="icon" data-act="ovClose">'+ic('x')+'</button></div>'+
    grp('Тип','kind',['movie','tv'],function(v){return v==='tv'?'Сериалы':'Фильмы'})+
    grp('Жанр','genre',c(function(x){return x.genres}))+
    grp('Десятилетие','dec',c(function(x){var d=decade(yearOf(x));return d?[d]:[]}).sort().reverse(),function(v){return v+'-е'})+
    grp('Страна','country',c(function(x){return x.countries}),cname)+
    (st==='seen'?grp('С кем','with',c(function(x){var s={};x.views.forEach(function(v){(v.with||[]).forEach(function(n){s[n]=1})});return Object.keys(s)}))+
    grp('Где','where',c(function(x){var s={};x.views.forEach(function(v){if(v.where)s[v.where]=1});return Object.keys(s)}))+
    '<div class="field"><div class="chips"><button class="chip'+(UI.mf.fav?' on':'')+'" data-act="mfSet" data-a="fav:1">♥ Только любимые</button></div></div>':'')+
    '<button class="btn block mt2" data-act="ovClose">Показать</button>';
}

/* ---------- добавление: поиск, ссылка, список ---------- */
A.mvAdd=function(){I.open({m:'movies',k:'add',full:true});setTimeout(function(){var i=document.querySelector('[data-k=addq]');if(i)i.focus()},80);return 'none'};
var sT=null;
A.addQ=function(v){clearTimeout(sT);var o=UI.ov;v=String(v||'').trim();if(v.length<2){o.res=null;o.err=null;return 'ov'}
  sT=setTimeout(function(){o.loading=true;var p=isLink(v)?fromLink(v):search(v);if(!p){o.loading=false;return}
    p.then(function(r){if(UI.ov!==o)return;o.res=r;o.err=null},function(e){o.err=e.message}).then(function(){o.loading=false;if(UI.ov===o){I.renderOv(false);var inp=document.querySelector('[data-k=addq]');if(inp){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length)}}})},isLink(v)?50:400);return 'none'};
A.addPaste=function(){if(!navigator.clipboard||!navigator.clipboard.readText){I.toast('Вставьте ссылку в поле поиска');return 'none'}
  navigator.clipboard.readText().then(function(t){t=(t||'').trim();if(!t)return;var lines=t.split(/\n/).filter(function(s){return s.trim()});
    if(lines.length>2&&!isLink(t)){I.open({m:'movies',k:'bulk',full:true,text:t});return}
    UI.d.addq=t;A.addQ(t);I.renderOv(false)},function(){I.toast('Нет доступа к буферу — вставьте вручную')});return 'none'};
A.addPick=function(i){var o=UI.ov,r=o.res[+i];o.pick=r;o.st=r.date&&r.date>I.today()?'want':'seen';o.my=null;o.with=[];o.where=D().where[0]||'Дома';o.date=I.today();o.review='';return 'ov'};
A.addBack=function(){UI.ov.pick=null;return 'ov'};
A.addSt=function(a){UI.ov.st=a;return 'ov'};
A.addMy=function(a){UI.ov.my=UI.ov.my===+a?null:+a;return 'ov'};
A.addWith=function(n){var o=UI.ov.edit||UI.ov;o.with=o.with||[];var i=o.with.indexOf(n);if(i>=0)o.with.splice(i,1);else o.with.push(n);return 'ov'};
A.addWhere=function(n){var o=UI.ov.edit||UI.ov;o.where=o.where===n?'':n;return 'ov'};
A.addNewWith=function(v){v=String(v||'').trim();if(!v)return 'none';var o=UI.ov.edit||UI.ov;o.with=o.with||[];if(o.with.indexOf(v)<0)o.with.push(v);var d=D();if(d.with.indexOf(v)<0)d.with.unshift(v);UI.d.neww='';return 'ov'};
A.addNewWhere=function(v){v=String(v||'').trim();if(!v)return 'none';var o=UI.ov.edit||UI.ov;o.where=v;var d=D();if(d.where.indexOf(v)<0)d.where.unshift(v);UI.d.newp='';return 'ov'};
A.addSave=function(){var o=UI.ov,r=o.pick;
  var date=I.draft('adate',o.date),review=I.draft('areview','');
  var view=o.st==='want'?null:{date:date,with:o.with.slice(),where:o.where||''};
  var extra={};if(o.st!=='want'){if(o.my)extra.my=o.my;if(review.trim())extra.review=review.trim()}
  if(o.st==='watching'){extra.st='watching';extra.prog={s:1,e:1}}
  var x=addItem(r,o.st==='watching'?'watching':o.st,o.st==='seen'?view:null,extra);
  if(o.st==='want'&&r.date>I.today())x.wasFuture=true;
  save();I.toast(o.st==='want'?'Добавил в «Хочу»':'Сохранено');
  if(o.cont){o.pick=null;o.res=null;UI.d={};I.renderOv(false);setTimeout(function(){var i=document.querySelector('[data-k=addq]');if(i)i.focus()},60);I.render();return 'none'}
  I.close();UI.mv=o.st==='want'?'want':'seen';I.render();return 'none'};
A.addManual=function(){var o=UI.ov,t=String(I.draft('addq','')).trim();if(!t)return 'none';var m=t.match(/^(.*?)[\s,(]*((?:19|20)\d\d)\)?\s*$/);
  o.res=[{kind:'movie',tmdb:null,title:m&&m[1].trim()?m[1].trim():t,year:m&&m[1].trim()?+m[2]:null,date:'',poster:null}];return A.addPick(0)};
function viewForm(o,isNew,noRate){
  var d=D(),h='';
  if(isNew)h+='<div class="field"><div class="seg"><button class="'+(o.st==='seen'?'on':'')+'" data-act="addSt" data-a="seen">Смотрел</button><button class="'+(o.st==='want'?'on':'')+'" data-act="addSt" data-a="want">Хочу</button>'+(o.pick.kind==='tv'?'<button class="'+(o.st==='watching'?'on':'')+'" data-act="addSt" data-a="watching">Смотрю</button>':'')+'</div></div>';
  if(o.st==='want')return h;
  if(!noRate)h+='<div class="field"><span class="label">Моя оценка</span><div class="ratepick">'+[1,2,3,4,5,6,7,8,9,10].map(function(n){return '<button class="r'+n+' '+(o.my===n?'on':'')+'" data-act="addMy" data-a="'+n+'">'+n+'</button>'}).join('')+'</div></div>';
  h+='<div class="field"><span class="label">Когда</span><input class="in" type="date" data-k="adate" value="'+esc(I.draft('adate',o.date))+'" max="'+I.today()+'"></div>';
  h+='<div class="field"><span class="label">С кем</span><div class="chips">'+d.with.slice(0,14).map(function(n){return '<button class="chip'+(o.with.indexOf(n)>=0?' on':'')+'" data-act="addWith" data-a="'+esc(n)+'">'+esc(n)+'</button>'}).join('')+
    '<input class="in" style="width:140px;height:34px;border-radius:999px" placeholder="+ имя" data-k="neww" data-enter="addNewWith" value="'+esc(I.draft('neww',''))+'"></div><p class="small" style="margin-top:6px">Никого не выбрали — значит, один.</p></div>';
  h+='<div class="field"><span class="label">Где</span><div class="chips">'+d.where.slice(0,10).map(function(n){return '<button class="chip'+(o.where===n?' on':'')+'" data-act="addWhere" data-a="'+esc(n)+'">'+esc(n)+'</button>'}).join('')+
    '<input class="in" style="width:150px;height:34px;border-radius:999px" placeholder="+ место" data-k="newp" data-enter="addNewWhere" value="'+esc(I.draft('newp',''))+'"></div></div>';
  if(isNew)h+='<div class="field"><span class="label">Отзыв</span><textarea class="in" data-k="areview" placeholder="Что понравилось, что нет…">'+esc(I.draft('areview',''))+'</textarea></div>';
  return h;
}
function addSheet(o){
  var h='';
  if(o.pick){var r=o.pick;
    h+='<div class="shead"><button class="icon" data-act="addBack">'+ic('chevron-left')+'</button><h2>'+esc(r.title)+'</h2><button class="icon" data-act="ovClose">'+ic('x')+'</button></div>';
    h+='<div class="pick">'+posterH(r,'md')+'<div><div class="meta" style="margin-top:0">'+[r.year,kindName(r),r.orig&&r.orig!==r.title?r.orig:''].filter(Boolean).map(esc).join(' · ')+'</div>'+(r.overview?'<p class="small" style="display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden">'+esc(r.overview)+'</p>':'')+'</div></div>';
    var ex=byTmdb(r.kind,r.tmdb);if(ex)h+='<div class="warnbox mt">Уже есть в списке «'+(ex.st==='want'?'Хочу':'Смотрел')+'». '+(ex.st!=='want'?'Сохраните — добавится ещё один просмотр.':'')+'</div>';
    h+=viewForm(o,true);
    h+='<div class="btns mt2"><button class="btn" data-act="addSave">Сохранить</button><button class="btn ghost" data-act="addSaveCont">Ещё один</button></div>';
    return h;
  }
  h+='<div class="shead"><h2>Добавить</h2><button class="icon" data-act="ovClose">'+ic('x')+'</button></div>';
  if(!hasKey())h+='<div class="warnbox" style="margin-bottom:10px">Без ключа TMDB поиск не работает — можно добавить вручную. <button class="link" style="padding:0;color:inherit" data-act="setGo" data-a="movies:keys">Подключить</button></div>';
  h+='<input class="in" data-k="addq" data-live="addQ" placeholder="Название или ссылка IMDb / Кинопоиск" value="'+esc(I.draft('addq',''))+'" autocomplete="off" enterkeyhint="search">';
  h+='<div class="chips mt"><button class="chip" data-act="addPaste">'+ic('clipboard-paste')+'Вставить</button><button class="chip" data-act="mvBulk">'+ic('list')+'Вставить список</button></div>';
  if(o.loading&&!o.res)h+='<p class="small">Ищу…</p>';
  if(o.err)h+='<p class="small neg">'+esc(o.err)+'</p>';
  if(o.res)h+=o.res.length?'<div class="mt">'+o.res.map(function(r,i){var ex=byTmdb(r.kind,r.tmdb);return '<button class="mrow" data-act="addPick" data-a="'+i+'">'+posterH(r)+'<span class="mt0"><b>'+esc(r.title)+'</b><span>'+[r.year,kindName(r),r.orig&&r.orig!==r.title?r.orig:''].filter(Boolean).map(esc).join(' · ')+'</span>'+(ex?'<span class="rates"><span class="tag acc">'+(ex.st==='want'?'в «Хочу»':'уже смотрели')+'</span></span>':'')+'</span>'+ic('plus')+'</button>'}).join('')+'</div>':'<p class="small">Ничего не найдено. Попробуйте оригинальное название или год: «Начало 2010».</p>';
  var q=String(I.draft('addq','')).trim();
  if(q.length>1&&(!hasKey()||o.res&&!o.res.length))h+='<button class="btn ghost block mt2" data-act="addManual">Добавить «'+esc(q)+'» вручную</button>';
  return h;
}
A.addSaveCont=function(){UI.ov.cont=true;return A.addSave()};
A.setGo=function(a){I.close();UI.tab='set';UI.sv=a};

/* вставка списка (#18): каждая строка — название, можно с годом и оценкой «8/10» */
function parseLine(s){
  /* пометки в строке: [хочу] / «нужно посмотреть» — в «Хочу», [кинотеатр] — где смотрели; колонки через Tab: название, оценка */
  var st=null,where='',m0;
  if(/\t/.test(s)){var cols=s.split('\t').map(function(c){return c.trim()});s=cols[0]+cols.slice(1).map(function(c){return /^\d{1,2}$/.test(c)?' — '+c:/^(хочу|нужно посмотреть|посмотреть)$/i.test(c)?' [хочу]':''}).join('')}
  while((m0=s.match(/\s*[\[(](хочу|нужно посмотреть|кинотеатр|кино)[\])]\s*|\s+(нужно посмотреть|хочу посмотреть)\s*$/i))){var w=(m0[1]||m0[2]).toLowerCase();if(/кино/.test(w))where='Кинотеатр';else st='want';s=s.slice(0,m0.index)+' '+s.slice(m0.index+m0[0].length)}
  s=s.trim().replace(/^[\s\-–—•*·>]*\d{1,3}[.)]\s*/,'').replace(/^[\s\-–—•*·>]+/,'').replace(/^(\p{Extended_Pictographic}|️|‍|\s)+/u,'').trim();
  var r=null,m;
  if((m=s.match(/[\s,–—\-:|]*(\d{1,2}(?:[.,]\d)?)\s*\/\s*10\s*$/))){r=Math.round(parseFloat(m[1].replace(',','.')));s=s.slice(0,m.index)}
  else if((m=s.match(/\s[–—\-:|]\s*(\d{1,2})\s*$/))&&+m[1]>=1&&+m[1]<=10){r=+m[1];s=s.slice(0,m.index)}
  s=s.replace(/(\p{Extended_Pictographic}|️|‍)+/gu,'').replace(/[\s,–—\-:|]+$/,'').trim();
  var tv=/(^|[^\p{L}])(сериал|series|сезон|season)(?=$|[^\p{L}])/iu.test(s);s=s.replace(/\(\s*(сериал|series)\s*\)|(^|\s)(сериал|series)(?=\s|$)/giu,' ').replace(/\s+/g,' ').trim();
  return s?{q:s,my:r&&r>=1&&r<=10?r:null,tv:tv,st:st,where:where}:null;
}
A.mvBulk=function(){I.open({m:'movies',k:'bulk',full:true});return 'none'};
A.bulkFind=function(){var o=UI.ov,t=I.draft('bulk',o.text||'');o.text=t;
  var lines=t.split(/\n/).map(parseLine).filter(Boolean).slice(0,200);if(!lines.length)return 'none';
  if(!hasKey()){I.toast('Нужен ключ TMDB');return 'none'}
  o.rows=lines.map(function(l){return{q:l.q,my:l.my,tv:l.tv,st:l.st,where:l.where,res:null,i:0,skip:false,loading:true}});o.st=o.st||'seen';o.when=o.when||'year';
  var i=0;(function next(){if(UI.ov!==o||i>=o.rows.length)return;var row=o.rows[i++];
    search(row.q).then(function(res){if(row.tv)res.sort(function(a,b){return (b.kind==='tv')-(a.kind==='tv')});row.res=res;row.skip=!res.length},function(){row.res=[];row.skip=true}).then(function(){row.loading=false;if(UI.ov===o)I.renderOv(false);setTimeout(next,60)})})();
  return 'ov'};
A.bulkAlt=function(i){var r=UI.ov.rows[+i];if(r.res&&r.res.length>1)r.i=(r.i+1)%Math.min(r.res.length,6);return 'ov'};
A.bulkSkip=function(i){var r=UI.ov.rows[+i];r.skip=!r.skip;return 'ov'};
A.bulkSt=function(a){UI.ov.st=a;return 'ov'};
A.bulkWhen=function(a){UI.ov.when=a;return 'ov'};
A.bulkSave=function(){var o=UI.ov,n=0,y=I.today().slice(0,4),date=o.when==='today'?I.today():o.when==='date'?I.draft('bdate',I.today()):y+'-01-01';
  o.rows.forEach(function(r){if(r.skip||!r.res||!r.res.length)return;var res=r.res[r.i];if((r.st||o.st)==='want'){var x=addItem(res,'want');if(res.date>I.today())x.wasFuture=true}
    else{addItem(res,'seen',{date:date,approx:o.when==='year',with:[],where:r.where||''},r.my?{my:r.my}:null);if(r.where)remember({where:r.where})}n++});
  I.close();UI.mv=o.st==='want'?'want':'seen';I.toast('Добавлено: '+n);I.render();return 'none'};
function bulkSheet(o){
  var h='<div class="shead"><h2>Вставить список</h2><button class="icon" data-act="ovClose">'+ic('x')+'</button></div>';
  if(!o.rows){
    h+='<p class="small" style="margin-top:0">Вставьте список из Telegram или заметок — по одному фильму в строке. Можно с годом и оценкой: «Начало 2010 — 9/10». Пометки в строке: <b>[хочу]</b> — в «Хочу посмотреть», <b>[кинотеатр]</b> — смотрели в кино.</p>';
    h+='<textarea class="in mt" style="min-height:240px" data-k="bulk" placeholder="Интерстеллар 9/10&#10;Дюна 2 — 8&#10;Во все тяжкие (сериал)">'+esc(I.draft('bulk',o.text||''))+'</textarea>';
    h+='<button class="btn block mt2" data-act="bulkFind">'+ic('search')+'Найти фильмы</button>';
    return h;
  }
  var ok=o.rows.filter(function(r){return !r.skip&&r.res&&r.res.length}).length,ld=o.rows.filter(function(r){return r.loading}).length;
  h+='<div class="seg"><button class="'+(o.st==='seen'?'on':'')+'" data-act="bulkSt" data-a="seen">Смотрел</button><button class="'+(o.st==='want'?'on':'')+'" data-act="bulkSt" data-a="want">Хочу посмотреть</button></div>';
  if(o.st==='seen')h+='<div class="field"><span class="label">Когда смотрел</span><div class="chips"><button class="chip'+(o.when==='year'?' on':'')+'" data-act="bulkWhen" data-a="year">В этом году, дата неважна</button><button class="chip'+(o.when==='today'?' on':'')+'" data-act="bulkWhen" data-a="today">Сегодня</button><button class="chip'+(o.when==='date'?' on':'')+'" data-act="bulkWhen" data-a="date">Выбрать дату</button></div>'+
    (o.when==='date'?'<input class="in mt" type="date" data-k="bdate" value="'+esc(I.draft('bdate',I.today()))+'" max="'+I.today()+'">':'')+'</div>';
  h+='<p class="small">Нажмите на фильм, если нашёлся не тот, — покажу следующий вариант. '+(ld?'Ищу… осталось '+ld:'')+'</p>';
  h+='<div class="bulk">'+o.rows.map(function(r,i){var res=r.res&&r.res[r.i];
    return '<div class="mrow'+(r.skip?' dim':'')+'">'+(res?'<button style="border:0;background:none;padding:0" data-act="bulkAlt" data-a="'+i+'">'+posterH(res)+'</button>':'<span class="poster">'+ic(r.loading?'hourglass':'x')+'</span>')+
      '<span class="mt0" data-act="bulkAlt" data-a="'+i+'"><span class="q">«'+esc(r.q)+'»'+(r.my?' · '+r.my+'/10':'')+(r.st==='want'?' · хочу':'')+(r.where?' · '+esc(r.where.toLowerCase()):'')+'</span><b>'+(res?esc(res.title):r.loading?'ищу…':'не найдено')+'</b>'+(res?'<span>'+[res.year,kindName(res)].filter(Boolean).join(' · ')+(r.res.length>1?' · вариант '+(r.i+1)+' из '+Math.min(r.res.length,6):'')+'</span>':'')+'</span>'+
      '<button class="icon" data-act="bulkSkip" data-a="'+i+'">'+ic(r.skip?'plus':'x')+'</button></div>'}).join('')+'</div>';
  h+='<button class="btn block mt2" data-act="bulkSave"'+(ok&&!ld?'':' disabled')+'>Добавить '+ok+'</button>';
  return h;
}

/* ---------- карточка фильма ---------- */
A.mvOpen=function(id){var x=byId(id);if(!x)return 'none';if(x.kind==='tv'&&x.knownS!=null&&x.nSeasons>x.knownS){x.knownS=x.nSeasons;save()}
  I.open({m:'movies',k:'item',id:id,full:true});details(x);I.render();return 'none'};
A.mvRel=function(id){var x=byId(id);if(x){x.relSeen=x.date;save()}return A.mvOpen(id)};
function itemSheet(o){
  var x=byId(o.id);if(!x)return '';
  if(o.edit)return editViewSheet(o,x);
  if(o.meta)return metaSheet(o,x);
  var r=x.r,h='<div class="shead"><span></span><button class="icon" data-act="ovClose">'+ic('x')+'</button></div>';
  var meta=[yearOf(x),x.kind==='tv'?(x.nSeasons?x.nSeasons+' '+I.plural(x.nSeasons,'сезон','сезона','сезонов'):'сериал'):'',x.runtime?(x.kind==='tv'?'серия ':'')+dur(x.runtime):'',x.countries.slice(0,2).map(cname).join(', ')].filter(Boolean).join(' · ');
  h+='<div class="mhead">'+posterH(x,'lg')+'<div class="mi"><h2>'+esc(x.title)+'</h2>'+(x.orig&&x.orig!==x.title?'<div class="orig">'+esc(x.orig)+'</div>':'')+
    '<div class="meta">'+esc(meta)+'</div><div class="meta">'+esc(x.genres.join(', '))+'</div>'+(x.dir.length?'<div class="meta">'+(x.kind==='tv'?'Создатели':'Режиссёр')+': '+x.dir.slice(0,2).map(function(p){return '<a href="#" data-act="mvPerson" data-a="'+p.id+'" style="color:inherit">'+esc(p.name)+'</a>'}).join(', ')+'</div>':'')+
    '<div class="chips mt"><button class="chip'+(x.fav?' on':'')+'" data-act="mvFav" data-a="'+x.id+'">♥ '+(x.fav?'Любимое':'В любимые')+'</button>'+(x.trailer?'<a class="chip" href="https://www.youtube.com/watch?v='+esc(x.trailer)+'" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">'+ic('play')+'Трейлер</a>':'')+'</div></div></div>';
  /* рейтинги */
  var rb=[];if(x.my)rb.push('<div class="rt mine s'+x.my+'"><span class="lg">★ Моя</span><b>'+x.my+'<small>/10</small></b></div>');
  if(r.imdb)rb.push('<div class="rt"><span class="lg rt-imdb">IMDb</span><b>'+n1(r.imdb)+'</b></div>');
  if(r.rt!=null)rb.push('<div class="rt" data-tip="Rotten Tomatoes — доля положительных рецензий критиков"><span class="lg plain">'+(r.rt>=60?RT_F:RT_R)+'Tomatoes</span><b>'+r.rt+'<small>%</small></b></div>');
  if(r.meta!=null)rb.push('<div class="rt"><span class="lg '+mcC(r.meta)+'" style="color:#fff">Metacritic</span><b>'+r.meta+'</b></div>');
  if(r.kp)rb.push('<div class="rt"><span class="lg plain">'+KP_L+'Кинопоиск</span><b>'+n1(r.kp)+'</b></div>');
  if(!r.imdb&&r.tmdb)rb.push('<div class="rt"><span class="lg rt-tmdb">TMDB</span><b>'+n1(r.tmdb)+'</b></div>');
  if(rb.length)h+='<div class="rbox">'+rb.join('')+'</div>';
  if(r.votes)h+='<p class="small">IMDb: '+r.votes.toLocaleString('ru-RU')+' голосов'+(x.awards?' · '+esc(x.awards):'')+'</p>';
  if(busy[x.id])h+='<p class="small">Загружаю данные…</p>';else if(x.err)h+='<p class="small neg">'+esc(x.err)+'</p>';
  /* действия по статусу */
  if(x.st==='want')h+='<div class="btns mt2"><button class="btn" data-act="mvSeenNow" data-a="'+x.id+'">'+ic('check')+'Посмотрел</button>'+(x.kind==='tv'?'<button class="btn ghost" data-act="mvWatch" data-a="'+x.id+'">Начал смотреть</button>':'')+'</div>';
  else{
    h+='<div class="field"><span class="label">Моя оценка</span><div class="ratepick">'+[1,2,3,4,5,6,7,8,9,10].map(function(n){return '<button class="r'+n+' '+(x.my===n?'on':'')+'" data-act="mvMy" data-a="'+x.id+':'+n+'">'+n+'</button>'}).join('')+'</div></div>';
    if(x.kind==='tv')h+=tvBlock(x);
    h+='<div class="field"><span class="label">Мой отзыв</span><textarea class="in" data-chg="mvReview" data-a="'+x.id+'" placeholder="Что понравилось, что нет…">'+esc(x.review||'')+'</textarea></div>';
    h+='<div class="field"><span class="label">Просмотры</span>'+(x.views.length?x.views.slice().sort(function(a,b){return a.date<b.date?1:-1}).map(function(v){
      return '<div class="row'+(v===x.views[0]?'':'')+'" style="padding:9px 0"><span style="min-width:0"><b style="font-weight:600">'+(v.approx?String(v.date).slice(0,4)+' год':I.dmy(v.date))+'</b><br><small>'+esc([(v.with&&v.with.length?'с '+v.with.join(', '):'один'),v.where].filter(Boolean).join(' · '))+'</small></span><span style="display:flex;gap:2px"><button class="icon" data-act="vEdit" data-a="'+v.id+'">'+ic('pencil')+'</button><button class="icon" data-act="vDel" data-a="'+v.id+'">'+ic('trash-2')+'</button></span></div>'}).join(''):'<p class="small" style="margin:0">Нет записей</p>')+
      '<button class="btn ghost block mt" data-act="vAdd">'+ic('plus')+(x.views.length?'Посмотрел ещё раз':'Добавить просмотр')+'</button></div>';
  }
  /* коллекция */
  if(x.coll){var c=D().colls[x.coll.id];if(!c&&hasKey())loadColls([x.coll.id]);
    if(c&&c.parts.length>1){var seen=c.parts.filter(function(p){var y=byTmdb('movie',p.id);return y&&y.st!=='want'}).length;
      h+='<div class="field"><span class="label">'+esc(c.name)+' — посмотрено '+seen+' из '+c.parts.length+'</span>'+c.parts.map(function(p){var y=byTmdb('movie',p.id);
        return '<div class="row" style="padding:7px 0"><span>'+esc(p.title)+' <small>'+(p.date?p.date.slice(0,4):'')+'</small></span>'+(y&&y.st!=='want'?'<span class="pos">'+ic('check')+'</span>':y?'<span class="tag acc">в «Хочу»</span>':'<button class="chip" data-act="collWant" data-a="'+p.id+'">Хочу</button>')+'</div>'}).join('')+'</div>'}}
  /* актёры */
  if(x.cast.length)h+='<div class="field"><span class="label">В ролях</span><div class="people">'+x.cast.slice(0,15).map(function(p){var n=seenWith(p.id);return '<button class="person" data-act="mvPerson" data-a="'+p.id+'">'+phH(p.pic,'ph')+'<b>'+esc(p.name)+'</b><span>'+(n>1?'у вас '+n+' '+I.plural(n,'фильм','фильма','фильмов'):esc(p.ch||''))+'</span></button>'}).join('')+'</div></div>';
  if(x.overview)h+='<div class="field"><span class="label">О '+(x.kind==='tv'?'сериале':'фильме')+'</span><p style="margin:0;font-size:15px;line-height:1.5">'+esc(x.overview)+'</p></div>';
  h+='<div class="btns mt2"><button class="btn ghost" data-act="mvMeta">'+ic('pencil')+'Исправить</button><button class="btn ghost" data-act="mvRefresh" data-a="'+x.id+'"'+(hasKey()&&x.tmdb?'':' disabled')+'>'+ic('refresh-cw')+'Обновить</button></div>';
  if(x.st!=='want'&&x.kind==='movie')h+='<button class="btn ghost block mt" data-act="mvToWant" data-a="'+x.id+'">Перенести в «Хочу»</button>';
  h+='<button class="btn ghost danger block mt" data-act="mvDel" data-a="'+x.id+'">'+ic('trash-2')+'Удалить</button>';
  if(x.tmdb)h+='<p class="small" style="text-align:center"><a href="https://www.themoviedb.org/'+x.kind+'/'+x.tmdb+'" target="_blank" rel="noopener" style="color:inherit">TMDB</a>'+(x.imdb?' · <a href="https://www.imdb.com/title/'+x.imdb+'/" target="_blank" rel="noopener" style="color:inherit">IMDb</a>':'')+(x.kpId?' · <a href="https://www.kinopoisk.ru/film/'+x.kpId+'/" target="_blank" rel="noopener" style="color:inherit">Кинопоиск</a>':'')+'</p>';
  return h;
}
function seenWith(pid){return D().items.filter(function(x){return x.st!=='want'&&x.cast.some(function(c){return c.id===pid})}).length}
function tvBlock(x){var h='';
  if(x.st==='watching'){var p=x.prog||{s:1,e:0};h+='<div class="field"><span class="label">Где остановился</span><div class="prog">Сезон <input class="in" inputmode="numeric" data-chg="progSet" data-a="s" value="'+p.s+'"> серия <input class="in" inputmode="numeric" data-chg="progSet" data-a="e" value="'+p.e+'"><button class="btn sm ghost" data-act="mvEp" data-a="'+x.id+'">+1</button></div>'+
    (x.nextEp&&x.nextEp.air?'<p class="small">Следующая серия ('+x.nextEp.s+'×'+x.nextEp.e+') — '+I.dmy(x.nextEp.air)+'</p>':'')+'<button class="btn ghost block mt" data-act="mvDone" data-a="'+x.id+'">'+ic('check')+'Досмотрел</button></div>'}
  else h+='<button class="btn ghost block mt" data-act="mvWatch" data-a="'+x.id+'">Смотрю сейчас</button>';
  if(x.seasons&&x.seasons.length)h+='<div class="field seasons"><span class="label">Оценки сезонов</span>'+x.seasons.map(function(s){var v=x.sr[s.n];
    return '<div class="row'+(s===x.seasons[0]?' first':'')+'"><span>'+s.n+' сезон<br><small>'+(s.eps||'?')+' сер. · '+(s.air?s.air.slice(0,4):'')+'</small></span><span class="srate">'+[5,6,7,8,9,10].map(function(n){return '<button class="'+(v===n?'on':'')+'" data-act="srSet" data-a="'+s.n+':'+n+'">'+n+'</button>'}).join('')+'</span></div>'}).join('')+'<p class="small">Оценки от 1 до 4 — в общей оценке сериала выше.</p></div>';
  return h}
function cur(){return byId(UI.ov&&UI.ov.id)}
A.mvMy=function(a){var p=a.split(':'),x=byId(p[0]);x.my=x.my===+p[1]?null:+p[1];x.u=Date.now();save();I.render();return 'ov'};
A.mvFav=function(id){var x=byId(id);x.fav=!x.fav;save();I.render();return 'ov'};
A.mvReview=function(v,el){var x=byId(el.dataset.a);x.review=String(v).trim();save();return 'none'};
A.mvRefresh=function(id){var x=byId(id);x.at=0;x.rAt=0;details(x,true);return 'ov'};
A.mvDel=function(id){var x=byId(id);if(!confirm('Удалить «'+x.title+'»?'))return 'none';D().items=D().items.filter(function(y){return y.id!==id});D().del['m:'+id]=Date.now();save();I.close();I.render();return 'none'};
A.mvToWant=function(id){var x=byId(id);x.st='want';save();I.render();return 'ov'};
A.mvSeenNow=function(id,el,e){if(e)e.stopPropagation();var x=byId(id);if(!UI.ov||UI.ov.id!==id)I.open({m:'movies',k:'item',id:id,full:true});UI.ov.edit={vid:null,date:I.today(),with:[],where:D().where[0]||'',my:x.my,seenNow:true};I.renderOv(false);return 'none'};
A.mvWatch=function(id){var x=byId(id);x.st='watching';x.prog=x.prog||{s:1,e:0};save();I.render();return 'ov'};
A.mvDone=function(id){var x=byId(id);x.st='seen';if(!x.views.length)x.views.push({id:I.newId(),date:I.today(),with:[],where:''});save();I.render();return 'ov'};
A.mvEp=function(id){var x=byId(id),p=x.prog||{s:1,e:0},s=(x.seasons||[]).filter(function(y){return y.n===p.s})[0];p.e++;if(s&&s.eps&&p.e>s.eps&&(x.seasons||[]).some(function(y){return y.n===p.s+1})){p.s++;p.e=1}x.prog=p;x.u=Date.now();save();I.toast(p.s+' сезон, '+p.e+' серия');I.render();return 'ov'};
A.progSet=function(v,el){var x=cur(),n=Math.max(0,parseInt(v,10)||0);x.prog=x.prog||{s:1,e:0};x.prog[el.dataset.a]=n;save();I.render();return 'ov'};
A.srSet=function(a){var x=cur(),p=a.split(':');x.sr[p[0]]=x.sr[p[0]]===+p[1]?undefined:+p[1];if(x.sr[p[0]]===undefined)delete x.sr[p[0]];save();return 'ov'};
A.collWant=function(tid){var x=cur(),c=D().colls[x.coll.id],p=c.parts.filter(function(y){return String(y.id)===tid})[0];addItem({kind:'movie',tmdb:p.id,title:p.title,date:p.date,year:p.date?+p.date.slice(0,4):null},'want');I.toast('Добавил в «Хочу»');return 'ov'};
/* просмотр: добавить / изменить */
A.vAdd=function(){var x=cur();UI.ov.edit={vid:null,date:I.today(),with:[],where:D().where[0]||''};return 'ov'};
A.vEdit=function(vid){var x=cur(),v=x.views.filter(function(y){return y.id===vid})[0];UI.ov.edit={vid:vid,date:v.date,approx:v.approx,with:(v.with||[]).slice(),where:v.where||''};UI.d={};return 'ov'};
A.vDel=function(vid){var x=cur();if(!confirm('Удалить этот просмотр?'))return 'none';x.views=x.views.filter(function(y){return y.id!==vid});save();I.render();return 'ov'};
A.vCancel=function(){UI.ov.edit=null;UI.d={};return 'ov'};
A.vSave=function(){var x=cur(),e=UI.ov.edit,date=I.draft('adate',e.date);
  var v={date:date,with:e.with.slice(),where:e.where||''};if(e.approx&&date===e.date)v.approx=true;
  if(e.vid){var o=x.views.filter(function(y){return y.id===e.vid})[0];o.date=v.date;o.with=v.with;o.where=v.where;if(!v.approx)delete o.approx}
  else x.views.push(Object.assign({id:I.newId()},v));
  if(e.seenNow){x.st='seen';if(e.my)x.my=e.my}
  remember(v);x.u=Date.now();save();UI.ov.edit=null;UI.d={};I.render();I.toast('Сохранено');return 'ov'};
A.vMy=function(a){var e=UI.ov.edit;e.my=e.my===+a?null:+a;return 'ov'};
function editViewSheet(o,x){var e=o.edit,d=D();
  var h='<div class="shead"><button class="icon" data-act="vCancel">'+ic('chevron-left')+'</button><h2>'+esc(x.title)+'</h2></div>';
  h+='<div class="label">'+(e.vid?'Изменить просмотр':e.seenNow?'Посмотрел':'Новый просмотр')+'</div>';
  if(e.seenNow)h+='<div class="field"><span class="label">Моя оценка</span><div class="ratepick">'+[1,2,3,4,5,6,7,8,9,10].map(function(n){return '<button class="r'+n+' '+(e.my===n?'on':'')+'" data-act="vMy" data-a="'+n+'">'+n+'</button>'}).join('')+'</div></div>';
  h+=viewForm({st:'seen',with:e.with,where:e.where,date:e.date,pick:x},false,true);
  h+='<button class="btn block mt2" data-act="vSave">Сохранить</button>';
  return h}
/* исправить данные вручную */
A.mvMeta=function(){UI.ov.meta=true;UI.d={};return 'ov'};
A.metaCancel=function(){UI.ov.meta=false;UI.d={};return 'ov'};
A.metaSave=function(){var x=cur(),t=String(I.draft('mt',x.title)).trim(),y=parseInt(I.draft('my_',x.year||''),10),g=String(I.draft('mg',x.genres.join(', '))).split(',').map(function(s){return s.trim()}).filter(Boolean),k=I.draft('mk',x.kind);
  if(t&&t!==x.title){x.title=t;x.lock.title=1}if(y&&y!==x.year){x.year=y;x.lock.year=1}if(g.join()!==x.genres.join()){x.genres=g;x.lock.genres=1}x.kind=k;
  ['imdb','rt','kp'].forEach(function(f){var v=I.draft('mr_'+f,null);if(v===null)return;v=String(v).replace(',','.').trim();x.r[f]=v===''?null:+v});
  x.u=Date.now();save();UI.ov.meta=false;UI.d={};I.render();I.toast('Сохранено');return 'ov'};
function metaSheet(o,x){var r=x.r;
  return '<div class="shead"><button class="icon" data-act="metaCancel">'+ic('chevron-left')+'</button><h2>Исправить</h2></div>'+
    '<p class="small" style="margin-top:0">Исправленное вами не перезапишется при обновлении данных.</p>'+
    '<div class="field"><span class="label">Название</span><input class="in" data-k="mt" value="'+esc(I.draft('mt',x.title))+'"></div>'+
    '<div class="field"><span class="label">Год</span><input class="in" inputmode="numeric" data-k="my_" value="'+esc(I.draft('my_',x.year||''))+'"></div>'+
    '<div class="field"><span class="label">Жанры через запятую</span><input class="in" data-k="mg" value="'+esc(I.draft('mg',x.genres.join(', ')))+'"></div>'+
    '<div class="field"><span class="label">Тип</span><select class="in" data-k="mk"><option value="movie"'+(I.draft('mk',x.kind)==='movie'?' selected':'')+'>Фильм</option><option value="tv"'+(I.draft('mk',x.kind)==='tv'?' selected':'')+'>Сериал</option></select></div>'+
    '<div class="field"><span class="label">Рейтинги: IMDb · Rotten Tomatoes % · Кинопоиск</span><div class="btns"><input class="in" inputmode="decimal" data-k="mr_imdb" value="'+esc(I.draft('mr_imdb',r.imdb!=null?r.imdb:''))+'" placeholder="IMDb"><input class="in" inputmode="numeric" data-k="mr_rt" value="'+esc(I.draft('mr_rt',r.rt!=null?r.rt:''))+'" placeholder="RT %"><input class="in" inputmode="decimal" data-k="mr_kp" value="'+esc(I.draft('mr_kp',r.kp!=null?r.kp:''))+'" placeholder="КП"></div></div>'+
    '<button class="btn block mt2" data-act="metaSave">Сохранить</button>'}

/* ---------- человек: актёр / режиссёр ---------- */
A.mvPerson=function(pid,el,e){if(e)e.preventDefault();pid=+pid;var o={m:'movies',k:'person',pid:pid,full:true,prev:UI.ov&&UI.ov.k==='item'?UI.ov:null};I.open(o);
  if(hasKey())Promise.all([tmdb('/person/'+pid),tmdb('/person/'+pid+'/combined_credits')]).then(function(j){o.info=j[0];
    var all=(j[1].cast||[]).concat((j[1].crew||[]).filter(function(c){return c.job==='Director'}));var seen={};
    o.credits=all.filter(function(c){var k=c.media_type+c.id;if(seen[k]||c.media_type==='tv'&&(c.episode_count||0)<3)return false;seen[k]=1;return true}).map(fromSearch).filter(function(r){return r.title}).sort(function(a,b){return (b.pop||0)-(a.pop||0)}).slice(0,40);
    if(UI.ov===o)I.renderOv(false)}).catch(function(e2){o.err=e2.message;if(UI.ov===o)I.renderOv(false)});
  return 'none'};
A.personBack=function(){var p=UI.ov.prev;UI.ov=p;UI.d={};return 'ov'};
function personSheet(o){
  var mine=D().items.filter(function(x){return x.cast.some(function(c){return c.id===o.pid})||x.dir.some(function(c){return c.id===o.pid})});
  var p=null;mine.forEach(function(x){x.cast.concat(x.dir).forEach(function(c){if(c.id===o.pid)p=p||c})});
  var info=o.info||{},name=info.name||(p&&p.name)||'',pic=info.profile_path||(p&&p.pic);
  var h='<div class="shead">'+(o.prev?'<button class="icon" data-act="personBack">'+ic('chevron-left')+'</button>':'<span></span>')+'<span></span><button class="icon" data-act="ovClose">'+ic('x')+'</button></div>';
  h+='<div style="text-align:center">'+phH(pic,'ph big')+'</div>';
  h+='<h2 style="text-align:center;margin-top:8px">'+esc(name)+'</h2><p class="small" style="text-align:center;margin-top:4px">'+(info.known_for_department==='Directing'?'Режиссёр':'Актёр')+(info.birthday?' · '+info.birthday.slice(0,4)+' г. р.':'')+'</p>';
  h+='<div class="field"><span class="label">Вы смотрели — '+mine.filter(function(x){return x.st!=='want'}).length+'</span>'+(mine.length?mine.map(function(x){return rowH(x)}).join(''):'<p class="small">Пока ничего</p>')+'</div>';
  if(o.err)h+='<p class="small neg">'+esc(o.err)+'</p>';
  if(o.credits){var rest=o.credits.filter(function(r){return !byTmdb(r.kind,r.tmdb)});var td=I.today(),soon=rest.filter(function(r){return r.date>td}),old=rest.filter(function(r){return !(r.date>td)});
    o.sug=rest;
    if(soon.length)h+='<div class="field"><span class="label">Скоро выйдет</span>'+soon.map(function(r){return personRow(r)}).join('')+'</div>';
    h+='<div class="field"><span class="label">Самое известное, что вы ещё не видели</span>'+old.slice(0,15).map(function(r){return personRow(r)}).join('')+'</div>'}
  else if(hasKey())h+='<p class="small">Загружаю фильмографию…</p>';
  return h;
}
function personRow(r){return '<div class="mrow">'+posterH(r)+'<span class="mt0"><b>'+esc(r.title)+'</b><span>'+[r.date&&r.date>I.today()?I.dmy(r.date):r.year,r.kind==='tv'?'сериал':''].filter(Boolean).join(' · ')+'</span></span><button class="btn sm ghost" data-act="personWant" data-a="'+r.kind+':'+r.tmdb+'" style="flex:none">'+ic('plus')+'Хочу</button></div>'}
A.personWant=function(a){var p=a.split(':'),r=(UI.ov.sug||[]).filter(function(x){return x.kind===p[0]&&String(x.tmdb)===p[1]})[0];if(!r)return 'none';var x=addItem(r,'want');if(r.date>I.today())x.wasFuture=true;I.toast('Добавил в «Хочу»');return 'ov'};

/* ---------- «Что посмотреть сегодня?» (#31) ---------- */
A.mvPick=function(){I.open({m:'movies',k:'pick',len:'any',kind:'',genre:''});pickNext();return 'none'};
function pickPool(o){return D().items.filter(function(x){if(x.st!=='want'||x.date&&x.date>I.today())return false;if(o.kind&&x.kind!==o.kind)return false;if(o.genre&&x.genres.indexOf(o.genre)<0)return false;
  if(o.len!=='any'&&x.kind==='movie'&&x.runtime&&x.runtime>+o.len)return false;if(o.len!=='any'&&x.kind==='tv'&&x.runtime&&x.runtime>+o.len)return false;return true})}
function pickNext(){var o=UI.ov,pool=pickPool(o).filter(function(x){return x.id!==o.cur});if(!pool.length)pool=pickPool(o);
  /* чаще — с высоким рейтингом */
  var w=pool.map(function(x){return Math.pow(Math.max(1,(x.r.imdb||x.r.tmdb||6.5)-4),2)}),s=w.reduce(function(a,b){return a+b},0),r=Math.random()*s,i=0;
  while(i<pool.length-1&&(r-=w[i])>0)i++;o.cur=pool.length?pool[i].id:null}
A.pickSet=function(a){var o=UI.ov,p=a.split(':');o[p[0]]=o[p[0]]===p[1]&&p[0]!=='len'?'':p[1];pickNext();return 'ov'};
A.pickAgain=function(){pickNext();return 'ov'};
function pickSheet(o){var genres=count(D().items.filter(function(x){return x.st==='want'}),function(x){return x.genres}).map(function(r){return r.k});
  var h='<div class="shead"><h2>Что посмотреть?</h2><button class="icon" data-act="ovClose">'+ic('x')+'</button></div>';
  h+='<div class="chips">'+[['any','Любой длины'],['100','До 1 ч 40'],['130','До 2 ч 10'],['60','Серия до часа']].map(function(l){return '<button class="chip'+(o.len===l[0]?' on':'')+'" data-act="pickSet" data-a="len:'+l[0]+'">'+l[1]+'</button>'}).join('')+'</div>';
  h+='<div class="chips mt"><button class="chip'+(o.kind==='movie'?' on':'')+'" data-act="pickSet" data-a="kind:movie">Фильм</button><button class="chip'+(o.kind==='tv'?' on':'')+'" data-act="pickSet" data-a="kind:tv">Сериал</button>'+genres.slice(0,10).map(function(g){return '<button class="chip'+(o.genre===g?' on':'')+'" data-act="pickSet" data-a="genre:'+esc(g)+'">'+esc(g)+'</button>'}).join('')+'</div>';
  var x=byId(o.cur);
  if(!x)return h+'<div class="empty">Под такие условия ничего нет в списке «Хочу»</div>';
  h+='<div class="mhead mt2">'+posterH(x,'lg')+'<div class="mi"><h2>'+esc(x.title)+'</h2><div class="meta">'+[yearOf(x),x.runtime?x.runtime+' мин':'',x.genres.slice(0,3).join(', ')].filter(Boolean).map(esc).join(' · ')+'</div>'+
    '<div class="rates" style="margin-top:8px">'+badges(x.r,true).join('')+'</div>'+(x.overview?'<p class="small" style="display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden">'+esc(x.overview)+'</p>':'')+'</div></div>';
  h+='<div class="btns mt2"><button class="btn ghost" data-act="pickAgain">'+ic('shuffle')+'Другой</button><button class="btn" data-act="mvOpen" data-a="'+x.id+'">Открыть</button></div>';
  return h}

/* ---------- проверка новых сезонов (#45) и выхода фильмов (#33): раз в день ---------- */
function daily(){var d=D();if(!hasKey()||d.chk.day===I.today())return;d.chk.day=I.today();save();
  var tv=d.items.filter(function(x){return x.kind==='tv'&&x.st!=='want'&&x.tmdb&&x.tvStatus!=='Ended'&&x.tvStatus!=='Canceled'});
  var rel=d.items.filter(function(x){return x.st==='want'&&x.tmdb&&(!x.date||x.date>=I.addDays(I.today(),-30))});
  var i=0,list=tv.concat(rel);(function next(){if(i>=list.length){I.render();return}var x=list[i++];details(x,true).then(function(){setTimeout(next,250)})})();
}
function onDetails(){D().items.forEach(function(x){if(x.st==='want'&&x.date&&x.date>I.today())x.wasFuture=true})}

/* ---------- настройки: ключи ---------- */
function setRows(){var k=D().keys,n=[k.tmdb?'TMDB':'',k.omdb?'OMDb':'',k.kp?'Кинопоиск':''].filter(Boolean);
  return [I.navRow('Фильмы',n.length?'Подключено: '+n.join(', '):'Нужен ключ TMDB','setView','movies:keys')]}
function setView(){var k=D().keys,h=I.back('Фильмы: базы и рейтинги');
  var field=function(id,title,ph){return '<div class="field"><span class="label">'+title+'</span><input class="in" data-chg="keySet" data-a="'+id+'" value="'+esc(k[id]||'')+'" placeholder="'+ph+'" autocomplete="off" autocapitalize="off" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:14px"></div>'};
  h+='<div class="card"><h3>TMDB — сами фильмы</h3><p class="small">Название по-русски, постер, жанры, год, актёры, режиссёр, трейлер, похожие фильмы. Бесплатно.</p>'+field('tmdb','Ключ API (v3) или токен (v4)','например, 1a2b3c…')+
    '<details class="mt"><summary class="small" style="display:inline">Как получить ключ</summary><ol class="notes"><li>Зарегистрируйтесь на <b>themoviedb.org</b> (бесплатно) и подтвердите почту.</li><li>Откройте <b>Settings → API</b> (themoviedb.org/settings/api) → <b>Create</b> → <b>Developer</b>.</li><li>Тип — Personal, название — «Ideal», адрес сайта — адрес этого приложения, описание — «личный список фильмов».</li><li>Скопируйте <b>API Key</b> и вставьте выше.</li></ol></details></div>';
  h+='<div class="card"><h3>OMDb — IMDb, Rotten Tomatoes, Metacritic</h3><p class="small">Бесплатно до 1000 запросов в день.</p>'+field('omdb','Ключ OMDb','например, ab12cd34')+
    '<details class="mt"><summary class="small" style="display:inline">Как получить ключ</summary><ol class="notes"><li>Откройте <b>omdbapi.com/apikey.aspx</b>.</li><li>Выберите <b>FREE</b>, введите почту и имя, <b>Submit</b>.</li><li>Откройте письмо и нажмите ссылку активации — ключ в том же письме.</li></ol></details></div>';
  h+='<div class="card"><h3>Кинопоиск — по желанию</h3><p class="small">Рейтинг Кинопоиска и ссылки kinopoisk.ru. Бесплатно до 200 запросов в день.</p>'+field('kp','Ключ poiskkino.dev (бывший kinopoisk.dev)','например, ABCD123-…')+
    '<details class="mt"><summary class="small" style="display:inline">Как получить ключ</summary><ol class="notes"><li>Откройте Telegram-бота <b>@poiskkinodev_bot</b>.</li><li>Получите бесплатный токен и вставьте выше. Старый ключ kinopoisk.dev тоже подходит, если он ещё действует.</li></ol></details></div>';
  h+='<button class="btn block" data-act="keyTest">Проверить ключи</button>';
  if(D().items.length)h+='<button class="btn ghost block mt" data-act="mvRefreshAll">'+ic('refresh-cw')+'Обновить данные всех фильмов</button>';
  h+='<p class="small">Ключи хранятся только на этом устройстве и в вашей резервной копии.</p>';
  return h}
A.keySet=function(v,el){var n=el.dataset.a,me=D().use[I.dev];D().keys[n]=String(v).trim();D().kt=Date.now();D().kts[n]=D().kt;if(me)delete me[n];delete SV[el.dataset.a];save();if(el.dataset.a!=='tmdb'){D().items.forEach(function(x){x.rAt=0})}};
A.keyTest=function(){var k=D().keys,out=[];
  Promise.all([k.tmdb?tmdb('/configuration').then(function(){out.push('TMDB ✓')},function(e){out.push(e.message)}):Promise.resolve(out.push('TMDB — нет ключа')),
    k.omdb?omdb('tt0111161').then(function(j){out.push(j&&j.imdbRating?'OMDb ✓':'OMDb ?')},function(e){out.push(e.message)}):null,
    k.kp?kp('/v1.5/movie?externalId.imdb=tt0111161&limit=1&selectFields=id').then(function(){out.push('Кинопоиск ✓')},function(e){out.push(e.message)}):null]).then(function(){alert(out.join('\n'))});return 'none'};
A.mvRefreshAll=function(){var L=D().items.slice(),i=0;I.toast('Обновляю '+L.length+' …');(function next(){if(i>=L.length){I.toast('Готово');return}var x=L[i++];x.at=0;x.rAt=0;details(x,true).then(function(){setTimeout(next,200)})})();return 'none'};

/* ---------- синхронизация: что отправлять, как объединять ---------- */
function syncOut(){var d=D();stamp();return{items:d.items,del:d.del,keys:d.keys,kt:d.kt||0,kts:d.kts,with:d.with,where:d.where,use:d.use,hide:d.hide}}
function syncMerge(L,R){
  L=I.clone(L);R=I.clone(R);var M={items:[],del:{},keys:{},kts:{},kt:Math.max(L.kt||0,R.kt||0),with:[],where:[],use:{},hide:{}},cut=Date.now()-400*864e5;
  [L.del||{},R.del||{}].forEach(function(d){Object.keys(d).forEach(function(k){if(d[k]>cut)M.del[k]=Math.max(M.del[k]||0,d[k])})});
  var by={};(L.items||[]).concat(R.items||[]).forEach(function(x){var o=by[x.id];if(!o||(x.u||0)>(o.u||0)||(x.u||0)===(o.u||0)&&JSON.stringify(x)>JSON.stringify(o))by[x.id]=x});
  var ids=Object.keys(by).sort(),seen={};
  ids.forEach(function(id){var x=by[id];if(M.del['m:'+id])return;
    /* один и тот же фильм, добавленный на двух устройствах, — сливаем в запись с меньшим id */
    var k=x.tmdb?x.kind+':'+x.tmdb:null,o=k&&seen[k];
    if(!o){if(k)seen[k]=x;M.items.push(x);return}
    var nw=(x.u||0)>(o.u||0)?x:o,vs={};o.views.concat(x.views).forEach(function(v){vs[v.id]=v});
    o.views=Object.keys(vs).sort().map(function(v){return vs[v]});
    ['my','review','fav','prog','sr'].forEach(function(f){if(nw[f]!=null&&nw[f]!=='')o[f]=nw[f]});
    o.st=o.st==='seen'||x.st==='seen'?'seen':o.st==='watching'||x.st==='watching'?'watching':'want';
    o.u=Math.max(o.u||0,x.u||0);M.del['m:'+x.id]=o.u});
  /* ключи сервисов — каждый отдельно, по времени его изменения (у старых версий — общее kt) */
  var kt=function(S,n){return (S.kts&&S.kts[n])||((S.keys||{})[n]?S.kt||1:0)};
  Object.keys(Object.assign({},L.keys||{},R.keys||{})).forEach(function(n){var a=kt(L,n),b=kt(R,n),lv=(L.keys||{})[n]||'',rv=(R.keys||{})[n]||'';
    var useR=b>a||b===a&&!lv&&rv;M.keys[n]=useR?rv:lv;M.kts[n]=Math.max(a,b)});
  ['with','where'].forEach(function(f){var s2={};(L[f]||[]).concat(R[f]||[]).forEach(function(n){if(!s2[n]){s2[n]=1;M[f].push(n)}})});
  [L.use||{},R.use||{}].forEach(function(u){Object.keys(u).forEach(function(dev){var a=M.use[dev]=M.use[dev]||{};Object.keys(u[dev]||{}).forEach(function(sv){var e=u[dev][sv],o=a[sv];if(!o||e.d>o.d||e.d===o.d&&e.n>o.n)a[sv]=e})})});
  [L.hide||{},R.hide||{}].forEach(function(h){Object.keys(h).forEach(function(k){if(h[k]>cut)M.hide[k]=Math.max(M.hide[k]||0,h[k])})});
  return M;
}
function syncApply(M){var d=D();['items','del','keys','kt','kts','with','where','use','hide'].forEach(function(k){if(M[k])d[k]=M[k]});fix(d);hsBuild();I.save('movies',true);I.render();if(UI.ov)I.renderOv(false)}
I.mvSync={out:syncOut,merge:syncMerge,apply:syncApply};

I.register({id:'movies',tab:true,order:2,title:'Фильмы',icon:'clapperboard',fix:fix,render:render,
  svc:svc,init:function(){hsBuild();onDetails();setTimeout(daily,4000);D().items.forEach(function(x){if(!x.at&&x.tmdb)setTimeout(function(){details(x)},1500)})},
  onShow:function(){daily()},setRows:setRows,setView:setView,
  fab:function(){return '<button class="fab" data-act="mvAdd" aria-label="Добавить">'+ic('plus')+'</button>'},
  sheet:function(o){return o.k==='add'?addSheet(o):o.k==='bulk'?bulkSheet(o):o.k==='item'?itemSheet(o):o.k==='person'?personSheet(o):o.k==='pick'?pickSheet(o):o.k==='filter'?filterSheet(o):''},
  key:function(){return UI.mv}});
I.parseLine=parseLine;
})(IDEAL);
