const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const code=fs.readFileSync('policy-sync.js','utf8'),html=fs.readFileSync('policies.html','utf8');
async function test(rows,status=200){
 const d=new JSDOM(html,{url:'https://example.test/policies.html',runScripts:'outside-only'});
 d.window.VD_POLICY_CONFIG={projectUrl:'https://example.test',publishableKey:'test'};
 d.window.fetch=async()=>({ok:status===200,json:async()=>rows});d.window.eval(code);
 await new Promise(r=>setTimeout(r,30));return d;
}
(async()=>{
 const old=await test([],404);assert.match(old.window.document.querySelector('#cookie-policy').textContent,/December 18, 2026/);assert.ok(old.window.document.querySelector('#privacy-1'));old.window.close();
 const rows=[{id:'package-terms',title:'Package Terms',version:2,content:'Package Terms\n\nLast updated: 2024-01-01\n\nUpdated <script>alert(1)</script> content',published_at:'2026-12-18T20:00:00Z',scope:'All destinations'},{id:'cookie-policy',title:'Cookie Policy',version:1,content:'Imported cookie',published_at:'2026-12-18T20:00:00Z'},{id:'refund',title:'Refund Policy',version:1,content:'New refund text',published_at:'2026-12-18T20:00:00Z',scope:'All destinations'}];
 const live=await test(rows),p=live.window.document;assert.match(p.querySelector('#package-terms .policy-updated').textContent,/December 18, 2026/);assert.match(p.querySelector('#package-terms').textContent,/Updated <script>/);assert.equal(p.querySelectorAll('#package-terms script').length,0);assert.doesNotMatch(p.querySelector('#package-terms .policy-published-text').textContent,/2024-01-01/);assert.ok(p.querySelector('#cookie-policy table'));assert.ok(p.querySelector('#refund'));assert.ok(p.querySelector('nav.policy-toc a[href="#refund"]'));live.window.close();
 console.log('PASS public policy fallback, authoritative publication date, safe text rendering, existing cookie policy structure, new policy links');
})().catch(e=>{console.error(e);process.exit(1)});
