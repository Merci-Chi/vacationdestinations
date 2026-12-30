/* Vacation Destinations: cookie preferences and accessible back-to-top control. */
(() => {
  'use strict';
  const root = new URL('.', document.currentScript.src);
  const policy = new URL('policies.html#cookie-policy', root).href;
  const key = 'vd_cookie_consent_v1';
  const dismissedKey = 'vd_consent_dismissed_v1';
  const maxAge = 180 * 24 * 60 * 60 * 1000;
  let memory = null, noticeState = '', restoreFocus = null;
  function read() {
    let value = memory;
    try { value = JSON.parse(localStorage.getItem(key) || 'null') || memory; } catch {}
    const date = Date.parse(value?.updatedAt || '');
    return value && typeof value.optional === 'boolean' && Number.isFinite(date) &&
      date <= Date.now() && Date.now() - date < maxAge ? value : null;
  }
  // Keep an already-visible notice open across page navigation, without treating
  // a policy link as a dismissal or consent choice. "1" is the legacy close marker.
  function getNoticeState() {
    try { return sessionStorage.getItem(dismissedKey) || ''; } catch { return noticeState; }
  }
  function setNoticeState(state) {
    noticeState = state;
    try {
      if (state) sessionStorage.setItem(dismissedKey, state);
      else sessionStorage.removeItem(dismissedKey);
    } catch {}
  }
  const wasDismissed = () => getNoticeState() === '1';
  const popup = document.createElement('aside');
  popup.id = 'vd-consent';
  popup.className = 'vd-consent';
  popup.hidden = true;
  popup.setAttribute('aria-labelledby', 'vd-consent-title');
  popup.setAttribute('aria-label', 'Cookie preferences');
  popup.innerHTML = `<button class="vd-consent-close" type="button" aria-label="Close cookie notice" data-vd-close>×</button>
    <div class="vd-consent-top"><svg class="vd-consent-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-4-4 4 4 0 0 1-4-4 4 4 0 0 1-2-2Z"/><path d="M8 8h.01M6 14h.01M12 16h.01M15 11h.01" stroke-width="3"/></svg><h2 id="vd-consent-title">This website uses cookies</h2></div>
    <p class="vd-consent-description">We use essential browser storage to remember your vacation selections and cookie preferences. If you allow optional measurement, we count page views and phone-button clicks without storing your name or phone number. You can manage your choice at any time.</p>
    <a class="vd-consent-policy" href="${policy}">Read our Cookie Policy</a>
    <div class="vd-consent-actions"><button class="vd-consent-action" type="button" data-vd-decline>Decline Optional</button><button class="vd-consent-action vd-consent-action--accept" type="button" data-vd-accept>Accept Optional</button></div>
    <button class="vd-consent-settings-toggle" type="button" aria-expanded="false" aria-controls="vd-consent-settings">Cookie Settings</button>
    <div class="vd-consent-settings" id="vd-consent-settings" hidden><h3>Cookie Settings</h3><p>Manage your preferences for this website.</p>
      <div class="vd-consent-preference"><span>Essential storage<small>Remembers your cart and privacy choices.</small></span><span class="vd-consent-always">Always on</span></div>
      <label class="vd-consent-preference"><span>Optional measurement<small>Helps us understand page views and phone-button clicks.</small></span><input type="checkbox" id="vd-consent-optional"></label>
      <button type="button" class="vd-consent-save" data-vd-save>Save Preferences</button>
    </div>`;
  document.body.append(popup);
  const settings = popup.querySelector('#vd-consent-settings');
  const toggle = popup.querySelector('#vd-consent-optional');
  const settingsToggle = popup.querySelector('.vd-consent-settings-toggle');
  function setSettings(open) {
    settings.hidden = !open;
    settingsToggle.setAttribute('aria-expanded', String(open));
    if (open) toggle.checked = read()?.optional === true;
  }
  function updateOffset() {
    const offset = !popup.hidden && innerWidth <= 600 ? popup.getBoundingClientRect().height + 28 : 0;
    document.documentElement.style.setProperty('--vd-consent-offset', offset + 'px');
  }
  function open(toSettings = false, trigger = null) {
    restoreFocus = trigger;
    popup.hidden = false;
    setNoticeState('open');
    setSettings(toSettings);
    updateOffset();
    if (trigger) popup.querySelector('[data-vd-close]').focus();
  }
  function close(dismiss = true) {
    popup.hidden = true;
    setSettings(false);
    if (dismiss) setNoticeState('1');
    updateOffset();
    if (restoreFocus?.isConnected) restoreFocus.focus({preventScroll:true});
    restoreFocus = null;
  }
  function apply() {
    document.dispatchEvent(new CustomEvent('vacationdestinations:consent-change', {detail:{optional:read()?.optional === true}}));
  }
  function select(optional) {
    memory = {optional:Boolean(optional), updatedAt:new Date().toISOString()};
    try { localStorage.setItem(key, JSON.stringify(memory)); } catch {}
    setNoticeState('');
    apply();
    close(false);
  }
  window.VacationDestinationsConsent = Object.freeze({hasOptional:() => read()?.optional === true, openSettings:() => open(true)});
  popup.querySelector('[data-vd-close]').addEventListener('click', () => close());
  popup.querySelector('[data-vd-decline]').addEventListener('click', () => select(false));
  popup.querySelector('[data-vd-accept]').addEventListener('click', () => select(true));
  popup.querySelector('[data-vd-save]').addEventListener('click', () => select(toggle.checked));
  settingsToggle.addEventListener('click', () => setSettings(settings.hidden));
  popup.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.querySelectorAll('[data-vd-open-settings]').forEach(link => link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); open(true, link);
  }));
  window.addEventListener('storage', e => {
    if (e.key !== key && e.key !== null) return;
    memory = null;
    if (read()) { setNoticeState(''); close(false); }
    apply();
  });
  window.addEventListener('pageshow', () => {
    // Sync browser back/forward navigation with the current tab's notice state.
    if (getNoticeState() === 'open') {
      if (popup.hidden) open();
    } else if (read() || wasDismissed()) close(false);
  });
  window.addEventListener('resize', updateOffset);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(updateOffset).observe(popup);
  apply();
  if (getNoticeState() === 'open') open();
  else if (!read() && !wasDismissed()) setTimeout(() => { if (!read() && !wasDismissed() && popup.hidden) open(); }, 3000);

  const top = document.createElement('button');
  top.type = 'button';
  top.className = 'vd-back-to-top';
  top.hidden = true;
  top.setAttribute('aria-label', 'Scroll to top');
  top.title = 'Back to top';
  top.innerHTML = '<span aria-hidden="true">↑</span>';
  document.body.append(top);
  const syncTop = () => { top.hidden = window.scrollY < 320; };
  window.addEventListener('scroll', syncTop, {passive:true});
  window.addEventListener('pageshow', syncTop);
  syncTop();
  top.addEventListener('click', () => {
    window.scrollTo({top:0, behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    document.querySelector('.site-brand')?.focus({preventScroll:true});
  });

  /* Westgate Returning Guest: one animated shell alternates between a tab and a
     non-modal offer. Browsing state is session-only and never used for tracking. */
  const returningUrl = new URL('details/westgate.html', root);
  if (location.pathname !== returningUrl.pathname) {
    const guestSeenKey = 'vd_returning_guest_seen_v1';
    let seenInMemory = false;
    const hasSeen = () => {
      try { return sessionStorage.getItem(guestSeenKey) === '1' || seenInMemory; }
      catch { return seenInMemory; }
    };
    const markSeen = () => {
      seenInMemory = true;
      try { sessionStorage.setItem(guestSeenKey, '1'); } catch {}
    };
    const guest = document.createElement('aside');
    guest.className = 'vd-returning-guest';
    guest.setAttribute('aria-label', 'Westgate returning guest offer');
    const ticket = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6V7a2 2 0 0 1 2-2Z"/><path d="m9 15 6-6"/><path d="M9 9h.01M15 15h.01" stroke-width="2.8"/></svg>';
    guest.innerHTML = `<button type="button" class="vd-guest-tab" aria-label="Open returning guest offer" aria-expanded="false" aria-controls="vd-guest-panel">${ticket}<span>Returning<br>guest?</span></button>
      <section class="vd-guest-panel" id="vd-guest-panel" aria-labelledby="vd-guest-title" aria-hidden="true" inert>
        <button class="vd-guest-collapse" type="button" aria-label="Collapse returning guest offer">×</button>
        <div class="vd-guest-heading">${ticket}<h2 id="vd-guest-title">Returning guest?</h2></div>
        <p class="vd-guest-offer-name">Westgate Returning Guest</p>
        <div class="vd-guest-price-row"><strong>$59</strong><span>Up to 4 guests</span></div>
        <p class="vd-guest-description">Special offer for previous Vacation Destinations customers.</p>
        <a class="vd-guest-link" href="${returningUrl.href}">View offer <span aria-hidden="true">→</span></a>
      </section>`;
    document.body.append(guest);
    const guestTab = guest.querySelector('.vd-guest-tab');
    const guestPanel = guest.querySelector('.vd-guest-panel');
    const collapseButton = guest.querySelector('.vd-guest-collapse');
    let expanded = false, automatic = false, due = false, collapseTimer = 0;
    function measureGuest() {
      guest.style.setProperty('--vd-guest-panel-height', Math.ceil(guestPanel.getBoundingClientRect().height + 4) + 'px');
    }
    function stopCollapse() {
      if (collapseTimer) clearTimeout(collapseTimer);
      collapseTimer = 0;
    }
    function scheduleCollapse() {
      stopCollapse();
      if (!automatic || !expanded || guest.matches(':hover') || guest.contains(document.activeElement)) return;
      collapseTimer = setTimeout(() => {
        if (!guest.matches(':hover') && !guest.contains(document.activeElement)) collapseGuest(false);
      }, 8000);
    }
    function expandGuest(auto = false) {
      if (expanded) return;
      markSeen();
      expanded = true;
      automatic = auto;
      measureGuest();
      guest.classList.add('is-open');
      guestTab.setAttribute('aria-expanded', 'true');
      guestTab.setAttribute('aria-hidden', 'true');
      guestTab.inert = true;
      guestPanel.removeAttribute('aria-hidden');
      guestPanel.inert = false;
      if (!auto) collapseButton.focus({preventScroll:true});
      scheduleCollapse();
    }
    function collapseGuest(restoreFocus = true) {
      if (!expanded) return;
      stopCollapse();
      automatic = false;
      expanded = false;
      guestTab.inert = false;
      guestTab.removeAttribute('aria-hidden');
      guestTab.setAttribute('aria-expanded', 'false');
      const shouldFocus = restoreFocus || guestPanel.contains(document.activeElement);
      guest.classList.remove('is-open');
      if (shouldFocus) guestTab.focus({preventScroll:true});
      guestPanel.inert = true;
      guestPanel.setAttribute('aria-hidden', 'true');
    }
    function maybeAutoExpand() {
      if (!due || hasSeen() || expanded || guest.matches(':hover') || guest.contains(document.activeElement)) return;
      // On narrow screens the existing cookie notice takes priority.
      if (innerWidth <= 600 && !popup.hidden) return;
      expandGuest(true);
    }
    guestTab.addEventListener('click', () => expandGuest(false));
    collapseButton.addEventListener('click', () => collapseGuest());
    guest.addEventListener('keydown', e => {
      if (e.key === 'Escape' && expanded) { e.stopPropagation(); collapseGuest(); }
    });
    guest.addEventListener('pointerenter', stopCollapse);
    guest.addEventListener('pointerleave', () => { scheduleCollapse(); maybeAutoExpand(); });
    guest.addEventListener('focusin', stopCollapse);
    guest.addEventListener('focusout', () => setTimeout(() => { scheduleCollapse(); maybeAutoExpand(); }, 0));
    window.addEventListener('resize', () => { measureGuest(); maybeAutoExpand(); });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(measureGuest).observe(guestPanel);
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(maybeAutoExpand).observe(popup, {attributes:true, attributeFilter:['hidden']});
    }
    measureGuest();
    // Keep the tab available everywhere, but don't automatically interrupt
    // checkout or policy reading. Don't repeat automatic popups during a visit.
    if (!hasSeen() && document.body.matches('.vd-home, .vd-destinations, .detail-page')) {
      setTimeout(() => { due = true; maybeAutoExpand(); }, 5000);
    }
  }
})();

/* Load-driven image reveals, including lazy and dynamically inserted photos. */
(()=>{const root=document.documentElement;const base=new URL('.',document.currentScript.src);root.classList.add('vd-paper-loading');const paper=new Image();paper.onload=async()=>{try{await paper.decode()}catch{}requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('vd-paper-ready')))};paper.src=new URL('images/crumpled-paper.webp',base).href;const reduced=matchMedia('(prefers-reduced-motion: reduce)');const seen=new WeakMap();function watch(img){if(!(img instanceof HTMLImageElement))return;const key=[img.getAttribute('src'),img.getAttribute('srcset')].join('|');if(seen.get(img)===key)return;seen.set(img,key);if(!img.complete)img.dataset.vdAwaiting='1';}function scan(n){if(n.nodeType!==1)return;watch(n);n.querySelectorAll('img').forEach(watch)}document.addEventListener('load',e=>{const img=e.target;if(!(img instanceof HTMLImageElement)||!img.dataset.vdAwaiting)return;delete img.dataset.vdAwaiting;if(!reduced.matches)img.animate([{opacity:0},{}],{duration:450,easing:'ease-out'});},true);document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement)delete e.target.dataset.vdAwaiting},true);document.querySelectorAll('img').forEach(watch);new MutationObserver(rs=>{for(const r of rs){if(r.type==='attributes')watch(r.target);else r.addedNodes.forEach(scan)}}).observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['src','srcset']});})();

/* Shared public contact actions. The website's default contact remains available if the API is offline. */
(() => {
  'use strict';
  const root = new URL('.', document.currentScript.src);
  const api = 'https://wfxuxrvygyzonkflpwoq.supabase.co/rest/v1/';
  const key = 'sb_publishable_e2h4t8AvCobzftt36UrDbw_NJGq8qlJ';
  const defaults = {phone:'863-345-0578',button_text:'Call Jennifer',email:'reservations@vacationdestinationsfl.com',business_hours:'',show_floating:true,show_packages:true,show_footer:true,enable_callback:false,enable_analytics:false};
  let config = {...defaults}, loaded = false, viewed = false, pending = false;
  const phoneIcon = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7l.6 2.8a2 2 0 0 1-.5 2.1L7.8 9.9a16 16 0 0 0 6.3 6.3l1.3-1.3a2 2 0 0 1 2.1-.5l2.8.6A2 2 0 0 1 22 16.9Z"/></svg>';
  const validPhone = value => /^[+]?[0-9 ().-]{7,25}$/.test(value||'') && (value.match(/\d/g)||[]).length>=10 && (value.match(/\d/g)||[]).length<=15;
  const tel = phone => 'tel:'+(phone.startsWith('+')?'+':phone.replace(/\D/g,'').length===10?'+1':'')+phone.replace(/\D/g,'');
  const headers={apikey:key,Accept:'application/json'};
  const post = (table,body,keepalive=false) => fetch(api+table,{method:'POST',headers:{...headers,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(body),credentials:'omit',keepalive});
  const consent = () => {try{const v=JSON.parse(localStorage.getItem('vd_cookie_consent_v1')||'null');const age=Date.now()-Date.parse(v?.updatedAt||'');return v?.optional===true && age>=0 && age<180*864e5}catch{return false}};
  const page = location.pathname.slice(0,120).replace(/[^a-zA-Z0-9/_.-]/g,'') || '/';
  const track = type => {if(loaded&&config.enable_analytics&&consent())post('vd_website_events',{event:type,page},true).catch(()=>{});};
  function view(){if(!viewed&&loaded&&config.enable_analytics&&consent()){viewed=true;track('page_view')}}
  document.addEventListener('vacationdestinations:consent-change',view);
  function link(className,label,number=false){
    const a=document.createElement('a');a.className='vd-contact-link '+className;a.href=tel(config.phone);a.setAttribute('aria-label',label===config.phone?config.phone:label+' '+config.phone);
    a.innerHTML=phoneIcon;const content=document.createElement('span');content.textContent=label;a.append(content);
    if(number){const small=document.createElement('small');small.textContent=config.phone;content.append(small)}
    a.addEventListener('click',()=>track('phone_click'));return a;
  }
  function socialLinks(){
    const row=document.createElement('div');row.className='vd-floating-socials';row.setAttribute('role','group');row.setAttribute('aria-label','Social media');
    const a=document.createElement('a');a.className='vd-social-bubble vd-social-instagram';
    a.href='https://www.instagram.com/vacation_destinationsfl/';a.target='_blank';a.rel='noopener noreferrer';
    a.setAttribute('aria-label','Vacation Destinations on Instagram (opens in a new tab)');a.title='Instagram';
    a.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
    const facebook=document.createElement('a');facebook.className='vd-social-bubble vd-social-facebook';
    facebook.href='https://www.facebook.com/VacationDestinationsFL';facebook.target='_blank';facebook.rel='noopener noreferrer';
    facebook.setAttribute('aria-label','Vacation Destinations on Facebook (opens in a new tab)');facebook.title='Facebook';
    facebook.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M14 21v-8h2.8l.4-3.1H14V8c0-.9.3-1.5 1.6-1.5h1.7V3.7a24 24 0 0 0-2.5-.1c-2.5 0-4.3 1.5-4.3 4.4v1.9H8V13h2.5v8H14Z"/></svg>';
    row.append(a,facebook);return row;
  }
  function appointmentLink(){
    const a=document.createElement('a');a.className='vd-contact-link vd-floating-book';a.href=new URL('schedule.html',root).href;
    a.setAttribute('aria-label','Schedule an appointment with Jennifer');a.title='Schedule an appointment';
    a.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5 3 3 5-5"/></svg><span>Schedule<br>Appointment</span>';
    return a;
  }
  function button(label){const b=document.createElement('button');b.type='button';b.className='vd-callback-link';b.textContent=label;b.addEventListener('click',openCallback);return b;}
  function group(className){const el=document.createElement('div');el.className='vd-contact-generated '+className;return el;}
  function packageName(){return document.body.classList.contains('detail-page')?(document.querySelector('main h1, .detail-title, h1')?.textContent||'').trim().slice(0,160):'';}
  function addPackageButtons(){
    if(!config.show_packages)return;
    if(document.body.classList.contains('detail-page')){
      document.querySelectorAll('.detail-cta,a[href*="cart.html?add="],a[href*="checkout.html?package="]').forEach(a=>{
        const anchor=a.closest('.vd-package-action-pair')||a;
        if(a.closest('header,footer')||anchor.nextElementSibling?.classList.contains('vd-package-call'))return;
        const el=group('vd-package-call');el.append(link('vd-inline-call','Call to book'));if(config.enable_callback&&!document.querySelector('.vd-package-call .vd-callback-link'))el.append(button('Request a callback'));anchor.after(el);
      });
    }
  }
  const contactDialog=document.createElement('dialog');contactDialog.className='vd-contact-dialog';contactDialog.setAttribute('aria-labelledby','vd-contact-title');
  contactDialog.innerHTML='<form class="vd-contact-form"><div class="vd-contact-dialog-head"><h2 id="vd-contact-title">Request a callback</h2><button type="button" class="vd-contact-close" aria-label="Close">×</button></div><p>Leave your contact details and our team will get back to you.</p><label>Name<input name="name" autocomplete="name" required maxlength="120"></label><label>Phone<input name="phone" type="tel" autocomplete="tel" required maxlength="25"></label><label>Email (optional)<input name="email" type="email" autocomplete="email" maxlength="254"></label><label>Interested destination or package (optional)<input name="package_interest" maxlength="160"></label><label>Message (optional)<textarea name="guest_message" rows="3" maxlength="600"></textarea></label><label class="vd-contact-trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><p class="vd-contact-privacy">By submitting, you agree to be contacted about this request. <a class="vd-privacy-link">Privacy policy</a></p><p class="vd-contact-status" role="status" aria-live="polite"></p><button class="vd-contact-submit" type="submit">Request callback</button></form>';
  contactDialog.querySelector('.vd-privacy-link').href=new URL('policies.html#privacy-policy',root).href;
  document.body.append(contactDialog);
  const form=contactDialog.querySelector('form'), status=form.querySelector('.vd-contact-status'), submit=form.querySelector('.vd-contact-submit');
  contactDialog.querySelector('.vd-contact-close').addEventListener('click',()=>contactDialog.close());
  function openCallback(){if(!config.enable_callback)return;form.reset();form.elements.package_interest.value=packageName();status.textContent='';submit.disabled=false;contactDialog.showModal();}
  form.addEventListener('submit',async e=>{
    e.preventDefault(); if(pending)return; const values=Object.fromEntries(new FormData(form));if(values.website)return;
    if(!validPhone(values.phone)){status.textContent='Enter a valid phone number, including area code.';return;}
    pending=true;submit.disabled=true;status.textContent='Submitting…';
    const body={name:values.name.trim(),phone:values.phone.trim(),email:values.email.trim(),package_interest:values.package_interest.trim(),guest_message:values.guest_message.trim()};
    try{const response=await post('vd_inquiries',body);if(response.status===409){status.textContent='We already have a callback request for this number today.';return;}if(!response.ok)throw Error('Request not saved');form.reset();status.textContent='Your request was received. We look forward to speaking with you!';}
    catch{status.textContent='Unable to submit right now. Please call '+config.phone+'.';}finally{pending=false;submit.disabled=false;}
  });
  function syncExistingContacts(){
    document.querySelectorAll('a[href^="tel:"]').forEach(a=>{
      if(a.classList.contains('vd-contact-link'))return;
      const digits=a.getAttribute('href').replace(/\D/g,'');
      if(!['8633450578','18633450578'].includes(digits))return;
      a.href=tel(config.phone);
      const walker=document.createTreeWalker(a,NodeFilter.SHOW_TEXT);
      while(walker.nextNode())walker.currentNode.nodeValue=walker.currentNode.nodeValue.replace(/(?:\+?1[ -]?)?(?:\(863\)|863)[ -]*345[ -]*0578/g,config.phone);
      if(!a.dataset.vdTracked){a.dataset.vdTracked='1';a.addEventListener('click',()=>track('phone_click'));}
    });
    document.querySelectorAll('a[href^="mailto:reservations@vacationdestinationsfl.com" i]').forEach(a=>{
      a.href='mailto:'+config.email;
      if(/reservations@vacationdestinationsfl.com/i.test(a.textContent)){
        const walker=document.createTreeWalker(a,NodeFilter.SHOW_TEXT);
        while(walker.nextNode())walker.currentNode.nodeValue=walker.currentNode.nodeValue.replace(/reservations@vacationdestinationsfl.com/ig,config.email);
      }
    });
  }
  function render(){
    document.querySelectorAll('.vd-contact-generated').forEach(n=>n.remove());
    syncExistingContacts();
    if(config.show_floating){const el=group('vd-floating-contact');el.append(socialLinks(),link('vd-floating-call',config.button_text,true),appointmentLink());document.body.append(el);}
    addPackageButtons();
    const support=document.querySelector('.checkout-page .support,.vd-cart-page .support');
    if(support){
      const staticCall=support.querySelector('[data-vd-support-call]');
      if(staticCall){staticCall.hidden=!config.show_packages;staticCall.href=tel(config.phone);}
      else if(config.show_packages){const el=group('vd-checkout-contact');el.append(link('vd-inline-call','Call for booking help'));support.append(el);}
    }
    const home=document.querySelector('.guest-reviews');
    if(home&&config.show_packages){const el=group('vd-reviews-contact');el.append(link('vd-inline-call',config.button_text));if(config.enable_callback)el.append(button('Request a callback'));home.append(el);}
    const footer=document.querySelector('.reference-footer .footer-layout > div:last-child,.reference-footer > div:last-child,footer');
    if(footer&&config.show_footer){const el=group('vd-footer-contact');el.append(link('vd-footer-call',config.phone));if(config.business_hours){const h=document.createElement('span');h.textContent=config.business_hours;el.append(h)}if(config.enable_callback)el.append(button('Request a callback'));footer.append(el);}
    if(config.enable_callback&&(!footer||!config.show_footer)&&!document.querySelector('.vd-callback-link')){const el=group('vd-reviews-contact');el.append(button('Request a callback'));document.body.append(el);}
  }
  render();
  if(document.body.classList.contains('detail-page'))new MutationObserver(records=>{
    if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&!n.classList.contains('vd-contact-generated')&&(n.matches?.('.detail-cta')||n.querySelector?.('.detail-cta')))))addPackageButtons();
  }).observe(document.body,{childList:true,subtree:true});
  fetch(api+'vd_website_contact?id=eq.1&select=*',{headers,credentials:'omit',cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Contact settings unavailable');return r.json()}).then(rows=>{
    if(!rows[0]||!validPhone(rows[0].phone))return;config={...defaults,...rows[0]};loaded=true;render();view();
  }).catch(()=>{});
})();
