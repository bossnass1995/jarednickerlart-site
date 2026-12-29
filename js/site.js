// Scroll motion, the splash's art slideshow, hover sounds, videos that play only on screen, and the full-size art view.
(() => {
  const root = document.getElementById('page');
  const base = document.documentElement.dataset.root || '';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => x * x * (3 - 2 * x);
  const $ = (s) => root.querySelector(s), all = (s) => [...root.querySelectorAll(s)];

  // ---- scroll motion: data-y = parallax share inside its [data-sec], data-in = rise distance in px
  const rises = all('[data-in]'), slides = all('[data-y]').map((e) => [e, e.closest('[data-sec]')]);
  const track = $('[data-track]'), nav = document.querySelector('.nav');
  let queued = 0;
  function frame() {
    queued = 0;
    const vh = innerHeight, still = calm.matches;
    root.style.setProperty('--vh', vh + 'px');
    for (const [e, sec] of slides) {
      const s = sec.getBoundingClientRect(), d = -s.top;
      if (still) e.style.transform = 'none';
      else if (d < s.height && d > -vh) e.style.transform = `translate3d(0,${(Math.max(e.dataset.pre ? -vh : 0, d) * +e.dataset.y).toFixed(1)}px,0)`;
    }
    for (const e of rises) {
      const top = e.getBoundingClientRect().top - (e._o || 0);
      const k = still ? 1 : ease(clamp((vh - top) / (vh * .38))), n = (1 - k) * (+e.dataset.in || 60);
      e._o = n; e.style.transform = `translate3d(0,${n.toFixed(1)}px,0)`; e.style.opacity = (.15 + .85 * k).toFixed(3);
    }
    if (nav && track) nav.classList.toggle('on', track.getBoundingClientRect().bottom < vh * .4);
  }
  const kick = () => { if (!queued) queued = requestAnimationFrame(frame); };

  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); addEventListener('load', kick); calm.addEventListener('change', kick);
  frame(); frame();

  // ---- videos: loaded near the screen, playing only on it; with reduced motion they wait for a press
  const play = (v) => { const p = v.play(); if (p) p.catch(() => {}); };
  const load = (v) => { if (!v.src) v.src = v.dataset.src; };
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } }), { rootMargin: '700px 0px' });
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !calm.matches) { load(e.target); play(e.target); } else e.target.pause(); }), { threshold: .15 });
  for (const v of all('video[data-src]')) { near.observe(v); seen.observe(v); if (calm.matches) v.controls = true; }
  for (const v of all('video[data-hover]')) {
    const w = v.closest('a'), on = () => { if (calm.matches) return; if (!v.src) v.src = v.dataset.hover; play(v); }, off = () => v.pause();
    w.addEventListener('pointerenter', on); w.addEventListener('focus', on); w.addEventListener('pointerleave', off); w.addEventListener('blur', off);
  }

  // ---- splash: the pointer's place across the Art box picks the picture; leaving goes back to the first
  for (const box of all('[data-pan]')) {
    const im = [...box.querySelectorAll('[data-pan-set] img')], bar = [...box.querySelectorAll('.tick i')]; let at = 0;
    const show = (i) => { if (i === at) return; im[at].classList.remove('on'); bar[at].classList.remove('on'); at = i; im[at].classList.add('on'); bar[at].classList.add('on'); };
    const fill = () => { for (const e of im) if (e.dataset.src) { e.src = e.dataset.src; delete e.dataset.src; } };
    const move = (e) => { fill(); const r = box.getBoundingClientRect(); show(Math.max(0, Math.min(im.length - 1, Math.floor((e.clientX - r.left) / r.width * im.length)))); };
    box.addEventListener('pointerenter', fill); box.addEventListener('pointermove', move); box.addEventListener('pointerleave', () => show(0));
    box.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); fill(); show((at + d + im.length) % im.length); } });
  }

  // every page: the notable buttons get a hover sound and a click sound (the itch and Steam buttons their game's own)
  {
    const btn = $('[data-sound]'); let on = localStorage.getItem('sound') !== 'off', awake = false; const bank = {};
    const label = () => { if (!btn) return; (btn.querySelector('span') || btn).textContent = 'Sound: ' + (on ? 'On' : 'Off'); btn.setAttribute('aria-pressed', on); };
    const wake = () => { awake = true; }; addEventListener('pointerdown', wake); addEventListener('keydown', wake);
    const sfx = (k) => { if (!on || !awake) return; const a = (bank[k] ||= new Audio(`${base}media/sound/${k}.mp3`)).cloneNode(); a.volume = .5; a.play().catch(() => {}); };
    if (btn) btn.addEventListener('click', () => { on = !on; localStorage.setItem('sound', on ? 'on' : 'off'); label(); });
    for (const [q, k] of [['.pt', 'gj'], ['.wl', 'ww'], ['.links a, .btn, #ab a', 'ui']]) for (const e of all(q)) e.dataset.snd ||= k;
    for (const e of all('[data-snd]')) { e.addEventListener('pointerenter', () => sfx(e.dataset.snd)); e.addEventListener('click', () => sfx(e.dataset.snd + 'c')); }
    label();
  }

  // ---- full-size view: every .zoom link, arrow keys walk its own gallery
  const box = document.getElementById('view');
  if (box) {
    const img = box.querySelector('img'), cap = box.querySelector('p'); let set = [], at = 0;
    const show = (i) => { at = (i + set.length) % set.length; img.src = set[at].href; img.alt = set[at].querySelector('img').alt; };
    root.addEventListener('click', (e) => { const a = e.target.closest('a.zoom'); if (!a) return; e.preventDefault(); set = [...a.closest('[data-set]').querySelectorAll('a.zoom')]; show(set.indexOf(a)); box.showModal(); });
    box.addEventListener('click', (e) => { const go = e.target.closest('[data-go]'); if (go) show(at + +go.dataset.go); else if (e.target !== img) box.close(); });
    box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
    box.addEventListener('close', () => { img.removeAttribute('src'); });
  }
})();
// the arches start on the hero when the screen is narrower than the row
