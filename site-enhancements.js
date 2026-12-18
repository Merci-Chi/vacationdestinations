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
})();
