/* TCP analytics: preview is strictly local and production requires Termly analytics consent. */
(() => {
  'use strict';
  const id = 'G-G5Y2SWGFM1';
  const ownScript = document.currentScript;
  const mode = ownScript?.dataset.tcpMode;
  const live = mode === 'production' && ownScript?.dataset.tcpConsentVerified === 'true' && ['creativeperspective.io','www.creativeperspective.io'].includes(location.hostname);
  const preview = mode === 'preview' && !['creativeperspective.io','www.creativeperspective.io'].includes(location.hostname);
  if (!live && !preview) { window.tcpTermlyLoaded = () => {}; return; }
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const routes = new Set(['/', '/accelerator/', '/resources/', '/resources/scout/', '/creative-pilot-rating/', '/waitlist/confirmed/', '/privacy-policy.html', '/cookie-policy.html', '/terms-and-conditions.html', '/refund-policy.html', '/404.html', '/requirements.html', '/thank-you.html', '/creative-pilot-rating/thank-you.html']);
  const route = routes.has(path) ? path : '/other';
  const campaignKeys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id'];
  function safeLocation() {
    const url = new URL(location.origin + route);
    const source = new URL(location.href);
    for (const key of campaignKeys) {
      const value = source.searchParams.get(key);
      // Campaign labels only. Never pass arbitrary query strings, names, addresses, or tokens.
      if (value && /^[a-zA-Z0-9_-]{1,80}$/.test(value)) url.searchParams.set(key,value);
    }
    return url.href;
  }
  function safeReferrer() {
    try {
      const url = new URL(document.referrer);
      if (!['http:','https:'].includes(url.protocol)) return '';
      return url.origin + (url.origin === location.origin && routes.has(url.pathname) ? url.pathname : '/');
    } catch { return ''; }
  }
  let allowed = false, installed = false, pageSent = false, registered = false;
  const blocked = { analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied' };
  const granted = { ...blocked, analytics_storage:'granted' };
  function gtag() { window.dataLayer.push(arguments); }
  function emit(name, params = {}) {
    if (preview) {
      const events = window.__tcpAnalyticsPreview ||= [];
      events.push({event:name, page_path:route, ...params});
      if (events.length > 100) events.shift();
      // QA-visible status in private preview only. No cookies, network, or identity.
      ownScript.dataset.tcpLastEvent = name;
      ownScript.dataset.tcpEventCount = String(events.length);
      return true;
    }
    if (!allowed || !installed) return false;
    gtag('event', name, {...params,page_location:safeLocation(),page_referrer:safeReferrer()});
    return true;
  }
  function consent(value) {
    if (!live) return;
    if (value !== true) {
      allowed = false;
      window['ga-disable-'+id] = true;
      if (installed) gtag('consent','update',blocked);
      return;
    }
    allowed = true;
    window['ga-disable-'+id] = false;
    if (!installed) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = gtag;
      gtag('consent','default',blocked);
      gtag('consent','update',granted);
      gtag('js',new Date());
      gtag('set','ads_data_redaction',true);
      gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,allow_ad_personalization:false,page_location:safeLocation(),page_referrer:safeReferrer()});
      const tag = document.createElement('script');
      tag.async = true;
      tag.referrerPolicy = 'no-referrer';
      tag.src = 'https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
      document.head.appendChild(tag);
      installed = true;
    } else {
      gtag('consent','update',granted);
    }
    if (!pageSent) { pageSent = emit('page_view'); }
  }
  function state() {
    try { consent(window.Termly?.getConsentState?.()?.analytics === true); }
    catch { consent(false); }
  }
  if (live) {
    // Termly calls this via its official onload callback. Fail closed if CMP fails.
    window['ga-disable-'+id] = true;
    window.tcpTermlyLoaded = () => {
      if (registered || !window.Termly || typeof window.Termly.on !== 'function') return;
      registered = true;
      window.Termly.on('initialized', state);
      window.Termly.on('consent', data => {
        if (Array.isArray(data?.categories)) consent(data.categories.includes('analytics'));
        else state();
      });
      state();
    };
    // Termly loads first. If ready, subscribe now; if not, its onload handler will subscribe.
    if (window.Termly) window.tcpTermlyLoaded();
  }
  function visibility(el) {
    return Boolean(el && el.textContent.trim() && !el.hidden && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  }
  function wire() {
    if (preview) emit('page_view');
    // Actual navigation intent; CTA destination only, never input values or link text.
    document.addEventListener('click', event => {
      if (!event.isTrusted) return;
      const link = event.target.closest?.('a[href]');
      if (!link) return;
      let dest;
      try { dest = new URL(link.href, location.href); } catch { return; }
      if (dest.origin !== location.origin) {
        if (link.closest('.tcp-kit-fallback')) {
          const kind = link.closest('.tcp-kit')?.dataset.kitKind;
          if (['scout','waitlist'].includes(kind)) emit('kit_fallback_click',{form_type:kind});
        }
        return;
      }
      const destPath = dest.pathname.replace(/\/index\.html$/, '/');
      if (destPath === '/accelerator/' && dest.hash === '#enroll') emit('waitlist_cta_click');
      else if (destPath === '/accelerator/' && route !== '/accelerator/') emit('accelerator_cta_click');
      else if (destPath === '/resources/scout/' && route !== '/resources/scout/') emit('scout_cta_click');
      else if (destPath === '/creative-pilot-rating/' && route !== '/creative-pilot-rating/') emit('pilot_rating_cta_click');
      else if (destPath === '/resources/' && route !== '/resources/') emit('resources_cta_click');
    },true);
    let pilotStarted = false;
    document.addEventListener('input', event => {
      if (event.isTrusted && route === '/creative-pilot-rating/' && event.target.matches('input[type=range]') && !pilotStarted) {
        pilotStarted = emit('pilot_rating_start');
      }
    },true);
    // Kit's success response is the signal, not a submit click. Armed only by a real
    // form submit; reject error/empty/hidden states, avoid repeats from DOM mutations.
    const pending = new WeakSet(), recorded = new Set();
    function scan() {
      for (const wrap of document.querySelectorAll('.tcp-kit[data-kit-kind]')) {
        const kind = wrap.dataset.kitKind;
        if (!pending.has(wrap) || recorded.has(kind) || !['waitlist','scout'].includes(kind)) continue;
        const success = wrap.querySelector('.formkit-alert-success');
        const error = wrap.querySelector('.formkit-alert-error');
        if (!visibility(success) || visibility(error)) continue;
        pending.delete(wrap);
        // A successful submission before consent is not replayed later.
        recorded.add(kind);
        emit(kind === 'waitlist' ? 'cohort_waitlist_signup' : 'scout_signup');
      }
    }
    document.addEventListener('submit', event => {
      if (!event.isTrusted) return;
      const wrap = event.target.closest?.('.tcp-kit[data-kit-kind]');
      if (wrap && event.target.matches('form.formkit-form')) {
        if (!visibility(wrap.querySelector('.formkit-alert-success'))) pending.add(wrap);
      }
    },true);
    new MutationObserver(scan).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','hidden','aria-hidden']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',wire,{once:true});
  else wire();
})();
