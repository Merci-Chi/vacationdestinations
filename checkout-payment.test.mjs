import test from 'node:test';
import assert from 'node:assert/strict';
import {createPaymentSession} from './checkout-payment.mjs';
const details={package_slugs:['package-test'],expected_amount_cents:9900};
const failure=(status,message)=>Object.assign(Error(message),{status});
function mock(overrides={}){
 let count=0;const calls=[];
 const key=()=>`key-${++count}`;
 const request=async b=>{
  calls.push(b);
  if(overrides[b.action])return overrides[b.action](b,calls);
  if(b.action==='create')return {order_id:`order-${b.checkout_key}`,amount_cents:9900,status:'pending_link'};
  if(b.action==='start')return {order_id:`order-${b.checkout_key}`,amount_cents:9900,status:'pending_payment',payment_url:`https://square.link/u/${b.attempt_key}`};
  return {order_id:b.order_id,amount_cents:9900,status:'pending_payment',payment_url:`https://square.link/u/${b.attempt_key}`};
 };
 const session=()=>createPaymentSession(request,key,url=>{assert.match(url,/^https:\/\/square\.link\//);return url});
 return {calls,session};
}
test('reopening checkout for identical cart creates a different order and Square payment link',async()=>{
 const {session,calls}=mock(),a=session(),b=session();
 const first=await a.prepare(details),firstLink=await a.pay();
 const second=await b.prepare(details),secondLink=await b.pay();
 assert.notEqual(first.order_id,second.order_id);
 assert.notEqual(calls[0].checkout_key,calls[2].checkout_key);
 assert.notEqual(firstLink.payment_url,secondLink.payment_url);
});
test('a stale, deleted order is replaced on Pay and a link is requested for the new order',async()=>{
 let n=0;
 const {session,calls}=mock({renew:b=>{if(++n===1)throw failure(404,'Order not found.');return {order_id:b.order_id,status:'pending_payment',amount_cents:9900,payment_url:'https://square.link/u/new'}}});
 const s=session(),old=await s.prepare(details),fresh=await s.pay();
 assert.notEqual(old.order_id,fresh.order_id);
 assert.deepEqual(calls.map(c=>c.action),['create','renew','create','renew']);
 assert.equal(fresh.payment_url,'https://square.link/u/new');
});
test('uncertain network failure retries the same attempt instead of charging twice',async()=>{
 let n=0;
 const {session,calls}=mock({renew:b=>{if(++n===1)throw TypeError('network error');return {order_id:b.order_id,status:'pending_payment',amount_cents:9900,payment_url:'https://square.link/u/recovered'}}});
 const s=session();await s.prepare(details);
 await assert.rejects(s.pay(),/network error/);await s.pay();
 assert.equal(calls[1].attempt_key,calls[2].attempt_key);
 assert.equal(calls.filter(c=>c.action==='create').length,1);
});
test('failed creation can retry the same checkout key within a visit',async()=>{
 let n=0;
 const {session,calls}=mock({create:b=>{if(++n===1)throw TypeError('network error');return {order_id:'existing',status:'pending_link',amount_cents:9900}}});
 const s=session();await assert.rejects(s.prepare(details),/network error/);await s.prepare(details);
 assert.equal(calls[0].checkout_key,calls[1].checkout_key);
});
test('second intentional Pay click requests a fresh Square link',async()=>{
 const {session,calls}=mock(),s=session();await s.prepare(details);
 const a=await s.pay(),b=await s.pay();
 assert.notEqual(a.payment_url,b.payment_url);
 assert.notEqual(calls[1].attempt_key,calls[2].attempt_key);
});
test('Square-side 404 does not create a replacement order',async()=>{
 const {session,calls}=mock({renew:()=>{throw failure(404,'Square record could not be found.')}});
 const s=session();await s.prepare(details);await assert.rejects(s.pay(),/Square record/);
 assert.equal(calls.length,2);
});
test('already paid order never requests a replacement link',async()=>{
 const {session,calls}=mock({renew:b=>({order_id:b.order_id,status:'paid',amount_cents:9900})});
 const s=session();await s.prepare(details);
 assert.equal((await s.pay()).status,'paid');assert.equal((await s.pay()).status,'paid');
 assert.equal(calls.length,2);
});
test('incorrect confirmed amount cannot open the link',async()=>{
 const {session}=mock({renew:b=>({order_id:b.order_id,status:'pending_payment',amount_cents:1,payment_url:'https://square.link/u/bad'})});
 const s=session();await s.prepare(details);await assert.rejects(s.pay(),/amount/);
});

test('one Pay action creates the order and immediately opens a verified link',async()=>{
 const {session,calls}=mock(),s=session();
 const r=await s.start(details);
 assert.equal(r.status,'pending_payment');
 assert.match(r.payment_url,/^https:\/\/square\.link\//);
 assert.equal(calls.length,1);
 assert.equal(calls[0].action,'start');
 assert.ok(calls[0].checkout_key&&calls[0].attempt_key);
});
test('a new checkout gets a distinct order and link with one Pay action each',async()=>{
 const {session,calls}=mock();
 const x=await session().start(details),y=await session().start(details);
 assert.notEqual(x.order_id,y.order_id);
 assert.notEqual(x.payment_url,y.payment_url);
 assert.deepEqual(calls.map(b=>b.action),['start','start']);
});
test('lost first Pay response retries both keys without creating a duplicate',async()=>{
 let n=0;
 const {session,calls}=mock({start:b=>{if(++n===1)throw TypeError('network error');return {order_id:'existing',status:'pending_payment',amount_cents:9900,payment_url:'https://square.link/u/recovered'}}});
 const s=session();await assert.rejects(s.start(details),/network error/);
 await s.start(details);
 assert.equal(calls[0].checkout_key,calls[1].checkout_key);
 assert.equal(calls[0].attempt_key,calls[1].attempt_key);
});
test('initial Pay refuses unverified totals, missing links and invalid URLs',async()=>{
 for(const result of [{order_id:'x',amount_cents:100,status:'pending_payment',payment_url:'https://square.link/u/x'},{order_id:'x',amount_cents:9900,status:'pending_link'},{order_id:'x',amount_cents:9900,status:'pending_payment',payment_url:'https://unsafe.example'}]){
  const {session}=mock({start:()=>result});await assert.rejects(session().start(details));
 }
});
test('already paid result never opens another checkout',async()=>{
 const {session,calls}=mock({start:()=>({order_id:'paid',status:'paid',amount_cents:9900})});
 const s=session();assert.equal((await s.start(details)).status,'paid');assert.equal((await s.start(details)).status,'paid');assert.equal(calls.length,1);
});
