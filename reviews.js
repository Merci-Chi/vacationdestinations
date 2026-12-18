(() => {
'use strict';
const row=document.querySelector('.guest-reviews-grid');
if(!row)return;
const cards=[...row.querySelectorAll('.guest-review')];
const buttons=[...document.querySelectorAll('[data-review-direction]')];
const dialog=document.getElementById('vd-review-dialog');
const reviews=cards.map(card=>({card,quote:card.querySelector('blockquote'),text:card.querySelector('blockquote').textContent.trim(),name:card.querySelector('.guest-review-author h3').textContent.trim(),avatar:card.querySelector('.guest-review-avatar').getAttribute('src')}));
let active=0,opener=null,resizeFrame=0;
const update=()=>{const max=row.scrollWidth-row.clientWidth;buttons.forEach(b=>{b.disabled=Number(b.dataset.reviewDirection)<0?row.scrollLeft<=2:row.scrollLeft>=max-2})};
buttons.forEach(button=>button.addEventListener('click',()=>{if(!cards.length)return;const step=cards[0].getBoundingClientRect().width+parseFloat(getComputedStyle(row).gap||0);row.scrollBy({left:Number(button.dataset.reviewDirection)*step,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}));
row.addEventListener('scroll',update,{passive:true});
// Measure the actual rendered four-line box. Only remove complete whitespace-delimited words.
function preview(review){
 const q=review.quote;
 if(!q.clientWidth)return;
 q.textContent=review.text;
 if(q.scrollHeight<=q.clientHeight+1 && q.scrollWidth<=q.clientWidth+1)return;
 const words=review.text.split(/\s+/);
 const ellipsis=document.createElement('span');ellipsis.className='vd-review-ellipsis';ellipsis.textContent=' ...';
 const paint=n=>{q.replaceChildren(document.createTextNode(words.slice(0,n).join(' ')),ellipsis)};
 let lo=0,hi=words.length-1,best=0;
 while(lo<=hi){const mid=Math.floor((lo+hi)/2);paint(mid);if(q.scrollHeight<=q.clientHeight+1 && q.scrollWidth<=q.clientWidth+1){best=mid;lo=mid+1}else hi=mid-1}
 paint(best);
}
function refresh(){resizeFrame=0;reviews.forEach(preview);update()}
function schedule(){if(!resizeFrame)resizeFrame=requestAnimationFrame(refresh)}
function show(index){
 active=(index+reviews.length)%reviews.length;
 const r=reviews[active];
 document.getElementById('vd-review-modal-avatar').src=r.avatar;
 document.getElementById('vd-review-dialog-title').textContent=r.name;
 document.getElementById('vd-review-modal-quote').textContent=r.text;
 document.getElementById('vd-review-modal-count').textContent=(active+1)+' of '+reviews.length;
 dialog.scrollTop=0;
 document.getElementById('vd-review-modal-quote').scrollTop=0;
}
function open(index){
 if(!dialog)return;
 opener=cards[index];show(index);
 if(!dialog.open){dialog.showModal();dialog.querySelector('.vd-review-close').focus()}
}
reviews.forEach((r,i)=>{
 r.card.setAttribute('role','button');r.card.tabIndex=0;r.card.setAttribute('aria-label','Read full review by '+r.name);r.card.setAttribute('aria-haspopup','dialog');
 r.card.addEventListener('click',()=>open(i));
 r.card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(i)}});
});
if(dialog){
 dialog.querySelector('.vd-review-close').addEventListener('click',()=>dialog.close());
 dialog.querySelectorAll('[data-modal-review]').forEach(b=>b.addEventListener('click',()=>show(active+Number(b.dataset.modalReview))));
 dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(active+(e.key==='ArrowLeft'?-1:1))}});
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{if(opener)opener.focus({preventScroll:true});opener=null});
}
window.addEventListener('resize',schedule);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(schedule).observe(row);
if(document.fonts?.ready)document.fonts.ready.then(schedule);
refresh();
})();