'use strict';
(() => {
  const $ = selector=>document.querySelector(selector);
  const login=$('#login'), player=$('#player'), screen=$('#screen'), find=$('#find');
  let movies=[], active=null, generation=0, request, timer;

  function resetTimer() {
    clearTimeout(timer);
    if(movies.length && !player.open) timer=setTimeout(lock,10*60*1000);
  }
  function clearPlayer() {
    screen.replaceChildren();
    active=null;
    for(const id of ['#playing','#info','#message']) $(id).textContent='';
    resetTimer();
  }
  function lock() {
    generation++;
    request?.abort();
    movies=[];
    if(player.open) player.close();
    clearPlayer();
    $('#room').hidden=$('#lock').hidden=true;
    $('#gate').hidden=$('#home').hidden=false;
    $('#movies').replaceChildren();
    $('#hint').textContent=$('#warning').textContent=find.value='';
    login.reset();
    $('#submit').disabled=false;
    $('#submit').textContent='Sign in';
    $('#user').focus({preventScroll:true});
  }
  $('#lock').onclick=$('#lockPlayer').onclick=lock;
  addEventListener('pagehide',lock);
  addEventListener('pageshow',e=>{if(e.persisted) lock();});
  for(const event of ['pointerdown','keydown','scroll']) addEventListener(event,resetTimer,{passive:true});

  login.onsubmit=async e=>{
    e.preventDefault();
    if($('#submit').disabled || !login.reportValidity()) return;
    const ticket=++generation;
    const user=$('#user').value, password=$('#password').value;
    $('#password').value='';
    $('#submit').disabled=true;
    $('#submit').textContent='Unlocking…';
    $('#warning').textContent='';
    try {
      if(!crypto.subtle) throw Error('Secure connection required');
      const response=await fetch('./collection.json',{cache:'no-store'});
      if(!response.ok) throw Error('Unavailable');
      const list=await Collection.unlock(await response.json(),user,password);
      if(ticket!==generation) return;
      movies=list;
      login.reset();
      $('#gate').hidden=$('#home').hidden=true;
      $('#room').hidden=$('#lock').hidden=false;
      render();
      resetTimer();
      find.focus({preventScroll:true});
    } catch(err) {
      if(ticket!==generation) return;
      $('#warning').textContent=err.name==='OperationError'?'The username or password is incorrect.':'Unable to load the collection. Check your connection and try again.';
      $('#password').focus();
    } finally {
      if(ticket===generation) {
        $('#submit').disabled=false;
        $('#submit').textContent='Sign in';
      }
    }
  };

  const imdbId=q=>q.match(/^(?:https?:[/][/](?:www[.]|m[.])?imdb[.]com[/]title[/])?(tt[0-9]{6,12})(?:[/?#].*)?$/i)?.[1]?.toLowerCase();
  function render() {
    request?.abort();
    request=null;
    const q=find.value.trim().toLowerCase(), id=imdbId(q);
    const results=movies.filter(m=>id?m.id===id:[m.title,m.year,m.id,...m.genres].join(' ').toLowerCase().includes(q));
    $('#movies').replaceChildren();
    $('#hint').textContent=results.length?results.length+(results.length===1?' movie':' movies'):
      id?'Choose Find movie to look up this IMDb ID.':'No matches. Try a different title or paste an IMDb movie URL.';
    for(const m of results) {
      const card=document.createElement('button');
      card.className='entry';
      for(const [tag,text] of [['small',[m.year,m.runtime,...m.genres].filter(Boolean).join(' · ')],
          ['strong',m.title],['small','IMDb '+m.id],['span','Play with CineSrc']]) {
        const el=document.createElement(tag);
        el.textContent=text;
        card.append(el);
      }
      card.onclick=()=>openMovie(m);
      $('#movies').append(card);
    }
  }
  find.oninput=render;
  $('#searchForm').onsubmit=async e=>{
    e.preventDefault();
    if(!movies.length) return;
    render();
    const id=imdbId(find.value.trim());
    if(!id || movies.some(t=>t.id===id)) {
      $('#movies button')?.focus();
      return;
    }
    const controller=request=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    $('#hint').textContent='Looking up this movie…';
    try {
      const response=await fetch('https://v3-cinemeta.strem.io/meta/movie/'+id+'.json',{signal:controller.signal});
      const movie=response.ok?Collection.fromMeta((await response.json()).meta,id):null;
      if(request!==controller || !movies.length) return;
      if(!movie) {
        $('#hint').textContent='No CineSrc movie ID found for that title.';
        return;
      }
      movies.unshift(movie);
      render();
    } catch {
      if(request===controller && movies.length) $('#hint').textContent='Lookup unavailable. Please try again.';
    } finally {clearTimeout(timeout);}
  };

  function openMovie(movie) {
    if(!movies.includes(movie) || !Number.isSafeInteger(movie.tmdb) || movie.tmdb<1) return;
    active=movie;
    $('#playing').textContent=movie.title;
    $('#info').textContent=[movie.year,'IMDb '+movie.id].filter(Boolean).join(' · ');
    $('#message').textContent='CineSrc · Pop-ups and redirects blocked. Streams may be unavailable.';
    const url='https://cinesrc.st/embed/movie/'+movie.tmdb+'?color=%23bcfb45&autoplay=false';
    screen.replaceChildren(playerFrame(url,movie.title));
    if(!player.open) player.showModal();
    resetTimer();
  }
  $('#close').onclick=()=>player.close();
  $('#retry').onclick=()=>{if(active) openMovie(active);};
  player.onclose=()=>{if(!player.open) clearPlayer();};
  addEventListener('message',e=>{
    if(active && e.origin==='https://cinesrc.st' && e.source===screen.firstChild?.contentWindow && e.data?.type==='cinesrc:error')
      $('#message').textContent='CineSrc could not play this title. Try another movie or reload.';
  });
  lock();
})();
