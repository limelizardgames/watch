const test=require('node:test');
const assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib');
const {makeIndex,select,pageAt,download,exportPath}=require('../catalog-worker.js');
const sample=Array.from({length:73},(_,i)=>({id:i+1,adult:true,original_title:'Example '+(i+1),popularity:i}));
const extras=[{tmdb:1,id:'tt0000011',title:'A Special Film',year:2020}];
const day=new Date('2026-01-02T05:00:00Z');
test('daily filename uses UTC and zero padding',()=>{
  assert.match(exportPath('movies_',day),/movies_01_02_2026.json.gz$/);
});
test('decode the line-separated export, exclude invalid rows and preserve the starter metadata',async t=>{
  const data=[...sample,sample[0],{id:200,adult:false,original_title:'Skip'}, {id:-4,adult:true,original_title:'Invalid'}];
  t.mock.method(globalThis,'fetch',async()=>new Response(gzipSync(data.map(x=>JSON.stringify(x)).join('\n'))));
  const index=makeIndex(await download('movies_',day),extras);
  assert.equal(index.length,73);
  assert.equal(select(index,'','featured')[0].movie.id,extras[0].id);
  assert.equal(select(index,'special film')[0].movie.year,2020);
  assert.equal(select(index,'#1').length,1);
  assert.equal(select(index,'TMDB 17')[0].movie.tmdb,17);
  assert.equal(select(index,'tt0000011')[0].movie.tmdb,1);
  assert.equal(select(index,'','latest')[0].movie.tmdb,73);
});
test('search handles accents, punctuation and empty results',()=>{
  const index=makeIndex(new Map(),[{title:"L’été d’André",tmdb:100}]);
  assert.equal(select(index,"L'ete dandre").length,1);
  assert.equal(pageAt(select(index,'abc'),3).count,0);
});
test('first and last pages clamp correctly with no duplicates',()=>{
  const rows=makeIndex(new Map(),sample.map(t=>({title:t.original_title,tmdb:t.id})));
  const all=select(rows,'','az');
  const batches=[-7,2,9999].map(n=>pageAt(all,n));
  assert.deepEqual(batches.map(b=>b.items.length),[36,36,1]);
  assert.equal(new Set(batches.flatMap(b=>b.items.map(t=>t.tmdb))).size,73);
});
