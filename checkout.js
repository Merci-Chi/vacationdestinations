import {statesFor,cleanSpace,formatWords,formatNotes,validName,emailValue,validEmail,digitsOnly,integer,formatPhone,validPhone,postalValue,validPostal,validDate,ageFromDob} from './guest-format.js?v=20261220-2';
import {createDateSelect} from './checkout-date.js?v=20261220-2';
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
photoEl.dataset.packagePhoto=slugs[0];
photoEl.src=cover;
window.VDPhotoCatalog?.apply(photoEl,slugs[0]);
let details={};const form=document.getElementById('detailsForm');
const countryField=form.elements.namedItem('country'),stateSelect=document.getElementById('stateSelect'),otherState=document.getElementById('otherState'),phoneField=form.elements.namedItem('phone'),postalField=form.elements.namedItem('postal_code');
const guestError=document.getElementById('guestValidation');
const datePickers=new Map();
let draftReady=false,draftComplete=false,draftStep=1,travelDateError='';
const addDatePicker=(field,kind)=>{const picker=createDateSelect(field,kind);datePickers.set(field,picker);return picker;};
function applyMask(field,value){
 if(field.value===value)return;
 const before=field.value,at=field.selectionStart,digits=at===null?0:digitsOnly(before.slice(0,at)).length;
 field.value=value;
 if(at!==null&&document.activeElement===field&&typeof field.setSelectionRange==='function'){
  let cursor=value.length;
  if(at<before.length){cursor=0;let count=0;while(cursor<value.length&&count<digits){if(/[0-9]/.test(value[cursor]))count++;cursor++;}}
  try{field.setSelectionRange(cursor,cursor)}catch{}
 }
}
function configureCountry(){
 const country=countryField.value,states=statesFor(country),previous=stateSelect.value||otherState.value;
 stateSelect.replaceChildren(new Option(country==='Canada'?'Select a province or territory':'Select a state',''));
 for(const name of states)stateSelect.add(new Option(name,name));
 if(states.includes(previous))stateSelect.value=previous;
 stateSelect.hidden=!states.length;stateSelect.disabled=!states.length;stateSelect.required=!!states.length;
 otherState.hidden=!!states.length;otherState.disabled=!!states.length;otherState.required=!states.length;
 if(!states.length&&previous)otherState.value=previous;
 phoneField.maxLength=32;phoneField.placeholder='+1(000)-000-0000';
 document.getElementById('phoneHelp').textContent=states.length?'Enter 10 local digits or an international number with country code (up to 15 digits).':'Include the international country code (up to 15 digits).';
 postalField.inputMode=country==='United States'?'numeric':'text';
 postalField.maxLength=country==='United States'?10:country==='Canada'?7:20;
 postalField.placeholder=country==='United States'?'00000-0000':country==='Canada'?'A1A 1A1':'Postal code';
 phoneField.value=formatPhone(phoneField.value,country);
 postalField.value=postalValue(postalField.value,country);
 for(const field of [stateSelect,otherState,phoneField,postalField])clearError(field);
}
function clearError(field){
 field.setCustomValidity('');field.removeAttribute('aria-invalid');
 field.closest('label')?.querySelector('.guest-field-error')?.remove();
}
function labelFor(field){return field.closest('label')?.querySelector('.field-label')?.textContent.replace(/\s*\*\s*|\(optional\)/g,'').trim()||'Field'}
function fieldError(field,msg){
 field.setCustomValidity(msg);field.setAttribute('aria-invalid','true');
 const label=field.closest('label');if(label){let item=label.querySelector('.guest-field-error');if(!item){item=document.createElement('small');item.className='guest-field-error';label.append(item)}item.textContent=msg}
}
function displayInvalid(fields){
 const first=fields[0];if(!first)return;
 guestError.hidden=false;guestError.textContent='Please review '+(fields.length===1?'this field: ':fields.length+' fields: ')+fields.map(labelFor).filter((name,i,a)=>a.indexOf(name)===i).join(', ')+'.';
 first.focus({preventScroll:true});first.scrollIntoView({behavior:'smooth',block:'center'});
}
function normalizedField(field,finish=true){
 if(field.matches('[name="first"],[name="last"],[name="street"],[name="city"],#otherState,[data-field="name"]'))field.value=formatWords(field.value);
 else if(field.name==='apartment')field.value=cleanSpace(field.value).toUpperCase();
 else if(field.name==='notes')field.value=formatNotes(field.value);
 else if(field.name==='email')field.value=emailValue(field.value);
 else if(field.name==='phone')applyMask(field,formatPhone(field.value,countryField.value,finish));
 else if(field.name==='postal_code')applyMask(field,postalValue(field.value,countryField.value));
 else if(field.name==='total_nights'||field.matches('[data-kind="child"] [data-field="age"]'))field.value=digitsOnly(field.value).slice(0,field.name==='total_nights'?3:2);
}
form.addEventListener('input',e=>{
 const field=e.target;if(!field.matches('input,select,textarea'))return;
 if(field.name==='phone'||field.name==='postal_code'||field.name==='total_nights'||field.matches('[data-kind="child"] [data-field="age"]'))normalizedField(field,false);
 clearError(field);
 if(!form.querySelector('[aria-invalid="true"]'))guestError.hidden=true;
 saveDraft();
});
form.addEventListener('focusout',e=>{if(e.target.matches('input,textarea'))normalizedField(e.target);saveDraft()});
countryField.addEventListener('change',configureCountry);configureCountry();
form.addEventListener('change',()=>saveDraft());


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
 '<div class="formgrid"><label><span class="field-label">Full name <span class="required">*</span></span><input data-field="name" autocapitalize="words" autocomplete="off" maxlength="160" required placeholder="First and last name"></label>'+
 '<label><span class="field-label">Date of birth <span class="required">*</span></span><input data-field="dob" type="date" required></label>'+
 '<label><span class="field-label">Age</span><input data-field="age" type="text" inputmode="numeric" readonly placeholder="Calculated from birth date"></label></div>';
 const dobField=card.querySelector('[data-field="dob"]');
 addDatePicker(dobField,'birth');
 card.querySelector('.remove-traveler').addEventListener('click',()=>{datePickers.delete(dobField);card.remove();renumber();syncTravelers()});
 const refreshAge=()=>{const age=ageFromDob(dobField.value);card.querySelector('[data-field="age"]').value=age!==null&&age>=18&&age<=120?String(age):'';};
 dobField.addEventListener('input',refreshAge);dobField.addEventListener('change',refreshAge);
 adultContainer.append(card);renumber();syncTravelers();
}
function childCard(){
 const card=document.createElement('fieldset');card.className='traveler-card';card.dataset.kind='child';
 card.innerHTML='<legend>Child <span class="traveler-index"></span></legend><button class="remove-traveler" type="button">Remove</button>'+
 '<div class="formgrid"><label><span class="field-label">Age <span class="required">*</span></span><input data-field="age" type="text" inputmode="numeric" maxlength="2" pattern="[0-9]*" required placeholder="Age at travel"></label>'+
 '<label><span class="field-label">Name <span class="optional">(optional)</span></span><input data-field="name" autocapitalize="words" maxlength="160" placeholder="Child’s name"></label></div>';
 card.querySelector('.remove-traveler').addEventListener('click',()=>{card.remove();renumber();syncTravelers()});
 childContainer.append(card);renumber();syncTravelers();
}
function renumber(){
 [...adultContainer.children].forEach((el,i)=>{el.querySelector('.traveler-index').textContent='#'+(i+1);el.querySelector('.remove-traveler').hidden=i===0});
 [...childContainer.children].forEach((el,i)=>el.querySelector('.traveler-index').textContent='#'+(i+1));
}
function syncTravelers(){
 saveDraft();
}
document.getElementById('addAdult').addEventListener('click',()=>{if(adultContainer.children.length<6)adultCard()});
document.getElementById('addChild').addEventListener('click',()=>{if(childContainer.children.length<6)childCard()});
adultCard();
const travelFlexible=form.elements.namedItem('dates_flexible');
const inDate=form.elements.namedItem('check_in'),outDate=form.elements.namedItem('check_out'),nightField=form.elements.namedItem('total_nights');
addDatePicker(inDate,'travel');addDatePicker(outDate,'travel');
function reconcileDates(){
 const flexible=travelFlexible.checked;
 for(const f of [inDate,outDate,nightField]){f.disabled=flexible;if(flexible)f.value=''}
 for(const f of [inDate,outDate]){const picker=datePickers.get(f);if(flexible)picker.clear();picker.setDisabled(flexible)}
 const wasCalculated=nightField.readOnly;
 nightField.readOnly=!flexible&&!!inDate.value&&!!outDate.value;
 if(wasCalculated&&!nightField.readOnly)nightField.value='';
 travelDateError='';
 if(!flexible&&inDate.value&&outDate.value){
  const start=Date.parse(inDate.value+'T12:00:00'),end=Date.parse(outDate.value+'T12:00:00');
  const days=Math.round((end-start)/86400000);
  nightField.value=days>0?String(days):'';
  travelDateError=days<=0?'Check-out must be after check-in.':days>365?'Travel dates cannot exceed 365 nights.':'';
 }
}
[inDate,outDate,travelFlexible].forEach(f=>f.addEventListener('change',reconcileDates));
[inDate,outDate,travelFlexible].forEach(f=>f.addEventListener('input',reconcileDates));
function validateGuest(){
 const fields=[...form.querySelectorAll('input,select,textarea')].filter(f=>!f.disabled&&!f.hidden&&!f.hasAttribute('data-date-part'));
 for(const field of fields){normalizedField(field);clearError(field)}
 for(const picker of datePickers.values())for(const control of picker.controls)clearError(control);
 reconcileDates();
 const invalid=[];
 for(const field of fields){
  if(field.disabled||field.readOnly||field.type==='checkbox')continue;
  let msg='';
  const value=field.value.trim(),country=countryField.value;
  if(field.required&&!value)msg='This field is required.';
  else if(value){
   if(field.matches('[name="first"],[name="last"],[data-field="name"]')&&!validName(value))msg='Use letters, spaces, hyphens or apostrophes for names.';
   else if(field.name==='email'&&!validEmail(value))msg='Enter a valid email address, such as name@example.com.';
   else if(field.name==='phone'&&!validPhone(value,country))msg='Enter a complete phone number with country code (up to 15 digits).';
   else if(field.name==='postal_code'&&!validPostal(value,country))msg=country==='United States'?'Enter a 5-digit ZIP or ZIP+4.':country==='Canada'?'Enter a valid Canadian postal code.':'Enter a valid postal code.';
   else if(field===stateSelect&&!statesFor(country).includes(value))msg='Choose a state or province.';
   else if(field.matches('[data-kind="adult"] [data-field="dob"]')){const age=ageFromDob(value);if(age===null||age<18||age>120)msg='Adult travelers must be 18 to 120 years old.';else field.closest('fieldset').querySelector('[data-field="age"]').value=String(age);}
   else if(field.matches('[data-kind="child"] [data-field="age"]')&&integer(value,0,17)===null)msg='Enter a child age from 0 to 17.';
   else if(field.name==='total_nights'&&integer(value,1,365)===null)msg='Enter a whole number from 1 to 365.';
   else if(!field.checkValidity())msg=field.validationMessage||'Check this field.';
  }
  if(msg){fieldError(field,msg);invalid.push(field)}
 }
 for(const [field,picker] of datePickers){
  if(!field.isConnected||field.disabled)continue;
  let msg=picker.error();
  if(!msg&&field.matches('[data-kind="adult"] [data-field="dob"]')){
   const age=ageFromDob(field.value);
   if(age===null||age<18||age>120)msg='Adult travelers must be 18 to 120 years old.';
   else field.closest('fieldset').querySelector('[data-field="age"]').value=String(age);
  }
  if(!msg&&field===outDate)msg=travelDateError;
  if(msg){const control=picker.focusField();fieldError(control,msg);invalid.push(control)}
 }
 saveDraft();
 if(invalid.length){displayInvalid(invalid);return false;}
 guestError.hidden=true;return true;
}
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
 draftStep=step;saveDraft();
 document.querySelector('.steps').scrollIntoView({behavior:'smooth',block:'start'});
}
function closePopup(){
 if(typeof dialog.close==='function'&&dialog.open)dialog.close();
 else dialog.removeAttribute('open');
}
form.addEventListener('submit',e=>{
 e.preventDefault();
 if(!validateGuest())return;
 details=Object.fromEntries(new FormData(form).entries());
 const persons=getTravelerDetails();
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
 go(2);
 if(typeof dialog.showModal==='function'){try{if(!dialog.open)dialog.showModal()}catch{/* The in-page review remains usable. */}}
});
popupClose.addEventListener('click',()=>{closePopup();go(1)});
popupEdit.addEventListener('click',()=>{closePopup();go(1);form.querySelector('input[name="first"]').focus()});
const personsCount=kind=>details.travelers[kind==='adult'?'adults':'children'].length;
const requestEndpoint='https://wfxuxrvygyzonkflpwoq.supabase.co/functions/v1/vd-square-checkout';
const saveStatus=document.getElementById('checkoutSaveStatus'),reviewStatus=document.getElementById('reviewSaveStatus');
function checkoutStatus(message){saveStatus.textContent=message;reviewStatus.textContent=message;}
function secureUUID(){if(typeof globalThis.crypto?.randomUUID==='function')return crypto.randomUUID();if(!globalThis.isSecureContext||!globalThis.crypto?.getRandomValues)throw Error('Open the HTTPS version of checkout to continue securely.');const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=bytes[6]&15|64;bytes[8]=bytes[8]&63|128;const hex=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');return hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);}
let pendingAttempt=null,busy=false,prepared=null,retryKey=null;
const storageKey='vd_checkout_session:'+slugs.slice().sort().join(',');
const draftKey='vd_checkout_draft:v2:'+slugs.slice().sort().join(',');
const draftFields=['first','last','email','phone','country','street','apartment','city','postal_code','total_nights','marital_status','annual_income','major_credit_card','notes'];
function saveDraft(){
 if(!draftReady||draftComplete||draftStep===3)return;
 const fields=Object.fromEntries(draftFields.map(name=>[name,form.elements.namedItem(name).value]));
 fields.state=(stateSelect.disabled?otherState:stateSelect).value;
 const adults=[...adultContainer.children].map(c=>({name:c.querySelector('[data-field="name"]').value,dob:datePickers.get(c.querySelector('[data-field="dob"]')).snapshot()}));
 const children=[...childContainer.children].map(c=>({name:c.querySelector('[data-field="name"]').value,age:c.querySelector('[data-field="age"]').value}));
 try{
  sessionStorage.setItem(draftKey,JSON.stringify({fields,adults,children,flexible:travelFlexible.checked,checkIn:datePickers.get(inDate).snapshot(),checkOut:datePickers.get(outDate).snapshot(),review:draftStep===2,attempt:pendingAttempt}));
  const notice=document.getElementById('guestDraftNotice');notice.hidden=false;notice.textContent='Your unfinished details are saved in this tab until you confirm.';
 }catch{}
}
function clearDraft(){draftComplete=true;try{sessionStorage.removeItem(draftKey)}catch{}document.getElementById('guestDraftNotice').hidden=true;}
function restoreDraft(){
 let saved;try{saved=JSON.parse(sessionStorage.getItem(draftKey)||'null')}catch{return false}
 if(!saved||typeof saved.fields!=='object'||!saved.fields)return false;
 const fields=saved.fields;
 if(['United States','Canada','Other'].includes(fields.country))countryField.value=fields.country;
 configureCountry();
 for(const name of draftFields){if(name!=='country'&&typeof fields[name]==='string')form.elements.namedItem(name).value=fields[name];}
 if(typeof fields.state==='string')(stateSelect.disabled?otherState:stateSelect).value=fields.state;
 if(Array.isArray(saved.adults)&&saved.adults.length){
  for(const c of adultContainer.children)datePickers.delete(c.querySelector('[data-field="dob"]'));
  adultContainer.replaceChildren();
  for(const a of saved.adults.slice(0,6)){
   adultCard();const c=adultContainer.lastElementChild;
   c.querySelector('[data-field="name"]').value=String(a?.name||'').slice(0,160);
   const dob=c.querySelector('[data-field="dob"]');datePickers.get(dob).restore(a?.dob);dob.dispatchEvent(new Event('input',{bubbles:true}));
  }
 }
 if(Array.isArray(saved.children)){for(const child of saved.children.slice(0,6)){
  childCard();const c=childContainer.lastElementChild;c.querySelector('[data-field="name"]').value=String(child?.name||'').slice(0,160);c.querySelector('[data-field="age"]').value=digitsOnly(child?.age).slice(0,2);
 }}
 travelFlexible.checked=Boolean(saved.flexible);
 datePickers.get(inDate).restore(saved.checkIn);datePickers.get(outDate).restore(saved.checkOut);
 reconcileDates();
 if(saved.attempt&&/^[0-9a-f]{64}$/.test(saved.attempt.fingerprint)&&/^[0-9a-f-]{36}$/i.test(saved.attempt.key))pendingAttempt=saved.attempt;
 const notice=document.getElementById('guestDraftNotice');notice.hidden=false;notice.textContent='Your unfinished details were restored.';
 return Boolean(saved.review);
}
window.addEventListener('pagehide',saveDraft);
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
 try{retryKey=retryKey||secureUUID();const r=await requestPayment({action:'renew',order_id:prepared.id,checkout_key:prepared.key,attempt_key:retryKey});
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
 busy=true;popupConfirm.disabled=true;popupEdit.disabled=true;popupClose.disabled=true;
 popupConfirm.textContent='Preparing secure payment…';checkoutStatus('');
 try{
  if(!globalThis.isSecureContext||!globalThis.crypto?.subtle)throw Error('Open the HTTPS version of checkout to continue securely.');
  const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)))),n=>n.toString(16).padStart(2,'0')).join('');
  if(!pendingAttempt||pendingAttempt.fingerprint!==fingerprint)pendingAttempt={fingerprint,key:secureUUID()};
  saveDraft();
  const prior=storedSession();
  if(prior?.id&&prior?.key){prepared=prior;const state=await requestPayment({action:'status',order_id:prior.id});clearDraft();if(state.status==='paid'){showPaid();return}showPayment(state);closePopup();return}
  const result=await requestPayment({...payload,action:'create',checkout_key:pendingAttempt.key});
  if(!result.order_id||result.amount_cents!==payload.expected_amount_cents)throw Error('The package price changed. Please return to your cart.');
  prepared={id:result.order_id,key:pendingAttempt.key,amount:result.amount_cents,environment:result.environment};storeSession(prepared);clearDraft();
  if(result.status==='paid'){showPaid();return}showPayment(result);closePopup();
 }catch(error){
  checkoutStatus(error instanceof TypeError?'Online payment is unavailable right now. Your cart is still saved; please retry or contact reservations.':error instanceof Error?error.message:'Unable to prepare payment. Please try again.');
  saveStatus.setAttribute('role','alert');
 }finally{
  busy=false;popupConfirm.disabled=false;popupClose.disabled=false;popupEdit.disabled=false;
  popupConfirm.textContent='Confirm details & continue →';
 }
});
document.getElementById('popupTerms').addEventListener('change',e=>e.target.setCustomValidity(''));
dialog.addEventListener('click',e=>{if(e.target===dialog&&!busy){closePopup();go(1)}});
dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy){closePopup();go(1)}});
dialog.addEventListener('close',()=>{if(!document.getElementById('guestPanel').hidden)document.querySelectorAll('.step').forEach((el,i)=>el.classList.toggle('active',i===0))});
document.getElementById('editDetails').addEventListener('click',()=>go(1));
document.getElementById('continuePayment').addEventListener('click',()=>{
 const terms=document.getElementById('terms');
 if(!terms.checked){terms.focus();terms.setCustomValidity('Please acknowledge the package terms before continuing.');terms.reportValidity();return}
 terms.setCustomValidity('');document.getElementById('popupTerms').checked=true;popupConfirm.click();
});
document.getElementById('terms').addEventListener('change',e=>e.target.setCustomValidity(''));

const previous=storedSession();
if(previous?.id&&previous?.key){clearDraft();resumeCheckout();}
else{const review=restoreDraft();draftReady=true;reconcileDates();if(review)form.requestSubmit();}
})();