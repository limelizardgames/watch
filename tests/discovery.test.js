const test = require('node:test');
const assert = require('node:assert/strict');
const {publicItems,minutes,normalize,matches,similar,random} = require('../discovery.js');

const movie = normalize({id:'tt0000001',name:'One',type:'movie',releaseInfo:'2024',
  imdbRating:'8.2',genres:['Action','Science Fiction'],runtime:'2h 30m'});
const show = {...movie,id:'tt0000002',type:'series',minutes:44,genres:['Drama']};
const filters = {genres:['Comedy','Sci-Fi'],type:'movie',year:'2024',rating:'8',runtime:'150-0'};

test('accept numeric and mixed runtime formats',()=>{
  assert.deepEqual([89,'90','2h 49m','1 hr 5 min','44 min','N/A'].map(minutes),[89,90,169,65,44,0]);
});
test('merging sparse search results preserves known fields',()=>{
  assert.deepEqual(normalize({name:movie.name,imdb_id:movie.id,type:movie.type},movie),movie);
  assert.equal(normalize({releaseInfo:'2021–2023'}).year,'2021');
});
test('match any chosen genre and require every other filter',()=>{
  assert.ok(matches(movie,filters));
  for(const mismatch of [{type:'series'},{year:'2020'},{rating:'9'},{genres:['Comedy']},{runtime:'60-90'}])
    assert.ok(!matches(movie,{...filters,...mismatch}));
  assert.ok(matches(show,{genres:[],runtime:'0-60'}));
});
test('unknown fields never satisfy an active metadata filter',()=>{
  const unknown=normalize({name:'New'});
  assert.ok(matches(unknown,{genres:[]}));
  for(const f of [{genres:['Drama']},{rating:'5'},{year:'2024'},{runtime:'0-60'}])
    assert.ok(!matches(unknown,{genres:[],...f}));
});
test('runtime bands are exclusive at every boundary',()=>{
  const bands=['0-60','60-90','90-120','120-150','150-0'];
  [59,60,90,120,150].forEach((minutes,i)=>{
    assert.deepEqual(bands.filter(runtime=>matches({...movie,minutes},{genres:[],runtime})),[bands[i]]);
  });
});
test('rank by shared genres and remove saved and unrelated titles',()=>{
  const both={...movie,id:'both'}, one={...movie,id:'one',genres:['Action'],rating:9};
  assert.deepEqual(similar([one,show,movie,both],movie,new Set([movie.id])),[both,one]);
});
test('random picks respect filtering, empty and single lists, and rerolls',()=>{
  const list=[movie,show];
  assert.equal(random([],null),undefined);
  assert.equal(random(list.filter(t=>matches(t,filters)),movie.id),movie);
  assert.equal(random(list,null,()=>0.999),show);
  assert.equal(random(list,show.id,()=>0.999),movie);
});

test('public browsing excludes adult flags and malformed entries before rendering',async()=>{
  const visible={id:'tt0000001',genres:['Adventure']};
  const results=await publicItems([visible,{id:'tt0000002',genres:['Action','Adult']},
    {id:'tt0000003',genre:'Drama, adult'},{id:'tt0000004',adult:true},
    {id:'tt0000005',isAdult:1},null,{id:'invalid'}]);
  assert.deepEqual(results,[visible]);
});
