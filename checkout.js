(async()=>{'use strict';
const q=new URLSearchParams(location.search);
const cart=window.VacationCart;
const liveCatalog=await cart.ready;
function catalogUnavailable(title,description){const panel=document.getElementById('empty');panel.hidden=false;document.getElementById('filled').hidden=true;panel.querySelector('h2').textContent=title;panel.querySelector('p').textContent=description;const link=panel.querySelector('a');link.href='cart.html';link.textContent='Return to cart →';}
if(!liveCatalog){catalogUnavailable('Current prices unavailable','Your cart has been saved. Return to the cart and retry when package prices can be verified.');return;}
if(q.get('cart')==='1'&&cart.unavailable().length){catalogUnavailable('Some packages are no longer available','Return to your cart to review the remaining packages before making a payment.');return;}
let slug=(q.get('package')||'').toLowerCase();
if(!slug){try{const u=new URL(q.get('product')||'');if(['vacationdestinationsfl.com','www.vacationdestinationsfl.com'].includes(u.hostname)&&u.pathname.startsWith('/product/'))slug=u.pathname.split('/').filter(Boolean).pop().toLowerCase()}catch{}}
const slugs=q.get('cart')==='1'?cart.items():[slug||cart.items()[0]].filter(id=>cart.get(id));
const packages=slugs.map(id=>cart.get(id));
const hasPackage=packages.length>0;
document.getElementById('filled').hidden=!hasPackage;
document.getElementById('empty').hidden=hasPackage;
if(!hasPackage)return;
const selected=packages[0];
const {image:cover}=selected;
const multiple=packages.length>1;
const title=multiple?packages.length+' vacation packages':selected.title;
const price=packages.reduce((sum,p)=>sum+p.price,0);
const stay=multiple?'One payment for all selected getaways':selected.stay;
if(multiple){
 const list=document.getElementById('packageBreakdown');
 list.hidden=false;
 for(const p of packages){
  const line=document.createElement('div');line.className='sumline';
  const name=document.createElement('span');name.textContent=p.title;
  const amount=document.createElement('strong');amount.textContent=cart.money(p.price);
  line.append(name,amount);list.append(line);
 }
 document.getElementById('sharedGuestNote').hidden=false;
}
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
 ...packages.map(p=>[p.title,money(p.price)]),['Package total',money(price)],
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
 document.getElementById('popupTerms').checked=false;
 const markup=rows.map(([k,v])=>'<div class="reviewrow"><span>'+escapeHtml(k)+'</span><strong>'+escapeHtml(v)+'</strong></div>').join('');
 popupRows.innerHTML=markup;
 document.getElementById('reviewContent').innerHTML=markup;
 document.querySelectorAll('.step').forEach((el,i)=>el.classList.toggle('active',i===1));
 if(typeof dialog.showModal==='function')dialog.showModal();
 else dialog.setAttribute('open','');
});
popupClose.addEventListener('click',()=>{closePopup();go(1)});
popupEdit.addEventListener('click',()=>{closePopup();go(1);form.querySelector('input[name="first"]').focus()});
const personsCount=kind=>details.travelers[kind==='adult'?'adults':'children'].length;
const requestEndpoint='https://wfxuxrvygyzonkflpwoq.supabase.co/functions/v1/vd-square-checkout';
const saveStatus=document.getElementById('checkoutSaveStatus');
let pendingAttempt=null,busy=false,prepared=null,retryKey=null;
const storageKey='vd_checkout_session:'+slugs.slice().sort().join(',');
const storedSession=()=>{try{return JSON.parse(localStorage.getItem(storageKey)||'null')}catch{return null}};
function storeSession(value){try{localStorage.setItem(storageKey,JSON.stringify(value))}catch{}}
async function requestPayment(body){const response=await fetch(requestEndpoint,{method:'POST',mode:'cors',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const r=await response.json().catch(()=>({}));if(!response.ok||!r.ok)throw Error(r.error||'Unable to verify checkout. Please try again.');return r;}
function squareURL(value){const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||!['square.link','square.site','squareup.com','squareupsandbox.com'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))throw Error('Invalid Square checkout link.');return u.href;}
const paymentLink=document.getElementById('squarePaymentLink');
const paymentMode=document.getElementById('squarePaymentMode');
const paymentReference=document.getElementById('savedRequestId');
const resultMessage=document.getElementById('paymentMessage');
const confirmationLink=document.getElementById('paymentStatusLink');
function showPayment(result){
 paymentLink.href='#';paymentLink.textContent='Pay '+money(result.amount_cents/100)+' with Square →';
 confirmationLink.href='payment-return.html?order='+encodeURIComponent(result.order_id);
 paymentReference.textContent=result.order_id;paymentMode.hidden=result.environment!=='sandbox';
 if(Math.round(price*100)!==result.amount_cents){document.getElementById('totalPrice').textContent=money(result.amount_cents/100);document.getElementById('packagePrice').textContent=money(result.amount_cents/100);document.getElementById('packageBreakdown').hidden=true;}
 resultMessage.textContent='Your reservation is saved. Click Pay to create a fresh secure Square checkout. If you already paid, check payment status instead.';go(3);
}
function showPaid(){location.assign('payment-return.html?order='+encodeURIComponent(prepared.id))}
paymentLink.addEventListener('click',async e=>{
 e.preventDefault();if(busy||!prepared)return;busy=true;paymentLink.setAttribute('aria-disabled','true');paymentLink.textContent='Checking previous checkout…';
 retryKey=retryKey||crypto.randomUUID();
 try{const r=await requestPayment({action:'renew',order_id:prepared.id,checkout_key:prepared.key,attempt_key:retryKey});
 if(r.status==='paid'){showPaid();return}
 if(r.amount_cents!==prepared.amount||!r.payment_url)throw Error('Could not confirm the checkout amount.');
 const url=squareURL(r.payment_url);retryKey=null;location.assign(url);
 }catch(err){resultMessage.textContent=err.message||'Unable to start payment. Check payment status before retrying.'}
 finally{busy=false;paymentLink.removeAttribute('aria-disabled');paymentLink.textContent='Pay '+money(prepared.amount/100)+' with Square →'}
});
document.getElementById('cancelSquareLink')?.addEventListener('click',async e=>{
 if(!prepared||busy)return;busy=true;e.currentTarget.disabled=true;const button=e.currentTarget;
 try{const r=await requestPayment({action:'cancel',order_id:prepared.id,checkout_key:prepared.key});retryKey=null;if(r.status==='paid'){showPaid();return}resultMessage.textContent='Previous unpaid checkout canceled. Click Pay for a new link.'}
 catch(err){resultMessage.textContent=err.message||'Unable to confirm cancellation. Check payment status.'}finally{busy=false;button.disabled=false}
});
async function resumeCheckout(){const prior=storedSession();if(!prior?.id||!prior?.key)return;prepared=prior;busy=true;
 try{const r=await requestPayment({action:'status',order_id:prior.id});if(r.status==='paid'){showPaid();return}showPayment(r)}
 catch{showPayment({order_id:prior.id,amount_cents:prior.amount,environment:prior.environment});resultMessage.textContent='A previous checkout exists. Check payment status before trying again.'}finally{busy=false}}
popupConfirm.addEventListener('click',async()=>{
 const terms=document.getElementById('popupTerms');
 if(busy)return;
 if(!terms.checked){terms.setCustomValidity('Please accept the package terms to continue.');terms.reportValidity();return}
 terms.setCustomValidity('');
 const payload={
    package_slugs:slugs.slice().sort(),expected_amount_cents:Math.round(price*100),
    first_name:details.first,last_name:details.last,email:details.email,
    phone:details.phone,adults:personsCount('adult'),children:personsCount('child'),
    country:details.country,street_address:details.street,apartment:details.apartment,city:details.city,state:details.state,postal_code:details.postal_code,
    check_in:details.check_in||null,check_out:details.check_out||null,total_nights:details.total_nights?Number(details.total_nights):null,dates_undecided:Boolean(details.dates_flexible),
    travelers:details.travelers,marital_status:details.marital_status||null,annual_income:details.annual_income||null,major_credit_card:details.major_credit_card||null,
    preferred_dates:details.travel||'',notes:details.notes||'',
    terms_accepted:true,website:document.getElementById('vdWebsite')?.value||''
 };
 const fingerprint=JSON.stringify(payload);
 if(!pendingAttempt||pendingAttempt.fingerprint!==fingerprint)pendingAttempt={fingerprint,key:crypto.randomUUID()};
 busy=true;popupConfirm.disabled=true;popupEdit.disabled=true;popupClose.disabled=true;
 popupConfirm.textContent='Preparing secure payment…';saveStatus.textContent='';
 try{
  const prior=storedSession();
  if(prior?.id&&prior?.key){prepared=prior;const state=await requestPayment({action:'status',order_id:prior.id});if(state.status==='paid'){showPaid();return}showPayment(state);closePopup();return}
  const result=await requestPayment({...payload,action:'create',checkout_key:pendingAttempt.key});
  if(!result.order_id||result.amount_cents!==payload.expected_amount_cents)throw Error('The package price changed. Please return to your cart.');
  prepared={id:result.order_id,key:pendingAttempt.key,amount:result.amount_cents,environment:result.environment};storeSession(prepared);
  if(result.status==='paid'){showPaid();return}showPayment(result);closePopup();
 }catch(error){
  saveStatus.textContent=error instanceof Error?error.message:'Unable to prepare payment. Please try again.';
  if(error instanceof TypeError)saveStatus.textContent='Online payment is unavailable right now. Your cart is still saved; please retry or contact reservations.';
  saveStatus.setAttribute('role','alert');
 }finally{
  busy=false;popupConfirm.disabled=false;popupClose.disabled=false;popupEdit.disabled=false;
  popupConfirm.textContent='Confirm details & continue →';
 }
});
document.getElementById('popupTerms').addEventListener('change',e=>e.target.setCustomValidity(''));
dialog.addEventListener('click',e=>{if(e.target===dialog&&!busy){closePopup();go(1)}});
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
dialog.addEventListener('close',()=>{if(!document.getElementById('guestPanel').hidden)document.querySelectorAll('.step').forEach((el,i)=>el.classList.toggle('active',i===0))});
document.getElementById('editDetails').addEventListener('click',()=>go(1));
document.getElementById('continuePayment').addEventListener('click',()=>{
 const terms=document.getElementById('terms');
 if(!terms.checked){terms.focus();terms.setCustomValidity('Please acknowledge the package terms before continuing.');terms.reportValidity();return}
 terms.setCustomValidity('');document.getElementById('popupTerms').checked=true;if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');popupConfirm.click();
});
document.getElementById('terms').addEventListener('change',e=>e.target.setCustomValidity(''));

resumeCheckout();
})();