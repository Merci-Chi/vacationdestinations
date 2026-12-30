(() => {
 const form=document.querySelector('#call-form'), slot=form.elements.slot, submit=document.querySelector('#book-call'), result=document.querySelector('#booking-result'), availability=document.querySelector('#availability'), reload=document.querySelector('#reload-slots');
 const cfg=window.VD_POLICY_CONFIG;
 const fmt=(value)=>new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',dateStyle:'full',timeStyle:'short'}).format(new Date(value))+' ET';
 let rows=[],loading=false,booking=false;
 const sync=()=>{submit.disabled=booking||loading||!slot.value;reload.disabled=booking||loading;slot.disabled=booking||loading||!rows.length;};
 async function load(){
  if(loading||booking)return;loading=true;rows=[];slot.replaceChildren(new Option('Loading available times…',''));sync();availability.textContent='';
  try{
   const response=await fetch(cfg.projectUrl+'/rest/v1/vd_call_slots?select=id,starts_at,ends_at&order=starts_at.asc&limit=200',{headers:{apikey:cfg.publishableKey},cache:'no-store',credentials:'omit'});
   if(!response.ok)throw Error();rows=await response.json();
   slot.replaceChildren(new Option(rows.length?'Select an appointment':'No available appointments',''));
   for(const r of rows)slot.add(new Option(fmt(r.starts_at)+' ('+Math.round((Date.parse(r.ends_at)-Date.parse(r.starts_at))/60000)+' min)',r.id));
   if(!rows.length)availability.textContent='No times are currently published. Please check back or call Jennifer.';
  }catch{slot.replaceChildren(new Option('Availability unavailable',''));availability.textContent='Unable to load appointments. Refresh or call Jennifer.';}
  finally{loading=false;sync();}
 }
 form.addEventListener('change',sync);reload.addEventListener('click',load);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(booking||!slot.value||!form.reportValidity())return;
  const payload=Object.fromEntries(new FormData(form));booking=true;sync();result.textContent='Booking your appointment…';
  try{
   const response=await fetch(cfg.projectUrl+'/functions/v1/vd-book-call',{method:'POST',headers:{apikey:cfg.publishableKey,'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit'});
   const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||'Booking could not be verified.');
   form.hidden=true;document.querySelector('#confirmed-time').textContent=fmt(data.appointment.starts_at);document.querySelector('#confirmation').hidden=false;document.querySelector('#confirmation h2').tabIndex=-1;document.querySelector('#confirmation h2').focus();
  }catch(err){result.textContent=err.message||'Unable to book your appointment.';result.focus();booking=false;await load();return}
  finally{booking=false;sync();}
 });
 load();
})();
