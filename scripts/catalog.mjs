// Refresh compact title facts from the same provider as live search.
// Run from the repository root with Node 20+. No keys or build step needed.
import {readFile,writeFile} from 'node:fs/promises';
import Discovery from '../discovery.js';
const cache=process.argv[2];
const output={};
const seen=new Set();
const genres=[];
for(const [type,limit] of [['movie',2200],['series',1450]]) {
  const records=[];
  for(let skip=0;skip<limit;skip+=50) {
    const path=type+'/top'+(skip?'/skip='+skip:'')+'.json';
    let data;
    if(cache) data=JSON.parse(await readFile(cache+'/'+path.replaceAll('/','_'),'utf8'));
    else {
      const response=await fetch('https://v3-cinemeta.strem.io/catalog/'+path,{signal:AbortSignal.timeout(45000)});
      if(!response.ok) throw Error(path+' returned '+response.status);
      data=await response.json();
    }
    for(const item of await Discovery.publicItems(data.metas)) {
      const t=Discovery.normalize(item);
      if(seen.has(t.id) || t.type!==type || !item.name || !t.genres.length) continue;
      if(item.released && Date.parse(item.released)>Date.now()) continue;
      seen.add(t.id);
      const tags=t.genres.map(g=>{
        if(!genres.includes(g)) genres.push(g);
        return genres.indexOf(g);
      });
      records.push([t.id,t.name,t.year,t.rating,t.minutes,tags]);
    }
  }
  console.log(type,records.length);
  output[type]={skip:limit,records};
}
await writeFile('catalog.json',JSON.stringify({genres,...output})+'\n');
