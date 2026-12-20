/* Offline display fallback. Cart and checkout use the current published Supabase catalog. */
(()=>{
'use strict';
const fallbackCatalog=Object.freeze({
  "pkg-orlando-florida-std": {
    "title": "Summer Bay Orlando · 1-Bedroom Condo",
    "price": 149,
    "stay": "5 days · 4 nights · 1-Bedroom Condo",
    "image": "images/summer-bay/resort-01.webp",
    "detail": "details/summer1.html",
    "variant": "1-Bedroom Condo"
  },
  "pkg-orlando-fl-ste": {
    "title": "Summer Bay Orlando · 2-Bedroom Condo",
    "price": 199,
    "stay": "5 days · 4 nights · 2-Bedroom Condo",
    "image": "images/summer-bay/resort-01.webp",
    "detail": "details/summer1.html",
    "variant": "2-Bedroom Condo"
  },
  "pkg-daytona-beach-fl": {
    "title": "Daytona Beach",
    "price": 99,
    "stay": "4 days / 3 nights · Oceanfront studio",
    "image": "images/daytona/resort-01.webp",
    "detail": "details/daytona.html",
    "variant": ""
  },
  "package-hilton-head": {
    "title": "Hilton Head",
    "price": 99,
    "stay": "4 days · 3 nights · 4 guests · 2 adults, 2 children",
    "image": "images/packages/hilton/photo-01.webp",
    "detail": "details/hilton.html",
    "variant": ""
  },
  "pkg-las-vegas-nv": {
    "title": "Las Vegas",
    "price": 99,
    "stay": "4 days · 3 nights · Up to 4 guests",
    "image": "images/packages/vegas/photo-01.webp",
    "detail": "details/vegas.html",
    "variant": ""
  },
  "pkg-gatlinburg": {
    "title": "Gatlinburg",
    "price": 59,
    "stay": "4 days · 3 nights · Studio · sleeps 4",
    "image": "images/packages/gatlinburg/photo-01.webp",
    "detail": "details/gatlinburg.html",
    "variant": ""
  },
  "intpkg-cancun-mx": {
    "title": "Williamsburg",
    "price": 99,
    "stay": "4 days · 3 nights · 2 queen beds · sleeps 4",
    "image": "images/packages/cancun/photo-02.webp",
    "detail": "details/legacy-15.html",
    "variant": ""
  },
  "pkg-branson-mo": {
    "title": "Pocono Mountains",
    "price": 99,
    "stay": "4 days · 3 nights · Pocono Villas by Exploria · 2-bedroom villa",
    "image": "images/packages/branson/photo-01.webp",
    "detail": "details/legacy-16.html",
    "variant": ""
  },
  "intpkg-freeport-bahamas": {
    "title": "Hyatt Resort Getaways",
    "price": 799,
    "stay": "5 days · 4 nights · Studio · 2 guests · taxes included",
    "image": "images/packages/freeport/photo-01.webp",
    "detail": "details/hyatt.html",
    "variant": ""
  },
  "intpkg-cabo-san-lucas-mx": {
    "title": "Lake Havasu",
    "price": 149,
    "stay": "4 days · 3 nights · 4 guests · 2 adults, 2 children",
    "image": "images/packages/dominican/photo-01.webp",
    "detail": "details/legacy-17.html",
    "variant": ""
  },
  "pkg-westgate-town-center-1br": {
    "title": "Westgate Town Center Resort · 1-Bedroom Condo",
    "price": 99,
    "stay": "4 days · 3 nights · 1-Bedroom Condo",
    "image": "images/packages/westgate-town-center.webp",
    "detail": "details/legacy-18.html",
    "variant": "1-Bedroom Condo"
  },
  "pkg-westgate-town-center-2br": {
    "title": "Westgate Town Center Resort · 2-Bedroom Condo",
    "price": 199,
    "stay": "4 days · 3 nights · 2-Bedroom Condo",
    "image": "images/packages/westgate-town-center.webp",
    "detail": "details/legacy-18.html",
    "variant": "2-Bedroom Condo"
  },
  "package-orlando-fl-the-club-at-holiday-inn-resort-by-kissimmee-park": {
    "title": "Holiday Inn Kissimmee · 1-Bedroom Condo",
    "price": 79,
    "stay": "4 days · 3 nights · 1-Bedroom Condo",
    "image": "images/packages/holiday/photo-01.webp",
    "detail": "details/holiday.html",
    "variant": "1-Bedroom Condo"
  },
  "package-orlando-fl-the-club-at-holiday-inn-resort-by-kissimmee-park-2br": {
    "title": "Holiday Inn Kissimmee · 2-Bedroom Condo",
    "price": 179,
    "stay": "4 days · 3 nights · 2-Bedroom Condo",
    "image": "images/packages/holiday/photo-01.webp",
    "detail": "details/holiday.html",
    "variant": "2-Bedroom Condo"
  },
  "pkg-virginia-beach": {
    "title": "Myrtle Beach",
    "price": 99,
    "stay": "4 days · 3 nights · Studio",
    "image": "images/packages/virginia/photo-01.webp",
    "detail": "details/myrtle.html",
    "variant": ""
  },
  "pkg-westgate-cocoa-beach": {
    "title": "Westgate Cocoa Beach Resort",
    "price": 99,
    "stay": "3 days · 2 nights · 2-bedroom condo",
    "image": "images/packages/westgate-cocoa-beach.webp",
    "detail": "details/cocoa-beach.html",
    "variant": ""
  },
  "pkg-villa-del-palmar-cancun": {
    "title": "Villa del Palmar Cancún",
    "price": 399,
    "stay": "5 days · 4 nights · 2 adults · 2 children under 11",
    "image": "images/packages/villa-del-palmar-cancun.webp",
    "detail": "details/villa-del-palmar-cancun.html",
    "variant": ""
  }
});
Object.values(fallbackCatalog).forEach(Object.freeze);
let catalog=fallbackCatalog;
const key='vd_cart_v1';
const get=id=>Object.prototype.hasOwnProperty.call(catalog,id)?catalog[id]:null;
const validId=id=>typeof id==='string'&&/^[a-z0-9_-]{2,100}$/.test(id);
let fallback=[];
const storedIds=()=>{try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?[...new Set(value.filter(validId))]:[]}catch{return fallback.slice()}};
const items=()=>storedIds().filter(id=>get(id));
const unavailable=()=>storedIds().filter(id=>!get(id));
const count=()=>items().length;
const updateCount=()=>document.querySelectorAll('[data-cart-count]').forEach(n=>{n.textContent=String(count());});
const save=ids=>{fallback=[...new Set(ids.filter(validId))];try{localStorage.setItem(key,JSON.stringify(fallback))}catch{}updateCount();};
const add=id=>{if(!get(id))return false;save([...storedIds(),id]);return true};
const remove=id=>save(storedIds().filter(x=>x!==id));
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2}).format(n);
let live=false;
function safeImage(value,prior){
 if(typeof value==='string'&&(/^images\/[A-Za-z0-9./%_-]+$/.test(value)||/^https:\/\/[^\s]+$/.test(value)))return value;
 return 'images/brand-logo.png';
}
function safeDetail(value,prior){
 if(typeof value==='string'&&/^details\/[A-Za-z0-9._%-]+\.html$/.test(value))return value;
 return prior?.detail||'destinations.html';
}
async function loadPublished(){
 const config=window.VD_POLICY_CONFIG;
 if(!config?.projectUrl||!config.publishableKey)return false;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);
 try{
  const url=new URL('/rest/v1/vd_public_packages',config.projectUrl);
  url.searchParams.set('select','id,title,price,fees,stay,image,detail,variant');
  const response=await fetch(url,{headers:{apikey:config.publishableKey,Accept:'application/json'},cache:'no-store',credentials:'omit',signal:controller.signal});
  if(!response.ok)throw Error('Published packages unavailable');
  const rows=await response.json();
  if(!Array.isArray(rows))throw Error('Invalid package catalog');
  const published=Object.create(null);
  for(const p of rows){
   const price=Number(p.price),cents=Math.round(price*100);
   if(!validId(p.id)||typeof p.title!=='string'||!p.title.trim()||Number(p.fees)!==0||!Number.isSafeInteger(cents)||cents<=0||cents>2147483647||Math.abs(price*100-cents)>0.000001)continue;
   published[p.id]=Object.freeze({title:p.title,price:cents/100,stay:p.stay||'',image:safeImage(p.image,fallbackCatalog[p.id]),detail:safeDetail(p.detail,fallbackCatalog[p.id]),variant:p.variant||''});
  }
  catalog=Object.freeze(published);live=true;updateCount();return true;
 }catch{return false}finally{clearTimeout(timer)}
}
const ready=loadPublished();
window.VacationCart=Object.freeze({get,items,storedIds,unavailable,add,remove,money,ready,isLive:()=>live});
updateCount();
window.addEventListener('storage',e=>{if(e.key===key){updateCount();render()}});
window.addEventListener('pageshow',()=>{updateCount();render()});
const status=document.getElementById('vd-cart-status');
if(status){
 status.textContent='Checking current package prices…';
 ready.then(ok=>{
 const url=new URL(location.href),id=url.searchParams.get('add'),already=items().includes(id);
 let message='';
 if(id){message=add(id)?(already?'Already in your cart: ':'Added to your cart: ')+get(id).title:'This package is unavailable.';url.searchParams.delete('add');history.replaceState(null,'',url.pathname+url.search+url.hash);}
 if(ok&&unavailable().length){const n=unavailable().length;save(items());message+=(message?' ':'')+n+' unavailable '+(n===1?'package was':'packages were')+' removed from your cart.';}
 status.textContent=ok?message:'Current prices could not be verified. Your cart is saved; please refresh before checkout.';
 render();
 });
}
function el(tag,cls,value){const node=document.createElement(tag);if(cls)node.className=cls;if(value!=null)node.textContent=value;return node}
function render(){
 const list=document.getElementById('vd-cart-items');if(!list)return;
 const ids=items();document.getElementById('vd-cart-empty').hidden=ids.length>0;document.getElementById('vd-cart-filled').hidden=!ids.length;list.replaceChildren();
 for(const id of ids){const p=get(id),row=el('article','vd-cart-row'),img=el('img','vd-cart-img');img.src=p.image;img.alt=p.title;img.loading='eager';img.dataset.packagePhoto=id;window.VDPhotoCatalog?.apply(img,id);row.append(img);
 const copy=el('div','vd-cart-copy'),title=el('a','vd-cart-title',p.title);title.href=p.detail;copy.append(title,el('p','vd-cart-stay',p.stay));const removeBtn=el('button','vd-cart-remove','Remove');removeBtn.type='button';removeBtn.setAttribute('aria-label','Remove '+p.title);removeBtn.onclick=()=>{remove(id);if(status)status.textContent='Removed '+p.title;render()};copy.append(removeBtn);row.append(copy);
 const controls=el('div','vd-cart-controls'),link=el('a','vd-add-cart','Checkout →');link.href='checkout.html?package='+encodeURIComponent(id);controls.append(el('strong','vd-cart-price',money(p.price)),link);row.append(controls);list.append(row);}
 document.getElementById('vd-cart-total').textContent=money(ids.reduce((sum,id)=>sum+get(id).price,0));const checkout=document.getElementById('vd-cart-checkout');checkout.href=ids.length?'checkout.html?cart=1':'destinations.html';checkout.textContent='Continue to checkout →';
}
if(!status)render();
})();