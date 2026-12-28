/* The read-only published Supabase catalog is the source of truth for all package photos. */
(() => {
  'use strict';
  const script = document.currentScript;
  const config = window.VD_POLICY_CONFIG;
  if (!script || !config?.projectUrl || !config.publishableKey) return;
  const base = new URL('.', script.src);
  const logo = new URL('images/brand-logo.png', base).href;
  const RAW = 'https://raw.githubusercontent.com/Merci-Chi/vacationdestinations/main';
  const categories = ['display','hotel','activities'];
  const hero = document.querySelector('.detail-hero-photo');
  const detailContainer = document.querySelector('.detail-container');
  const pageDetail = 'details/' + location.pathname.split('/').pop();
  const cards = [...document.querySelectorAll('.reference-card, .travel-tile')];
  let rows = [], checking = false, lastCheck = 0, currentDetailSignature = '', requested = new URLSearchParams(location.search).get('package');
  let pendingDetail = false;
  const create = (tag, cls, value) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value != null) node.textContent = value;
    return node;
  };
  function safeURL(value) {
    if (typeof value !== 'string' || !value.trim()) return null;
    const source = value.trim();
    if (!/^https:\/\//i.test(source) && !/^images\//i.test(source)) return null;
    try {
      const u = new URL(source, base);
      return u.protocol === 'https:' && !u.username && !u.password ? u.href : null;
    } catch { return null; }
  }
  function photoSources(value) {
    const url = safeURL(value);
    if (!url) return [logo];
    const u = new URL(url);
    let path = null;
    if (['vacationdestinationfl.com','www.vacationdestinationfl.com'].includes(u.hostname)) path = u.pathname;
    else if (u.hostname === 'merci-chi.github.io' && u.pathname.startsWith('/vacationdestinations/images/')) path = u.pathname.slice('/vacationdestinations'.length);
    else if (u.hostname === 'raw.githubusercontent.com' && /^\/merci-chi\/vacationdestinations\/main\/images\//i.test(u.pathname)) path = u.pathname.replace(/^\/merci-chi\/vacationdestinations\/main/i,'');
    const fallback = path && /^\/images\/(?:[\w.%~-]+\/)*[\w.%~-]+\.(?:webp|jpe?g|png|avif|gif)$/i.test(path) && !/%2f|%5c/i.test(path) ? RAW+path : null;
    return [...new Set([url,fallback,logo].filter(Boolean))];
  }
  function setImage(img, url, alt, eager = false) {
    if (!img) return;
    const sources = photoSources(url);
    const label = url ? (alt || 'Resort photo') : 'Vacation Destinations';
    const key = JSON.stringify([sources,label]);
    if (img.dataset.vdPhotoKey === key) return;
    img.dataset.vdPhotoKey = key;
    img.dataset.vdPhotoSources = JSON.stringify(sources);
    img.dataset.vdPhotoIndex = '0';
    img.removeAttribute('srcset');
    img.alt = label;
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';
    if (eager) img.loading = 'eager';
    img.hidden = false;
    if (img.id === 'selectedCover') document.getElementById('photoFallback')?.setAttribute('hidden','');
    img.src = sources[0];
  }
  // Keep failures on the native image pipeline; retry the independent catalog origin
  // for built-in images, and finally use the brand mark rather than stale resort photos.
  document.addEventListener('error', event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.dataset.vdPhotoSources) return;
    let sources;
    try { sources = JSON.parse(img.dataset.vdPhotoSources); } catch { return; }
    const next = Number(img.dataset.vdPhotoIndex || 0) + 1;
    if (!sources[next]) return;
    event.stopImmediatePropagation();
    img.dataset.vdPhotoIndex = String(next);
    if (sources[next] === logo) img.alt = 'Resort photo unavailable';
    img.hidden = false;
    img.src = sources[next];
  }, true);
  function validRow(row) {
    return row && typeof row.id === 'string' && /^[a-z0-9_-]{2,100}$/.test(row.id);
  }
  function get(id) { return rows.find(row => row.id === id); }
  function pathOf(link) {
    if (!link) return '';
    try {
      const url = new URL(link.getAttribute('href') || '', document.baseURI);
      return url.origin === base.origin && url.pathname.startsWith(base.pathname) ?
        url.pathname.slice(base.pathname.length) : '';
    } catch { return ''; }
  }
  function idsIn(container) {
    const ids = [];
    if (!container) return ids;
    for (const item of container.querySelectorAll('select[name=add] option, input[name=add], a[href]')) {
      if (item.matches('option,input')) { if (item.value) ids.push(item.value); continue; }
      try {
        const u = new URL(item.getAttribute('href'), document.baseURI);
        if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) continue;
        if (!/\/(?:cart|checkout)\.html$/.test(u.pathname)) continue;
        const id = u.searchParams.get('add') || u.searchParams.get('package');
        if (id) ids.push(id);
      } catch {}
    }
    return [...new Set(ids)];
  }
  function normalizedPhotos(row) {
    return Array.isArray(row.photos) ? row.photos.flatMap(p => {
      const url = safeURL(p?.url);
      return url && categories.includes(p.category) ? [{url,category:p.category,alt:typeof p.alt==='string'?p.alt:''}] : [];
    }) : [];
  }
  function coverFor(row) {
    const photos = normalizedPhotos(row);
    const image = safeURL(row.image) || photos.find(p => p.category==='display')?.url || null;
    const alt = photos.find(p => p.url===image && p.category==='display')?.alt || row.title || 'Resort photo';
    return {image,alt};
  }
  function applyPackagePhoto(img,id) {
    const row = get(id);
    if (row) {
      const {image,alt} = coverFor(row);
      setImage(img,image,alt,true);
    }
  }
  window.VDPhotoCatalog = Object.freeze({apply:applyPackagePhoto,setImage});
  function applyCards() {
    for (const card of cards) {
      const link = card.querySelector('a.tile-button[href]');
      const select = card.querySelector('select[name=add]');
      const ids = idsIn(card);
      const row = get(select?.value) || ids.map(get).find(Boolean) || rows.find(p => p.detail===pathOf(link));
      if (!row) continue;
      applyPackagePhoto(card.querySelector('.tile-photo img') || card.querySelector('img'),row.id);
      // The selected variant's gallery opens on the matching shared resort detail page.
      // Keep the existing route and all cart/pricing behavior intact.
      if (link && select && ids.includes(row.id)) {
        try {
          const href = new URL(link.getAttribute('href'), document.baseURI);
          if (href.origin === base.origin && href.pathname.startsWith(base.pathname)) {
            href.searchParams.set('package',row.id);
            if (link.href !== href.href) link.href=href.href;
          }
        } catch {}
      }
    }
    for (const img of document.querySelectorAll('img[data-package-photo]')) applyPackagePhoto(img,img.dataset.packagePhoto);
  }
  function detailRows() {
    if (!hero || !detailContainer) return [];
    const ids = idsIn(detailContainer);
    // Alias pages use their actual booking links, not a guessed filename or a random row.
    const matched = ids.map(get).filter(Boolean);
    const canonical = rows.filter(row => row.detail === pageDetail);
    return [...new Map([...matched,...canonical].map(row=>[row.id,row])).values()];
  }
  function variantSelector(allowed) {
    const actual = detailContainer.querySelector('.detail-hero select[name=add]');
    if (actual) {
      if (requested && allowed.some(row=>row.id===requested) && [...actual.options].some(o=>o.value===requested)) actual.value=requested;
      return actual;
    }
    let select = detailContainer.querySelector('#vd-photo-variant');
    if (allowed.length<2) { select?.closest('.vd-photo-variant')?.remove(); return null; }
    if (!select) {
      const label=create('label','vd-photo-variant');
      label.append(create('span','','View photos for'));
      select=create('select');select.id='vd-photo-variant';
      label.append(select);
      (detailContainer.querySelector('.detail-hero-copy') || hero).append(label);
    }
    const signature=JSON.stringify(allowed.map(row=>[row.id,row.variant||row.title]));
    if (select.dataset.options!==signature) {
      const value=select.value;
      select.replaceChildren(...allowed.map(row=>{const option=create('option','',row.variant||row.title||'Package');option.value=row.id;return option}));
      if (allowed.some(row=>row.id===value)) select.value=value;
      select.dataset.options=signature;
    }
    if (requested && allowed.some(row=>row.id===requested)) select.value=requested;
    return select;
  }
  function createGallery() {
    let gallery=document.querySelector('.summer-gallery-all');
    if (!gallery) {
      const section=create('section','summer-section vd-live-gallery-section');
      section.setAttribute('aria-labelledby','vd-live-gallery-title');
      const heading=create('h2','','Explore your getaway');heading.id='vd-live-gallery-title';
      gallery=create('div','summer-gallery-all');
      section.append(heading,gallery);hero.closest('.detail-hero').after(section);
    }
    return gallery;
  }
  function ensureDialog() {
    let dialog=document.querySelector('.summer-lightbox');
    if (!dialog) {
      dialog=create('dialog','summer-lightbox');dialog.setAttribute('aria-label','Resort photo viewer');
      dialog.innerHTML='<div class="summer-lightbox-bar"><p data-photo-counter></p><button type="button" data-gallery-close aria-label="Close photo viewer">Close ✕</button></div><img data-full-photo alt=""><div class="summer-lightbox-bottom"><button type="button" data-gallery-prev aria-label="Previous photo">←</button><p data-photo-caption></p><button type="button" data-gallery-next aria-label="Next photo">→</button></div>';
      document.body.append(dialog);
    }
    return dialog;
  }
  function renderDetail() {
    if (!hero) return;
    const allowed=detailRows();
    if (!allowed.length) return;
    const selection=variantSelector(allowed);
    const row=allowed.find(p=>p.id===selection?.value) || allowed.find(p=>p.id===requested) || allowed[0];
    requested=null;
    const photos=normalizedPhotos(row);
    const {image,alt}=coverFor(row);
    const signature=JSON.stringify([row.id,image,alt,photos]);
    if (signature===currentDetailSignature) return;
    // Don't change the contents underneath a visitor using the lightbox.
    if (document.querySelector('.summer-lightbox[open]')) { pendingDetail=true; return; }
    pendingDetail=false;
    currentDetailSignature=signature;
    const img=hero.querySelector('img');
    const displays=photos.filter(p=>p.category==='display');
    const coverIndex=displays.findIndex(p=>p.url===image);
    let current=coverIndex>=0?coverIndex:0;
    hero.classList.toggle('brand-hero',!image);
    hero.hidden=false;
    hero.querySelector('.vd-display-controls')?.remove();
    setImage(img,image,alt,true);
    if (displays.length>1) {
      const controls=create('div','vd-display-controls');
      const prev=create('button','','‹'), next=create('button','','›'), count=create('span');
      prev.type=next.type='button';prev.setAttribute('aria-label','Previous display photo');next.setAttribute('aria-label','Next display photo');
      function show(index) {current=(index+displays.length)%displays.length;const photo=displays[current];setImage(img,photo.url,photo.alt||row.title,true);count.textContent=(current+1)+' / '+displays.length;}
      prev.onclick=()=>show(current-1);next.onclick=()=>show(current+1);
      controls.append(prev,count,next);hero.append(controls);count.textContent=(current+1)+' / '+displays.length;
    }
    const galleries=photos.filter(p=>p.category!=='display');
    let gallery=document.querySelector('.summer-gallery-all');
    if (galleries.length && !gallery) gallery=createGallery();
    if (gallery) {
      const sections=[];
      let index=0;
      for (const [key,label] of [['hotel','Hotel'],['activities','Activities']]) {
        const group=galleries.filter(p=>p.category===key);
        if (!group.length) continue;
        const section=create('section','summer-gallery-category'),heading=create('div','summer-category-heading'),grid=create('div','summer-gallery');
        heading.append(create('h3','',label),create('span','',group.length+' photos'));section.append(heading,grid);
        for (const p of group) {
          const button=create('button','summer-photo'),image=create('img'),caption=create('span','',p.alt||label);
          button.type='button';button.dataset.photoCategory=label;button.dataset.photoIndex=String(index++);
          button.setAttribute('aria-label','Open photo: '+(p.alt||label));
          image.loading='lazy';setImage(image,p.url,p.alt||label);
          button.append(image,caption);grid.append(button);
        }
        sections.push(section);
      }
      gallery.replaceChildren(...sections);
      gallery.classList.remove('category-stacks-enabled');gallery.hidden=!sections.length;
      const section=gallery.closest('.summer-section');if(section) section.hidden=!sections.length;
      if (sections.length) ensureDialog();
      window.dispatchEvent(new CustomEvent('vd:photos-updated'));
    }
  }
  function apply() {
    applyCards();
    renderDetail();
  }
  async function refresh(force=false) {
    if(checking || document.visibilityState==='hidden' || (!force && Date.now()-lastCheck<5000)) return;
    checking=true;lastCheck=Date.now();
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
    try {
      const url=new URL('/rest/v1/vd_public_packages',config.projectUrl);
      url.searchParams.set('select','id,title,variant,detail,image,photos,sort_order');
      url.searchParams.set('order','sort_order.asc,id.asc');
      const response=await fetch(url,{headers:{apikey:config.publishableKey,Accept:'application/json'},credentials:'omit',cache:'no-store',signal:controller.signal});
      if (!response.ok) return;
      const data=await response.json();
      if (!Array.isArray(data)) return;
      rows=data.filter(validRow);
      apply();
    } catch { /* Never replace the last known good photos during a temporary connection failure. */ }
    finally {clearTimeout(timer);checking=false;}
  }
  document.addEventListener('change',event=>{
    if(event.target.matches('select[name=add],#vd-photo-variant')) {
      if(hero) requested=event.target.value;
      apply();
    }
  });
  document.addEventListener('close',event=>{if(pendingDetail && event.target.matches('.summer-lightbox'))renderDetail()},true);
  window.addEventListener('pageshow',()=>refresh());
  window.addEventListener('focus',()=>refresh());
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refresh()});
  window.addEventListener('online',()=>refresh(true));
  // An already-open website picks up saved photos without a full refresh or checkout interruption.
  setInterval(()=>refresh(),60000);
  window.VDGallerySync=refresh(true);
})();
