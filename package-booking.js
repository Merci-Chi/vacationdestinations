/* The package appointment is a separate flow: no cart writes, no payment, exact catalog ID. */
(() => {
  'use strict';
  const root = new URL('.', document.currentScript.src);
  const schedulePath = new URL('schedule.html', root).pathname;
  const cartPath = new URL('cart.html', root).pathname;
  const valid = id => typeof id === 'string' && /^[a-z0-9_-]{2,100}$/.test(id);
  const bound = new WeakMap();
  let dialog, frame, close, trigger, busy = false;
  const urlFor = (id, embed=false) => {
    const u = new URL('schedule.html', root);
    if (valid(id)) u.searchParams.set('package', id);
    if (embed) u.searchParams.set('embed', '1');
    return u.href;
  };
  function packageId(node) {
    if (node instanceof HTMLAnchorElement) {
      const u = new URL(node.href);
      return u.origin === root.origin && u.pathname === cartPath ? u.searchParams.get('add') : null;
    }
    const form = node.form;
    if (!form || new URL(form.action).origin !== root.origin || new URL(form.action).pathname !== cartPath) return null;
    const field = form.elements.namedItem('add');
    return typeof field?.value === 'string' ? field.value : null;
  }
  function makeDialog() {
    dialog = document.createElement('dialog');
    dialog.className = 'vd-package-booking-dialog';
    dialog.setAttribute('aria-labelledby', 'vd-package-booking-title');
    dialog.innerHTML = '<div class="vd-package-booking-bar"><strong id="vd-package-booking-title">Book an appointment</strong><button type="button" class="vd-package-booking-close" aria-label="Close booking popup">×</button></div><iframe title="Schedule an appointment" class="vd-package-booking-frame" src="about:blank"></iframe>';
    frame = dialog.querySelector('iframe');
    close = dialog.querySelector('button');
    close.addEventListener('click', () => { if (!busy) dialog.close(); });
    dialog.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
    dialog.addEventListener('close', () => {
      busy = false; close.disabled = false;
      frame.src = 'about:blank';
      document.documentElement.classList.remove('vd-package-booking-open');
      if (trigger?.isConnected) trigger.focus({preventScroll:true});
    });
    window.addEventListener('message', e => {
      if (e.origin !== root.origin || e.source !== frame.contentWindow || !dialog.open) return;
      if (e.data?.type === 'vd-booking-busy') { busy = e.data.busy === true; close.disabled = busy; }
      if (e.data?.type === 'vd-close-package-booking' && !busy) dialog.close();
    });
    document.body.append(dialog);
  }
  function openBooking(id, link) {
    if (!dialog) makeDialog();
    if (dialog.open) return;
    trigger = link;
    frame.src = urlFor(id, true);
    document.documentElement.classList.add('vd-package-booking-open');
    dialog.showModal();
    close.focus();
  }
  function update(node, link) {
    const id = packageId(node);
    if (!valid(id)) { link.hidden = true; return null; }
    link.hidden = false;
    const href = urlFor(id);
    if (link.href !== href) link.href = href;
    const name = window.VacationCart?.get(id)?.title;
    link.setAttribute('aria-label', name ? 'Schedule an appointment about ' + name : 'Schedule an appointment about this package');
    return id;
  }
  function attach(node) {
    if (node.closest('nav,header,footer,.vd-cart-controls') || !valid(packageId(node))) return;
    const existing = bound.get(node);
    if (existing?.isConnected) { update(node, existing); return; }
    // Span is valid even where the original purchase link is inside a paragraph.
    const pair = document.createElement('span');
    pair.className = 'vd-package-action-pair';
    const book = document.createElement('a');
    book.className = 'vd-package-book';
    book.textContent = 'Schedule Appointment';
    book.setAttribute('title', 'Schedule an appointment about this package');
    update(node, book);
    node.before(pair);
    pair.append(node, book);
    bound.set(node, book);
    if (node.form) node.form.addEventListener('change', () => update(node, book));
    book.addEventListener('click', e => {
      const id = update(node, book);
      if (!valid(id)) { e.preventDefault(); return; }
      // Keep native link behavior for opening a different tab and older browsers.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !window.HTMLDialogElement?.prototype.showModal) return;
      e.preventDefault();
      openBooking(id, book);
    });
  }
  function scan() {
    document.querySelectorAll('a[href*="cart.html"],form.vd-add-options button.vd-add-cart').forEach(attach);
  }
  let pending = false;
  function scheduleScan() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; scan(); });
  }
  document.addEventListener('click', e => {
    const link = e.target.closest?.('a[href]');
    if (!link || e.defaultPrevented || link.classList.contains('vd-package-book') || link.target === '_blank' || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !window.HTMLDialogElement?.prototype.showModal) return;
    const u = new URL(link.href);
    if (u.origin !== root.origin || u.pathname !== schedulePath || u.searchParams.has('embed')) return;
    let id = u.searchParams.get('package');
    if (id && !valid(id)) return;
    if (!id && (link.classList.contains('vd-help-book') || link.classList.contains('vd-floating-book'))) {
      const currentId = new URL(location.href).searchParams.get('package');
      if (valid(currentId)) id = currentId;
      else if (link.classList.contains('vd-floating-book') && document.body.classList.contains('detail-page')) {
        // Carry through a single unambiguous offer, but never guess between variants.
        const ids = [...new Set([...document.querySelectorAll('a[href*="cart.html"],form.vd-add-options button.vd-add-cart')].filter(n=>!n.closest('header,nav,footer,.vd-cart-controls')).map(packageId).filter(valid))];
        if (ids.length === 1) id = ids[0];
      }
    }
    e.preventDefault();
    openBooking(id, link);
  });
  scan();
  // Shared offer cards and gallery variants can be loaded after the initial markup.
  new MutationObserver(scheduleScan).observe(document.body, {childList:true,subtree:true,attributes:true,attributeFilter:['href']});
  window.VacationCart?.ready.then(scheduleScan).catch(()=>{});
})();
