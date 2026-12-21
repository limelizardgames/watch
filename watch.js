'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const font=$('#webfont');
if(font.sheet) font.media='all';
else font.onload=()=>font.media='all';
const paths = {
  more:'<circle cx="5" cy="12" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="19" cy="12" r="1.1"/>',
  shuffle:'<path d="M3 6h2c5 0 9 12 14 12h2m-3-3 3 3-3 3M3 18h2c2.4 0 4.1-2.1 5.4-4M14 9c1.6-2.2 3-3 5-3h2m-3-3 3 3-3 3"/>',
  tune:'<path d="M3 6h3m5 0h10M3 18h10m5 0h3"/><circle cx="8.5" cy="6" r="2.5"/><circle cx="15.5" cy="18" r="2.5"/>',
  trend:'<path d="m2 17 7-7 4 4 9-9m-7 0h7v7"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  star:'<path fill="currentColor" stroke="none" d="m12 1 3.3 6.9 7.5 1-5.4 5.3 1.3 7.6-6.7-3.6-6.7 3.6 1.3-7.6L1.2 9l7.5-1.1Z"/>',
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
const thumbnailURL=id=>'https://images.metahub.space/background/small/'+id+'/img';
const titles = new Map();
const ids = new Map();
function add(item) {
  const id = item.imdb_id || item.id;
  if (Discovery.adult(item) || !valid(id) || !['movie','series'].includes(item.type) || !item.name) return null;
  const num=Number(item.moviedb_id);
  if(Number.isSafeInteger(num) && num>0) ids.set(id,num);
  const data=titles.get(id)||{};
  Object.assign(data,Discovery.normalize(item,data));
  titles.set(id,data);
  return data;
}
function unique(items) {
  return [...new Map(items.filter(Boolean).map(t=>[t.id,t])).values()];
}
// A small curated fallback keeps discovery usable while live feeds load.
const picks = [
  ["tt15239678", "Dune: Part Two", 2024, "movie", ["Action", "Adventure", "Drama", "Sci-Fi"], 8.4, 167],
  ["tt11280740", "Severance", 2022, "series", ["Drama", "Mystery", "Sci-Fi"], 8.6, 49],
  ["tt1877830", "The Batman", 2022, "movie", ["Action", "Crime", "Mystery"], 7.8, 177],
  ["tt4574334", "Stranger Things", 2016, "series", ["Drama", "Fantasy", "Horror", "Sci-Fi"], 8.6, 65],
  ["tt15398776", "Oppenheimer", 2023, "movie", ["Biography", "Drama", "History"], 8.2, 181],
  ["tt3581920", "The Last of Us", 2023, "series", ["Action", "Adventure", "Drama", "Thriller"], 8.4, 56],
  ["tt29623480", "The Wild Robot", 2024, "movie", ["Animation", "Adventure", "Family"], 8.1, 102],
  ["tt1856101", "Blade Runner 2049", 2017, "movie", ["Action", "Drama", "Mystery", "Sci-Fi"], 8.0, 164],
  ["tt0903747", "Breaking Bad", 2008, "series", ["Crime", "Drama", "Thriller"], 9.5, 49],
  ["tt0133093", "The Matrix", 1999, "movie", ["Action", "Sci-Fi"], 8.7, 136],
  ["tt0468569", "The Dark Knight", 2008, "movie", ["Crime", "Thriller", "Action"], 9.1, 152],
  ["tt1745960", "Top Gun: Maverick", 2022, "movie", ["Action", "Drama"], 8.2, 131],
  ["tt0816692", "Interstellar", 2014, "movie", ["Adventure", "Sci-Fi", "Drama"], 8.7, 169],
  ["tt1375666", "Inception", 2010, "movie", ["Adventure", "Sci-Fi", "Thriller"], 8.8, 148],
  ["tt0944947", "Game of Thrones", 2011, "series", ["Drama", "Fantasy"], 9.2, 57],
  ["tt2861424", "Rick and Morty", 2013, "series", ["Animation", "Adventure", "Comedy"], 9.0, 22],
  ["tt2356777", "True Detective", 2014, "series", ["Crime", "Drama", "Mystery"], 8.8, 61],
  ["tt0386676", "The Office", 2005, "series", ["Comedy"], 9.0, 22]
].map(([id,name,year,type,genres,rating,minutes])=>add({id,name,year,type,genres,rating,minutes}));
const featured = [
  ['tt15239678','8.4','2h 47m','Sci-Fi, Action','Paul finds a home among the Fremen, but the fight to reclaim Arrakis could set in motion the future he fears most.'],
  ['tt0816692','8.7','2h 49m','Sci-Fi, Adventure','With Earth running out of food, a former pilot leaves his children behind to lead a mission through a wormhole in search of a new home for humanity.'],
  ['tt3581920','8.5','2 Seasons','Drama, Thriller','A smuggler and a teenager travel across a fractured America, carrying a secret that could change the course of a pandemic.'],
  ['tt1856101','8.0','2h 44m','Sci-Fi, Mystery','A discovery on a remote farm sends Officer K into the ruins of the past in search of a missing blade runner.'],
  ['tt4574334','8.6','5 Seasons','Sci-Fi, Horror','When a boy disappears in Hawkins, his friends meet a girl with strange powers and uncover a world beneath their own.']
];
const read = async key => {
  try {
    const raw=JSON.parse(localStorage.getItem('watch.v1.'+key)||'[]');
    const items=(await Discovery.publicItems(raw)).filter(x=>add(x));
    if(items.length!==raw.length) store(key,items);
    return items;
  }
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
let saved=[], recent=[], progress=[];
let page='home', slide=0, results=[], note='', query='', active=null;
const feeds={movie:[],series:[]};
const findSaved = id => saved.some(t=>t.id===id);
const catalog=$('#catalog'), input=$('#query'), dialog=$('#player');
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
  else {
    const t=titles.get(id);
    saved.unshift(t);
    if(!t.genres.length) enrichTitle(t).then(()=>{
      store('list',saved);
      render();
    });
  }
  store('list',saved);
  if (page==='saved'||page==='home'||page==='related') render();
  else refreshButtons();
}
function arrows(action,title) {
  return ['left','right'].map((dir,i)=>'<button class="round" aria-label="'+(i?'Next ':'Previous ')+title+'" data-'+action+'="'+(i?1:-1)+'">'+icon(dir)+'</button>').join('');
}
const pointFor=id=>progress.find(t=>t.id===id);
const episodeName=t=>t.type==='series'?'S'+t.season+' E'+t.episode:'';
const progressLabel=t=>[episodeName(t),t.upNext?'Up next':Playback.clock(t.seconds)+' of '+Playback.clock(t.duration)].filter(Boolean).join(' · ');
const playLabel=t=>!t?'Play now':t.upNext?'Play '+episodeName(t):'Resume';
const percent=t=>Math.round(100*t.seconds/t.duration);
let flushTimer;
function flushProgress() {
  if(!flushTimer) return;
  clearTimeout(flushTimer);
  flushTimer=null;
  store('progress',progress);
}
function changeProgress(id,point,immediate=false) {
  progress=progress.filter(t=>t.id!==id);
  if(point) progress.unshift(point);
  progress.length=Math.min(progress.length,80);
  if(!flushTimer) flushTimer=setTimeout(flushProgress,4000);
  if(immediate) flushProgress();
}
window.addEventListener('pagehide',flushProgress);
document.addEventListener('visibilitychange',()=>{if(document.hidden) flushProgress();});
function progressCard(t) {
  const name=escapeHTML(t.name);
  const sub=[episodeName(t),t.upNext?'Up next':Math.ceil((t.duration-t.seconds)/60)+' min left'].filter(Boolean).join(' · ');
  return '<article class="card preview">'+
    '<button class="tile" data-play="'+t.id+'" aria-label="'+playLabel(t)+' '+name+' · '+sub+'">'+
    '<div class="poster"><span>'+name+'</span><img loading="lazy" src="'+thumbnailURL(t.id)+'" alt="">'+
    '<i>'+icon('play')+'</i>'+(t.upNext?'':'<progress max="100" value="'+percent(t)+'"></progress>')+'</div>'+
    '<strong>'+name+'</strong><small>'+sub+'</small></button>'+
    '<button class="round pin" data-details="'+t.id+'" aria-label="Options for '+name+'" title="Details, start over or remove">'+icon('more')+'</button></article>';
}
function paintProgress(t) {
  const point=pointFor(t.id);
  $('#start').innerHTML=icon('play')+playLabel(point);
  $('#forget').hidden=$('#progressLine').hidden=!point;
  $('#restart').hidden=!point || point.upNext;
  if(point) {
    $('#progressLine span').textContent=progressLabel(point);
    $('#progressLine progress').hidden=!!point.upNext;
    if(!point.upNext) $('#progressLine progress').value=percent(point);
  }
}
function moreLike(t) {
  const related=Discovery.similar(catalogTitles,t,new Set([t.id])).slice(0,4);
  $('#similar').hidden=!related.length;
  $('#similar div').innerHTML=related.map(movie=>
    '<button data-details="'+movie.id+'" aria-label="'+escapeHTML(movie.name)+'"><img loading="lazy" src="'+imageURL(movie.id)+'" alt=""><span>'+escapeHTML(movie.name)+'</span></button>').join('');
}
$('#forget').onclick=()=>{
  changeProgress(selectedDetail,null,true);
  details.close();
  render();
  notify('Removed from Continue Watching');
};
$('#restart').onclick=()=>{
  details.close();
  play(selectedDetail,true);
};
function hero(n) {
  slide=(n+featured.length)%featured.length;
  const [id,rating,duration,genres,description]=featured[slide],t=titles.get(id);
  const style=['dune','space','last','blade','stranger'][slide];
  $('#feature').dataset.style=style;
  $('#backdrop').innerHTML='<img class="'+style+'" fetchpriority="high" alt="" src="'+imageURL(id,true)+'">';
  const title=slide===0?'<span>DUNE</span><small>PART TWO</small>':escapeHTML(t.name);
  $('#intro').innerHTML='<div class="eyebrow">Featured '+typeName(t.type)+'</div><h1 class="'+style+'" aria-label="'+escapeHTML(t.name)+'">'+title+'</h1>'+
    '<div class="meta"><span><b>IMDb</b>'+(t.rating?t.rating.toFixed(1):rating)+'</span><i></i>'+escapeHTML(t.year)+'<i></i>'+duration+'<i></i>'+genres+'</div>'+
    '<p>'+description+'</p><div class="actions"><button class="primary" data-play="'+id+'">'+icon('play')+playLabel(pointFor(id))+'</button>'+
    '<button class="secondary" data-save="'+id+'"></button><button class="round about" data-details="'+id+'" aria-label="Title details" title="Title details"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/></svg></button></div>';
  if(!$('#slides').children.length) $('#slides').innerHTML='<div class="previews">'+featured.map(([key],i)=>
    '<button aria-label="Feature '+escapeHTML(titles.get(key).name)+'" title="'+escapeHTML(titles.get(key).name)+'" data-slide="'+i+'"><img fetchpriority="low" alt="" src="'+thumbnailURL(key)+'"></button>').join('')+'</div>'+arrows('step','feature');
  $$('.previews button').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===slide));
  refreshButtons();
}
const details=$('#details');
const fields=['type','year','rating','runtime'];
const selected=new Set();
const mainGenres=['Action','Comedy','Drama','Sci-Fi','Horror','Thriller'];
const otherGenres=['Adventure','Animation','Biography','Crime','Documentary','Family','Fantasy','History','Music','Musical','Mystery','Romance','Sport','War','Western','Reality-TV','Game-Show','Short','Film-Noir','News','Soap','TV Movie','Sci-Fi & Fantasy','Action & Adventure'];
const genreButton=g=>'<button class="pill" data-genre="'+escapeHTML(g)+'" aria-pressed="false">'+escapeHTML(g||'All genres')+'</button>';
$('.genres').innerHTML=['',...mainGenres].map(genreButton).join('')+
  '<button class="pill" id="allGenres" aria-expanded="false" aria-controls="options">More '+icon('down')+'</button>';
$('#moreGenres').innerHTML=otherGenres.map(genreButton).join('');
for(let year=new Date().getFullYear()+1;year>=1888;year--) $('#year').add(new Option(year,year));
let visible=[], isPick=false, selectedDetail='', lastPick='', checking=0;
const filterValues=()=>({...Object.fromEntries(fields.map(k=>[k,$('#'+k).value])),genres:[...selected]});
const limits=f=>f.genres.length || fields.some(k=>f[k]);
const runtimeLabel=t=>t.minutes?(t.minutes>=60?Math.floor(t.minutes/60)+'h ':'')+
  (t.minutes%60?t.minutes%60+'m':'')+(t.type==='series'?' / episode':''):'';
function toggleOptions(show) {
  $('#options').hidden=!show;
  for(const id of ['#toggle','#allGenres']) $(id).setAttribute('aria-expanded',show);
}
function resetFilters() {
  selected.clear();
  fields.forEach(k=>$('#'+k).value='');
}
function reflect(f) {
  const count=fields.filter(k=>f[k]).length + selected.size;
  $$('#discover [data-genre]').forEach(b=>b.setAttribute('aria-pressed',
    b.dataset.genre?selected.has(b.dataset.genre):!selected.size));
  $('#count').textContent=count?String(count):'';
  $('#surprise').disabled=!visible.length;
  if(details.open) $('#reroll').hidden=!isPick||!visible.some(t=>t.id!==selectedDetail);
  $('#surprise').title=visible.length?'Choose one of '+visible.length+' titles':'No matching titles';
  const labels=[...selected,...fields.filter(k=>f[k]).map(k=>$('#'+k).selectedOptions[0].text)];
  $('#applied').innerHTML=count?'<span>'+escapeHTML(labels.join('  ·  '))+'</span><button class="link" data-clear>Clear filters</button>':'';
}
function tile(t) {
  const name=escapeHTML(t.name), point=pointFor(t.id);
  const info=[t.year,typeName(t.type)];
  if(page==='history' && t.type==='series') info.push('S'+Number(t.season)+' E'+Number(t.episode));
  else if(t.minutes) info.push(runtimeLabel(t).split(' /')[0].trim());
  const score=t.rating?'<span class="score">'+icon('star')+t.rating.toFixed(1)+'</span>':'';
  return '<article class="card"><button class="tile" data-details="'+t.id+'" aria-label="Details for '+name+' · '+escapeHTML(info.join(' '))+'">'+
    '<div class="poster"><span>'+name+'</span><img loading="lazy" alt="" src="'+imageURL(t.id)+'">'+score+
    (point && !point.upNext?'<progress max="100" value="'+percent(point)+'"></progress>':'')+'</div>'+
    '<strong>'+name+'</strong><small>'+escapeHTML(info.filter(Boolean).join('  ·  '))+'</small></button>'+
    '<button class="round pin" data-save="'+t.id+'"></button></article>';
}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG') e.target.hidden=true;},true);
function row(name,list,key) {
  if(!list.length) return '';
  const heading=escapeHTML(name);
  return '<section class="row" data-row="'+key+'"><div class="rowhead"><h2>'+(key==='trending'?icon('trend'):'')+
    heading+'</h2><button class="link" data-nav="'+key+'">View all</button>'+
    arrows('scroll',heading)+'</div><div class="rail">'+list.slice(0,18).map(key==='resume'?progressCard:tile).join('')+'</div></section>';
}
let catalogTitles=picks;
const merged=items=>items.map(item=>({...item,...titles.get(item.id)}));
const mixed=(a,b)=>unique(Array.from({length:Math.max(a.length,b.length)},(_,i)=>[a[i],b[i]]).flat());
const byRating=(a,b)=>b.rating-a.rating;
let library={};
function rebuildLibrary() {
  const movie=unique([...feeds.movie,...picks.filter(t=>t.type==='movie')]);
  const series=unique([...feeds.series,...picks.filter(t=>t.type==='series')]);
  const all=catalogTitles=mixed(movie,series);
  const now=new Date().getFullYear();
  const fresh=all.filter(t=>Number(t.year)===now && t.rating>0);
  const rated=all.filter(t=>t.rating>=8).sort(byRating);
  const quick=movie.filter(t=>t.minutes>0 && t.minutes<=90);
  const family=all.filter(t=>t.genres.includes('Family'));
  const hidden=all.slice(180).filter(t=>t.rating>=7.5 && Number(t.year)<now-2);
  const trending=mixed(feeds.movie.slice(0,50),feeds.series.slice(0,50));
  library={home:all,browse:all,movie,series,picks,trending,rated,quick,family,hidden,fresh};
}
function shelves() {
  const seed=merged(saved).find(t=>t.genres.length);
  const related=Discovery.similar(catalogTitles,seed,new Set(saved.map(t=>t.id)));
  const lists={...library,related,search:results,saved:merged(saved),history:merged(recent),resume:merged(progress)};
  const names={home:'Discover',browse:'Browse all',movie:'Movies',series:'TV Shows',picks:'Top picks',
    trending:'Trending now',related:seed?'Because you saved '+seed.name:'For you',rated:'Highest rated',
    quick:'90 minutes or less',family:'Family movie night',hidden:'Hidden gems',fresh:'New this year',
    resume:'Continue Watching',saved:'My List',history:'Watch History',search:'Results for “'+query+'”'};
  return {lists,names};
}
let currentPage=1, sort='default';
const pageSize=36;
const gridTypes=['home','browse','movie','series'];
function ordering() {
  const options={default:page==='search'?'Relevance':page==='saved'||page==='history'?'Recent first':'Recommended',
    new:'Newest first',old:'Oldest first',rating:'Highest rated',short:'Shortest first',name:'Title A–Z'};
  return '<select id="order" aria-label="Sort titles">'+Object.entries(options).map(([key,name])=>
    '<option value="'+key+'" '+(key===sort?'selected':'')+'>'+name+'</option>').join('')+'</select>';
}
function changePage(number) {
  const old=currentPage;
  currentPage=Math.max(1,Math.min(Math.ceil(visible.length/pageSize),Math.floor(Number(number))||1));
  if(old===currentPage) {$('#pageNumber').value=currentPage;return;}
  render();
  catalog.scrollIntoView({block:'start'});
  $('.grid .tile')?.focus({preventScroll:true});
}
$('#previousPage').onclick=()=>changePage(currentPage-1);
$('#nextPage').onclick=()=>changePage(currentPage+1);
$('#pageNumber').onchange=e=>changePage(e.target.value);
$('#pageNumber').onkeydown=e=>{if(e.key==='Enter') e.target.blur();};
catalog.addEventListener('change',e=>{
  if(e.target.id==='order') {
    sort=e.target.value;
    currentPage=1;
    render();
    $('#order').focus({preventScroll:true});
  }
});
function setPaging(browsing) {
  const pages=Math.max(1,Math.ceil(visible.length/pageSize));
  currentPage=Math.min(currentPage,pages);
  $('#pagination').hidden=browsing||pages<=1;
  $('#pageNumber').value=currentPage;
  $('#pageNumber').max=pages;
  $('#pageCount').textContent=pages;
  $('#previousPage').disabled=currentPage===1;
  $('#nextPage').disabled=currentPage===pages;
  $('#extend').hidden=browsing||!gridTypes.includes(page);
  $('#loadMore').disabled=loadingMore;
  $('#loadMore').textContent=loadingMore?'Loading…':'Load more titles';
  $('#feedNote').textContent=feedNote;
}
function rails(lists,names) {
  const scrollPositions=new Map($$('.rail').map(r=>[r.parentElement.dataset.row,r.scrollLeft]));
  $('#continue').innerHTML=row(names.resume,lists.resume,'resume');
  const shown=new Set([featured[slide][0],...progress.map(t=>t.id)]);
  const keys=['picks','related','trending','fresh','rated','quick','movie','series','family','hidden'];
  catalog.innerHTML=keys.map(k=>{
    const items=lists[k].filter(t=>!shown.has(t.id));
    if(!items.length && lists[k].length) return row(names[k],lists[k],k);
    for(const t of items.slice(0,8)) shown.add(t.id);
    return row(names[k],items,k);
  }).join('');
  $$('.rail').forEach(rail=>{
    const [prev,next]=rail.previousElementSibling.querySelectorAll('.round');
    rail.scrollLeft=scrollPositions.get(rail.parentElement.dataset.row)||0;
    rail.onscroll=()=>{
      prev.disabled=rail.scrollLeft<2;
      next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
    };
    rail.onscroll();
  });
}
function render() {
  const f=filterValues();
  const {lists,names}=shelves();
  const browsing=page==='home'&&!limits(f);
  const list=lists[page];
  const focus=document.activeElement;
  const restore=focus.closest('.row,.grid')?[focus.closest('.row')?.dataset.row,focus.dataset.details||focus.dataset.play||focus.dataset.save,focus.className]:null;
  visible=Discovery.ordered(list.filter(t=>Discovery.matches(t,f)),sort);
  setPaging(browsing);
  $('#continue').hidden=!browsing || !progress.length;
  const heroPlay=$('#intro [data-play]');
  if(heroPlay) heroPlay.innerHTML=icon('play')+playLabel(pointFor(heroPlay.dataset.play));
  $$('header [data-nav]').forEach(btn=>{
    if(btn.dataset.nav===page) btn.setAttribute('aria-current','page');
    else btn.removeAttribute('aria-current');
  });
  $('#feature').hidden=!browsing;
  reflect(f);
  if(browsing) rails(lists,names);
  else {
    $('#continue').replaceChildren();
    const clearHistory=page==='history'&&recent.length?'<button class="link" id="clearHistory">Clear history</button>':'';
    const empty=page==='saved'&&!saved.length?'Use the + button on a title to save it here.':
      page==='history'&&!recent.length?'Titles you open will appear here.':
      limits(f)?'No matches. Try removing a filter.':'No matches. Try another title.';
    const loading=page==='search'&&note==='Searching…';
    const enrich=['search','saved','history'].includes(page) && ensureFilterData(list,f);
    const msg=(page==='search'?note:'')+(enrich?' Checking title details…':'');
    const start=(currentPage-1)*pageSize;
    const section=visible.slice(start,start+pageSize);
    const range=visible.length>pageSize?(start+1)+'–'+(start+section.length)+' of ':'';
    catalog.innerHTML='<div class="head"><h2>'+escapeHTML(names[page])+'</h2><span class="total">'+range+visible.length.toLocaleString('en-US')+
      (visible.length===1?' title':' titles')+'</span>'+clearHistory+(visible.length>1?ordering():'')+'</div>'+
      (msg?'<div class="progress" role="status">'+msg+'</div>':'')+
      (visible.length?'<div class="grid'+(page==='resume'?' resume-grid':'')+'">'+section.map(page==='resume'?progressCard:tile).join('')+'</div>':
      loading||enrich||msg?'':'<p class="empty">'+empty+'</p>');
    $('#announce').textContent=visible.length+' matching titles';
  }
  refreshButtons();
  if(focus.id==='order') $('#order')?.focus({preventScroll:true});
  if(restore?.[1]) {
    const btn=$$('.row button,.grid button').find(b=>(b.dataset.details||b.dataset.play||b.dataset.save)===restore[1]&&b.closest('.row')?.dataset.row===restore[0]&&b.className===restore[2]);
    btn?.focus({preventScroll:true});
  }
}
async function json(path,signal) {
  const response=await fetch(api+path,{signal});
  if(!response.ok) throw new Error('Catalog unavailable');
  return response.json();
}
let feedNote='',loadingMore=false;
const cursor={movie:0,series:0};
const types=['movie','series'];
async function fetchPage(type,skip) {
  const path='/catalog/'+type+'/top'+(skip?'/skip='+skip:'')+'.json';
  const data=await json(path,AbortSignal.timeout(24000));
  return (await Discovery.publicItems(data.metas)).filter(t=>!t.released || !(Date.parse(t.released)>Date.now())).map(add).filter(Boolean);
}
async function loadIndex() {
  try {
    const response=await fetch('./catalog.json?v=5',{signal:AbortSignal.timeout(10000)});
    if(!response.ok) throw Error('Index unavailable');
    const index=await response.json();
    for(const type of types) {
      const rows=index[type].records.map(([id,name,year,rating,minutes,tags])=>{
        const genres=tags.map(n=>index.genres[n]);
        return add({id,type,name,year,rating,minutes,genres});
      });
      feeds[type]=unique([...feeds[type],...rows]);
      cursor[type]=index[type].skip;
    }
    feedNote='';
  } catch {
    feedNote='The full index did not load. Try loading more titles.';
  }
  catalogChanged();
}
const imdbId=term=>term.match(/^(?:https?:\/\/(?:www\.|m\.)?imdb\.com\/title\/)?(tt\d{6,12})(?:[/?#].*)?$/)?.[1];
function localMatches(term,id=imdbId(term)) {
  return [...titles.values()].filter(t=>id?t.id===id:t.name.toLowerCase().includes(term));
}
function catalogChanged() {
  rebuildLibrary();
  if(page==='search' && query.length) {
    results=unique([...results,...localMatches(query.toLowerCase())]);
  }
  render();
}
async function refreshPopular(type) {
  try {
    const live=await fetchPage(type,0);
    feeds[type]=unique([...live,...feeds[type]]);
    cursor[type]=Math.max(50,cursor[type]);
    catalogChanged();
  } catch { /* Retain the local index when the live popular feed is offline. */ }
}
$('#loadMore').onclick=async()=>{
  if(loadingMore) return;
  loadingMore=true;
  const filter=filterValues();
  const wanted=filter.type?[filter.type]:types;
  const prior=catalogTitles.length;
  feedNote='Fetching the next catalog batch…';
  setPaging(false);
  const requests=await Promise.allSettled(wanted.map(async type=>{
    const rows=await fetchPage(type,cursor[type]);
    feeds[type]=unique([...feeds[type],...rows]);
    cursor[type]+=50;
  }));
  loadingMore=false;
  rebuildLibrary();
  const delta=catalogTitles.length-prior;
  const failed=requests.some(r=>r.status==='rejected');
  feedNote=(delta?'Added '+delta+' titles to the catalog. ':'')+
    (failed?'Some titles could not load. Try again.':!delta?'No new titles in this batch.':'');
  render();
};
// Search pages can contain dozens of sparse results. Limit concurrent lookups
// and abandon queued work as soon as a query or filter no longer needs it.
const pending=new Map(), lookedUp=new Set();
function enrichTitle(t) {
  if(pending.has(t.id)) return pending.get(t.id);
  const job=json('/meta/'+t.type+'/'+t.id+'.json',AbortSignal.timeout(9500))
    .then(({meta})=>{
      if(meta?.id!==t.id||meta.type!==t.type) throw Error('Mismatched title');
      return add(meta);
    }).catch(()=>null).finally(()=>{pending.delete(t.id);lookedUp.add(t.id);});
  pending.set(t.id,job);
  return job;
}
function ensureFilterData(list,f) {
  if(!f.genres.length && !f.rating && !f.runtime) return false;
  const missing=list.filter(t=>!lookedUp.has(t.id)&&(!f.type||t.type===f.type)&&(!f.year||t.year===f.year)&&
    ((f.genres.length&&!t.genres.length)||(f.rating&&!t.rating)||(f.runtime&&!t.minutes)));
  for(const t of missing) {
    if(checking>=4) break;
    if(pending.has(t.id)) continue;
    checking++;
    enrichTitle(t).finally(()=>{checking--;render();});
  }
  return missing.length>0;
}
function paintDetails(t,loading=false) {
  $('#detailTitle').textContent=t.name;
  $('#facts').innerHTML=[t.rating?'<span><b>IMDb</b>'+t.rating.toFixed(1)+'</span>':'',escapeHTML(t.year),
    runtimeLabel(t),escapeHTML(t.genres.join(', '))].filter(Boolean).join('<i></i>');
  $('#overview').textContent=t.description||featured.find(x=>x[0]===t.id)?.[4]||
    (loading?'Loading synopsis…':'A synopsis isn’t available for this title.');
  $('#cast').textContent=t.cast.length?'Starring '+t.cast.join(', '):'';
}
// A catalog refresh can replace the poster while either modal is open.
let returnFocus;
function recordFocus() {
  const el=document.activeElement;
  if(!el.closest('.row,.grid')) {returnFocus=null;return;}
  const key=['details','play','save'].find(key=>el.dataset[key]);
  const row=el.closest('.row')?.dataset.row;
  returnFocus=key?(row?'[data-row="'+row+'"]':'.grid')+' [data-'+key+'="'+el.dataset[key]+'"]':null;
}
function restoreFocus() {
  if(details.open || dialog.open || !returnFocus) return;
  if(document.activeElement===document.body || document.activeElement.closest('dialog')) {
    (document.querySelector(returnFocus)||$('.grid .tile')||$('nav [aria-current]'))?.focus({preventScroll:true});
  }
  returnFocus=null;
}
details.onclose=restoreFocus;
async function showDetails(id,random=false) {
  const t=titles.get(id);
  if(!t) return;
  if(!details.open) recordFocus();
  isPick=random;
  selectedDetail=id;
  $('#detailKind').textContent=(random?'Your pick   /   ':'')+typeName(t.type);
  const art=$('.still img');
  art.hidden=false;
  art.src=imageURL(id,true);
  $('#start').dataset.play=id;
  $('#addTitle').dataset.save=id;
  $('#reroll').hidden=!random||visible.length<2;
  const needed=!t.description||!t.genres.length||!t.minutes||!t.rating;
  paintDetails(t,needed);
  paintProgress(t);
  moreLike(t);
  refreshButtons();
  if(!details.open) details.showModal();
  details.scrollTop=0;
  if(needed) {
    await enrichTitle(t);
    if(selectedDetail===id&&details.open) {paintDetails(t);moreLike(t);}
    if(page!=='home'||limits(filterValues())) render();
  }
}
function surprise() {
  const t=Discovery.random(visible,lastPick);
  if(t){lastPick=t.id;showDetails(t.id,true);}
}
details.querySelector('.still button').onclick=()=>details.close();
details.addEventListener('click',e=>{
  if(e.target!==details)return;
  const rect=details.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom) details.close();
});
$('#surprise').onclick=surprise;
$('#reroll').onclick=surprise;
function applyFilters() {
  currentPage=1;
  const before=$('#feature').hidden;
  render();
  if(before!==$('#feature').hidden) $('.bar').scrollIntoView({block:'nearest'});
}
$('#toggle').onclick=$('#allGenres').onclick=()=>{
  toggleOptions($('#options').hidden);
  if(!$('#options').hidden && $('#options').getBoundingClientRect().bottom>innerHeight) {
    $('.bar').scrollIntoView({block:'start'});
  }
};
$('#options').onchange=e=>{
  if(e.target.id==='type'&&(page==='movie'||page==='series')) page=e.target.value||'home';
  applyFilters();
};
let debounce, searchController, returnTo='home';
function navigate(dest,reset=true) {
  clearTimeout(debounce);
  searchController?.abort();
  page=dest;
  currentPage=1;
  sort='default';
  feedNote='';
  input.value=query='';
  if(reset){resetFilters();toggleOptions(false);}
  if(dest==='series'||dest==='movie') {
    if(reset) $('#type').value=dest;
    else page=$('#type').value||'home';
  }
  window.scrollTo(0,0);
  render();
}
function search() {
  clearTimeout(debounce);
  searchController?.abort();
  query=input.value.trim();
  if (!query) return navigate(page==='search'?returnTo:page,false);
  if(page!=='search') {
    returnTo=page;
    if(page==='movie'||page==='series') $('#type').value=page;
  }
  currentPage=1;
  sort='default';
  page='search';
  const term=query.toLowerCase();
  const id=imdbId(term);
  const local=localMatches(term,id);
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
      return (await Discovery.publicItems(id?[data.meta]:data.metas)).map(add).filter(Boolean);
    }));
    clearTimeout(timeout);
    if(ctl!==searchController || page!=='search' || term!==query.toLowerCase() || (ctl.signal.aborted && ctl.signal.reason!=='timeout')) return;
    const [a,b]=sets.map(s=>s.value||[]);
    const mixed=Array.from({length:Math.max(a.length,b.length)},(_,i)=>[a[i],b[i]]).flat();
    results=unique([...mixed,...localMatches(term,id)]).sort((a,b)=>Number(b.name.toLowerCase()===term)-Number(a.name.toLowerCase()===term));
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
const alternative=$('#alternative'), externalPanel=$('#externalViewing'), externalLink=$('#externalVidSrc');
function resetAlternative() {
  alternative.hidden=externalPanel.hidden=true;
  alternative.setAttribute('aria-expanded','false');
  externalLink.removeAttribute('href');
}
function refreshExternalLink() {
  if(!active || externalPanel.hidden) return;
  const {title,season,episode}=active;
  const url=Playback.urlFor(active,'vidsrc.sh',pointFor(title.id));
  if(externalLink.href===url) return;
  externalLink.href=url;
  $('#externalEpisode').textContent=title.type==='series'?' · Season '+season+' · Episode '+episode:'';
}
alternative.onclick=()=>{
  externalPanel.hidden=!externalPanel.hidden;
  alternative.setAttribute('aria-expanded',String(!externalPanel.hidden));
  if(!externalPanel.hidden) {
    refreshExternalLink();
    externalPanel.scrollIntoView({block:'nearest'});
  }
};
// Let the browser follow the user's link. Stop the embed to avoid double audio.
externalLink.onclick=()=>{
  if(!active || !dialog.open) return;
  remember();
  flushProgress();
  dialog.close();
};
function embed(restart=false) {
  if(!active) return;
  const {title,season,episode,tmdb}=active;
  const vid=provider.value==='vidsrc.sh';
  active.started=false;
  active.finished=false;
  if(restart===true && Playback.sameEpisode(pointFor(title.id),season,episode)) changeProgress(title.id,null,true);
  const point=pointFor(title.id);
  alternative.hidden=false;
  refreshExternalLink();
  $('#fromStart').hidden=!Playback.sameEpisode(point,season,episode)||!point.seconds;
  nextControl();
  screenBox.replaceChildren();
  $('#message').textContent=vid?'VidSrc may block embedded playback. Use Alternative viewing to open it in a new tab.':'Embedded player pop-ups and page redirects are blocked. In-player ads may appear.';
  if(!vid && !tmdb) {
    screenBox.innerHTML='<div class="failure">No matching CineSrc ID. Try VidSrc or reload the player.</div>';
    return;
  }
  const url=Playback.urlFor(active,provider.value,point);
  const frame=playerFrame(url,title.name+(title.type==='series'?' · Season '+season+' Episode '+episode:''));
  screenBox.append(frame);
  remember();
}
async function play(id,restart=false) {
  const title=titles.get(id);
  if(!title) return;
  const point=pointFor(id);
  const prev=point||recent.find(t=>t.id===id);
  provider.value=point?.provider==='vidsrc.sh'?'vidsrc.sh':'cinesrc.st';
  $('#fromStart').hidden=$('#nextEpisode').hidden=true;
  const state=active={title,season:positive(prev?.season)?prev.season:1,episode:positive(prev?.episode)?prev.episode:1,videos:[],tmdb:ids.get(id)||null};
  $('#playing').textContent=title.name;
  $('#info').textContent=[typeName(title.type),title.year,'IMDb '+id].filter(Boolean).join('  ·  ');
  $('#keep').dataset.save=id;
  refreshButtons();
  $('#message').textContent='Looking up player details…';
  resetAlternative();
  provider.disabled=true;
  screenBox.replaceChildren();
  episodes.replaceChildren();
  if(!dialog.open) dialog.showModal();
  try {
    if(!state.tmdb || title.type==='series') {
      const {meta}=await json('/meta/'+title.type+'/'+id+'.json',AbortSignal.timeout(10000));
      if(active!==state) return;
      if(Discovery.adult(meta)) {
        active=null;
        dialog.close();
        notify('This title is unavailable.');
        return;
      }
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
  embed(restart);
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
function finishEpisode() {
  const {title,season,episode,videos}=active;
  const point=pointFor(title.id);
  if(point && !Playback.sameEpisode(point,season,episode) && !active.started) return;
  const next=title.type==='series' && Playback.nextEpisode(videos,season,episode);
  changeProgress(title.id,next?{...title,...next,provider:provider.value}:null,true);
  $('#fromStart').hidden=true;
  active.finished=true;
}
function nextControl() {
  const {videos,season,episode}=active;
  $('#nextEpisode').hidden=!Playback.nextEpisode(videos,season,episode);
}
$('#nextEpisode').onclick=()=>{
  const next=Playback.nextEpisode(active.videos,active.season,active.episode);
  if(!next) return;
  active.season=next.season;
  active.episode=next.episode;
  episodeMenu();
  embed();
};
$('#fromStart').onclick=()=>embed(true);
dialog.onclose=()=>{
  if(dialog.open) return;
  resetAlternative();
  flushProgress();
  active=null;
  screenBox.replaceChildren();
  provider.value='cinesrc.st';
  render();
  restoreFocus();
};
window.addEventListener('message',event=>{
  if(!active || !dialog.open) return;
  const update=Playback.eventFor(event,screenBox.querySelector('iframe')?.contentWindow,provider.value,active);
  if(!update) return;
  const {title,season,episode}=active;
  if(update.error) {
    $('#message').textContent='The player reported an error. Try reloading or switching players. Pop-up protection stays on.';
  } else if(update.change) {
    if(update.season===season && update.episode===episode) return;
    active.season=update.season;
    active.episode=update.episode;
    active.started=false;
    active.finished=false;
    episodeMenu();
    if(!update.internal) embed();
    else {nextControl();remember();$('#fromStart').hidden=true;}
  } else if(update.ended) {
    finishEpisode();
  } else {
    if(active.finished && update.seconds>update.duration*.9) return;
    const immediate=!active.started;
    active.started=true;
    active.finished=false;
    $('#fromStart').hidden=false;
    changeProgress(title.id,{...title,season,episode,...update,provider:provider.value},immediate);
  }
  refreshExternalLink();
});
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn) return;
  const d=btn.dataset;
  if(d.nav) navigate(d.nav);
  if(d.details) showDetails(d.details);
  if(d.play) {
    if(!details.open) recordFocus();
    if(details.open) details.close();
    play(d.play);
  }
  if('genre' in d) {
    if(!d.genre) selected.clear();
    else if(selected.has(d.genre)) selected.delete(d.genre);
    else selected.add(d.genre);
    applyFilters();
  }
  if('clear' in d){if(page==='movie'||page==='series')page='home';resetFilters();applyFilters();}
  if(d.save) save(d.save);
  if(d.step) hero(slide+Number(d.step));
  if(d.slide) hero(Number(d.slide));
  if(d.scroll){
    const rail=btn.closest('.row').querySelector('.rail');
    rail.scrollBy({left:rail.clientWidth*Number(d.scroll),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  if(btn.id==='clearHistory' && confirm('Clear history and Continue Watching on this device?')){
    recent=[];progress=[];store('history',recent);store('progress',progress);render();
  }
  if(btn.id==='retry') search();
});
input.oninput=search;
input.onkeydown=e=>{
  if(e.key==='Enter') {e.preventDefault();input.blur();}
  if(e.key==='Escape'){e.preventDefault();navigate(page==='search'?returnTo:page);input.blur();}
};
document.addEventListener('keydown',e=>{
  if(dialog.open || details.open || e.target===input || e.ctrlKey || e.altKey || e.metaKey) return;
  if(e.key==='/'){e.preventDefault();input.focus();input.select();}
  if(e.key==='Escape' && !$('#options').hidden) toggleOptions(false);
  else if(e.key==='Escape' && page==='search') navigate(returnTo);
});
function resize() {
  input.placeholder=innerWidth<=680?'Search titles':'Search movies & TV shows';
  $$('.rail').forEach(rail=>rail.onscroll?.());
}
window.addEventListener('resize',resize);
async function startWatch() {
  [saved,recent,progress]=await Promise.all([read('list'),read('history'),read('progress')]);
  progress=unique(progress.filter(Playback.valid));
  rebuildLibrary();
  hero(0);
  render();
  resize();
  loadIndex().then(()=>types.forEach(refreshPopular));
  const seed=saved[0] && titles.get(saved[0].id);
  if(seed && !seed.genres.length) enrichTitle(seed).then(()=>{store('list',merged(saved));render();});
}
startWatch();
