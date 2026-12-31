(()=>{'use strict';
 const known=['crochet.html','crochet-encounter.html','crochet-confluence.html','crochet-living-confluence.html','crochet-living-shadow.html','crochet-living-organic.html','crochet-lampshade.html','crochet-classic.html'];
 const current=location.pathname.split('/').pop(),combined=current==='crochet-living-organic.html',combinedLamp=combined&&new URL(location.href).searchParams.get('lamp')==='1',single=['crochet.html','crochet-encounter.html','crochet-lampshade.html'].includes(current);
 if(!known.includes(current))return;
 const key=name=>'white-room.crochet.edition.'+name;
 const suffixFor=(lamp)=>{let u=new URL(location.href);if(combined){if(lamp)u.searchParams.set('lamp','1');else u.searchParams.delete('lamp')}return u.search+u.hash};
 const valid=s=>s&&/^(?:\?[^#]*)?#[0-9a-f]{24}$/i.test(s);
 const remember=()=>{try{if(/^[0-9a-f]{24}$/i.test(location.hash.slice(1)))sessionStorage.setItem(key(current),suffixFor(false))}catch{}};
 function restore(link){let f=link.dataset.edition;if(!known.includes(f))return;let target=f,suffix='';
  if(combined&&f==='crochet-lampshade.html'){target='crochet-living-organic.html';suffix=suffixFor(true)}
  else if(combined&&f==='crochet-living-organic.html')suffix=suffixFor(false);
  else if(single&&['crochet.html','crochet-encounter.html','crochet-lampshade.html'].includes(f))suffix=location.search+location.hash;
  else try{suffix=sessionStorage.getItem(key(f))}catch{}
  link.href=target+(valid(suffix)?suffix:'');
  if(combined){let active=combinedLamp?f==='crochet-lampshade.html':f==='crochet-living-organic.html';link.classList.toggle('is-current',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current')}
 }
 for(let link of document.querySelectorAll('.crochet-modes a[data-edition]')){restore(link);link.addEventListener('click',()=>{remember();restore(link)})}
 window.addEventListener('hashchange',()=>{remember();document.querySelectorAll('.crochet-modes a[data-edition]').forEach(restore)});window.addEventListener('pagehide',remember);remember();
})();