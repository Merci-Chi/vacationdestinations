(()=>{'use strict';
const order=new URLSearchParams(location.search).get('order')||'';
const title=document.getElementById('paymentStatusTitle'),message=document.getElementById('paymentStatusMessage'),reference=document.getElementById('paymentOrderReference'),amount=document.getElementById('paymentStatusAmount'),button=document.getElementById('checkPaymentAgain');
const endpoint='https://wfxuxrvygyzonkflpwoq.supabase.co/functions/v1/vd-square-checkout';
let attempts=0,active=false,timer,done=false;
reference.textContent=order||'Not available';
async function check(){
 if(active||done)return;clearTimeout(timer);
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(order)){title.textContent='Order reference not found';message.textContent='Please return to your checkout or contact reservations.';button.disabled=true;return}
 active=true;button.disabled=true;
 try{
  const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'status',order_id:order})});
  const data=await res.json();
  if(!res.ok||!data.ok)throw Error('Could not verify payment.');
  amount.textContent='Package total: '+window.VacationCart.money(data.amount_cents/100);
  if(data.status==='paid'){
   title.textContent=data.environment==='sandbox'?'Test payment confirmed':'Payment received!';
   message.textContent=data.environment==='sandbox'?'This was a test payment. No real money was collected.':'Thank you! Your payment has been verified by Square. The reservations team will confirm your eligibility, travel dates and availability.';
   if(data.environment!=='sandbox'&&Array.isArray(data.package_slugs)){data.package_slugs.forEach(id=>window.VacationCart.remove(id));try{const key='vd_checkout_session:'+data.package_slugs.slice().sort().join(',');const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.id===order)localStorage.removeItem(key)}catch{}}
   done=true;button.hidden=true;return;
  }
  title.textContent='Payment not yet confirmed';
  message.textContent='We have not received Square’s completed payment confirmation yet. If you already paid, do not pay again. Check again shortly.';
 }catch{
  title.textContent='Unable to verify payment right now';
  message.textContent='If you have already paid, do not pay again. Please try checking again or contact reservations with your order reference.';
 }finally{
  active=false;button.disabled=false;
  if(!done&&++attempts<15)timer=setTimeout(check,4000);
 }
}
button.addEventListener('click',()=>{attempts=0;check()});check();
})();