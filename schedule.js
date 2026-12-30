(() => {
 const form=document.querySelector('#call-form'), slot=form.elements.slot, submit=document.querySelector('#book-call'), result=document.querySelector('#booking-result'), availability=document.querySelector('#availability'), reload=document.querySelector('#reload-slots'), grid=document.querySelector('#calendar-grid'), times=document.querySelector('#call-times'), prev=document.querySelector('#calendar-prev'), next=document.querySelector('#calendar-next'), monthTitle=document.querySelector('#calendar-month'), dayTitle=document.querySelector('#selected-day-title'), daySubtitle=document.querySelector('#selected-day-subtitle'), selection=document.querySelector('#selected-time-summary');
 const cfg=window.VD_POLICY_CONFIG, zone='America/New_York', dayFormatter=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
 const localDay=(v)=>{const p=Object.fromEntries(dayFormatter.formatToParts(new Date(v)).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;};
 const dateOnly=(value)=>new Date(value+'T12:00:00Z');
 const dayFmt=(value)=>new Intl.DateTimeFormat('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'}).format(dateOnly(value));
 const fmt=(value)=>new Intl.DateTimeFormat('en-US',{timeZone:zone,dateStyle:'full',timeStyle:'short'}).format(new Date(value))+' ET';
 const timeFmt=(value)=>new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'numeric',minute:'2-digit'}).format(new Date(value));
 const monthOf=d=>d.slice(0,7)+'-01';
 const shiftMonth=(value,by)=>{const d=dateOnly(value);d.setUTCMonth(d.getUTCMonth()+by,1);return d.toISOString().slice(0,10);};
 const horizon=()=>localDay(Date.now()+90*86400000);
 let month=monthOf(localDay(Date.now())),rows=[],byDay=new Map(),day='',loading=false,booking=false,request=0,failed=false;
 function sync(){submit.disabled=booking||loading||!slot.value;reload.disabled=booking||loading;prev.disabled=booking||loading||month<=monthOf(localDay(Date.now()));next.disabled=booking||loading||month>=monthOf(horizon());}
 function draw(){
  monthTitle.textContent=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',year:'numeric',month:'long'}).format(dateOnly(month));
  grid.replaceChildren();const today=localDay(Date.now()),first=dateOnly(month),length=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  for(let i=0;i<first.getUTCDay();i++){const blank=document.createElement('span');blank.className='calendar-blank';blank.setAttribute('aria-hidden','true');grid.append(blank);}
  for(let i=1;i<=length;i++){
   const value=month.slice(0,8)+String(i).padStart(2,'0'), count=byDay.get(value)?.length||0, b=document.createElement('button');
   b.type='button';b.textContent=String(i);b.className=count?'available':'';b.disabled=loading||booking||!count||value<today;
   b.setAttribute('aria-label',dayFmt(value)+ (count?', '+count+' available '+(count===1?'time':'times'):', unavailable'));
   b.setAttribute('aria-pressed',String(value===day));if(value===today)b.setAttribute('aria-current','date');
   b.onclick=()=>{day=value;slot.value='';draw();grid.querySelector('[aria-pressed=true]')?.focus();};
   grid.append(b);
  }
  dayTitle.textContent=day?dayFmt(day):'Select a day';
  const slots=byDay.get(day)||[];
  daySubtitle.textContent=loading?'Loading availability…':failed?'Please refresh to try again.':day&&slots.length?'Choose from '+slots.length+' available '+(slots.length===1?'time':'times')+'.':day?'No times remain on this date.':'Pick a highlighted date to see available times.';
  times.replaceChildren();
  for(const r of slots){const b=document.createElement('button'),span=document.createElement('span'),sub=document.createElement('small');b.type='button';b.className='time-slot';b.disabled=booking||loading;b.setAttribute('aria-pressed',String(slot.value===r.id));span.textContent=timeFmt(r.starts_at);sub.textContent=Math.round((Date.parse(r.ends_at)-Date.parse(r.starts_at))/60000)+' min';b.append(span,sub);b.onclick=()=>{slot.value=r.id;draw();times.querySelector('[aria-pressed=true]')?.focus();};times.append(b);}
  const selected=rows.find(r=>r.id===slot.value);
  selection.hidden=!selected;selection.textContent=selected?'Selected: '+dayFmt(localDay(selected.starts_at))+' at '+timeFmt(selected.starts_at)+' ET · '+Math.round((Date.parse(selected.ends_at)-Date.parse(selected.starts_at))/60000)+' min':'';
  sync();
 }
 async function load({quiet=false}={}){
  if(loading||booking)return;const id=++request, target=month;loading=true;failed=false;if(!quiet)availability.textContent='Loading availability…';draw();
  try{
   const after=new Date(dateOnly(shiftMonth(target,1)).getTime()+86400000).toISOString(),from=target+'T00:00:00Z';
   let found=[],offset=0;while(true){const params=new URLSearchParams({select:'id,starts_at,ends_at',and:'(starts_at.gte.'+from+',starts_at.lt.'+after+')',order:'starts_at.asc,id.asc',limit:'500',offset:String(offset)});
    const response=await fetch(cfg.projectUrl+'/rest/v1/vd_call_slots?'+params,{headers:{apikey:cfg.publishableKey},cache:'no-store',credentials:'omit'});
    if(!response.ok)throw Error();const batch=await response.json();if(!Array.isArray(batch))throw Error();found.push(...batch);if(batch.length<500)break;offset+=500;if(offset>3500)throw Error('Unexpected slot count');
   }
   if(id!==request||target!==month)return;
   rows=found.filter(r=>monthOf(localDay(r.starts_at))===target);byDay=new Map();
   for(const r of rows){const key=localDay(r.starts_at);if(!byDay.has(key))byDay.set(key,[]);byDay.get(key).push(r);}
   if(!byDay.has(day))day=byDay.keys().next().value||'';
   if(!rows.some(r=>r.id===slot.value&&localDay(r.starts_at)===day))slot.value='';
   availability.textContent=rows.length?'Availability updates automatically.':'No available times this month. Try another month or call Jennifer.';
  }catch{rows=[];byDay=new Map();day='';slot.value='';failed=true;availability.textContent='Unable to load availability. Refresh to try again or call Jennifer.';}
  finally{if(id===request){loading=false;draw();}}
 }
 function move(by){if(loading||booking)return;const m=shiftMonth(month,by);if(m<monthOf(localDay(Date.now()))||m>monthOf(horizon()))return;month=m;rows=[];byDay=new Map();day='';slot.value='';load();}
 prev.onclick=()=>move(-1);next.onclick=()=>move(1);reload.onclick=()=>load();
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')load({quiet:true});});
 setInterval(()=>{if(document.visibilityState==='visible'&&!booking)load({quiet:true});},45000);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(booking||loading||!slot.value||!form.reportValidity())return;
  const payload=Object.fromEntries(new FormData(form));booking=true;draw();result.textContent='Booking your appointment…';
  try{
   const response=await fetch(cfg.projectUrl+'/functions/v1/vd-book-call',{method:'POST',headers:{apikey:cfg.publishableKey,'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit'});
   const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||'Booking could not be verified.');
   form.hidden=true;document.querySelector('#confirmed-time').textContent=fmt(data.appointment.starts_at);document.querySelector('#confirmation').hidden=false;document.querySelector('#confirmation h2').tabIndex=-1;document.querySelector('#confirmation h2').focus();
  }catch(err){result.textContent=err.message||'Unable to book your appointment.';result.focus();booking=false;await load();return}
  finally{booking=false;sync();}
 });
 load();
})();
