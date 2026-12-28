const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/booking-link.js','utf8');
const layout=fs.readFileSync(__dirname+'/_layouts/destinations-catalog.html','utf8');
const one={id:'pkg-westgate-town-center-1br',title:'Westgate · 1-Bedroom Condo',variant:'1-Bedroom Condo',price:99,stay:'4 days · 3 nights',detail:'details/legacy-18.html'};
const two={...one,id:'pkg-westgate-town-center-2br',title:'Westgate · 2-Bedroom Condo',variant:'2-Bedroom Condo',price:199};
const rows=[one,two,
 {id:'pkg-orlando-florida-std',title:'Summer Bay Orlando · 1-Bedroom Condo',variant:'1-Bedroom Condo',price:149,stay:'5 days · 4 nights',detail:'details/summer1.html'},
 {id:'pkg-orlando-fl-ste',title:'Summer Bay Orlando · 2-Bedroom Condo',variant:'2-Bedroom Condo',price:199,stay:'5 days · 4 nights',detail:'details/summer1.html'},
 {id:'package-orlando-fl-the-club-at-holiday-inn-resort-by-kissimmee-park',title:'Holiday Inn Kissimmee · 1-Bedroom Condo',variant:'1-Bedroom Condo',price:79,stay:'4 days · 3 nights',detail:'details/holiday.html'},
 {id:'package-orlando-fl-the-club-at-holiday-inn-resort-by-kissimmee-park-2br',title:'Holiday Inn Kissimmee · 2-Bedroom Condo',variant:'2-Bedroom Condo',price:179,stay:'4 days · 3 nights',detail:'details/holiday.html'}
];
const base='https://vacationdestinationfl.com/';
class Node {
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[]}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.children=children}
 addEventListener(){}
}
async function test(query,{catalog=rows,live=true,failed=false}={}){
 const result=new Node('div'),section=new Node('section');section.hidden=true;let requested;
 const document={currentScript:{src:base+'booking-link.js'},getElementById:id=>id==='shared-booking'?section:result,createElement:t=>new Node(t),querySelectorAll:()=>[...new Set(rows.map(p=>p.detail))].map(detail=>({querySelectorAll:()=>rows.filter(p=>p.detail===detail).map(p=>({tagName:'OPTION',value:p.id})),querySelector:()=>({href:base+detail})}))};
 const window={VD_POLICY_CONFIG:{projectUrl:'https://example.supabase.co',publishableKey:'public'},VacationCart:{ready:Promise.resolve(live),get:id=>catalog.find(p=>p.id===id),money:n=>'$'+n},addEventListener(){}};
 const ctx={URL,URLSearchParams,AbortController,setTimeout,clearTimeout,document,window,location:{search:query},fetch:async u=>{requested=u;if(failed)throw Error('offline');return {ok:true,json:async()=>catalog}}};
 vm.runInNewContext(source,ctx);
 await new Promise(r=>setImmediate(r));
 return {result,section,requested};
}
(async()=>{
 assert.match(layout,/og:title" content="Book Now \| Vacation Destinations"/);
 assert.match(layout,/og:site_name" content="Vacation Destinations"/);
 assert.match(layout,/og:image" content="https:\/\/vacationdestinationfl\.com\/images\/booking-preview-logo-v2\.jpg"/);
 assert.match(layout,/og:image:width" content="1200"/);
 assert.match(layout,/og:image:height" content="630"/);
 assert.match(layout,/og:image:alt" content="Vacation Destinations logo and wordmark"/);
 assert.ok(fs.existsSync(__dirname+'/images/booking-preview-logo-v2.jpg'));
 assert.match(layout,/<base href="{{ '\/' \| relative_url }}">/);
 assert.match(fs.readFileSync(__dirname+'/book/index.html','utf8'),/booking: true/);
 let t=await test('');assert.equal(t.section.hidden,true);assert.equal(t.requested,undefined);
 for(const p of rows){
  t=await test('?package='+p.id+'&fbclid=test');
  assert.equal(t.requested.searchParams.get('id'),'eq.'+p.id);
  const offer=t.result.children[0],copy=offer.children[1];
  assert.equal(copy.children[0].textContent,p.title);
  assert.equal(copy.children.find(n=>n.className==='vd-share-price').textContent,'$'+p.price);
  assert.equal(new URL(copy.children.find(n=>n.className==='vd-add-cart').href).searchParams.get('add'),p.id);
  const detailURL=new URL(copy.children.find(n=>n.className==='tile-button').href);
  assert.equal(detailURL.pathname,'/'+p.detail);
  assert.equal(detailURL.searchParams.get('package'),p.id);
 }
 t=await test('?package=draft-package');assert.match(t.result.children[0].textContent,/no longer available/);
 t=await test('?package='+one.id+'&package='+two.id);assert.equal(t.requested,undefined);
 t=await test('?package='+one.id,{catalog:[]});assert.match(t.result.children[0].textContent,/no longer available/);
 t=await test('?package='+one.id,{failed:true});assert.match(t.result.children[0].textContent,/could not be verified/);
 t=await test('?package='+one.id,{live:false});assert.ok(!t.result.children[0].children[1].children.some(n=>n.className==='vd-add-cart'));
 const newPackage={...one,id:'brand-new-package',detail:'',title:'New resort'};
 t=await test('?package='+newPackage.id,{catalog:[newPackage]});
 assert.ok(t.result.children[0].children[1].children.some(n=>n.className==='vd-add-cart'));
 assert.ok(!t.result.children[0].children[1].children.some(n=>n.className==='tile-button'));
 console.log('PASS: metadata, general catalog, exact variant IDs and cart links, Facebook tracking, unavailable/offline/duplicate IDs, new packages');
})().catch(err=>{console.error(err);process.exitCode=1});
