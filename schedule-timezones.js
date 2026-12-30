/* Time zones are presentation-only; the booking ID always refers to an authoritative UTC slot. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.VDScheduleZones=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const COMMON=[
  ['America/New_York','Eastern Time (EST/EDT)'],
  ['America/Chicago','Central Time (CST/CDT)'],
  ['America/Denver','Mountain Time (MST/MDT)'],
  ['America/Los_Angeles','Pacific Time (PST/PDT)'],
  ['America/Phoenix','Mountain Standard Time (MST, no DST)'],
  ['America/Regina','Central Standard Time (CST, no DST)'],
  ['America/Anchorage','Alaska Time (AKST/AKDT)'],
  ['Pacific/Honolulu','Hawaii Standard Time (HST)'],
  ['America/Halifax','Atlantic Time (AST/ADT)'],
  ['America/St_Johns','Newfoundland Time (NST/NDT)'],
  ['America/Puerto_Rico','Atlantic Standard Time (AST, no DST)'],
  ['America/Mexico_City','Mexico Central Time (CST)'],
  ['America/Sao_Paulo','Brasilia Time (BRT)'],
  ['UTC','Coordinated Universal Time (UTC)'],
  ['Europe/London','United Kingdom Time (GMT/BST)'],
  ['Europe/Paris','Central European Time (CET/CEST)'],
  ['Europe/Athens','Eastern European Time (EET/EEST)'],
  ['Africa/Johannesburg','South Africa Standard Time (SAST)'],
  ['Asia/Dubai','Gulf Standard Time (GST)'],
  ['Asia/Kolkata','India Standard Time (IST)'],
  ['Asia/Bangkok','Indochina Time (ICT)'],
  ['Asia/Singapore','Singapore Standard Time (SGT)'],
  ['Asia/Hong_Kong','Hong Kong Time (HKT)'],
  ['Asia/Tokyo','Japan Standard Time (JST)'],
  ['Asia/Seoul','Korea Standard Time (KST)'],
  ['Australia/Perth','Australian Western Time (AWST)'],
  ['Australia/Adelaide','Australian Central Time (ACST/ACDT)'],
  ['Australia/Sydney','Australian Eastern Time (AEST/AEDT)'],
  ['Australia/Brisbane','Australian Eastern Standard Time (AEST, no DST)'],
  ['Pacific/Auckland','New Zealand Time (NZST/NZDT)']
 ];
 const cache=new Map();
 const formatter=(zone,key,options)=>{
  const id=zone+'|'+key;
  if(!cache.has(id))cache.set(id,new Intl.DateTimeFormat('en-US',{timeZone:zone,...options}));
  return cache.get(id);
 };
 function validZone(zone){if(typeof zone!=='string'||zone.length>100)return false;try{formatter(zone,'valid',{});return true}catch{return false}}
 function detectedZone(){try{const z=Intl.DateTimeFormat().resolvedOptions().timeZone;return validZone(z)?z:'America/New_York'}catch{return 'America/New_York'}}
 function localDay(value,zone){const p=Object.fromEntries(formatter(zone,'day',{year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value)).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;}
 function time(value,zone){return formatter(zone,'time',{hour:'numeric',minute:'2-digit'}).format(new Date(value))}
 function part(value,zone,kind){return formatter(zone,kind,{hour:'numeric',timeZoneName:kind}).formatToParts(new Date(value)).find(p=>p.type==='timeZoneName')?.value||''}
 function shortName(value,zone){return part(value,zone,'short')}
 function full(value,zone){return formatter(zone,'full',{weekday:'long',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(new Date(value))}
 function optionsFor(...zones){
  const result=COMMON.map(([value,label])=>({value,label}));
  for(const zone of new Set(zones))if(validZone(zone)&&!result.some(x=>x.value===zone)){
   const offset=part(Date.now(),zone,'shortOffset')||shortName(Date.now(),zone);
   result.unshift({value:zone,label:'Detected time zone ('+offset+')'});
  }
  return result;
 }
 function label(zone){return COMMON.find(x=>x[0]===zone)?.[1]||'Local time'}
 function utcMonthWindow(month){
  const [year,num]=month.split('-').map(Number);
  return {from:new Date(Date.UTC(year,num-1,1)-86400000).toISOString(),after:new Date(Date.UTC(year,num,1)+86400000).toISOString()};
 }
 function rowsForMonth(rows,month,zone){return rows.filter(r=>localDay(r.starts_at,zone).slice(0,7)===month.slice(0,7)).sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at))}
 return {validZone,detectedZone,localDay,time,shortName,full,optionsFor,label,utcMonthWindow,rowsForMonth};
});
