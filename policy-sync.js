/* Public policies only. Keep the existing static documents if the catalog is unavailable. */
(function(){
  'use strict';
  const catalog = window.VD_POLICY_CONFIG;
  const main = document.querySelector('.policy-page');
  if (!main || !catalog?.projectUrl || !catalog.publishableKey) return;
  const originalIds = new Set(['package-terms','sms-consent','privacy-policy','cookie-policy']);
  const knownDates = {'privacy-policy':'2024-01-01','cookie-policy':'2026-12-18'};
  const dateLabel = value => {
    if(!value) return 'Not recorded';
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value)?value+'T12:00:00Z':value);
    return Number.isNaN(d.valueOf())?'Not recorded':new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'America/New_York'}).format(d);
  };
  const element = (tag,content) => {const n=document.createElement(tag);if(content!=null)n.textContent=content;return n;};
  const syncDate = (section,date) => {
    let node=section.querySelector(':scope > .policy-updated');
    if(!node){node=element('p');node.className='policy-updated';section.querySelector('h2')?.after(node);}
    node.textContent='Last updated: '+dateLabel(date);
  };
  const normalized = s => String(s||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'');
  function renderBody(section,row){
    const cookieControl=row.id==='cookie-policy'?section.querySelector('[data-vd-open-settings]'):null;
    const anchors=new Map([...section.querySelectorAll('[id]')].slice(0,100).map(n=>[normalized(n.querySelector('h3,h4')?.textContent||n.textContent),n.id]));
    const title=element('h2',row.title);
    title.id=row.id+'-title';
    section.setAttribute('aria-labelledby',title.id);
    const date=element('p','Last updated: '+dateLabel(row.published_at));date.className='policy-updated';
    const content=element('div');content.className='policy-published-text';
    let blocks=String(row.content||'').split(/\n\s*\n/).map(t=>t.trim()).filter(Boolean);
    if(blocks.length&&[normalized(row.title),normalized(title.textContent),normalized('Package Terms and Conditions of Use'),normalized('SMS Opt-In and Communications Consent')].includes(normalized(blocks[0])))blocks.shift();
    // Historic editor text may contain a previous date. The server timestamp is authoritative.
    blocks=blocks.map(b=>b.split('\n').filter(l=>!/^\s*Last updated\s*[:\s].*$/i.test(l)).join('\n').trim()).filter(Boolean);
    for(const block of blocks){
      const anchor=anchors.get(normalized(block));
      const n=element(anchor?'h3':'p',block);
      if(anchor)n.id=anchor;
      content.append(n);
    }
    section.replaceChildren(title,date,content);
    if(cookieControl){const control=element('p');control.append(cookieControl);section.append(control);}
    if(row.scope&&row.scope!=='All destinations'){const scope=element('p','Applies to: '+row.scope);scope.className='policy-scope';date.after(scope);}
  }
  function apply(rows){
    if(!Array.isArray(rows))return;
    const toc=main.querySelector(':scope > nav.policy-toc ul');
    for(const row of rows){
      if(!row||typeof row.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(row.id)||typeof row.title!=='string'||typeof row.content!=='string'||!row.content.trim()||!Number.isInteger(row.version)||row.version<1)continue;
      let section=document.getElementById(row.id);
      if(section&&!section.matches('section.policy-document'))continue;
      // Version 1 of the four imported policies preserves the exact existing markup,
      // its original publication date, privacy links, table and cookie controls.
      if(section&&originalIds.has(row.id)&&row.version===1){syncDate(section,knownDates[row.id]||null);continue;}
      if(!section){section=element('section');section.id=row.id;section.className='policy-document';const contact=main.querySelector('.policy-contact');if(contact)contact.before(section);else main.append(section);}
      renderBody(section,row);
      if(toc&&![...toc.querySelectorAll('a')].some(a=>a.getAttribute('href')==='#'+row.id)){const li=element('li'),a=element('a',row.title);a.href='#'+row.id;li.append(a);toc.append(li);}
    }
    const target=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if(target&&typeof target.scrollIntoView==='function')target.scrollIntoView({block:'start',behavior:'instant'});
  }
  // The endpoint returns only published, public policy snapshots. No drafts or guest data.
  const url=new URL('/rest/v1/vd_public_policies',catalog.projectUrl);
  url.searchParams.set('select','id,title,version,content,scope,published_at');url.searchParams.set('order','id.asc');
  fetch(url,{headers:{apikey:catalog.publishableKey,Accept:'application/json'},cache:'no-store',credentials:'omit'})
    .then(r=>{if(!r.ok)throw new Error('Policy catalog unavailable');return r.json()}).then(apply).catch(()=>{/* static policies remain available */});
})();
