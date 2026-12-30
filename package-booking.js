/* The package appointment is a separate flow: no cart writes, no payment, exact catalog ID. */
(() => {
  'use strict';
  const root = new URL('.', document.currentScript.src);
  const cartPath = new URL('cart.html', root).pathname;
  const valid = id => typeof id === 'string' && /^[a-z0-9_-]{2,100}$/.test(id);
  const bound = new WeakMap();
  let dialog, frame, close, trigger;
  const urlFor = (id, embed=false) => {
    const u = new URL('schedule.html', root);
    u.searchParams.set('package', id);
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
    dialog.innerHTML = '<div class="vd-package-booking-bar"><strong id="vd-package-booking-title">Book an appointment</strong><button type="button" class="vd-package-booking-close" aria-label="Close booking popup">×</button></div><iframe title="Schedule a call for the selected package" class="vd-package-booking-frame" src="about:blank"></iframe>';
    frame = dialog.querySelector('iframe');
    close = dialog.querySelector('button');
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      frame.src = 'about:blank';
      document.documentElement.classList.remove('vd-package-booking-open');
      if (trigger?.isConnected) trigger.focus({preventScroll:true});
    });
    window.addEventListener('message', e => {
      if (e.origin === root.origin && e.source === frame.contentWindow && e.data?.type === 'vd-close-package-booking' && dialog.open) dialog.close();
    });
    document.body.append(dialog);
  }
  function update(node, link) {
    const id = packageId(node);
    if (!valid(id)) { link.hidden = true; return null; }
    link.hidden = false;
    const href = urlFor(id);
    if (link.href !== href) link.href = href;
    const name = window.VacationCart?.get(id)?.title;
    link.setAttribute('aria-label', name ? 'Book a call about ' + name : 'Book a call about this package');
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
    book.textContent = 'Book';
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
      if (!dialog) makeDialog();
      if (dialog.open) return;
      trigger = book;
      frame.src = urlFor(id, true);
      document.documentElement.classList.add('vd-package-booking-open');
      dialog.showModal();
      close.focus();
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
  scan();
  // Shared offer cards and gallery variants can be loaded after the initial markup.
  new MutationObserver(scheduleScan).observe(document.body, {childList:true,subtree:true,attributes:true,attributeFilter:['href']});
  window.VacationCart?.ready.then(scheduleScan).catch(()=>{});
})();
