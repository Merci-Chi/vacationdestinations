(()=>{'use strict';
const order=new URLSearchParams(location.search).get('order')||'';
const title=document.getElementById('paymentStatusTitle'),message=document.getElementById('paymentStatusMessage'),reference=document.getElementById('paymentOrderReference'),amount=document.getElementById('paymentStatusAmount'),button=document.getElementById('checkPaymentAgain');
const panel=document.getElementById('paymentConfirmationPanel'),symbol=document.getElementById('paymentSymbol'),instructions=document.getElementById('paidInstructions'),printButton=document.getElementById('printPaymentConfirmation'),amountRow=document.getElementById('paymentAmountRow'),amountLabel=document.getElementById('paymentAmountLabel'),help=document.getElementById('paymentHelp'),hero=document.getElementById('paymentHeroTitle');
const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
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
  if(!Number.isSafeInteger(data.amount_cents)||data.amount_cents<0||data.order_id!==order)throw Error('Could not verify payment details.');
  amount.textContent=money(data.amount_cents);amountRow.hidden=false;
  if(data.status==='paid'){
   const production=data.environment==='production';
   panel.dataset.state=production?'paid':'test';
   title.textContent=production?'Payment received!':'Test payment confirmed';
   hero.textContent=production?'Thank you for your payment!':'Test payment status';
   message.textContent=production?'Thank you for choosing Vacation Destinations! Your package payment is verified and your request is awaiting reservation review.':'This was a sandbox payment. No real money was collected and no real booking is confirmed.';
   amountLabel.textContent=production?'Amount paid (USD)':'Test amount (USD)';
   instructions.hidden=!production;symbol.hidden=!production;printButton.hidden=!production;help.hidden=production;
   if(data.environment==='production'&&Array.isArray(data.package_slugs)){try{data.package_slugs.forEach(id=>window.VacationCart?.remove(id))}catch{}try{const key='vd_checkout_session:'+data.package_slugs.slice().sort().join(',');const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.id===order)localStorage.removeItem(key)}catch{}}
   done=true;button.hidden=true;return;
  }
  panel.dataset.state='pending';
  if(data.status==='pending_link'){
   title.textContent='Payment not started';
   message.textContent='This reservation has no active payment link. If you have not paid, contact reservations to complete this order. If you already paid, do not pay again; contact reservations with your order reference.';
  }else{
   title.textContent='Payment not yet confirmed';
   message.textContent='Square has not confirmed a completed payment for this order. If you already paid, do not pay again. Check again shortly or contact reservations.';
  }
 }catch{
  panel.dataset.state='error';
  title.textContent='Unable to verify payment right now';
  message.textContent='If you have already paid, do not pay again. Please try checking again or contact reservations with your order reference.';
 }finally{
  active=false;button.disabled=false;
  if(!done&&++attempts<15)timer=setTimeout(check,4000);
 }
}
printButton.addEventListener('click',()=>{if(panel.dataset.state==='paid')window.print()});
button.addEventListener('click',()=>{attempts=0;check()});check();
})();