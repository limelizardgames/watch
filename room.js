'use strict';
(() => {
  const $ = selector=>document.querySelector(selector);
  const login=$('#login'), player=$('#player'), screen=$('#screen'), find=$('#find');
  let worker, prefix, revision=0, generation=0, request, timer, debounce;
  let active=null, items=[], page=1, pages=1, count=0, pendingPick=false;
  let objectURL=null;
  const format=n=>n.toLocaleString('en-US');

  function resetTimer() {
    clearTimeout(timer);
    if(worker && !player.open) timer=setTimeout(lock,10*60*1000);
  }
  function clearSource() {
    screen.replaceChildren();
    if(objectURL) URL.revokeObjectURL(objectURL);
    objectURL=null;
    $('#file').value='';
  }
  function clearPlayer() {
    clearSource();
    $('#optionsLink').removeAttribute('href');
    active=null;
    for(const id of ['#playing','#info','#message']) $(id).textContent='';
    resetTimer();
  }
  function lock() {
    generation++;
    request?.abort();
    worker?.terminate();
    worker=null;
    prefix=null;
    request=null;
    clearTimeout(debounce);
    items=[];
    count=0;
    page=pages=1;
    pendingPick=false;
    $('#sort').selectedIndex=0;
    for(const el of document.querySelectorAll('.pager,#total,#feed')) el.replaceChildren();
    $('#retryFeed').hidden=true;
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
      const response=await fetch('./collection.json?v=3',{cache:'no-store'});
      if(!response.ok) throw Error('Unavailable');
      const list=await Collection.unlock(await response.json(),user,password);
      if(ticket!==generation) return;
      prefix=list.prefix;
      const task=worker=new Worker('catalog-worker.js?v=3');
      task.onmessage=e=>{if(worker===task && e.data.revision===revision) draw(e.data);};
      task.onerror=()=>{
        if(worker===task) $('#feed').textContent='The catalog could not start. Reload to try again.';
      };
      $('#feed').textContent='Opening collection…';
      task.postMessage({type:'start',movies:list.movies,prefix,criteria:criteria(1)});
      login.reset();
      $('#gate').hidden=$('#home').hidden=true;
      $('#room').hidden=$('#lock').hidden=false;
      resetTimer();
      window.scrollTo(0,0);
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
  function criteria(wanted) {
    const term=find.value.trim();
    return {q:imdbId(term)||term,order:$('#sort').value,page:wanted,revision:++revision};
  }
  function navigate(wanted,scroll=false) {
    if(!worker) return;
    clearTimeout(debounce);
    request?.abort();
    request=null;
    worker.postMessage({type:'query',criteria:criteria(wanted)});
    if(scroll) $('#hint').scrollIntoView({block:'start'});
  }
  function pager(container) {
    container.replaceChildren();
    if(pages<=1) return;
    const prev=document.createElement('button'), next=document.createElement('button');
    prev.className=next.className='pill';
    prev.textContent='Previous';
    next.textContent='Next';
    prev.disabled=page===1;
    next.disabled=page===pages;
    prev.onclick=()=>navigate(page-1,true);
    next.onclick=()=>navigate(page+1,true);
    const jump=document.createElement('input');
    jump.type='number';
    jump.setAttribute('aria-label','Go to page');
    jump.min=1;
    jump.max=pages;
    jump.value=page;
    jump.onchange=()=>{if(jump.value) navigate(jump.value,true);};
    jump.onkeydown=e=>{if(e.key==='Enter') jump.blur();};
    const label=document.createElement('label');
    label.append(jump,' / '+format(pages));
    container.append(prev,label,next);
  }

  function draw(data) {
    ({page,pages,count,items}=data);
    $('#total').textContent=format(data.total)+' titles';
    $('#retryFeed').hidden=data.status!=='failed';
    $('#feed').textContent=data.status==='ready'?'TMDB catalog · '+data.day:
      data.status==='loading'?'Loading full catalog… Showing saved titles first.':
      'Full catalog unavailable. Showing saved titles only.';
    $('#hint').textContent=count?format(data.start+1)+'–'+format(data.start+items.length)+' of '+format(count)+' matches':
      imdbId(find.value.trim())?'Choose Find movie to look up this IMDb ID.':'No matches. Try another title or IMDb ID.';
    $('#shuffle').disabled=!count;
    pager($('#topPager'));
    pager($('#bottomPager'));
    $('#movies').replaceChildren();
    for(const m of items) {
      const card=document.createElement('button');
      card.className='entry';
      const meta=[m.year,m.runtime,...(m.genres||[])].filter(Boolean).join(' · ');
      for(const [tag,text] of [['small',meta||'MOVIE'],['strong',m.title],
          ['small',m.id?'IMDb '+m.id:'TMDB '+m.tmdb],['span','Open player']]) {
        const el=document.createElement(tag);
        el.textContent=text;
        card.append(el);
      }
      card.onclick=()=>openMovie(m);
      $('#movies').append(card);
    }
    if(pendingPick!==false) {
      const choice=items[pendingPick-data.start];
      pendingPick=false;
      if(choice) openMovie(choice);
    }
  }
  $('#retryFeed').onclick=()=>worker?.postMessage({type:'retry',prefix});
  $('#sort').onchange=()=>navigate(1);
  $('#shuffle').onclick=()=>{
    if(!count) return;
    pendingPick=Math.floor(Math.random()*count);
    navigate(Math.floor(pendingPick/36)+1);
  };
  find.oninput=()=>{
    request?.abort();
    request=null;
    clearTimeout(debounce);
    pendingPick=false;
    revision++;
    $('#shuffle').disabled=true;
    debounce=setTimeout(()=>navigate(1),180);
  };
  $('#searchForm').onsubmit=async e=>{
    e.preventDefault();
    if(!worker) return;
    const id=imdbId(find.value.trim());
    if(!id) {navigate(1);return;}
    if(items.some(t=>t.id===id)) {navigate(1);return;}
    clearTimeout(debounce);
    request?.abort();
    revision++;
    const controller=request=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    $('#hint').textContent='Looking up this movie…';
    try {
      const response=await fetch('https://v3-cinemeta.strem.io/meta/movie/'+id+'.json',{signal:controller.signal});
      const movie=response.ok?Collection.fromMeta((await response.json()).meta,id):null;
      if(request!==controller || !worker) return;
      if(!movie) {
        $('#movies').replaceChildren();
        items=[];
        $('#shuffle').disabled=true;
        for(const el of document.querySelectorAll('.pager')) el.replaceChildren();
        $('#hint').textContent='No matching TMDB movie ID found.';
        return;
      }
      worker.postMessage({type:'add',movie,criteria:criteria(1)});
    } catch {
      if(request===controller && worker) $('#hint').textContent='Lookup unavailable. Please try again.';
    } finally {clearTimeout(timeout);}
  };
  function openMovie(movie) {
    if(!worker || (!items.includes(movie) && movie!==active) || !Number.isSafeInteger(movie.tmdb) || movie.tmdb<1) return;
    clearSource();
    active=movie;
    $('#optionsLink').href='https://www.justwatch.com/us/search?q='+encodeURIComponent(movie.title);
    $('#playing').textContent=movie.title;
    $('#info').textContent=[movie.year,movie.id?'IMDb '+movie.id:'TMDB '+movie.tmdb].filter(Boolean).join(' · ');
    $('#message').textContent='CineSrc · Pop-ups and redirects blocked. Streams may be unavailable.';
    const url='https://cinesrc.st/embed/movie/'+movie.tmdb+'?color=%23bcfb45&autoplay=false';
    screen.replaceChildren(playerFrame(url,movie.title));
    if(!player.open) player.showModal();
    resetTimer();
  }
  $('#local').onclick=()=>$('#file').click();
  $('#file').onchange=()=>{
    const file=$('#file').files[0];
    if(!active || !file || !player.open) return;
    clearSource();
    const video=document.createElement('video');
    video.controls=true;
    video.playsInline=true;
    objectURL=URL.createObjectURL(file);
    video.src=objectURL;
    video.onerror=()=>{
      if(screen.firstChild===video) $('#message').textContent='Your browser could not play this file. Try another video format.';
    };
    $('#message').textContent='Local playback · Your video stays on this device.';
    screen.replaceChildren(video);
    video.play().catch(()=>{});
  };
  $('#close').onclick=()=>player.close();
  $('#retry').onclick=()=>{if(active) openMovie(active);};
  player.onclose=()=>{if(!player.open) clearPlayer();};
  addEventListener('message',e=>{
    if(active && e.origin==='https://cinesrc.st' && e.source===screen.firstChild?.contentWindow && e.data?.type==='cinesrc:error')
      $('#message').textContent='CineSrc could not play this title. Try another movie or reload.';
  });
  lock();
})();
