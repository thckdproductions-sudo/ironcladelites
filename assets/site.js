{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');

  // header: transparent over hero, solid after scrolling (like JXL)
  const top = $('.top');
  const onScroll = () => top && top.classList.toggle('solid', scrollY > 20);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
  const burger = $('.burger');
  if (burger) burger.addEventListener('click', () => {
    const open = top.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('.dd > button').forEach(b => b.addEventListener('click', () => {
    const dd = b.parentElement, open = !dd.classList.contains('open');
    $$('.dd.open').forEach(d => d.classList.remove('open'));
    dd.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
  }));
  document.addEventListener('click', e => { if (!e.target.closest('.dd')) $$('.dd.open').forEach(d => d.classList.remove('open')); });

  // reveal on scroll (content stays visible if this never runs)
  const rv = $$('.rv');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -60px 0px' });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));
  setTimeout(() => rv.forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); }), 60);

  // recent projects carousel: arrows, dots, autoplay every 5s, pauses on hover
  $$('[data-carousel]').forEach(box => {
    const track = $('.track', box), slides = $$('.slide', track), dotsEl = $('.dots', box);
    if (!track || !slides.length) return;
    const step = () => slides[0].getBoundingClientRect().width + 16;
    const pages = () => Math.max(1, Math.round((track.scrollWidth - track.clientWidth) / step()) + 1);
    const go = i => { const n = pages(); i = ((i % n) + n) % n; track.scrollTo({ left: i * step(), behavior: 'smooth' }); };
    const cur = () => Math.round(track.scrollLeft / step());
    const drawDots = () => {
      if (!dotsEl) return;
      const n = pages(), c = cur();
      dotsEl.innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" aria-label="Go to slide ${i + 1}" class="${i === c ? 'on' : ''}"></button>`).join('');
      $$('button', dotsEl).forEach((d, i) => d.addEventListener('click', () => go(i)));
    };
    $('[data-prev]', box)?.addEventListener('click', () => go(cur() - 1));
    $('[data-next]', box)?.addEventListener('click', () => go(cur() + 1));
    box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(cur() - 1); if (e.key === 'ArrowRight') go(cur() + 1); });
    let t; track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(drawDots, 80); });
    addEventListener('resize', drawDots); drawDots();
    let hover = false;
    box.addEventListener('mouseenter', () => hover = true); box.addEventListener('mouseleave', () => hover = false);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => { if (!hover && !document.hidden) go(cur() + 1); }, 5000);
  });

  // text-us box: pick a job, message is pre-filled
  $$('[data-textus]').forEach(box => {
    const out = $('.preview b', box), link = $('a.btn', box), phone = box.dataset.textus;
    const set = (btn) => {
      $$('.opts button', box).forEach(b => b.classList.toggle('on', b === btn));
      const what = btn.textContent;
      out.textContent = what;
      link.href = `sms:${phone}?&body=` + encodeURIComponent(`Hi Ironclad, I'd like a quote for: ${what}. I'll send a few photos next. My ZIP: `);
    };
    $$('.opts button', box).forEach(b => b.addEventListener('click', () => set(b)));
  });

  // gallery lightbox
  const lb = $('dialog.lb');
  if (lb && lb.showModal) {
    const img = $('img', lb);
    $$('.photos a').forEach(a => a.addEventListener('click', ev => {
      ev.preventDefault(); img.src = a.getAttribute('href'); img.alt = $('img', a).alt; lb.showModal();
    }));
    lb.addEventListener('click', ev => { if (ev.target === lb || ev.target.tagName === 'BUTTON') lb.close(); });
  }

  // quote form -> EmailJS REST API
  const CFG = window.IC_FORM || {};
  $$('form.q').forEach(form => {
    const msg = $('.form-msg', form), btn = $('button[type=submit]', form), label = btn.innerHTML;
    const show = (cls, text) => { msg.className = 'form-msg ' + cls; msg.textContent = text; };
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      if (!form.reportValidity()) return;
      const d = new FormData(form);
      if (d.get('company')) return; // spam trap
      btn.disabled = true; btn.textContent = 'Sending...';
      try {
        const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ service_id: CFG.service, template_id: CFG.template, user_id: CFG.key,
            template_params: { to_email: CFG.to, from_name: d.get('name'), phone: d.get('phone'), reply_to: d.get('email'),
              zip: d.get('zip'), service: d.get('service'), message: d.get('message'), page: location.pathname,
              brand: 'Ironclad Elite Property Services' } })
        });
        if (!r.ok) throw new Error(r.status);
        form.reset();
        show('ok', "Request received. We'll text or call you back shortly with a free quote.");
      } catch (e) {
        show('err', `Couldn't send right now. Please call or text ${CFG.phone}.`);
      } finally { btn.disabled = false; btn.innerHTML = label; }
    });
  });

  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
}
