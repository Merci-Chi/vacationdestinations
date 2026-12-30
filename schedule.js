(() => {
 'use strict';
 const $=selector=>document.querySelector(selector), form=$('#call-form'), slot=form.elements.slot, submit=$('#book-call'), result=$('#booking-result'), availability=$('#availability'), reload=$('#reload-slots'), grid=$('#calendar-grid'), times=$('#call-times'), prev=$('#calendar-prev'), next=$('#calendar-next'), monthTitle=$('#calendar-month'), dayTitle=$('#selected-day-title'), daySubtitle=$('#selected-day-subtitle'), selection=$('#selected-time-summary'), phone=$('#guest-phone'), email=$('#guest-email'), phoneFormat=$('#phone-format');
 const params=new URLSearchParams(location.search), packageRequested=params.has('package'), packageId=params.get('package'), embedded=params.get('embed')==='1'&&window.parent!==window;
 const packagePanel=$('#selected-package'), packageName=$('#selected-package-name'), packageDetail=$('#selected-package-detail'), retryPackage=$('#retry-package'), cfg=window.VD_POLICY_CONFIG;
 const Z=window.VDScheduleZones, zoneSelect=$('#booking-timezone'), zoneControl=$('#booking-timezone-control'), zoneCaption=$('#selected-day-zone');
 const detected=Z.detectedZone();let zone=detected;
 try{const saved=sessionStorage.getItem('vd-booking-timezone');if(Z.validZone(saved))zone=saved;}catch{}
 for(const item of Z.optionsFor(detected,zone)){const option=document.createElement('option');option.value=item.value;option.textContent=item.label;zoneSelect.append(option);}
 zoneSelect.value=zone;
 const localDay=v=>Z.localDay(v,zone);
 const dateOnly=value=>new Date(value+'T12:00:00Z');
 const dayFmt=value=>new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'}).format(dateOnly(value));
 const fmt=value=>Z.full(value,zone);
 const timeFmt=value=>Z.time(value,zone);
 const monthOf=d=>d.slice(0,7)+'-01', shiftMonth=(v,n)=>{const d=dateOnly(v);d.setUTCMonth(d.getUTCMonth()+n,1);return d.toISOString().slice(0,10);}, horizon=()=>localDay(Date.now()+90*86400000);
 let month=monthOf(localDay(Date.now())), rows=[], byDay=new Map(), day='', loading=false, booking=false, confirmed=false, step=1, failed=false, packageReady=!packageRequested;
 const preferred=()=>form.elements.preference.value;
 const methodLabel=p=>({call:'phone call',text:'text message',email:'email'})[p]||'appointment';
 const duration=r=>Math.round((Date.parse(r.ends_at)-Date.parse(r.starts_at))/60000);
 function notice(message=''){result.textContent=message;result.hidden=!message;}
 function notifyParent(type, extra={}){if(embedded)window.parent.postMessage({type,...extra},location.origin);}
 if(embedded){
  document.body.classList.add('schedule-embedded');
  document.querySelectorAll('a[href]:not([href^="tel:"])').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer';});
  $('#confirmed-browse').hidden=true;$('#close-confirmed').hidden=false;
  $('#close-confirmed').onclick=()=>notifyParent('vd-close-package-booking');
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!booking){e.preventDefault();notifyParent('vd-close-package-booking');}});
 }
 function sync(){
  const locked=booking||confirmed;
  submit.disabled=locked||loading||!slot.value||!packageReady;
  reload.disabled=locked||loading;
  zoneSelect.disabled=locked||loading;
  prev.disabled=locked||loading||month<=monthOf(localDay(Date.now()));
  next.disabled=locked||loading||month>=monthOf(horizon());
  form.querySelectorAll('[data-booking-back]').forEach(b=>b.disabled=locked);
  retryPackage.disabled=locked;
 }
 function showStep(value,focus=true){
  step=value;zoneControl.hidden=step===3;
  document.querySelectorAll('[data-booking-step]').forEach(e=>e.hidden=Number(e.dataset.bookingStep)!==step);
  document.querySelectorAll('[data-step-indicator]').forEach(e=>{const n=Number(e.dataset.stepIndicator);e.classList.toggle('complete',n<step);if(n===step)e.setAttribute('aria-current','step');else e.removeAttribute('aria-current');});
  if(focus){const heading=form.querySelector('[data-booking-step="'+step+'"] h2');heading?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'auto'});}
  sync();
 }
 function draw(){
  monthTitle.textContent=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',year:'numeric',month:'long'}).format(dateOnly(month));
  grid.replaceChildren();
  const today=localDay(Date.now()),first=dateOnly(month),length=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  for(let i=0;i<first.getUTCDay();i++){const blank=document.createElement('span');blank.className='calendar-blank';blank.setAttribute('aria-hidden','true');grid.append(blank);}
  for(let i=1;i<=length;i++){
   const value=month.slice(0,8)+String(i).padStart(2,'0'),count=byDay.get(value)?.length||0,b=document.createElement('button');
   b.type='button';b.textContent=String(i);b.className=count?'available':'';b.disabled=loading||booking||!count||value<today;
   b.setAttribute('aria-label',dayFmt(value)+(count?', '+count+' available '+(count===1?'time':'times'):', unavailable'));b.setAttribute('aria-pressed',String(value===day));if(value===today)b.setAttribute('aria-current','date');
   b.onclick=()=>{if(loading||booking)return;day=value;slot.value='';notice();draw();showStep(2);};grid.append(b);
  }
  dayTitle.textContent=day?dayFmt(day):'Select a day';
  const slots=byDay.get(day)||[];
  zoneCaption.textContent=slots.length?Z.label(zone)+' · '+Z.shortName(slots[0].starts_at,zone):Z.label(zone);
  daySubtitle.textContent=loading?'Loading availability…':failed?'Please go back and refresh availability.':slots.length?'Choose one of '+slots.length+' available '+(slots.length===1?'time':'times')+'.':'No times remain on this date. Choose another day.';
  times.replaceChildren();
  for(const r of slots){const b=document.createElement('button'),span=document.createElement('span'),sub=document.createElement('small');b.type='button';b.className='time-slot';b.disabled=loading||booking;b.setAttribute('aria-pressed',String(slot.value===r.id));span.textContent=timeFmt(r.starts_at);sub.textContent=Z.shortName(r.starts_at,zone)+' · '+duration(r)+' min';b.append(span,sub);b.onclick=()=>{if(loading||booking)return;slot.value=r.id;notice();draw();showStep(3);};times.append(b);}
  const selected=rows.find(r=>r.id===slot.value);
  selection.textContent=selected?fmt(selected.starts_at)+' · '+duration(selected)+' min':'Choose a time before confirming.';
  sync();
 }
 async function load({quiet=false}={}){
  if(loading||booking||confirmed)return;loading=true;failed=false;const target=month;if(!quiet)availability.textContent='Loading availability…';sync();
  try{
   const {from,after}=Z.utcMonthWindow(target);
   let found=[],offset=0;
   while(true){
    const query=new URLSearchParams({select:'id,starts_at,ends_at',and:'(starts_at.gte.'+from+',starts_at.lt.'+after+')',order:'starts_at.asc,id.asc',limit:'500',offset:String(offset)});
    const response=await fetch(cfg.projectUrl+'/rest/v1/vd_call_slots?'+query,{headers:{apikey:cfg.publishableKey},cache:'no-store',credentials:'omit'});
    if(!response.ok)throw Error();const batch=await response.json();if(!Array.isArray(batch))throw Error();found.push(...batch);if(batch.length<500)break;offset+=500;if(offset>3500)throw Error('Unexpected slot count');
   }
   rows=Z.rowsForMonth(found,target,zone);byDay=new Map();
   for(const r of rows){const key=localDay(r.starts_at);if(!byDay.has(key))byDay.set(key,[]);byDay.get(key).push(r);}
   if(day&&!byDay.has(day)){day='';slot.value='';if(step!==1){notice('That date is no longer available. Please choose another date.');showStep(1);}}
   if(slot.value&&!rows.some(r=>r.id===slot.value&&localDay(r.starts_at)===day)){slot.value='';if(step===3){notice('That appointment time is no longer available. Choose another time.');showStep(day?2:1);}}
   availability.textContent=rows.length?'Select an available date.':'No available times this month. Try another month or call Jennifer.';
  }catch{rows=[];byDay=new Map();failed=true;day='';slot.value='';availability.textContent='Unable to load availability. Refresh to try again.';if(step!==1){notice('Availability could not be verified. Your contact details are saved here; select a new time once it reloads.');showStep(1);}}
  finally{loading=false;draw();}
 }
 function move(by){if(loading||booking)return;const m=shiftMonth(month,by);if(m<monthOf(localDay(Date.now()))||m>monthOf(horizon()))return;month=m;rows=[];byDay=new Map();day='';slot.value='';draw();load();}
 prev.onclick=()=>move(-1);next.onclick=()=>move(1);reload.onclick=()=>load();
 zoneSelect.addEventListener('change',()=>{
  if(loading||booking||confirmed||!Z.validZone(zoneSelect.value)){zoneSelect.value=zone;return;}
  const chosen=rows.find(r=>r.id===slot.value);
  zone=zoneSelect.value;
  try{sessionStorage.setItem('vd-booking-timezone',zone)}catch{}
  if(chosen)day=localDay(chosen.starts_at);
  const min=monthOf(localDay(Date.now())),max=monthOf(horizon());
  if(day)month=monthOf(day);
  if(month<min||month>max){month=min;day='';slot.value='';showStep(1);}
  rows=[];byDay=new Map();notice();draw();load();
 });
 form.querySelectorAll('[data-booking-back]').forEach(b=>b.onclick=()=>{notice();showStep(Number(b.dataset.bookingBack));draw();});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')load({quiet:true});});
 setInterval(()=>{if(document.visibilityState==='visible'&&!confirmed)load({quiet:true});},45000);

 // Phone input accepts digits only; punctuation is generated by us, not typed by the guest.
 const digits=value=>String(value||'').replace(/\D/g,'');
 function usDigits(value){let d=digits(value);if(d.length>10&&d.startsWith('1'))d=d.slice(1);return d.slice(0,10);}
 function formatUS(d){return !d?'':d.length<=3?'('+d:d.length<=6?'('+d.slice(0,3)+')'+d.slice(3):'('+d.slice(0,3)+')'+d.slice(3,6)+'-'+d.slice(6);}
 function normalizePhone(){
  const isUS=phoneFormat.value==='us',d=isUS?usDigits(phone.value):digits(phone.value).slice(0,15);
  phone.value=isUS?formatUS(d):d;
  phone.setCustomValidity(!phone.disabled&&d&&(isUS?d.length!==10:d.length<10||d.length>15)?(isUS?'Enter a 10-digit phone number.':'Enter 10–15 digits including the country code.'):'');
  return d;
 }
 function changeFormat(){
  const before=digits(phone.value);phone.value=phoneFormat.value==='intl'&&before.length===10?'1'+before:before;
  $('#phone-prefix').textContent=phoneFormat.value==='us'?'+1':'+';
  phone.placeholder=phoneFormat.value==='us'?'(000)000-0000':'Country code and number';
  phone.autocomplete=phoneFormat.value==='us'?'tel-national':'tel';
  $('#phone-help').textContent=phoneFormat.value==='us'?'Enter 10 digits; formatting is automatic.':'Enter 10–15 digits, including the country code.';
  normalizePhone();
 }
 phone.addEventListener('input',normalizePhone);phoneFormat.addEventListener('change',changeFormat);
 function contactFields(){
  const p=preferred(),phoneRequired=p==='call'||p==='text';
  $('#phone-field').hidden=!phoneRequired;phone.disabled=!phoneRequired;phone.required=phoneRequired;phoneFormat.disabled=!phoneRequired;
  email.required=p==='email';$('#email-label').textContent=email.required?'Email address *':'Email (optional, for confirmation)';
  $('#phone-label').textContent=p==='text'?'Mobile number *':'Phone number *';
  normalizePhone();
 }
 form.querySelectorAll('input[name=preference]').forEach(r=>r.addEventListener('change',contactFields));
 contactFields();

 async function loadSelectedPackage(){
  if(!packageRequested)return;
  packageReady=false;sync();packagePanel.hidden=false;retryPackage.hidden=true;packageName.textContent='Checking package…';packageDetail.textContent='Retrieving the selected offer.';
  const interest=form.elements.interest;interest.readOnly=true;$('#interest-field').hidden=true;
  if(!/^[a-z0-9_-]{2,100}$/.test(packageId||'')||params.getAll('package').length!==1){packageName.textContent='Package unavailable';packageDetail.textContent='Return to the package list and choose a valid offer.';return;}
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{
   const u=new URL('/rest/v1/vd_public_packages',cfg.projectUrl);u.searchParams.set('select','id,title,variant,stay');u.searchParams.set('id','eq.'+packageId);
   const response=await fetch(u,{headers:{apikey:cfg.publishableKey,Accept:'application/json'},credentials:'omit',cache:'no-store',signal:controller.signal});if(!response.ok)throw Error();
   const offers=await response.json(),offer=Array.isArray(offers)&&offers.find(o=>o.id===packageId);
   if(!offer||typeof offer.title!=='string'||!offer.title.trim()){packageName.textContent='Package unavailable';packageDetail.textContent='This offer is no longer published. Return to the package list.';return;}
   const title=offer.title.trim(),variant=String(offer.variant||'').trim(),label=variant&&!title.toLowerCase().includes(variant.toLowerCase())?title+' · '+variant:title;
   packageName.textContent=label;packageDetail.textContent=offer.stay||'Your appointment will be linked to this offer.';interest.value=label.slice(0,160);packageReady=true;
  }catch{packageName.textContent='Unable to verify the selected package';packageDetail.textContent='Try again before booking.';retryPackage.hidden=false;}
  finally{clearTimeout(timer);sync();}
 }
 retryPackage.onclick=loadSelectedPackage;
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(step!==3||booking||confirmed||loading||!slot.value||!packageReady)return;
  const phoneDigits=normalizePhone();if(!form.reportValidity())return;
  const preference=preferred(),payload={slot:slot.value,name:form.elements.name.value.trim(),email:email.value.trim(),phone:preference==='email'?'':phoneFormat.value==='us'?'+1'+phoneDigits:'+'+phoneDigits,interest:form.elements.interest.value,website:form.elements.website.value,preference,timezone:zone};
  if(packageRequested)payload.package_id=packageId;
  booking=true;sync();notice('Confirming your appointment…');notifyParent('vd-booking-busy',{busy:true});
  try{
   const response=await fetch(cfg.projectUrl+'/functions/v1/vd-book-call',{method:'POST',headers:{apikey:cfg.publishableKey,'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',signal:AbortSignal.timeout(38000)});
   const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||'Booking could not be verified.');
   confirmed=true;form.hidden=true;$('#booking-steps').hidden=true;$('#confirmation').hidden=false;
   if(packageRequested&&data.appointment.package_title)packageName.textContent=data.appointment.package_title;
   $('#confirmed-time').textContent=fmt(data.appointment.starts_at);
   $('#confirmed-contact').textContent='Jennifer or our team will contact you by '+methodLabel(data.appointment.contact_preference||preference)+' at your scheduled time.';
   $('#confirmed-email').textContent=data.appointment.email_confirmation?'A confirmation email has been queued.':'Your appointment is confirmed. No email address was provided.';
   $('#confirmation h2').focus({preventScroll:true});window.scrollTo({top:0,behavior:'auto'});
  }catch(err){notice(err.message||'Unable to book your appointment.');result.focus({preventScroll:true});booking=false;await load();}
  finally{booking=false;sync();notifyParent('vd-booking-busy',{busy:false});}
 });
 showStep(1,false);draw();load();loadSelectedPackage();
})();
