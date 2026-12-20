const test=require('node:test');
const assert=require('node:assert/strict');
const {keyFor,unlock,fromMeta}=require('../collection.js');
const {publicItems}=require('../discovery.js');

test('public filter checks both genre fields and flags',async()=>{
  const movie={id:'tt0000001',genres:['Adventure']};
  const records=[movie,{...movie,genres:['Comedy','Adult']},{...movie,genre:'Action, adult'},
    {...movie,isAdult:1},{...movie,adult:true},null];
  assert.deepEqual(await publicItems(records),[movie]);
});

test('only a matching movie with a positive TMDB ID can supply a player link',()=>{
  const m={id:'tt0000001',type:'movie',name:'Demo',moviedb_id:23};
  assert.equal(fromMeta(m,m.id).tmdb,23);
  for(const patch of [{id:'tt0000002'},{type:'series'},{moviedb_id:0},{moviedb_id:'23/abc'}])
    assert.equal(fromMeta({...m,...patch},m.id),null);
});

test('unlock requires both credentials and an unmodified payload',async()=>{
  const salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await keyFor('test-user','example only',salt,'encrypt');
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,Buffer.from('[1]'));
  const encode=b=>Buffer.from(b).toString('base64');
  const file={salt:encode(salt),iv:encode(iv),data:encode(data)};
  assert.deepEqual(await unlock(file,'test-user','example only'),[1]);
  await assert.rejects(unlock(file,'other','example only'));
  await assert.rejects(unlock(file,'test-user','wrong'));
  new Uint8Array(data)[0]^=1;
  await assert.rejects(unlock({...file,data:encode(data)},'test-user','example only'));
});
