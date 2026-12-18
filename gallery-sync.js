// Public photo-only synchronization. Existing static imagery remains available if the catalog is unavailable.
window.VDGallerySync = (async () => {
 const config=window.VD_POLICY_CONFIG;
 if(!config)return;
 const hero=document.querySelector('.detail-hero-photo');
 const detail='details/'+location.pathname.split('/').pop();
 const isDetail=!!hero;
 const safeURL=value=>{if(typeof value!=='string'||!value.trim())return null;try{const u=new URL(value,'https://merci-chi.github.io/vacationdestinations/');return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
 let rows;
 try{
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),3500);
  try{
   const url=new URL('/rest/v1/vd_public_packages',config.projectUrl);
   url.searchParams.set('select','id,detail,image,photos,featured,sort_order');
   url.searchParams.set('order','sort_order.asc,id.asc');
   if(isDetail)url.searchParams.set('detail','eq.'+detail);
   const response=await fetch(url,{headers:{apikey:config.publishableKey},signal:ctrl.signal,cache:'no-store'});
   if(!response.ok)return;
   rows=await response.json();
  }finally{clearTimeout(timer)}
 }catch{return}
 if(!Array.isArray(rows)||!rows.length)return;
 if(!isDetail){
   for(const link of document.querySelectorAll('a.tile-button[href*="details/"]')){
    const path=link.getAttribute('href').split('?')[0].replace(/^\.\//,'');
    const row=rows.find(x=>x.detail===path);
    const img=link.closest('.tile')?.querySelector('img')||link.closest('article')?.querySelector('img');
    if(img&&row&&safeURL(row.image)){img.src=safeURL(row.image);img.removeAttribute('srcset')}
   }
   return;
 }
 const requested=new URLSearchParams(location.search).get('package');
 const row=rows.find(p=>p.id===requested)||rows[0];
 if(!Array.isArray(row.photos)||!row.photos.every(p=>['display','hotel','activities'].includes(p.category)&&safeURL(p.url)))return;
 const create=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
 const groups={display:[],hotel:[],activities:[]};
 for(const p of row.photos)groups[p.category].push({...p,url:safeURL(p.url)});
 const img=hero.querySelector('img');
 const displays=groups.display;
 if(img&&displays.length){
  const cover=displays.findIndex(p=>p.url===safeURL(row.image)),first=cover>=0?cover:0;
  let current=first;
  function show(){img.src=displays[current].url;img.removeAttribute('srcset');img.alt=displays[current].alt||'Resort photo'}
  show();
  if(displays.length>1){
   const controls=create('div','vd-display-controls');
   const prev=create('button','','‹'),next=create('button','','›'),count=create('span','','');prev.type=next.type='button';prev.setAttribute('aria-label','Previous display photo');next.setAttribute('aria-label','Next display photo');
   function update(){show();count.textContent=(current+1)+' / '+displays.length}
   prev.onclick=()=>{current=(current+displays.length-1)%displays.length;update()};next.onclick=()=>{current=(current+1)%displays.length;update()};controls.append(prev,count,next);hero.append(controls);update();
  }
 } else if(img&&!displays.length){hero.hidden=true;}
 let gallery=document.querySelector('.summer-gallery-all'),dialog=document.querySelector('.summer-lightbox');
 if(!gallery&&!(groups.hotel.length||groups.activities.length))return;
 if(!gallery){gallery=create('div','summer-gallery-all');hero.closest('.detail-hero').after(gallery)}
 if(!dialog){dialog=create('dialog','summer-lightbox');dialog.setAttribute('aria-label','Resort photo viewer');dialog.innerHTML='<div class="summer-lightbox-bar"><p data-photo-counter></p><button type="button" data-gallery-close aria-label="Close photo viewer">Close ✕</button></div><img data-full-photo alt=""><div class="summer-lightbox-bottom"><button type="button" data-gallery-prev aria-label="Previous photo">←</button><p data-photo-caption></p><button type="button" data-gallery-next aria-label="Next photo">→</button></div>' ;document.body.append(dialog)}
 gallery.replaceChildren();let index=0;
 for(const [key,label] of [['hotel','Hotel'],['activities','Activities']]){
  if(!groups[key].length)continue;
  const section=create('section','summer-gallery-category'),heading=create('div','summer-category-heading'),title=create('h3','',label),count=create('span','',groups[key].length+' photos'),grid=create('div','summer-gallery');
  heading.append(title,count);section.append(heading,grid);
  for(const p of groups[key]){const button=create('button','summer-photo'),image=create('img'),caption=create('span','',p.alt||label);button.type='button';button.dataset.photoCategory=label;button.dataset.photoIndex=String(index++);button.setAttribute('aria-label','Open photo: '+(p.alt||label));image.src=p.url;image.alt=p.alt||label;image.loading='lazy';button.append(image,caption);grid.append(button)}
  gallery.append(section);
 }
 gallery.hidden=!gallery.children.length;
})();
