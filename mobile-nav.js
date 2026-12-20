/* Accessible responsive navigation; ordinary links remain usable without JavaScript. */
(() => {
  const header = document.querySelector('.reference-header');
  const toggle = header?.querySelector('.vd-menu-toggle');
  const nav = header?.querySelector('.main-nav');
  if (!header || !toggle || !nav) return;
  const mobile = window.matchMedia('(max-width: 1000px)');
  const setOpen = (open) => {
    header.classList.toggle('vd-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  };
  // The cart remains directly reachable when the mobile menu is closed.
  const cartLink = nav.querySelector('[data-nav="cart"]');
  let mobileCart = null;
  if (cartLink) {
    mobileCart = cartLink.cloneNode(true);
    mobileCart.className = 'vd-mobile-cart';
    mobileCart.removeAttribute('data-nav');
    header.insertBefore(mobileCart, toggle);
  }
  header.classList.add('vd-menu-ready');
  setOpen(false);
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setOpen(false); toggle.focus();
    }
  });
  header.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    if (mobile.matches) setOpen(false);
  }));
  document.addEventListener('pointerdown', (event) => {
    if (mobile.matches && !header.contains(event.target)) setOpen(false);
  });
  const onResize = () => setOpen(false);
  const links = [...nav.querySelectorAll('[data-nav]')];
  const home = document.body.classList.contains('vd-home');
  const activate = (key) => links.forEach(link => {
    const selected = link.dataset.nav === key;
    link.classList.toggle('nav-active', selected);
    if (selected) link.setAttribute('aria-current', home && key === 'reviews' ? 'location' : 'page');
    else link.removeAttribute('aria-current');
    if (link === cartLink && mobileCart) {
      if (selected) mobileCart.setAttribute('aria-current', 'page');
      else mobileCart.removeAttribute('aria-current');
    }
  });
  const measureHeader = () => {
    if (!header.classList.contains('vd-menu-open')) document.documentElement.style.setProperty('--vd-header-height', header.getBoundingClientRect().height+'px');
  };
  measureHeader();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(measureHeader).observe(header);
  window.addEventListener('resize', measureHeader);
  if (home) {
    // Keep older shared links working after introducing a dedicated catalog page.
    if (location.hash === '#destinations') {
      location.replace('destinations.html');
      return;
    }
    if (location.hash === '#how-it-works') history.replaceState(null, '', location.pathname + location.search);
    const reviewSection = document.getElementById('reviews-section');
    const current = () => {
      const top = header.getBoundingClientRect().bottom + Math.min(100, innerHeight * .16);
      const rect = reviewSection?.getBoundingClientRect();
      activate(rect && rect.top <= top && rect.bottom > top ? 'reviews' : 'home');
    };
    let raf = 0;
    const queue = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; current(); }); };
    window.addEventListener('scroll', queue, {passive:true});
    window.addEventListener('resize', queue);
    window.addEventListener('hashchange', queue);
    if (location.hash === '#reviews') activate('reviews'); else current();
  } else {
    activate(document.body.classList.contains('detail-page') || document.body.classList.contains('vd-destinations') ? 'destinations' : document.body.classList.contains('checkout-body') ? 'cart' : 'policies');
  }
  if (mobile.addEventListener) mobile.addEventListener('change', onResize);
  else if (mobile.addListener) mobile.addListener(onResize);
})();
