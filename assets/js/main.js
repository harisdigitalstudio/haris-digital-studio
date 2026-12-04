(function () {
  var doc = document;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header state + mobile menu
  var header = doc.querySelector('.site-header');
  var burger = doc.querySelector('.burger');
  var links = doc.querySelector('.nav-links');
  function onScroll() { header && header.classList.toggle('scrolled', window.scrollY > 8); }
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  function setMenu(open) {
    if (!burger || !links) return;
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    links.classList.toggle('open', open);
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    links.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
  }

  // Contact form (works without JS via normal POST; JS adds inline feedback)
  var form = doc.getElementById('inquiry-form');
  if (form) {
    var status = form.querySelector('.status');
    var q = new URLSearchParams(location.search);
    if (q.get('sent')) show('ok', 'Thank you. Your inquiry has been sent and I will reply by email soon.');
    if (q.get('error')) show('err', 'Sorry, the form could not send. Please email or WhatsApp me directly using the details beside the form.');
    form.addEventListener('submit', function (e) {
      if (!window.fetch) return;
      e.preventDefault();
      var btn = form.querySelector('button[type=submit]');
      btn.disabled = true; show('', 'Sending…');
      fetch(form.action, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new URLSearchParams(new FormData(form)) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok) { form.reset(); show('ok', 'Thank you. Your inquiry has been sent and I will reply by email soon.'); }
          else show('err', (res.j && res.j.error) || 'Sorry, something went wrong. Please email or WhatsApp me directly.');
        })
        .catch(function () { show('err', 'Network problem. Please try again or email or WhatsApp me directly.'); })
        .then(function () { btn.disabled = false; });
    });
  }
  function show(type, msg) {
    if (!status) return;
    status.hidden = false; status.className = 'status ' + type; status.textContent = msg;
    if (type) status.scrollIntoView({ block: 'nearest' });
  }

  // GSAP: subtle, optional enhancements. Content is visible by default.
  var root = doc.documentElement;
  if (reduce || !window.gsap) { root.classList.remove('intro-on'); return; }
  var gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
  var desktop = window.matchMedia('(min-width: 981px)').matches;

  var heroItems = Array.prototype.slice.call(doc.querySelectorAll('[data-hero]'));
  function heroIn(els, y) {
    gsap.fromTo(els, { y: y, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .7, ease: 'power2.out', stagger: .08, clearProps: 'all' });
  }

  // Cinematic intro: homepage only, once per session (flag + class set by inline head script)
  function runIntro() {
    var el = doc.querySelector('.intro'), target = doc.querySelector('.hero .frame');
    function end() {
      root.classList.remove('intro-on');
      if (el && el.parentNode) el.parentNode.removeChild(el);
      window.ScrollTrigger && window.ScrollTrigger.refresh();
    }
    if (!el || !target || window.scrollY > 40) { end(); return false; }
    try { sessionStorage.setItem('hds-intro', '1'); } catch (e) {}
    var q = function (s) { return el.querySelector(s); }, qa = function (s) { return el.querySelectorAll(s); };
    var vw = window.innerWidth, vh = window.innerHeight, r = target.getBoundingClientRect();
    var mock = q('.intro-mock'), layers = qa('.m-layer');
    var tw = Math.min(vw * (desktop ? .62 : .9), 980), s = tw / r.width;
    var ox = vw / 2 - (r.left + r.width / 2), oy = vh * .52 - (r.top + r.height / 2);
    var texts = heroItems.filter(function (n) { return !n.contains(target); });
    gsap.set(texts, { autoAlpha: 0 });
    gsap.set(mock, { left: r.left, top: r.top, width: r.width, height: r.height, x: ox, y: oy + 140, scale: s * .8, rotationY: desktop ? 38 : 24, rotationX: 16, rotationZ: -4, z: -500, autoAlpha: 0, transformPerspective: 1400 });
    gsap.set(layers[0], { x: 26, y: -26, z: -60 }); gsap.set(layers[1], { x: 52, y: -52, z: -120 });
    var blur = desktop ? 'blur(14px)' : 'none';
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: end });
    tl.from(q('.intro-glow'), { scale: .4, autoAlpha: 0, duration: .9 }, 0)
      .to(q('.intro-glow'), { x: '42vw', duration: 2.2, ease: 'none' }, 0)
      .from(qa('.ib i'), { yPercent: 110, duration: .55, stagger: .05, ease: 'expo.out' }, .05)
      .from(q('.intro-rule'), { scaleX: 0, duration: .6, ease: 'expo.inOut' }, .25)
      .from(q('.is'), { autoAlpha: 0, letterSpacing: '.7em', duration: .6 }, .25)
      .to(q('.intro-brand'), { scale: 1.12, autoAlpha: 0, duration: .3, ease: 'power2.in' }, .8)
      .from(qa('.w'), { scale: 1.9, autoAlpha: 0, filter: blur, duration: .45, stagger: .1, ease: 'expo.out' }, .85)
      .to(q('.intro-stage'), { x: -6, duration: .04, repeat: 5, yoyo: true, ease: 'none' }, 1.2)
      .to(q('.intro-coral'), { clipPath: 'circle(150% at 50% 52%)', duration: .38, ease: 'power3.in' }, 1.15)
      .to(qa('.w'), { color: '#101B16', duration: .2 }, 1.35)
      .to(q('.intro-stage'), { scale: 1.18, autoAlpha: 0, duration: .3, ease: 'power2.in' }, 1.62)
      .to(mock, { autoAlpha: 1, z: 0, x: ox, y: oy, scale: s, rotationY: -14, rotationX: 8, rotationZ: 0, duration: .7, ease: 'expo.out' }, 1.55)
      .from(layers, { autoAlpha: 0, duration: .4 }, 1.7)
      .to(mock, { x: 0, y: 0, scale: 1, rotationX: 0, rotationY: 0, duration: .55, ease: 'power3.inOut' }, 2.1)
      .to(layers, { x: 0, y: 0, z: 0, autoAlpha: 0, duration: .4 }, 2.1)
      .to([q('.intro-bg'), q('.intro-coral'), q('.intro-glow')], { autoAlpha: 0, duration: .35 }, 2.2)
      .add(function () { heroIn(texts, 18); }, 2.3)
      .to(mock, { autoAlpha: 0, duration: .15 }, 2.62);
    function speed() { tl.timeScale(5); }
    el.addEventListener('pointerdown', speed); doc.addEventListener('keydown', speed, { once: true });
    return true;
  }

  var played = root.classList.contains('intro-on') && runIntro();
  if (!played && heroItems.length) heroIn(heroItems, 18);
  if (!window.ScrollTrigger) return;

  var vh = window.innerHeight;
  var items = Array.prototype.filter.call(doc.querySelectorAll('[data-reveal]'), function (el) {
    return el.getBoundingClientRect().top > vh * .95;
  });
  gsap.set(items, { autoAlpha: 0, y: 28 });
  window.ScrollTrigger.batch(items, {
    start: 'top 88%', once: true,
    onEnter: function (b) { gsap.to(b, { autoAlpha: 1, y: 0, duration: .8, ease: 'power2.out', stagger: .1, clearProps: 'transform,opacity,visibility' }); }
  });

  // Clip-path image reveals for project frames below the fold
  doc.querySelectorAll('.item .frame').forEach(function (f) {
    if (f.getBoundingClientRect().top < vh * .95) return;
    gsap.from(f, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath',
      scrollTrigger: { trigger: f, start: 'top 85%', once: true } });
  });

  if (desktop) {
    // Gentle image parallax
    doc.querySelectorAll('[data-parallax]').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -4, scale: 1.08 }, { yPercent: 4, ease: 'none',
        scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    // Hero frame tilts back in 3D as you scroll away, echoing the intro mockup
    var hf = doc.querySelector('.hero .frame');
    hf && gsap.to(hf, { rotationX: 8, rotationY: -7, scale: .94, transformPerspective: 1200, ease: 'none', immediateRender: false,
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
})();
