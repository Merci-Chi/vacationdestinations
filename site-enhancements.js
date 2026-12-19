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
    <p class="vd-consent-description">We use essential browser storage to remember your vacation selections and cookie preferences. Optional cookies are not currently used on this site. You can manage your choice at any time.</p>
    <a class="vd-consent-policy" href="${policy}">Read our Cookie Policy</a>
    <div class="vd-consent-actions"><button class="vd-consent-action" type="button" data-vd-decline>Decline Optional</button><button class="vd-consent-action vd-consent-action--accept" type="button" data-vd-accept>Accept Optional</button></div>
    <button class="vd-consent-settings-toggle" type="button" aria-expanded="false" aria-controls="vd-consent-settings">Cookie Settings</button>
    <div class="vd-consent-settings" id="vd-consent-settings" hidden><h3>Cookie Settings</h3><p>Manage your preferences for this website.</p>
      <div class="vd-consent-preference"><span>Essential storage<small>Remembers your cart and privacy choices.</small></span><span class="vd-consent-always">Always on</span></div>
      <label class="vd-consent-preference"><span>Optional cookies<small>Reserved for optional features; none are currently enabled.</small></span><input type="checkbox" id="vd-consent-optional"></label>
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
