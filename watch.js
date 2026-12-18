'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const paths = {
  play:'<path fill="currentColor" d="M6 4.3a1 1 0 0 1 1.5-.9l13 7.7a1 1 0 0 1 0 1.8l-13 7.7A1 1 0 0 1 6 19.7Z"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  history:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2"/>',
  reload:'<path d="M21 4v6h-6M21 10a9 9 0 1 0-.8 6"/>',
  shield:'<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5Z M8.5 12l2.5 2.5 5-5"/>',
  left:'<path d="m15 6-6 6 6 6"/>',
  right:'<path d="m9 6 6 6-6 6"/>'
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[name]+'</svg>';
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
const escapeHTML = value => String(value).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const api = 'https://v3-cinemeta.strem.io';
const imageURL = (id,hero=false) => 'https://images.metahub.space/'+(hero?'background/medium/':'poster/small/')+id+'/img';
const valid = id => /^tt\d{6,12}$/.test(id);
const typeName = type => type==='series'?'TV Show':'Movie';
const titles = new Map();
const ids = new Map();
function add(item) {
  const id = item.imdb_id || item.id;
  if (!valid(id) || !['movie','series'].includes(item.type) || !item.name) return null;
  const num=Number(item.moviedb_id);
  if(Number.isSafeInteger(num) && num>0) ids.set(id,num);
  const data = {id, type:item.type, name:String(item.name),year:String(item.year || item.releaseInfo || '').slice(0,4)};
  titles.set(id,data);
  return data;
}
function unique(items) {
  return [...new Map(items.filter(Boolean).map(t=>[t.id,t])).values()];
}
const picks = [
  ['tt15239678','Dune: Part Two',2024],['tt11280740','Severance',2022,1],
  ['tt1877830','The Batman',2022],['tt4574334','Stranger Things',2016,1],
  ['tt15398776','Oppenheimer',2023],['tt3581920','The Last of Us',2023,1],
  ['tt29623480','The Wild Robot',2024],['tt1856101','Blade Runner 2049',2017],
  ['tt0903747','Breaking Bad',2008,1],['tt0133093','The Matrix',1999],
  ['tt0468569','The Dark Knight',2008],['tt1745960','Top Gun: Maverick',2022],
  ['tt0816692','Interstellar',2014],['tt1375666','Inception',2010],
  ['tt0944947','Game of Thrones',2011,1],['tt2861424','Rick and Morty',2013,1],
  ['tt2356777','True Detective',2014,1],['tt0386676','The Office',2005,1]
].map(([id,name,year,tv])=>add({id,name,year,type:tv?'series':'movie'}));
const featured = [
  ['tt0816692','8.7','2h 49m','Sci-Fi, Adventure','With Earth running out of food, a former pilot leaves his children behind to lead a mission through a wormhole in search of a new home for humanity.'],
  ['tt15239678','8.4','2h 47m','Sci-Fi, Action','Paul finds a home among the Fremen, but the fight to reclaim Arrakis could set in motion the future he fears most.'],
  ['tt3581920','8.5','2 Seasons','Drama, Thriller','A smuggler and a teenager travel across a fractured America, carrying a secret that could change the course of a pandemic.'],
  ['tt1856101','8.0','2h 44m','Sci-Fi, Mystery','A discovery on a remote farm sends Officer K into the ruins of the past in search of a missing blade runner.'],
  ['tt4574334','8.6','5 Seasons','Sci-Fi, Horror','When a boy disappears in Hawkins, his friends meet a girl with strange powers and uncover a world beneath their own.']
];
const read = key => {
  try {return JSON.parse(localStorage.getItem('watch.v1.'+key)||'[]').filter(x=>add(x));}
  catch {return [];}
};
let toastTimer;
function notify(text) {
  clearTimeout(toastTimer);
  $('#toast').textContent=text;
  toastTimer=setTimeout(()=>$('#toast').textContent='',2500);
}
function store(key,value) {
  try {localStorage.setItem('watch.v1.'+key,JSON.stringify(value));}
  catch {notify('Storage unavailable. Changes will last for this visit.');}
}
let saved=read('list'), recent=read('history');
let page='home', slide=0, filter='all', results=[], note='', query='', active=null;
const feeds={movie:[],series:[]};
const findSaved = id => saved.some(t=>t.id===id);
const catalog=$('#catalog'), input=$('#query'), dialog=$('dialog');
function refreshButtons() {
  $$('[data-save]').forEach(btn=>{
    const id=btn.dataset.save, inList=findSaved(id);
    btn.setAttribute('aria-pressed',inList);
    btn.title=(inList?'Remove from':'Add to')+' My List';
    btn.setAttribute('aria-label',btn.title+' · '+titles.get(id).name);
    btn.innerHTML=icon(inList?'check':'plus')+(btn.classList.contains('secondary')?'My List':'');
  });
}
function save(id) {
  if (findSaved(id)) saved=saved.filter(t=>t.id!==id);
  else saved.unshift(titles.get(id));
  store('list',saved);
  if (page==='saved') render();
  else refreshButtons();
}
function arrows(action,title) {
  return ['left','right'].map((dir,i)=>'<button class="round" aria-label="'+(i?'Next ':'Previous ')+title+'" data-'+action+'="'+(i?1:-1)+'">'+icon(dir)+'</button>').join('');
}
function hero(n) {
  slide=(n+featured.length)%featured.length;
  const [id,rating,duration,genres,description]=featured[slide], t=titles.get(id);
  const style=slide===0?'space':'';
  $('#backdrop').innerHTML='<img class="'+style+'" fetchpriority="high" alt="" src="'+imageURL(id,true)+'">';
  $('#intro').innerHTML='<div class="eyebrow">Featured '+typeName(t.type)+'</div><h1 class="'+style+'">'+escapeHTML(t.name)+'</h1>'+
    '<div class="meta"><span><b>IMDb</b>'+rating+'</span><i></i>'+escapeHTML(t.year)+'<i></i>'+duration+'<i></i>'+genres+'</div>'+
    '<p>'+description+'</p><div class="actions"><button class="primary" data-play="'+id+'">'+icon('play')+'Play Now</button>'+
    '<button class="secondary" data-save="'+id+'"></button></div>';
  if (!$('#slides').children.length) $('#slides').innerHTML='<div class="dots">'+featured.map(([key],i)=>'<button aria-label="Feature '+escapeHTML(titles.get(key).name)+'" data-slide="'+i+'"></button>').join('')+'</div>'+arrows('step','feature');
  $$('.dots button').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===slide));
  refreshButtons();
}
function tile(t) {
  const name=escapeHTML(t.name), info=[t.year,typeName(t.type)];
  if (page==='history' && t.type==='series') info.push('S'+t.season+' E'+t.episode);
  return '<article class="card"><button class="tile" data-play="'+t.id+'" aria-label="Play '+name+' · '+escapeHTML(info.join(' '))+'">'+
    '<div class="poster"><span>'+name+'</span><img loading="lazy" alt="" src="'+imageURL(t.id)+'"></div>'+
    '<strong>'+name+'</strong><small>'+escapeHTML(info.filter(Boolean).join('  ·  '))+'</small></button>'+
    '<button class="round pin" data-save="'+t.id+'"></button></article>';
}
document.addEventListener('error',e=>{if (e.target.tagName==='IMG') e.target.hidden=true;},true);
function row(name,list,key) {
  return '<section class="row"><div class="rowhead"><h2>'+name+'</h2><button class="link" data-nav="'+key+'">View all</button>'+
    arrows('scroll',name)+'</div><div class="rail">'+list.slice(0,18).map(tile).join('')+'</div></section>';
}
function feed(type) {
  return unique([...feeds[type],...picks.filter(t=>t.type===type)]);
}
function render() {
  $$('header [data-nav]').forEach(btn=>{
    if(btn.dataset.nav===page) btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  });
  $('#feature').hidden=page!=='home';
  if(page==='home') {
    catalog.innerHTML=row('Top Picks',picks,'picks')+row('Popular Movies',feed('movie'),'movie')+row('Popular TV Shows',feed('series'),'series');
    $$('.rail').forEach(rail=>{
      const [prev,next]=rail.previousElementSibling.querySelectorAll('.round');
      const update=()=>{
        prev.disabled=rail.scrollLeft<2;
        next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
      };
      rail.onscroll=update;
      update();
    });
  } else {
    const names={movie:'Movies',series:'TV Shows',saved:'My List',history:'Watch History',picks:'Top Picks',search:'Results for “'+query+'”'};
    let list=({search:results,saved,history:recent,picks})[page] || feed(page);
    const filters=['search','saved','picks','history'].includes(page);
    let controls=filters?'<div class="filters">'+['all','movie','series'].map((key,i)=>'<button class="filter" aria-pressed="'+(filter===key)+'" data-filter="'+key+'">'+['All','Movies','TV Shows'][i]+'</button>').join('')+'</div>':'';
    if(page==='history' && recent.length) controls+='<button class="link" id="clearHistory">Clear history</button>';
    if(filters && filter!=='all') list=list.filter(t=>t.type===filter);
    const empty=page==='saved'&&!saved.length?'Use the + button on any title to save it here.':page==='history'&&!recent.length?'Titles you open will appear here.':'No matches found. Try another title or filter.';
    catalog.innerHTML='<div class="head"><h2>'+escapeHTML(names[page])+'</h2>'+controls+'</div>'+
      (list.length?'<div class="grid">'+list.map(tile).join('')+'</div>':'')+
      (page==='search' && note?'<p class="empty" role="status">'+note+'</p>':list.length?'':'<p class="empty" role="status">'+empty+'</p>');
  }
  refreshButtons();
}
async function json(path,signal) {
  const response=await fetch(api+path,{signal});
  if(!response.ok) throw new Error('Catalog unavailable');
  return response.json();
}
async function getFeed(type) {
  try {
    const data=await json('/catalog/'+type+'/top.json',AbortSignal.timeout(22000));
    feeds[type]=data.metas.map(add).filter(Boolean);
    if(page===type) render();
    if(page==='home') {
      const rail=$$('.rail')[type==='movie'?1:2];
      if(rail && !rail.scrollLeft && !rail.contains(document.activeElement)) {
        rail.innerHTML=feed(type).slice(0,18).map(tile).join('');
        rail.onscroll();
        refreshButtons();
      }
    }
  } catch { /* Keep the curated selection if the live feed is offline. */ }
}
let debounce, searchController, returnTo='home';
function navigate(dest) {
  clearTimeout(debounce);
  searchController?.abort();
  page=dest;
  input.value=query='';
  filter='all';
  window.scrollTo(0,0);
  render();
}
function search() {
  clearTimeout(debounce);
  searchController?.abort();
  query=input.value.trim();
  if (!query) return navigate(page==='search'?returnTo:page);
  if(page!=='search') {
    returnTo=page;
    filter=page==='movie'||page==='series'?page:'all';
  }
  page='search';
  const term=query.toLowerCase();
  const id=term.match(/^(?:https?:\/\/(?:www\.|m\.)?imdb\.com\/title\/)?(tt\d{6,12})(?:[/?#].*)?$/)?.[1];
  const local=[...titles.values()].filter(t=>id?t.id===id:t.name.toLowerCase().includes(term));
  results=local;
  note='Searching…';
  window.scrollTo(0,0);
  render();
  debounce=setTimeout(async()=>{
    const ctl=searchController=new AbortController();
    const timeout=setTimeout(()=>ctl.abort('timeout'),11000);
    const sets=await Promise.allSettled(['movie','series'].map(async type=>{
      const path=id?'/meta/'+type+'/'+id+'.json':'/catalog/'+type+'/top/search='+encodeURIComponent(term)+'.json';
      const data=await json(path,ctl.signal);
      return (id?[data.meta]:data.metas).filter(Boolean).map(add).filter(Boolean);
    }));
    clearTimeout(timeout);
    if(ctl.signal.aborted && ctl.signal.reason!=='timeout') return;
    const [a,b]=sets.map(s=>s.value||[]);
    const mixed=Array.from({length:Math.max(a.length,b.length)},(_,i)=>[a[i],b[i]]).flat();
    results=unique([...mixed,...local]).sort((a,b)=>Number(b.name.toLowerCase()===term)-Number(a.name.toLowerCase()===term));
    note=sets.every(s=>s.status==='rejected') && !(id && results.length)?
      'Live search is unavailable. <button class="link" id="retry">Try again</button>':'';
    if (!id && sets.some(s=>s.status==='rejected') && !note) note='Some results are unavailable. <button class="link" id="retry">Retry</button>';
    render();
  },320);
}
const screenBox=$('#screen'), provider=$('#provider'), episodes=$('#episodes');
function remember() {
  const {title,season,episode}=active;
  recent=[{...title,season,episode},...recent.filter(t=>t.id!==title.id)].slice(0,60);
  store('history',recent);
}
const positive = n => Number.isSafeInteger(n) && n>0 && n<=99999;
function episodeMenu() {
  episodes.replaceChildren();
  if(active.title.type!=='series') return;
  const {videos,season,episode}=active;
  if(!videos.length) {
    episodes.innerHTML='<label>Season <input id="season" type="number" min="1" max="99999" value="'+season+'"></label>'+
      '<label>Episode <input id="episode" type="number" min="1" max="99999" value="'+episode+'"></label>';
    return;
  }
  const seasons=[...new Set(videos.map(v=>v.season))];
  const options=(items,current,name)=>items.map(v=>'<option value="'+v.num+'" '+(v.num===current?'selected':'')+'>'+name+' '+v.num+escapeHTML(v.name?' · '+v.name:'')+'</option>').join('');
  episodes.innerHTML='<select id="season" aria-label="Season">'+options(seasons.map(num=>({num})),season,'Season')+'</select>'+
    '<select id="episode" aria-label="Episode">'+options(videos.filter(v=>v.season===season).map(v=>({num:v.episode,name:v.name})),episode,'Episode')+'</select>';
}
function embed() {
  if(!active) return;
  const {title,season,episode,tmdb}=active;
  const tv=title.type==='series', vid=provider.value==='vidsrc.sh';
  screenBox.replaceChildren();
  $('#message').textContent=vid?'Pop-ups and redirects blocked. VidSrc may refuse protected playback. Try CineSrc if that happens.':'Player pop-ups and page redirects blocked. Ads may still appear inside the video frame.';
  if(!vid && !tmdb) {
    screenBox.innerHTML='<div class="failure">No matching CineSrc ID. Try VidSrc or reload the player.</div>';
    return;
  }
  const media=tv?'tv/':'movie/';
  const url=vid?'https://vidsrc.sh/embed/'+media+title.id+(tv?'/'+season+'/'+episode:''):
    'https://cinesrc.st/embed/'+media+tmdb+'?'+(tv?'s='+season+'&e='+episode+'&autonext=false&':'')+'color=%23bcfb45&autoplay=false';
  const frame=document.createElement('iframe');
  frame.title=title.name+(tv?' · Season '+season+' Episode '+episode:'');
  frame.sandbox='allow-scripts allow-same-origin allow-presentation';
  frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
  frame.referrerPolicy='origin';
  frame.src=url;
  screenBox.append(frame);
  remember();
}
async function play(id) {
  const title=titles.get(id);
  if(!title) return;
  const prev=recent.find(t=>t.id===id);
  const state=active={title,season:positive(prev?.season)?prev.season:1,episode:positive(prev?.episode)?prev.episode:1,videos:[],tmdb:ids.get(id)||null};
  $('#playing').textContent=title.name;
  $('#info').textContent=[typeName(title.type),title.year,'IMDb '+id].filter(Boolean).join('  ·  ');
  $('#keep').dataset.save=id;
  refreshButtons();
  $('#message').textContent='Looking up player details…';
  provider.disabled=true;
  screenBox.replaceChildren();
  episodes.replaceChildren();
  if(!dialog.open) dialog.showModal();
  try {
    if(!state.tmdb || title.type==='series') {
      const {meta}=await json('/meta/'+title.type+'/'+id+'.json',AbortSignal.timeout(10000));
      if(active!==state) return;
      if(meta.id!==id || meta.type!==title.type) throw new Error('Mismatched title');
      const tmdb=Number(meta.moviedb_id);
      if(Number.isSafeInteger(tmdb) && tmdb>0){state.tmdb=tmdb;ids.set(id,tmdb);}
      if(title.type==='series') {
        state.videos=(meta.videos||[]).filter(v=>positive(v.season)&&positive(v.episode)).sort((a,b)=>a.season-b.season||a.episode-b.episode);
        if(state.videos.length && !state.videos.some(v=>v.season===state.season&&v.episode===state.episode)) {
          state.season=state.videos[0].season;
          state.episode=state.videos[0].episode;
        }
      }
    }
  } catch { /* VidSrc can use the IMDb ID without supplementary metadata. */ }
  if(active!==state) return;
  provider.disabled=false;
  episodeMenu();
  embed();
}
episodes.onchange=e=>{
  if(!active || !['season','episode'].includes(e.target.id)) return;
  const val=Number(e.target.value);
  if(!positive(val)){e.target.value=active[e.target.id];return;}
  active[e.target.id]=val;
  if(e.target.id==='season'){
    active.episode=active.videos.find(v=>v.season===val)?.episode||1;
    episodeMenu();
  }
  embed();
};
provider.onchange=embed;
$('#reload').onclick=()=>{if(active) active.tmdb?embed():play(active.title.id);};
$('#close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
});
dialog.onclose=()=>{
  active=null;
  screenBox.replaceChildren();
  provider.value='cinesrc.st';
  if(page==='history') render();
};
window.addEventListener('message',event=>{
  if(!active || event.origin!=='https://cinesrc.st' || event.source!==screenBox.querySelector('iframe')?.contentWindow) return;
  if(event.data?.type==='cinesrc:error') $('#message').textContent='The player reported an error. Try reloading or switching players. Pop-up protection stays on.';
});
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn) return;
  const d=btn.dataset;
  if(d.nav) navigate(d.nav);
  if(d.play) play(d.play);
  if(d.save) save(d.save);
  if(d.step) hero(slide+Number(d.step));
  if(d.slide) hero(Number(d.slide));
  if(d.filter){filter=d.filter;render();}
  if(d.scroll){
    const rail=btn.closest('.row').querySelector('.rail');
    rail.scrollBy({left:rail.clientWidth*Number(d.scroll),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  if(btn.id==='clearHistory' && confirm('Clear Watch history on this device?')){recent=[];store('history',recent);render();}
  if(btn.id==='retry') search();
});
input.oninput=search;
input.onkeydown=e=>{
  if(e.key==='Enter') {e.preventDefault();input.blur();}
  if(e.key==='Escape'){e.preventDefault();navigate(page==='search'?returnTo:page);input.blur();}
};
document.addEventListener('keydown',e=>{
  if(dialog.open || e.target===input || e.ctrlKey || e.altKey || e.metaKey) return;
  if(e.key==='/'){e.preventDefault();input.focus();input.select();}
  if(e.key==='Escape' && page==='search') navigate(returnTo);
});
function resize() {
  input.placeholder=innerWidth<=680?'Search titles':'Search movies & TV shows';
  $$('.rail').forEach(rail=>rail.onscroll?.());
}
window.addEventListener('resize',resize);
hero(0);
render();
resize();
getFeed('movie');
getFeed('series');
