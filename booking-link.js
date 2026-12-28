/* Shared offer links use the exact immutable public catalog ID, not a resort slug. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  if (!params.has('package')) return;
  const result = document.getElementById('shared-booking-result');
  const section = document.getElementById('shared-booking');
  if (!result || !section) return;
  section.hidden = false;
  const id = params.get('package');
  const root = new URL('.', document.currentScript.src);
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const message = text => result.replaceChildren(make('p', '', text));
  const link = (path, cls, label) => {
    const a = make('a', cls, label);
    a.href = new URL(path, root).href;
    return a;
  };
  const unavailable = () => message('This package is no longer available. Browse all destinations to find another getaway.');
  if (!/^[a-z0-9_-]{2,100}$/.test(id) || params.getAll('package').length !== 1) { unavailable(); return; }

  async function openPackage() {
    const config = window.VD_POLICY_CONFIG;
    if (!config?.projectUrl || !config.publishableKey) {
      message('Package availability could not be verified. Please refresh and try again.'); return;
    }
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 10000);
    try {
      const url = new URL('/rest/v1/vd_public_packages', config.projectUrl);
      url.searchParams.set('select', 'id,title,price,fees,stay,variant,description,image,detail');
      url.searchParams.set('id', 'eq.' + id);
      const response = await fetch(url, {headers:{apikey:config.publishableKey,Accept:'application/json'},credentials:'omit',cache:'no-store',signal:controller.signal});
      if (!response.ok) throw Error('Catalog unavailable');
      const rows = await response.json();
      if (!Array.isArray(rows)) throw Error('Invalid response');
      const row = rows.find(p => p?.id === id);
      if (!row || typeof row.title !== 'string' || !row.title.trim()) { unavailable(); return; }
      const cart = window.VacationCart;
      const live = await cart?.ready;
      const bookable = live && cart.get(id);
      const offer = make('article','vd-shared-offer');
      const image = make('img');
      image.alt = row.title;
      image.referrerPolicy = 'no-referrer';
      const logo = new URL('images/brand-logo.png', root).href;
      image.src = logo;
      if (window.VDPhotoCatalog) window.VDPhotoCatalog.setImage(image,row.image,row.title,true);
      else if (typeof row.image === 'string' && /^(?:https:\/\/[^\s]+|images\/[\w./%-]+)$/.test(row.image)) {
        image.src = new URL(row.image,root).href;
        image.addEventListener('error', () => {image.src=logo;},{once:true});
      }
      const copy = make('div');
      copy.append(make('h2','',row.title));
      if (row.variant && !row.title.includes(row.variant)) copy.append(make('p','',row.variant));
      if (row.stay) copy.append(make('p','',row.stay));
      if (row.description) copy.append(make('p','',row.description));
      if (bookable) {
        copy.append(make('p','vd-share-price',cart.money(bookable.price)));
        copy.append(link('cart.html?add='+encodeURIComponent(id),'vd-add-cart','Add to cart →'));
      } else {
        copy.append(make('p','',live?'Online booking is not currently available for this package.':'Current prices could not be verified. Please refresh before booking.'));
      }
      // Only offer a detail page when the existing website actually maps this
      // package ID to it. New catalog entries can still be booked by exact ID.
      const card = [...document.querySelectorAll('.vd-full-catalog .reference-card')].find(c =>
        [...c.querySelectorAll('select[name=add] option,a[href]')].some(el => {
          if (el.tagName === 'OPTION') return el.value === id;
          try {const u=new URL(el.href);return u.origin===root.origin && /\/cart\.html$/.test(u.pathname) && u.searchParams.get('add')===id;} catch {return false;}
        }));
      const detail = card?.querySelector('a.tile-button[href]');
      if (detail && typeof row.detail==='string' && /^details\/[a-z0-9._-]+\.html$/i.test(row.detail)) {
        const u = new URL(row.detail,root);
        if (u.pathname === new URL(detail.href).pathname) {
          u.searchParams.set('package',id);
          copy.append(link(u.href,'tile-button','View resort details →'));
        }
      }
      offer.append(image,copy);result.replaceChildren(offer);
    } catch {message('Package availability could not be verified. Please refresh and try again.');}
    finally {clearTimeout(timer);}
  }
  openPackage();
  // Restored tabs must recheck publication status, not show a stale offer.
  window.addEventListener('pageshow', event => {if (event.persisted) {message('Checking package availability…');openPackage();}});
})();
