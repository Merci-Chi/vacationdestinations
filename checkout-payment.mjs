// One payment session per checkout document. Never resume an order by cart contents.
// A retry after an ambiguous network failure retains its keys; a new checkout gets fresh keys.
export function createPaymentSession(request, uuid, validateURL) {
  let payload=null, serialized=null, checkoutKey=null, order=null, attemptKey=null;
  function setDetails(details) {
    const signature=JSON.stringify(details);
    if(signature!==serialized){
      payload=JSON.parse(signature);serialized=signature;
      checkoutKey=uuid();order=null;attemptKey=null;
    }
  }
  async function prepare(details) {
    setDetails(details);
    if(order)return order;
    const result=await request({...payload,action:'create',checkout_key:checkoutKey});
    if(!result.order_id||result.amount_cents!==payload.expected_amount_cents)
      throw Error('The package price changed. Please return to your cart.');
    order=result;
    return result;
  }
  async function pay() {
    if(!payload)throw Error('Please confirm your guest details first.');
    if(!order)await prepare(payload);
    for(let recovery=0;recovery<2;recovery++){
      if(order.status==='paid')return order;
      attemptKey=attemptKey||uuid();
      let result;
      try {
        result=await request({action:'renew',order_id:order.order_id,checkout_key:checkoutKey,attempt_key:attemptKey});
      } catch(error) {
        // Recreate only an explicitly missing local order. Never replace
        // an uncertain Square operation, which might have been paid.
        if(recovery!==0||error.status!==404||error.message!=='Order not found.')throw error;
        order=null;checkoutKey=uuid();attemptKey=null;
        await prepare(payload);
        continue;
      }
      if(result.order_id!==order.order_id||result.amount_cents!==payload.expected_amount_cents)
        throw Error('Could not confirm the checkout amount.');
      if(result.status==='paid'){order=result;return result;}
      if(!result.payment_url)throw Error('Square did not return a payment link. Please try again.');
      const url=validateURL(result.payment_url);
      order=result;attemptKey=null;
      return {...result,payment_url:url};
    }
    throw Error('Unable to open payment. Please try again.');
  }
  // The initial Pay click opens the link in one server request. Retry the
  // same checkout and attempt after an uncertain network or Square response.
  async function start(details) {
    setDetails(details);
    if(order)return pay();
    attemptKey=attemptKey||uuid();
    const result=await request({...payload,action:'start',checkout_key:checkoutKey,attempt_key:attemptKey});
    if(!result.order_id||result.amount_cents!==payload.expected_amount_cents)
      throw Error('The package price changed. Please review your cart.');
    if(result.status==='paid'){order=result;return order;}
    if(result.status!=='pending_payment'||!result.payment_url)
      throw Error('Square did not return a payment link. Please try again.');
    const url=validateURL(result.payment_url);
    order=result;attemptKey=null;
    return {...result,payment_url:url};
  }
  return {prepare,pay,start};
}
