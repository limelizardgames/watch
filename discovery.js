// Data utilities shared by the static site and node --test.
const Discovery = (() => {
  // Keep known adult titles out of public results even if a preview omits genre flags.
  const excluded = new Set([
    "11ac843e7dda6339b9a38431ee39a3a95902b30ed4192d9399e6d5b90cbfc515",
    "12dd0f5c61f3fe652e9bac6c22c8de9d8a06e127ef626024c48d220fda39d11f",
    "2909c164a2d5b08e4f581d11e7418f96cbeb6dd75f6a10fb50a5c8e5ca4050b8",
    "2c07cb9dfe528798b4026013d9c63b3dc5d06652401af94b36669d788091a55c",
    "843e015963be1801a87b8e0b8a6e70b2f69dcf88200f2d10964fe338f39c18d3",
    "88c4486b4b5263c8f0c2ddfd23a292e3e39f0cca6df4866791993c9e4a8f9731",
    "8e58a02fb4e2b647248de4413ab765646b34fb148ccb8afb101a1249d45bdf15",
    "97fd286948f5e53bc972afcfcea1ccc7e35bc1bd841f6072441f132f77ecc0c8",
    "98835e502edaecc3a0be9a1ab8962b992b2a1b2f4d038b59f733bec38acf6a5c",
    "bd87daa1ff156534ff71c95b97a60104d083022a0b7203e699d5850d88225aa7",
    "e609fbf1a1f4fc5d916905ac399f493491a393bf7adf34138a0d265700e86bcd"
]);
  function adult(item) {
    return !!(item.adult || +item.isAdult===1 || [item.genre,item.genres].some(list=>
      String(list||'').split(',').some(g=>g.trim().toLowerCase()==='adult')));
  }
  async function publicItems(items) {
    const checks=await Promise.all(items.map(async item=>{
      if(!item || adult(item)) return false;
      const id=item.imdb_id||item.id;
      if(!/^tt[0-9]{6,12}$/.test(id)) return false;
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));
      const fingerprint=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
      return !excluded.has(fingerprint);
    }));
    return items.filter((_,i)=>checks[i]);
  }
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
  function ordered(items,order) {
    const by={
      new:(a,b)=>(Number(b.year)||0)-(Number(a.year)||0),
      old:(a,b)=>(Number(a.year)||Infinity)-(Number(b.year)||Infinity),
      rating:(a,b)=>b.rating-a.rating,
      short:(a,b)=>(a.minutes||Infinity)-(b.minutes||Infinity),
      name:(a,b)=>a.name.localeCompare(b.name)
    };
    return by[order]?items.slice().sort(by[order]):items;
  }
  return {ordered,publicItems,adult,minutes,normalize,matches,similar,random};
})();
if (typeof module!=='undefined') module.exports=Discovery;
