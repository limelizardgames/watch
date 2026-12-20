'use strict';
// Keep parsing, sorting and full-text search off the page's event loop.
// A lock terminates this worker and discards the whole index.
const PAGE_SIZE=36;
const normalize=value=>String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

function exportPath(prefix,date) {
  if(!/^[a-z_]+_$/.test(prefix)) throw Error('Invalid feed');
  const [y,m,d]=date.toISOString().slice(0,10).split('-');
  return 'https://files.tmdb.org/p/exports/'+prefix+m+'_'+d+'_'+y+'.json.gz';
}

async function download(prefix,day) {
  const res=await fetch(exportPath(prefix,day),{credentials:'omit',referrerPolicy:'no-referrer',
    signal:AbortSignal.timeout(30000),cache:'no-store'});
  if(!res.ok) throw Error('Export unavailable');
  const body=await res.blob();
  const magic=new Uint8Array(await body.slice(0,2).arrayBuffer());
  const raw=magic[0]===31 && magic[1]===139
    ? body.stream().pipeThrough(new DecompressionStream('gzip')) : body.stream();
  const lines=raw.pipeThrough(new TextDecoderStream()).getReader();
  const rows=new Map();
  let tail='';
  function parse(line) {
    if(!line.trim()) return;
    const t=JSON.parse(line);
    if(t.adult!==true || !Number.isSafeInteger(t.id) || t.id<=0 || typeof t.original_title!=='string') return;
    const title=t.original_title.trim();
    if(title) rows.set(t.id,{tmdb:t.id,title,popularity:Number(t.popularity)||0});
  }
  while(true) {
    const {done,value}=await lines.read();
    if(done) break;
    const chunk=(tail+value).split('\n');
    tail=chunk.pop();
    for(const line of chunk) parse(line);
  }
  parse(tail);
  if(!rows.size) throw Error('Empty feed');
  return rows;
}

function makeIndex(rows,extras) {
  for(const t of extras) rows.set(t.tmdb,{...rows.get(t.tmdb),...t});
  const pinned=new Map(extras.map((t,i)=>[t.tmdb,i]));
  const entries=[];
  for(const movie of rows.values()) {
    const key=normalize(movie.title);
    entries.push({movie,key,rank:pinned.get(movie.tmdb)??Infinity,
      text:[key,movie.id,movie.tmdb,movie.year,...(movie.genres||[])].join(' ').toLowerCase()});
  }
  return entries;
}

function select(entries,query,order) {
  const term=normalize(query);
  const num=query.trim().match(/^(?:tmdb\s*|#)(\d+)$/i)?.[1];
  const matches=num?entries.filter(t=>t.movie.tmdb===Number(num)):
    term?entries.filter(t=>t.text.includes(term)):entries.slice();
  const compare=order==='az'?(a,b)=>a.key<b.key?-1:a.key>b.key?1:a.movie.tmdb-b.movie.tmdb:
    order==='latest'?(a,b)=>b.movie.tmdb-a.movie.tmdb:
    (a,b)=>a.rank-b.rank || (b.movie.popularity||0)-(a.movie.popularity||0) || b.movie.tmdb-a.movie.tmdb;
  matches.sort((a,b)=> (term && Number(b.key===term)-Number(a.key===term)) || compare(a,b));
  return matches;
}

function pageAt(list,wanted) {
  const pages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));
  const page=Math.max(1,Math.min(Math.floor(Number(wanted))||1,pages));
  const start=(page-1)*PAGE_SIZE;
  return {page,pages,start,count:list.length,items:list.slice(start,start+PAGE_SIZE).map(t=>t.movie)};
}

if(typeof module!=='undefined') module.exports={exportPath,makeIndex,select,pageAt,download};
else {
  let extras=[],rows=new Map(),entries=[],matched=[],day='',status='loading',last='',criteria={};
  function display() {
    const {q='',order='featured',page=1,revision}=criteria;
    const key=JSON.stringify([q,order]);
    if(last!==key) {
      matched=select(entries,q,order);
      last=key;
    }
    postMessage({...pageAt(matched,page),status,day,revision,total:entries.length});
  }
  function rebuild() {
    entries=makeIndex(rows,extras);
    last='';
    display();
  }
  async function refresh(prefix) {
    status='loading';
    display();
    for(let i=0;i<3;i++) {
      const date=new Date(Date.now()-i*86400000);
      try {
        rows=await download(prefix,date);
        day=date.toISOString().slice(0,10);
        status='ready';
        rebuild();
        return;
      } catch(err) {
        if(err.name==='TimeoutError') break;
      }
    }
    status='failed';
    display();
  }
  self.onmessage=({data})=>{
    if(data.type==='start') {
      extras=data.movies;
      criteria=data.criteria;
      entries=makeIndex(rows,extras);
      refresh(data.prefix);
    } else if(data.type==='retry') {
      if(status!=='loading') refresh(data.prefix);
    } else if(data.type==='add') {
      extras=[data.movie,...extras.filter(t=>t.tmdb!==data.movie.tmdb)];
      criteria=data.criteria;
      rebuild();
    } else {
      criteria=data.criteria;
      display();
    }
  };
}
