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
    if (selected) link.setAttribute('aria-current', home ? 'location' : 'page');
    else link.removeAttribute('aria-current');
  });
  const measureHeader = () => {
    if (!header.classList.contains('vd-menu-open')) document.documentElement.style.setProperty('--vd-header-height', header.getBoundingClientRect().height+'px');
  };
  measureHeader();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(measureHeader).observe(header);
  window.addEventListener('resize', measureHeader);
  if (home) {
    const sections = ['destinations','reviews','how-it-works'].map(id => ({id,el:document.getElementById(id==='reviews'?'reviews-section':id)})).filter(x=>x.el);
    const activeHash = () => ['destinations','reviews','how-it-works'].includes(location.hash.slice(1)) ? location.hash.slice(1) : '';
    let pinned = activeHash(), lastY = window.scrollY, raf = 0;
    const sync = () => {
      raf=0;
      const y=window.scrollY, marker=header.getBoundingClientRect().bottom+Math.min(100,window.innerHeight*.16);
      if(pinned){activate(pinned);lastY=y;return}
      let current='destinations';
      for(const item of sections) if(item.el.getBoundingClientRect().top<=marker)current=item.id;
      if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-4)current='how-it-works';
      activate(current);lastY=y;
    };
    const queue=()=>{if(!raf)raf=requestAnimationFrame(sync)};
    const release=()=>{pinned='';queue()};
    for(const event of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(event,e=>{if(event==='keydown'&&!['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))return;if(event==='pointerdown'&&header.contains(e.target))return;release()},{passive:true});
    window.addEventListener('scroll',queue,{passive:true});
    window.addEventListener('resize',queue);
    window.addEventListener('hashchange',()=>{pinned=activeHash();queue()});
    const jump=(key)=>{const target=document.getElementById(key);if(!target)return;setOpen(false);measureHeader();pinned=key;activate(key);if(location.hash!=='#'+key)history.pushState(null,'','#'+key);target.scrollIntoView({block:'start',behavior:'instant'});};
    links.filter(link=>['destinations','reviews','how-it-works'].includes(link.dataset.nav)).forEach(link=>link.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();jump(link.dataset.nav)}));
    if(pinned){activate(pinned);window.addEventListener('load',()=>{const id=activeHash();if(id&&pinned===id)jump(id)},{once:true})}else sync();
  } else {
    activate(document.body.classList.contains('detail-page')?'destinations':document.body.classList.contains('checkout-body')?'cart':'policies');
  }
  if (mobile.addEventListener) mobile.addEventListener('change', onResize);
  else if (mobile.addListener) mobile.addListener(onResize);
})();
