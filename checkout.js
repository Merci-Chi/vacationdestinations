(()=>{'use strict';
const q=new URLSearchParams(location.search);
const cart=window.VacationCart;
let slug=(q.get('package')||'').toLowerCase();
if(!slug){try{const u=new URL(q.get('product')||'');if(['vacationdestinationsfl.com','www.vacationdestinationsfl.com'].includes(u.hostname)&&u.pathname.startsWith('/product/'))slug=u.pathname.split('/').filter(Boolean).pop().toLowerCase()}catch{}}
if(!slug)slug=cart.items()[0]||'';
const selected=cart.get(slug);
const hasPackage=Boolean(selected);
document.getElementById('filled').hidden=!hasPackage;
document.getElementById('empty').hidden=hasPackage;
if(!hasPackage)return;
const {title,price,stay,image:cover}=selected;
const money=cart.money;
document.getElementById('productName').textContent=title;
document.getElementById('packageDetail').textContent=stay;
document.getElementById('packagePrice').textContent=money(price);
document.getElementById('totalPrice').textContent=money(price);
const photoEl=document.getElementById('selectedCover');
const photoFallback=document.getElementById('photoFallback');
photoEl.alt=title+' vacation package';
photoEl.onerror=()=>{photoEl.hidden=true;photoFallback.hidden=false};
photoEl.src=cover;
let details={};const form=document.getElementById('detailsForm');

// Dynamic traveler and date management
const adultContainer=document.getElementById('adultTravelers');
const childContainer=document.getElementById('childTravelers');
let adultSeq=0,childSeq=0;
function adultCard(){
 const idx=++adultSeq;
 const card=document.createElement('fieldset');
 card.className='traveler-card';
 card.dataset.kind='adult';
 card.innerHTML='<legend>Adult traveler <span class="traveler-index"></span></legend>'+
 '<button class="remove-traveler" type="button" aria-label="Remove traveler">Remove</button>'+
 '<div class="formgrid"><label><span class="field-label">Full name <span class="required">*</span></span><input data-field="name" autocomplete="off" maxlength="160" required placeholder="First and last name"></label>'+
 '<label><span class="field-label">Date of birth <span class="required">*</span></span><input data-field="dob" type="date" required></label>'+
 '<label><span class="field-label">Age</span><input data-field="age" type="number" min="18" max="120" readonly placeholder="Calculated from birth date"></label></div>';
 card.querySelector('.remove-traveler').addEventListener('click',()=>{card.remove();renumber();syncTravelers()});
 card.querySelector('[data-field="dob"]').addEventListener('change',()=>{const dob=card.querySelector('[data-field="dob"]').value;const now=new Date();const birth=new Date(dob+'T12:00:00');if(!dob||Number.isNaN(birth.getTime()))return;let age=now.getFullYear()-birth.getFullYear();if(now.getMonth()<birth.getMonth()||(now.getMonth()===birth.getMonth()&&now.getDate()<birth.getDate()))age--;card.querySelector('[data-field="age"]').value=age>=0?age:''});
 adultContainer.append(card);renumber();syncTravelers();
}
function childCard(){
 const card=document.createElement('fieldset');card.className='traveler-card';card.dataset.kind='child';
 card.innerHTML='<legend>Child <span class="traveler-index"></span></legend><button class="remove-traveler" type="button">Remove</button>'+
 '<div class="formgrid"><label><span class="field-label">Age <span class="required">*</span></span><input data-field="age" type="number" min="0" max="17" required placeholder="Age at travel"></label>'+
 '<label><span class="field-label">Name <span class="optional">(optional)</span></span><input data-field="name" maxlength="160" placeholder="Child’s name"></label></div>';
 card.querySelector('.remove-traveler').addEventListener('click',()=>{card.remove();renumber();syncTravelers()});
 childContainer.append(card);renumber();syncTravelers();
}
function renumber(){
 [...adultContainer.children].forEach((el,i)=>{el.querySelector('.traveler-index').textContent='#'+(i+1);el.querySelector('.remove-traveler').hidden=i===0});
 [...childContainer.children].forEach((el,i)=>el.querySelector('.traveler-index').textContent='#'+(i+1));
}
function syncTravelers(){
 // Keep count in sync with actual repeatable fields.
}
document.getElementById('addAdult').addEventListener('click',()=>{if(adultContainer.children.length<6)adultCard()});
document.getElementById('addChild').addEventListener('click',()=>{if(childContainer.children.length<6)childCard()});
adultCard();
const travelFlexible=form.elements.namedItem('dates_flexible');
const inDate=form.elements.namedItem('check_in'),outDate=form.elements.namedItem('check_out'),nightField=form.elements.namedItem('total_nights');
function reconcileDates(){
 const flexible=travelFlexible.checked;
 for(const f of [inDate,outDate,nightField]){f.disabled=flexible;if(flexible)f.value=''}
 if(!flexible&&inDate.value&&outDate.value){
  const start=Date.parse(inDate.value+'T12:00:00'),end=Date.parse(outDate.value+'T12:00:00');
  const days=Math.round((end-start)/86400000);
  nightField.value=days>0?String(days):'';
  outDate.setCustomValidity(days<=0?'Check-out must be after check-in.':'');
 }else outDate.setCustomValidity('');
}
[inDate,outDate,travelFlexible].forEach(f=>f.addEventListener('change',reconcileDates));
function getTravelerDetails(){
 const adults=[...adultContainer.children].map(c=>({name:c.querySelector('[data-field="name"]').value.trim(),date_of_birth:c.querySelector('[data-field="dob"]').value,age:Number(c.querySelector('[data-field="age"]').value)}));
 const children=[...childContainer.children].map(c=>({name:c.querySelector('[data-field="name"]').value.trim(),age:Number(c.querySelector('[data-field="age"]').value)}));
 return {adults,children};
}

const dialog=document.getElementById('reviewDialog');
const popupRows=document.getElementById('reviewPopupRows');
const popupClose=document.getElementById('popupClose');
const popupEdit=document.getElementById('popupEdit');
const popupConfirm=document.getElementById('popupConfirm');
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const panelIds=['guestPanel','reviewPanel','paymentPanel'];
function go(step){
 panelIds.forEach((id,i)=>document.getElementById(id).hidden=i!==step-1);
 document.querySelectorAll('.step').forEach((el,i)=>{el.classList.toggle('active',i+1===step);el.setAttribute('aria-current',i+1===step?'step':'false')});
 document.querySelector('.steps').scrollIntoView({behavior:'smooth',block:'start'});
}
function closePopup(){
 if(typeof dialog.close==='function'&&dialog.open)dialog.close();
 else dialog.removeAttribute('open');
}
form.addEventListener('submit',e=>{
 e.preventDefault();
 if(!form.reportValidity())return;
 details=Object.fromEntries(new FormData(form).entries());
 const persons=getTravelerDetails();
 if(!persons.adults.length||persons.adults.some(p=>!p.name||!p.date_of_birth||!Number.isInteger(p.age)||p.age<18)){form.reportValidity();return}
 details.travelers=persons;
 details.adults=String(persons.adults.length);
 details.children=String(persons.children.length);
 details.travel=details.dates_flexible?'Undecided':([details.check_in,details.check_out].filter(Boolean).join(' to ')||'Undecided');

 const rows=[
 ['Vacation package',title],['Package price',money(price)],
 ['Primary contact',details.first+' '+details.last],['Email',details.email],['Phone',details.phone],
 ['Mailing address',[details.street,details.apartment,details.city,details.state,details.postal_code,details.country].filter(Boolean).join(', ')],
 ['Requested check-in',details.check_in||'Undecided'],['Expected check-out',details.check_out||'Undecided'],
 ['Total nights',details.total_nights||'To be arranged'],['Travel dates undecided',details.dates_flexible?'Yes':'No'],
 ...persons.adults.map((a,i)=>['Adult traveler '+(i+1),a.name+' · Age '+a.age+' · Born '+a.date_of_birth]),
 ...persons.children.map((c,i)=>['Child '+(i+1), (c.name?c.name+' · ':'')+'Age '+c.age]),
 ['Marital status',details.marital_status||'Not provided'],
 ['Annual household income',details.annual_income||'Not provided'],
 ['Major credit card',details.major_credit_card==='yes'?'Yes':details.major_credit_card==='no'?'No':'Not provided'],
 ['Special requests',details.notes||'None']
];
 savedRequestId=null;
 const markup=rows.map(([k,v])=>'<div class="reviewrow"><span>'+escapeHtml(k)+'</span><strong>'+escapeHtml(v)+'</strong></div>').join('');
 popupRows.innerHTML=markup;
 document.getElementById('reviewContent').innerHTML=markup;
 document.querySelectorAll('.step').forEach((el,i)=>el.classList.toggle('active',i===1));
 if(typeof dialog.showModal==='function')dialog.showModal();
 else dialog.setAttribute('open','');
});
popupClose.addEventListener('click',()=>{closePopup();go(1)});
popupEdit.addEventListener('click',()=>{closePopup();go(1);form.querySelector('input[name="first"]').focus()});
const personsCount=kind=>document.querySelectorAll('.traveler-card[data-kind="'+kind+'"]').length;
const requestEndpoint='https://wfxuxrvygyzonkflpwoq.supabase.co/functions/v1/vd-checkout-submit';
const saveStatus=document.getElementById('checkoutSaveStatus');
let savedRequestId=null;
popupConfirm.addEventListener('click',async()=>{
 const terms=document.getElementById('popupTerms');
 if(!terms.checked){terms.setCustomValidity('Please accept the package terms to continue.');terms.reportValidity();return}
 terms.setCustomValidity('');
 if(savedRequestId){closePopup();go(3);return}
 popupConfirm.disabled=true;
 popupConfirm.textContent='Saving your request…';
 saveStatus.textContent='';
 try{
  const response=await fetch(requestEndpoint,{
   method:'POST',mode:'cors',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({
    package_slug:slug,package_name:title,package_image:cover,
    first_name:details.first,last_name:details.last,email:details.email,
    phone:details.phone,adults:personsCount('adult'),children:personsCount('child'),
    country:details.country,street_address:details.street,apartment:details.apartment,city:details.city,state:details.state,postal_code:details.postal_code,
    check_in:details.check_in||null,check_out:details.check_out||null,total_nights:details.total_nights?Number(details.total_nights):null,dates_undecided:Boolean(details.dates_flexible),
    travelers:details.travelers,marital_status:details.marital_status||null,annual_income:details.annual_income||null,major_credit_card:details.major_credit_card||null,
    preferred_dates:details.travel||'',notes:details.notes||'',
    terms_accepted:true,website:document.getElementById('vdWebsite')?.value||''
   })
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok||!result.ok||!result.request_id)throw new Error(result.error||'Could not save your request. Please try again.');
  savedRequestId=result.request_id;
  cart.remove(slug);
  const requestId=document.getElementById('savedRequestId');
  if(requestId)requestId.textContent=result.request_id;
  closePopup();go(3);
 }catch(error){
  saveStatus.textContent=error instanceof Error?error.message:'Unable to save the request.';
  saveStatus.setAttribute('role','alert');
 }finally{
  popupConfirm.disabled=false;
  popupConfirm.textContent='Confirm details & continue →';
 }
});
document.getElementById('popupTerms').addEventListener('change',e=>e.target.setCustomValidity(''));
dialog.addEventListener('click',e=>{if(e.target===dialog){closePopup();go(1)}});
dialog.addEventListener('close',()=>{if(!document.getElementById('guestPanel').hidden)document.querySelectorAll('.step').forEach((el,i)=>el.classList.toggle('active',i===0))});
document.getElementById('editDetails').addEventListener('click',()=>go(1));
document.getElementById('continuePayment').addEventListener('click',()=>{
 const terms=document.getElementById('terms');
 if(!terms.checked){terms.focus();terms.setCustomValidity('Please acknowledge the package terms before continuing.');terms.reportValidity();return}
 terms.setCustomValidity('');go(3);
});
document.getElementById('terms').addEventListener('change',e=>e.target.setCustomValidity(''));
document.getElementById('backReview').addEventListener('click',()=>go(1));
})();