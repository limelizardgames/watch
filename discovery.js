// Data utilities shared by the static site and node --test.
const Discovery = (() => {
  function minutes(value) {
    const s=String(value||'').trim().toLowerCase();
    if (/^\d+$/.test(s)) return Number(s);
    return 60*Number(s.match(/(\d+)\s*h/)?.[1]||0) + Number(s.match(/(\d+)\s*m/)?.[1]||0);
  }
  function normalize(item,prev={}) {
    const list=item.genres||item.genre||[];
    const genres=Array.isArray(list)?list:String(list).split(',');
    const names=genres.map(v=>String(v).trim().replace(/^science fiction$/i,'Sci-Fi')).filter(Boolean);
    const rating=Number(item.imdbRating||item.rating);
    return {
      id:item.imdb_id||item.id, type:item.type, name:String(item.name),
      year:String(item.year||item.releaseInfo||prev.year||'').slice(0,4),
      rating:rating>0&&rating<=10?rating:prev.rating||0,
      minutes:minutes(item.minutes||item.runtime)||prev.minutes||0,
      genres:[...new Set([...(prev.genres||[]),...names])],
      description:String(item.description||prev.description||''),
      cast:Array.isArray(item.cast)?item.cast.slice(0,4).map(String):prev.cast||[]
    };
  }
  function matches(t,f) {
    if (f.type && t.type!==f.type) return false;
    if (f.year && Number(t.year)!==Number(f.year)) return false;
    if (f.rating && !(t.rating>=Number(f.rating))) return false;
    if (f.runtime) {
      const [lo,hi]=f.runtime.split('-').map(Number);
      if (!t.minutes || t.minutes<lo || (hi && t.minutes>=hi)) return false;
    }
    return !f.genres.length || f.genres.some(g=>t.genres.includes(g));
  }
  function similar(catalog,seed,exclude) {
    if (!seed) return [];
    const scored=catalog.filter(t=>!exclude.has(t.id)).map(t=>({
      t, common:t.genres.filter(g=>seed.genres.includes(g)).length
    }));
    return scored.filter(x=>x.common).sort((a,b)=>b.common-a.common ||
      Number(b.t.type===seed.type)-Number(a.t.type===seed.type) ||
      b.t.rating-a.t.rating).map(x=>x.t);
  }
  function random(list,last,rng=Math.random) {
    const candidates=list.length>1?list.filter(t=>t.id!==last):list;
    return candidates[Math.floor(rng()*candidates.length)];
  }
  return {minutes,normalize,matches,similar,random};
})();
if (typeof module!=='undefined') module.exports=Discovery;
