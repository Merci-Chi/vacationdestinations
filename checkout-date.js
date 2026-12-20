// Explicit year/month/day controls avoid the platform-specific native date picker.
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
export function daysInMonth(year,month){
 const y=Number(year),m=Number(month);
 if(!Number.isInteger(m)||m<1||m>12)return 31;
 return new Date(Date.UTC(y||2000,m,0)).getUTCDate();
}
export function dateISO(year,month,day){
 if(!year||!month||!day||Number(day)<1||Number(day)>daysInMonth(year,month))return '';
 return String(year).padStart(4,'0')+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
}
export function createDateSelect(field,kind){
 const birth=kind==='birth',now=new Date(),currentYear=now.getFullYear();
 const original=field.value;
 field.type='hidden';field.hidden=true;
 const group=document.createElement('div');group.className='vd-date-selects';group.setAttribute('role','group');
 const label=birth?'Date of birth':field.name==='check_in'?'Check-in date':'Check-out date';
 group.setAttribute('aria-label',label);
 const controls=['Year','Month','Day'].map(part=>{
  const wrap=document.createElement('div');wrap.className='vd-date-part';
  const caption=document.createElement('span');caption.className='vd-date-caption';caption.textContent=part;
  const select=document.createElement('select');select.dataset.datePart=part.toLowerCase();select.setAttribute('aria-label',label+' '+part.toLowerCase());
  wrap.append(caption,select);group.append(wrap);return select;
 });
 const [year,month,day]=controls;
 const years=Array.from({length:birth?104:16},(_,i)=>birth?currentYear-18-i:currentYear+i);
 function options(select,placeholder,values){
  select.replaceChildren(new Option(placeholder,''));
  for(const [value,text] of values)select.add(new Option(text,String(value)));
 }
 options(year,'Year',years.map(y=>[y,y]));
 options(month,'Month',months.map((m,i)=>[i+1,m]));
 function setDays(previous=day.value){
  options(day,'Day',Array.from({length:daysInMonth(year.value,month.value)},(_,i)=>[i+1,i+1]));
  day.value=previous;if(day.selectedIndex<0)day.value='';
 }
 function update(notify=false){
  field.value=dateISO(year.value,month.value,day.value);
  if(notify){
   for(const control of controls){control.setCustomValidity('');control.removeAttribute('aria-invalid')}
   field.dispatchEvent(new Event('input',{bubbles:true}));
   field.dispatchEvent(new Event('change',{bubbles:true}));
  }
 }
 function restore(parts){
  year.value=String(parts?.[0]||'');if(year.selectedIndex<0)year.value='';
  month.value=String(Number(parts?.[1])||'');if(month.selectedIndex<0)month.value='';
  setDays(String(Number(parts?.[2])||''));update();
 }
 for(const select of controls)select.addEventListener('change',()=>{if(select!==day)setDays();update(true)});
 field.after(group);restore(original.split('-'));
 return {controls,snapshot:()=>controls.map(s=>s.value),restore,clear:()=>restore([]),
  setDisabled(disabled){for(const s of controls)s.disabled=disabled;group.classList.toggle('is-disabled',disabled)},
  error(){return !field.value&&(field.required||controls.some(s=>s.value))?'Choose a complete '+label.toLowerCase()+'.':''},
  focusField:()=>controls.find(s=>!s.value)||year};
}
