(() => {
  // Close at the end of January 31 in Central Standard Time.
  const WAITLIST_CLOSE_ISO = '2027-02-01T00:00:00-06:00';
  const countdowns = [...document.querySelectorAll('[data-waitlist-countdown]')];
  const close = Date.parse(WAITLIST_CLOSE_ISO);
  if (Number.isFinite(close)) {
    const dateText = 'January 31, 2027 · 11:59 PM CT';
    function tick() {
      const sec = Math.max(0, Math.ceil((close-Date.now())/1000));
      const values = { Days: Math.floor(sec/86400), Hours: Math.floor(sec/3600)%24, Minutes: Math.floor(sec/60)%60, Seconds: sec%60 };
      document.querySelectorAll("[data-waitlist-open]").forEach(el=>{el.hidden=sec===0;});
      document.querySelectorAll("[data-waitlist-closed]").forEach(el=>{el.hidden=sec!==0;});
      if(sec===0){
        document.querySelectorAll('[data-waitlist-status]').forEach(el=>{el.textContent=el.dataset.waitlistStatus+' · Waitlist Closed';});
        document.querySelectorAll('[data-waitlist-heading]').forEach(el=>{el.textContent='Waitlist closed.';});
        document.querySelectorAll('a[href="#enroll"], a[href="/accelerator/#enroll"], a[href="/waitlist/"]').forEach(el=>{
          if(/join (the )?waitlist/i.test(el.textContent)) el.textContent='Enrollment information';
        });
      }
      countdowns.forEach(box => {
        box.querySelector('[data-countdown-label]').textContent = sec > 0 ? 'Waitlist closes' : 'Waitlist closed';
        box.querySelector('[data-countdown-date]').textContent = dateText;
        box.querySelector('[data-clock]').hidden = sec === 0;
        for (const [unit,value] of Object.entries(values)) box.querySelector('[data-unit="'+unit+'"]').textContent=String(value).padStart(2,'0');
      });
    }
    tick();
    if(close>Date.now() && countdowns.length) setInterval(tick,1000);
  }
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      for(const entry of entries) if(entry.isIntersecting) {
        entry.target.classList.remove('score-pending');
        entry.target.classList.add('score-revealed');
        observer.unobserve(entry.target);
      }
    },{threshold:.2});
    document.querySelectorAll('[data-score-demo]').forEach(el=>{el.classList.add('score-pending');observer.observe(el);});
  }
  // Load the privacy-enhanced video player only after an explicit play action.
  document.querySelectorAll('[data-youtube-play]').forEach(button=>{
    button.addEventListener('click',()=>{
      const media = button.closest('.vsl-media');
      if(!media) return;
      const frame=document.createElement('iframe');
      frame.title='Why I built The Creative Perspective';
      frame.src='https://www.youtube-nocookie.com/embed/4bsxKBu0hgA?autoplay=1&rel=0';
      frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      media.replaceChildren(frame);
    });
  });
})();
