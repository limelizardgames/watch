const test=require('node:test');
const assert=require('node:assert/strict');
const Playback=require('../player.js');

const source={};
const movie={title:{type:'movie',id:'tt0000001'},tmdb:42,season:1,episode:1};
const series={title:{type:'series',id:'tt0000002'},tmdb:24,season:1,episode:2};
const time={type:'cinesrc:timeupdate',currentTime:71.9,duration:3600};
const cine=(data,extra={})=>Playback.eventFor({source,origin:'https://cinesrc.st',data,...extra},source,'cinesrc.st',series);
const vid=data=>Playback.eventFor({source,origin:'https://vidsrc.sh',data:{type:'PLAYER_EVENT',data}},source,'vidsrc.sh',series);

test('ignore other windows, origins, unrelated messages and invalid time reports',()=>{
  assert.equal(cine(time,{source:{}}),undefined);
  assert.equal(cine(time,{origin:'https://vidsrc.sh'}),undefined);
  for(const msg of [null,'',{}, {...time,currentTime:4.9},{...time,duration:0},
      {...time,currentTime:4001},{...time,currentTime:NaN},{...time,duration:Infinity}]) {
    assert.equal(cine(msg),undefined);
  }
  assert.deepEqual(cine(time),{seconds:71,duration:3600});
  assert.deepEqual(cine({type:'cinesrc:ended'}),{ended:true});
  assert.deepEqual(cine({...time,currentTime:3599}),{ended:true});
});

test('validate the title and episode reported by VidSrc',()=>{
  const info={imdb:series.title.id,season:1,episode:2};
  const msg={player_info:info,player_progress:125.4,player_duration:2222,player_status:'playing'};
  assert.deepEqual(vid(msg),{seconds:125,duration:2222});
  assert.deepEqual(vid({...msg,player_status:'completed'}),{ended:true});
  for(const wrong of [{episode:1},{season:2},{imdb:movie.title.id}]) {
    assert.equal(vid({...msg,player_info:{...info,...wrong}}),undefined);
  }
});

test('preserve the original URLs without progress and resume only the matching episode',()=>{
  const point={...series.title,season:1,episode:2,seconds:250,duration:1800};
  const start='https://cinesrc.st/embed/tv/24?s=1&e=2&autonext=false&color=%23bcfb45&autoplay=false';
  assert.equal(Playback.urlFor(series,'cinesrc.st'),start);
  assert.equal(Playback.urlFor(series,'cinesrc.st',point),start+'&t=250&continueprompt=false');
  assert.equal(Playback.urlFor(series,'vidsrc.sh',point),'https://vidsrc.sh/embed/tv/tt0000002/1/2?startAt=250');
  assert.equal(Playback.urlFor(series,'cinesrc.st',{...point,episode:1}),start);
  assert.equal(Playback.urlFor(movie,'vidsrc.sh'),'https://vidsrc.sh/embed/movie/tt0000001');
  assert.equal(Playback.urlFor(movie,'cinesrc.st'),'https://cinesrc.st/embed/movie/42?color=%23bcfb45&autoplay=false');
});

test('handle a season boundary, an upcoming episode and unknown episodes',()=>{
  const videos=[{season:1,episode:9},{season:2,episode:1,released:'2023-12-11'},{season:2,episode:2,released:'2999-01-01'}];
  const next=Playback.nextEpisode(videos,1,9);
  assert.deepEqual(next,{season:2,episode:1,seconds:0,duration:0,upNext:true});
  assert.equal(Playback.valid({...series.title,...next}),true);
  assert.equal(Playback.nextEpisode(videos,2,1),null);
  assert.equal(Playback.nextEpisode(videos,2,2),null);
  assert.equal(Playback.nextEpisode(videos,1,4),null);
  const change={type:'cinesrc:nextepisode',season:2,episode:1,internalNavigation:true};
  assert.deepEqual(cine(change),{change:true,season:2,episode:1,internal:true});
  assert.equal(cine({...change,episode:-2}),undefined);
});

test('validate stored progress and format time',()=>{
  const point={...movie.title,season:1,episode:1,seconds:90,duration:1220};
  assert.ok(Playback.valid(point));
  for(const invalid of [{seconds:0},{episode:0},{duration:20},{upNext:true,seconds:0}]) {
    assert.ok(!Playback.valid({...point,...invalid}));
  }
  assert.equal(Playback.clock(65),'1:05');
  assert.equal(Playback.clock(3723),'1:02:03');
});
