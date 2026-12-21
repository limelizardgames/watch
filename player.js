// Keep the same iframe restrictions for both player providers.
function playerFrame(url,title) {
  const frame=document.createElement('iframe');
  frame.title=title;
  frame.sandbox='allow-scripts allow-same-origin allow-presentation';
  frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
  frame.referrerPolicy='origin';
  frame.src=url;
  return frame;
}

// Only the owner of the live iframe can update progress. Never use the
// provider message to choose a different title or construct a player URL.
const Playback=(()=>{
  function position(n) {
    return Number.isFinite(n) && n>=0 && n<604800;
  }
  function episode(n) {
    return Number.isInteger(n) && n>0 && n<=99999;
  }
  function sameEpisode(point,season,number) {
    return point && (point.type==='movie'||(point.season===season && point.episode===number));
  }
  function clock(n) {
    const s=Math.floor(n),m=Math.floor(s/60),pad=x=>String(x).padStart(2,'0');
    return (m>=60?Math.floor(m/60)+':'+pad(m%60):m)+':'+pad(s%60);
  }
  function eventFor(event,source,provider,state) {
    if(!source || event.source!==source || event.origin!=='https://'+provider) return;
    const msg=event.data;
    if(!msg || typeof msg!=='object') return;
    let seconds,duration;
    if(provider==='cinesrc.st') {
      if(msg.type==='cinesrc:error') return {error:true};
      if(msg.type==='cinesrc:ended') return {ended:true};
      if(msg.type==='cinesrc:nextepisode' && state.title.type==='series' &&
         episode(msg.season) && episode(msg.episode)) {
        return {change:true,season:msg.season,episode:msg.episode,internal:msg.internalNavigation===true};
      }
      if(!['cinesrc:timeupdate','cinesrc:seeked','cinesrc:pause'].includes(msg.type)) return;
      seconds=msg.currentTime;
      duration=msg.duration;
    } else if(provider==='vidsrc.sh' && msg.type==='PLAYER_EVENT') {
      const data=msg.data, info=data?.player_info;
      if(!info || (info.imdb && info.imdb!==state.title.id) ||
          (!info.imdb && (!state.tmdb || Number(info.tmdb)!==state.tmdb))) return;
      if(state.title.type==='series' && (Number(info.season)!==state.season || Number(info.episode)!==state.episode)) return;
      if(data.player_status==='completed') return {ended:true};
      if(!['playing','paused','seeked'].includes(data.player_status)) return;
      seconds=data.player_progress;
      duration=data.player_duration;
    }
    if(!position(seconds) || !position(duration) || duration<=0 || seconds>duration) return;
    if(seconds>=duration-2 && seconds/duration>=0.98) return {ended:true};
    if(seconds>=5) return {seconds:Math.floor(seconds),duration:Math.ceil(duration)};
  }
  function urlFor(state,provider,point) {
    const {title,tmdb,season,episode:number}=state;
    const series=title.type==='series', media=series?'tv/':'movie/';
    const time=sameEpisode(point,season,number)&&position(point.seconds)?Math.floor(point.seconds):0;
    if(provider==='vidsrc.sh') return 'https://vidsrc.sh/embed/'+media+title.id+
      (series?'/'+season+'/'+number:'')+(time?'?startAt='+time:'');
    return 'https://cinesrc.st/embed/'+media+tmdb+'?'+(series?'s='+season+'&e='+number+'&autonext=false&':'')+
      'color=%23bcfb45&autoplay=false'+(time?'&t='+time+'&continueprompt=false':'');
  }
  function nextEpisode(videos,season,number) {
    const index=videos.findIndex(v=>v.season===season && v.episode===number);
    if(index<0) return null;
    const next=videos[index+1];
    if(!next || (next.released && Date.parse(next.released)>Date.now())) return null;
    return {season:next.season,episode:next.episode,seconds:0,duration:0,upNext:true};
  }
  function valid(point) {
    return episode(point.season) && episode(point.episode) &&
      (point.upNext===true ? point.type==='series' && point.seconds===0 :
        position(point.seconds)&&point.seconds>=5&&position(point.duration)&&point.seconds<point.duration);
  }
  return {clock,eventFor,sameEpisode,nextEpisode,urlFor,valid};
})();
if(typeof module!=='undefined') module.exports=Playback;
