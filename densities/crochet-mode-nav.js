/* Restore each edition's own last seed/settings in this tab, without modifying the engine. */
(()=>{'use strict';
 const known=['crochet.html','crochet-encounter.html','crochet-confluence.html','crochet-living-confluence.html','crochet-living-shadow.html','crochet-living-organic.html','crochet-lampshade.html','crochet-classic.html'];
 const current=location.pathname.split('/').pop();
 if(!known.includes(current))return;
 const key=name=>'white-room.crochet.edition.'+name;
 const remember=()=>{try{if(/^[0-9a-f]{24}$/i.test(location.hash.slice(1)))sessionStorage.setItem(key(current),location.search+location.hash)}catch{}};
 const restore=link=>{try{const file=link.dataset.edition;if(!known.includes(file))return;const nativeSingle=['crochet.html','crochet-encounter.html','crochet-lampshade.html'];const pair=nativeSingle.includes(current)&&nativeSingle.includes(file);const suffix=pair&&/^[0-9a-f]{24}$/i.test(location.hash.slice(1))?location.search+location.hash:sessionStorage.getItem(key(file));if(suffix&&/^(?:\?[^#]*)?#[0-9a-f]{24}$/i.test(suffix))link.setAttribute('href',file+suffix)}catch{}};
 for(const link of document.querySelectorAll('.crochet-modes a[data-edition]')){restore(link);link.addEventListener('click',()=>{remember();restore(link)})}
 window.addEventListener('hashchange',remember);window.addEventListener('pagehide',remember);remember();
})();