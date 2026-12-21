'use strict';
// Move through visible controls by direction. Keep native cursor and select
// behavior in editable fields, and let the embedded player own its own keys.
(() => {
  const topButton=document.querySelector('#backTop');
  function updateHeader(){
    document.body.classList.toggle('scrolled',scrollY>28);
    topButton.hidden=scrollY<innerHeight;
  }
  addEventListener('scroll',updateHeader,{passive:true});
  updateHeader();
  topButton.onclick=()=>{
    window.scrollTo(0,0);
    (document.querySelector('nav [aria-current]')||document.querySelector('.brand')).focus();
  };
  const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  const focusable='button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],iframe';
  document.addEventListener('keydown',event=>{
    if(!keys.includes(event.key) || event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return;
    const root=document.querySelector('dialog[open]')||document;
    const current=document.activeElement;
    if(current.matches('select,iframe,input[type=number]')||
       (current.matches('input') && event.key!=='ArrowDown')) return;
    if(!current.matches(focusable)) {
      (root.querySelector('nav [aria-current]')||root.querySelector('button:not([hidden])'))?.focus();
      event.preventDefault();
      return;
    }
    const vertical=event.key==='ArrowUp'||event.key==='ArrowDown';
    const dir=event.key==='ArrowUp'||event.key==='ArrowLeft'?-1:1;
    const rail=current.closest('.rail,.genres');
    const from=current.getBoundingClientRect();
    let choice, best=Infinity;
    for(const el of root.querySelectorAll(focusable)) {
      if(el===current || el===topButton || el.closest('[hidden]')) continue;
      const box=el.getBoundingClientRect();
      if(!box.width||!box.height) continue;
      const lane=el.closest('.rail,.genres');
      if(lane && lane!==rail) {
        const bounds=lane.getBoundingClientRect();
        if(box.left+box.width/2>bounds.right || box.right-box.width/2<bounds.left) continue;
      }
      if(el.classList.contains('pin')) continue;
      const dx=(box.left+box.right-from.left-from.right)/2;
      const dy=(box.top+box.bottom-from.top-from.bottom)/2;
      const distance=(vertical?dy:dx)*dir;
      if(distance<3) continue;
      const across=Math.abs(vertical?dx:dy);
      if(!vertical && (box.bottom<=from.top || box.top>=from.bottom)) continue;
      if(vertical && (dir>0?box.top<from.bottom-6:box.bottom>from.top+6)) continue;
      const score=distance+across*3;
      if(score<best) {choice=el;best=score;}
    }
    if(!choice) return;
    event.preventDefault();
    choice.focus({preventScroll:true});
    choice.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  });
})();
