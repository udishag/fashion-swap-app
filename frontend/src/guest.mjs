import {cities,savedCity,saveCity,distance,styleScore,tier} from './meetup.mjs';
import {openStudio} from './studio.mjs';
// Shared by the standalone preview and the React integration. No account data fetched here.
export function mountFeed(host, catalog, act, opts={}) {
 const replace=(el,...kids)=>{el.textContent='';el.append(...kids)};const root=host.shadowRoot||host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
 :host{display:block;background:#fcfbf6;color:#293728;min-height:100vh;font:14px/1.4 Arial,sans-serif;text-align:left;letter-spacing:0}
 *{box-sizing:border-box}button,input,select{font:inherit;color:inherit;cursor:pointer;background:none;border:none}button{padding:0}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #9c633b;outline-offset:2px}
 .ribbon{text-align:center;background:#33472f;color:#fffaf3;letter-spacing:.07em;padding:9px 6px;font-size:11px}
 .bar,.row,.tags,.tools{display:flex;align-items:center;gap:12px}.bar{padding:16px 5%;border-bottom:1px solid #dcded4;gap:15px}
 .brand{font: 400 54px/.95 Georgia,serif;letter-spacing:-.045em;color:#52643e}
 .search{flex:1;border-radius:35px;background:#eeeee7;max-width:480px;margin:auto;display:flex;align-items:center;gap:10px;padding:0 19px}
 input{cursor:text;width:100%;min-width:0;padding:13px 5px}
 .btn{border-radius:30px;background:#f4ccd5;min-height:43px;padding:11px 22px;font-weight:600;white-space:nowrap}
 .btn:hover{background:#efb7c5}.row{justify-content:space-between}
 h1,h2,p{margin:0}h1,h2{font:normal clamp(39px,5.4vw,75px)/1.07 Georgia,serif;letter-spacing:-.055em}h1 i{color:#627143}h2{font-size:35px}
 main{width:90%;max-width:1150px;margin:auto;padding:36px 0 60px}.caption{color:#516049;margin-top:8px}.tools{margin:26px 0 20px;justify-content:space-between;gap:10px}
 .tags{gap:7px;flex-wrap:wrap}.pill,select{padding:10px 17px;border:1px solid #d6dbcd;border-radius:25px;font-size:13px}.pill[aria-pressed=true]{background:#36492f;color:white;border-color:#36492f}
 .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:32px 17px}
 article{position:relative;min-width:0}.tile{display:block;width:100%;text-align:left}
 .art{display:block;position:relative;overflow:hidden;background:#eeece3;border-radius:13px}
 .art:before{content:"";display:block;padding-top:125%}.art img{position:absolute;top:0;left:0;height:100%;width:100%;object-fit:cover;display:block;transition:transform .35s}.tile:hover img{transform:scale(1.035)}
 .info{margin-top:12px;display:flex;justify-content:space-between;gap:6px;align-items:start}
 .label{font-size:10px;letter-spacing:.1em;text-transform:uppercase;font-weight:bold;color:#566445}
 strong{display:block;font-weight:500;font-size:16px;margin-top:3px}.price{font-size:13px;white-space:nowrap;font-weight:bold}
 .heart,.close{display:grid;place-items:center;width:38px;height:38px;background:#fffdf6ed;border-radius:50%;font-size:23px}
 .heart{position:absolute;right:11px;top:11px}.heart[aria-pressed=true]{background:#f7cdd5;color:#582839}
 .link{text-decoration:underline;text-underline-offset:4px}
 dialog{border:none;max-width:min(92vw,490px);width:100%;max-height:90vh;max-height:90dvh;padding:28px;background:#fffef8;color:#253122;border-radius:20px;margin:auto}
 dialog::backdrop{background:#1a231975;backdrop-filter:blur(4px)}
 dialog .close{position:absolute;top:15px;right:15px;z-index:1}dialog .art{width:min(100%,32vh);margin:0 auto 20px}
 dialog p{margin:14px 0 18px;line-height:1.55}dialog h2{margin-top:7px;max-width:95%}dialog .btn{width:100%}
 .empty{padding:35px 10px;grid-column:1/-1}.empty p{margin:12px 0}
 .bar button:not(.brand){margin-left:8px}.tags button{margin-right:4px}.tools select+select{margin-left:6px} @media(max-width:980px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}.bar{gap:16px}.bar .how{display:none}.tools{align-items:start;flex-wrap:wrap}}
 @media(max-width:720px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 10px}.bar{flex-wrap:wrap;gap:6px;padding:13px 4%}.brand{font-size:43px;margin-right:auto}.search{margin-top:9px;order:5;flex-basis:100%;max-width:none}.bar .btn{padding:8px 12px;min-height:38px}.bar button:not(.brand){font-size:13px}.bar .how{display:none}main{width:92%;padding-top:23px}.tools{margin:18px 0 13px}.tags{flex-wrap:nowrap;max-width:100%;overflow-x:auto;padding-bottom:4px}.pill,select{font-size:12px;padding:8px 12px;white-space:nowrap}.info{display:block}.price{display:block;margin-top:4px;font-size:12px}strong{font-size:14px}.heart{right:7px;top:7px;width:33px;height:33px}.caption{font-size:13px}.ribbon{font-size:10px}.head .how{display:none}.head h1{font-size:40px}dialog{padding:20px}.label{font-size:9px}}
 @media(max-width:365px){.bar .brand{font-size:34px}.bar .btn{padding:8px}.bar button:not(.brand){font-size:12px;margin-left:4px}.head h1{font-size:34px}} .tags{scrollbar-width:none}.tags::-webkit-scrollbar{display:none}
 .fitBtns{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:10px 0 1px}.fitBtns button{border:1px solid #cdd1c2;border-radius:24px;min-height:42px;font-size:13px;background:#f1f2e9}.fitBtns button:first-child{background:#36492f;color:#fff}.fitBtns button:hover{opacity:.84}.fitBtns button:focus-visible{outline:3px solid #9d5e40}@media(max-width:550px){.fitBtns button{font-size:11px;min-height:40px}}
 .taste{display:flex;flex-wrap:wrap;align-items:center;margin-top:16px;gap:6px}.taste button{font-size:13px;margin-right:6px;padding:8px 12px;background:#f3efe7;border-radius:18px}.taste button[aria-pressed=true]{background:#f4ccd5;color:#28301c}.taste span{font-weight:bold;font-size:12px;margin-right:10px}.tools{margin-top:14px}.why{font-size:12px;margin-top:6px;color:#4e6045}
 .bar{flex-wrap:wrap}.art.jacket:before{padding-top:100%}.art.jacket img{object-fit:cover}dialog .art.jacket:before{padding-top:125%}dialog .art.jacket img{object-fit:contain}.jacket{background:#f6f3ed}.account{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;padding:10px 4%;background:#f6efe9}.account button{margin:0 8px;text-decoration:underline;text-underline-offset:4px}
 </style>
 <div class="ribbon"></div>
 <nav class="bar"><button class="brand" aria-label="Moss home">moss.</button>
 <label class="search"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="m13 13 6 6"/></svg><input type="search" aria-label="Search the edit" placeholder="Search pieces, brands or styles"></label>
 <button id="saved">Saved <span></span></button><button id="signin">Sign in</button><button class="btn" id="list">List a piece</button></nav>
 <main><div class="row head"><h1>The <i>campus</i> edit.</h1></div>
 <p class="caption">Try the fit and swap tools with sample sizes before you sign in. <button class="link how">Learn more</button></p>
 <div class="taste"></div><div class="tools"><div class="tags"></div><div class="row"><select aria-label="Filter by size"><option value="">All sizes</option></select><select aria-label="Sort pieces"><option value="edit">Curated</option><option value="low">Fewest credits</option><option value="high">Most credits</option></select></div></div>
 <div class="grid" aria-live="polite"></div></main><dialog></dialog>`;
 const $=s=>root.querySelector(s), grid=$('.grid'),modal=$('dialog'),search=$('input'),[size,order]=root.querySelectorAll('select');
 const node=(tag,txt='',cls='')=>{const el=document.createElement(tag);el.textContent=txt;el.className=cls;return el};
 const button=(s,fn,cls='')=>{let e=node('button',s,cls);e.onclick=fn;return e};
 const saveKey=opts.member?'moss.pieces.'+opts.member:'moss.guest.saved';
 let city=savedCity(opts.member);
 if(opts.member){
  const label=node('label','Meet near (nearby first)  '), picker=node('select');
  picker.add(new Option('Any city',''));
  for(const c of Object.keys(cities).sort())picker.add(new Option(c+', ON',c));
  picker.value=city;
  picker.onchange=()=>{city=picker.value;saveCity(opts.member,city);render()};
  label.append(picker);$('.taste').before(label);
  $('#signin').textContent='Profile';
  const bar=node('div',null,'account');
  for(const [label,key] of [['Swaps','messages'],['Sign out','logout']])
   bar.append(button(label,()=>act(key)));
  $('.bar').after(bar);
  $('.caption').firstChild.textContent='New member listings appear here. Choose Member pieces to hide the samples. ';
 }
 let saved=new Set(),category='All pieces',onlySaved=false;
 try{saved=new Set(JSON.parse(localStorage.getItem(saveKey)||'[]'))}catch{}
 $('.ribbon').textContent=opts.lookbookOnly?'MOSS   /   SAMPLE EDIT     ·     Explore the fit and swap tools':opts.demo?'MOSS   /   INTERACTIVE PREVIEW     ·     Sample pieces only':'MOSS EXCHANGE     ·     Browse freely. Sign in to browse member pieces.';
 if(opts.member) $('.ribbon').textContent='MOSS   /   MEMBER EDIT     ·     Sample sizes and credits are illustrative';
 const stateKey=saveKey+'.filters.v2';
 for(let s of new Set(catalog.map(p=>p.size).filter(Boolean)))size.add(new Option(s,s));try{let f=JSON.parse(sessionStorage.getItem(stateKey)||'{}');search.value=f.q||'';category=f.cat||category;onlySaved=!!f.saved;order.value=f.order||"edit";size.value=f.size||''}catch{}
 const favourites=new Set();
 const styles=p=>[p.style,...(Array.isArray(p.tags)?p.tags:[])].filter(Boolean);
 const options=[...new Set(catalog.flatMap(styles))];
 try{for(let x of JSON.parse(sessionStorage.getItem('moss.taste')||'[]'))if(options.includes(x))favourites.add(x)}catch{}
 const reasons=p=>styles(p).filter(x=>favourites.has(x));
 function saveTaste(){try{sessionStorage.setItem('moss.taste',JSON.stringify([...favourites]))}catch{}}
 const reset=()=>{favourites.clear();saveTaste();search.value='';size.value='';order.value='edit';onlySaved=false;category='All pieces';render()};
 if(opts.sprite)host.style.setProperty('--lookbook','url("'+opts.sprite+'")'); const picture=p=>{let box=node('span','','art');if(p.sample)box.classList.add('jacket');if(p.sprite!==undefined&&opts.sprite){box.style.backgroundImage='var(--lookbook)';box.style.backgroundSize='300% 200%';box.style.backgroundPosition=(p.sprite%3*50)+'% '+(p.sprite>2?100:0)+'%'}else{let img=node('img');img.loading='lazy';img.alt=p.title;img.src=p.photo;img.onerror=()=>replace(box,node('span','Photo unavailable'));box.append(img)}return box};
 const price=p=>p.credits==null?'Lookbook':Number(p.credits).toFixed(1)+' credits';
 const show=(...children)=>{let x=button('×',()=>modal.close(),'close');x.setAttribute('aria-label','Close');replace(modal,x,...children);if(!modal.open)modal.showModal()};
 modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
 function request(kind,p){
   if(opts.demo){
    show(node('div','Preview · no credentials','label'),node('h2',kind==='trade'?'Keep this piece in view.':kind==='upload'?'Share your wardrobe.':'Welcome back.'),
     node('p',kind==='trade'?'Sign in to browse member pieces for '+p.title+'. After sign-in, review the piece before you send anything.':'On the live site, this opens your existing Moss sign-in. This preview never collects account details.'),
     button('Simulate sign-in',()=>{if(kind==='trade')detail(p,true);else show(node('h2',kind==='upload'?'Ready to list.':'Signed in for preview.'),node('p','In Moss, you would now see your '+(kind==='upload'?'listing form.':'personalized feed.')),button('Back to the edit',()=>modal.close(),'btn'))},'btn'));
    return
   }
   modal.close();act(kind,p?.id)
 }
 function fitting(p){let b=node('div','','fitBtns');b.append(button('3D fit',()=>openStudio(p,p.sample?{bust:88,waist:72,hips:98,unit:"cm"}:opts.profile||{})),button('Compare swap',()=>openStudio(p,p.sample?{bust:88,waist:72,hips:98,unit:'cm'}:{},'swap')));return b}
 function detail(p,review=false){
  const copy=button('Copy piece link',async()=>{
   const url=new URL(location.href);url.search='';url.hash='piece='+encodeURIComponent(p.id);
   if(url.protocol==='file:'){copy.textContent='Links work on a hosted site';return}
   try{await navigator.clipboard.writeText(url.href);copy.textContent='Link copied'}catch{copy.textContent=url.href}
  },'link');copy.style.cssText='margin:16px auto 0;display:block;overflow-wrap:anywhere';

  let btn=review?button('Preview trade request',()=>show(node('h2','Ready to start a trade.'),node('p','Demo complete. No message or credits were sent.'),button('Back to the edit',()=>modal.close(),'btn')),'btn'):(p.preview||opts.lookbookOnly)&&!opts.demo?button('Browse more',()=>modal.close(),'btn'):button('Request trade',()=>request('trade',p),'btn');
  if(opts.member&&!p.sample){
    btn=p.owned?button('Remove my listing',()=>act('remove',p),'link'):button('Request swap',()=>{modal.close();act('draft',p)},'btn');
    copy.hidden=true;
  }
  show(picture(p),...(p.back?[button('View back',e=>{
 const img=modal.querySelector('.art img');
 if(img){const back=img.src===p.back;img.src=back?p.photo:p.back;e.currentTarget.textContent=back?'View back':'View front'}
 })]:[]),node('div',[p.sample?'Sample':p.brand,p.size&&'Size '+p.size,p.condition].filter(Boolean).join('  ·  '),'label'),node('h2',p.title),node('p',price(p)+' · '+p.style+((p.preview||opts.lookbookOnly)&&!opts.demo?' · Inspiration only. This item is unavailable.':'')),fitting(p),btn,copy);
 }
 function render(){
  replace($('.taste'),node('span','Show me more'),...options.map(x=>{
   const tag=button(x,()=>{if(favourites.has(x))favourites.delete(x);else favourites.add(x);order.value='edit';saveTaste();render()});
   tag.setAttribute('aria-pressed',String(favourites.has(x)));return tag
  }));
  if(favourites.size)$('.taste').append(button('Clear styles',()=>{favourites.clear();saveTaste();render()}));
  let cats=['All pieces',...(opts.member?['Member pieces']:[]),...new Set(catalog.map(p=>p.category).filter(x=>x!=='Member pieces'))];if(!cats.includes(category))category=cats[0];
  replace($('.tags'),...cats.map(c=>{let t=button(c,()=>{category=c;render()},'pill');t.setAttribute('aria-pressed',String(c===category));return t}));
  $('#saved span').textContent='('+catalog.filter(p=>saved.has(p.id)).length+')';$('#saved').className=onlySaved?'link':'';
  try{sessionStorage.setItem(stateKey,JSON.stringify({q:search.value,cat:category,saved:onlySaved,size:size.value,order:order.value}))}catch{}
  const items=catalog.filter(p=>(!onlySaved||saved.has(p.id))&&(category===cats[0]||category===p.category||(category==='Member pieces'&&!p.sample))&&(!size.value||p.size===size.value)&&[p.title,p.style,p.brand,p.category].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));
  if(order.value==='edit'){if(category!=='Member pieces')items.sort((a,b)=>reasons(b).length-reasons(a).length)}else items.sort((a,b)=>(a.credits-b.credits)*(order.value==='low'?1:-1));
  replace(grid);
  if(opts.member && category===cats[0] && order.value==='edit') items.sort((a,b)=>Number(!!a.sample)-Number(!!b.sample));
  if(opts.member && city && order.value==='edit'){
   const km=p=>distance(city,p.city)
   items.sort((a,b)=>Number(!!a.sample)-Number(!!b.sample) ||
    tier(km(a))-tier(km(b)) || (styleScore(b.score)??-1)-(styleScore(a.score)??-1))
  }
  for(const p of items){
   let card=node('article'),tile=button('',()=>detail(p),'tile'),info=node('span','','info'),name=node('span');
   name.append(node('span',[p.sample?'Sample':p.brand,p.size].filter(Boolean).join(' · '),'label'),node('strong',p.title));info.append(name,node('span',price(p),'price'));tile.append(picture(p),info);if(reasons(p).length)tile.append(node('span','Matches your style · '+reasons(p).join(' + '),'why'));
   let like=button(saved.has(p.id)?'♥':'♡',()=>{if(saved.has(p.id))saved.delete(p.id);else saved.add(p.id);try{localStorage.setItem(saveKey,JSON.stringify([...saved]))}catch{}render()},'heart');
   like.setAttribute('aria-label','Save '+p.title);like.setAttribute('aria-pressed',String(saved.has(p.id)));card.append(tile,like,fitting(p));
   if(!p.sample && opts.member){
    const km=distance(city,p.city), pct=styleScore(p.score);
    const place=p.city?p.city+', ON':'Meetup city unknown';
    const travel=km==null?'':km===0?' · Same city':' · ~'+km+' km away';
    const label=pct==null||p.owned?'':' · '+pct+'% style match';
    card.append(node('small',place+travel+label))
   }
   grid.append(card)
  }
  if(!items.length){let box=node('div','','empty');box.append(node('h2',onlySaved?'No saved matches yet.':'No matches yet.'),node('p','Try another search or browse all pieces.'),button('Clear filters',reset,'link'));grid.append(box)}
 }
 search.oninput=size.onchange=order.onchange=render;$('.brand').onclick=reset;$('#saved').onclick=()=>{onlySaved=!onlySaved;render()};
 $('#signin').onclick=()=>opts.member?act('profile'):request('login');$('#list').onclick=()=>request('upload');
 root.querySelectorAll('.how').forEach(e=>e.onclick=()=>show(node('h2','How swaps work'),node('p',opts.member?'Sample jackets are inspiration only. Request a piece, chat after acceptance, reserve credits and confirm at pickup.':'Browse pieces and tap a heart to save on this device. Open a listing to see its size and credit value. These are sample pieces. Sign in for the member feed and uploads. Swaps stay in your browser. Messaging and credit transfers are unavailable.'),button('Browse the edit',()=>modal.close(),'btn')));
 render();
 if(opts.rack){search.value='';size.value='';onlySaved=false;order.value='edit';category='Member pieces';render()}
 if(location.hash.startsWith('#piece=')){
  const match=catalog.find(p=>encodeURIComponent(p.id)===location.hash.slice(7));if(match)detail(match);
 }
 return ()=>{modal.close();replace(root)}
}




