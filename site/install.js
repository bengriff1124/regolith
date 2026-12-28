// Public site only: offline copy, updates, and asking the browser not to clear progress
(()=>{
  if(!('serviceWorker'in navigator))return;
  const had=!!navigator.serviceWorker.controller;let used=false,reg=null,at=0,fresh=false,going=false;
  for(const n of['pointerdown','keydown'])addEventListener(n,()=>{used=true;
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})},{once:true,capture:true});
  const onTitle=()=>{const t=document.getElementById('title');return !window.rego||!!t&&t.classList.contains('on')}; // settings, help and the story are not the title
  const go=()=>{if(going)return;going=true;location.reload()};
  // Phones wake an installed game from memory instead of starting it, so look for a new version each time it comes back too
  const look=()=>{if(reg&&!document.hidden&&Date.now()-at>30000){at=Date.now();reg.update().catch(()=>{})}};
  // A new version shows at once if nobody has touched the menu yet. Otherwise a button on the title offers it,
  // and it also switches by itself when the game is put away or comes back on the title. Never during a mission.
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had)return;if(!used)return go();fresh=true;offer()});
  function offer(){const t=document.getElementById('title');if(!t||document.getElementById('newV'))return;
    const s=document.createElement('style');s.textContent='#newV{display:none;position:fixed;z-index:6;left:50%;transform:translateX(-50%);top:46%;white-space:nowrap}#title.on~#newV{display:block}';document.head.append(s);
    const b=document.createElement('button');b.id='newV';b.className='go';b.textContent='New version. Tap to update';b.onclick=go;t.parentNode.append(b)}
  document.addEventListener('visibilitychange',()=>{if(fresh&&onTitle())return go();look()});
  addEventListener('pageshow',look);addEventListener('online',look);setInterval(look,600000);
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;at=Date.now()}).catch(()=>{}));
})();
