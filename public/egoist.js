// Egoist storefront: intro, 3D crest, front/back flip, zoom, bag, add-to-bag animation, hidden giveaway.
(() => {
  const $ = id => document.getElementById(id);
  const L = { grass: $('l-grass'), hl: $('l-hl'), hr: $('l-hr'), ban: $('l-ban'), fig: $('l-fig') };
  const spot = $('spot'), ring = $('ring'), hint = $('hint'), hold = $('hold');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FILL = 1.6, DRAIN = .55;            // seconds to complete / to collapse
  let p = 0, holding = false, done = false, last = 0, raf = 0, t0 = performance.now();
  const crest = $('crest'), SPIN = 90;      // degrees per second: one full turn every 4s
  let spin = false, ang = 0, spinTimer = 0;
  let winAnim = null, won = false;
  const chrome = $('chrome'), spin3d = $('spin3d');
  // load the 3D spin in the background while the intro plays; fall back to the flat spin if it fails
  let sheetReady = false;
  const sheet = new Image();
  sheet.onload = () => { sheetReady = true; if (document.body.classList.contains('entered')) document.body.classList.add('has3d');
    const hero = $('crestHero');   // then quietly fetch the sharp front view for the giveaway
    if (!hero.src) { hero.onload = () => document.body.classList.add('hero-ready'); hero.src = '/crest-hero.webp'; }
  };
  sheet.src = '/crest-spin-sheet.webp';

  const clamp = v => Math.max(0, Math.min(1, v));
  const seg = (a, b) => clamp((p - a) / (b - a));
  const out = x => 1 - Math.pow(1 - x, 3);
  const back = x => { const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

  function render(now) {
    const g = out(seg(0, .45));
    L.grass.style.transform = `scaleY(${g})`;
    L.grass.style.opacity = Math.min(1, g * 2);

    const h = back(seg(.15, .8)), hv = seg(.15, .8);
    L.hl.style.transform = `translate(${(1 - h) * -14}%, ${(1 - h) * 22}%) rotate(${(1 - h) * -14}deg)`;
    L.hr.style.transform = `translate(${(1 - h) * 14}%, ${(1 - h) * 22}%) rotate(${(1 - h) * 14}deg)`;
    L.hl.style.opacity = L.hr.style.opacity = Math.min(1, hv * 2.5);

    const b = out(seg(.6, 1)) * 50;
    L.ban.style.clipPath = `inset(0 ${50 - b}% 0 ${50 - b}%)`;

    // the boy trembles while he is exposed; the shaking dies as the crest forms
    const amp = reduce ? 0 : (1 - p) * 2.2, t = (now - t0) / 1000;
    L.fig.style.transform = `translate(${Math.sin(t * 41) * amp * .4}px, ${Math.sin(t * 29) * amp * .3}px)`;
    spot.style.opacity = 1 - out(seg(0, .5));

    ring.style.strokeDashoffset = 251.3 * (1 - p);
  }

  function tick(now) {
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    if (!done) {
      if (holding) p = clamp(p + dt / FILL);
      else if (p > 0) p = clamp(p - dt / DRAIN);
      if (p >= 1) lock();
    }
    render(now);
    if (winAnim) {
      // the win flight: fast spin that slows and lands facing front
      const k = Math.min(1, (now - winAnim.t0) / winAnim.dur);
      ang = winAnim.from + (winAnim.to - winAnim.from) * (1 - Math.pow(1 - k, 3));
      if (k >= 1) { winAnim = null; ang = 0; document.body.classList.add('landed'); landedOnce = true; if (claim && claim.status === 'won') burst(); }
      showAngle(true);
    } else if (spin && !won) {
      ang = (ang + dt * SPIN) % 360;
      showAngle(false);
    }
    raf = requestAnimationFrame(tick);
  }
  // draw the crest at the current angle: the rendered 3D frame when loaded,
  // otherwise (only during the win flight) a flat turn of the vector crest
  function showAngle(flight) {
    const a = ((ang % 360) + 360) % 360;
    if (sheetReady) {
      document.body.classList.add('has3d');
      crest.style.transform = '';
      const e = ((a + 90) % 180) - 90;
      let f = Math.round(e / 3.75); if (f < 0) f += 48; f %= 48;
      spin3d.style.backgroundPosition = `${(f % 6) * 20}% ${Math.floor(f / 6) * 100 / 7}%`;
    } else if (flight) {
      const face = Math.cos(a * Math.PI / 180) >= 0 ? 1 : -1;
      crest.style.transform = `perspective(1400px) rotateY(${a}deg) scaleX(${face})`;
    } else crest.style.transform = '';
  }

  // ---- music: browsers only allow sound after a tap, so it starts on the first press ----
  const bgm = $('bgm'), soundBtn = $('sound');
  let muted = false;
  try { muted = localStorage.getItem('egoist-muted') === '1'; } catch (_) {}
  function paintSound() {
    const on = !bgm.paused && !muted;
    soundBtn.classList.toggle('on', on);
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.setAttribute('aria-label', (on ? 'Playing' : 'Paused') + ': Idanski by Zaylevelten. Tap to ' + (on ? 'mute' : 'play'));
  }
  function startMusic() {
    soundBtn.hidden = false;
    if (muted || !bgm.paused) return paintSound();
    bgm.muted = false;
    const p = bgm.play();
    if (p && p.catch) p.catch(() => {}).finally(paintSound); else paintSound();
  }
  soundBtn.addEventListener('click', () => {
    muted = !bgm.paused && !muted;
    try { localStorage.setItem('egoist-muted', muted ? '1' : '0'); } catch (_) {}
    if (muted) bgm.pause();
    else { bgm.muted = false; const p = bgm.play(); if (p && p.catch) p.catch(() => {}).finally(paintSound); }
    paintSound();
  });
  bgm.addEventListener('play', paintSound); bgm.addEventListener('pause', paintSound);
  let dodgeRaf = 0;
  function dodge() {
    dodgeRaf = 0;
    const m = soundBtn.getBoundingClientRect();
    if (!m.width) return;
    const under = [...document.querySelectorAll('.card .add, .card .sizes, .flipper, .more summary, .waitlist, footer.wrap')].some(el => {
      const r = el.getBoundingClientRect();
      return r.bottom > m.top - 8 && r.top < m.bottom + 8 && r.right > m.left - 8 && r.left < m.right + 8;
    });
    soundBtn.classList.toggle('dodge', under);
  }
  function queueDodge() { if (!dodgeRaf) dodgeRaf = requestAnimationFrame(dodge); }
  addEventListener('scroll', queueDodge, { passive: true });
  addEventListener('resize', queueDodge);
  let nameTimer = 0;
  bgm.addEventListener('play', () => {
    soundBtn.classList.add('show-name'); clearTimeout(nameTimer);
    nameTimer = setTimeout(() => soundBtn.classList.remove('show-name'), 4000);
  });
  // pause when the visitor leaves the tab or locks the phone; resume when they come back
  let wasPlaying = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { wasPlaying = !bgm.paused; bgm.pause(); }
    else if (wasPlaying && !muted) bgm.play().catch(() => {});
  });

  function setHint(html) { hint.innerHTML = html; }
  function start(e) {
    if (done) return; e && e.preventDefault();
    startMusic();
    holding = true; hold.classList.add('on'); setHint('Keep <b>holding</b>');
    try { hold.setPointerCapture && e && e.pointerId != null && hold.setPointerCapture(e.pointerId); } catch (_) {}
  }
  function stop() {
    startMusic();
    if (!holding || done) return;
    holding = false; hold.classList.remove('on');
    if (p > .05) setHint('Let go and <b>it falls</b>');
  }
  function lock() {
    done = true; holding = false; p = 1; hold.classList.remove('on');
    document.body.classList.add('locked'); setHint('<b>Protected</b>');
    try { navigator.vibrate && navigator.vibrate([18, 40, 30]); } catch (_) {}
    setTimeout(enter, reduce ? 200 : 900);
  }
  function enter() {
    setTimeout(queueDodge, 1300);
    done = true; p = 1; render(performance.now());
    // start spinning only once the crest has finished rising into the header (.9s dock transition)
    clearTimeout(spinTimer);
    if (!reduce) spinTimer = setTimeout(() => { spin = true; }, 950);
    document.body.classList.add('entered');
    if (sheetReady) setTimeout(() => document.body.classList.add('has3d'), reduce ? 0 : 950);
    $('site').setAttribute('aria-hidden', 'false');
    try { localStorage.setItem('egoist-seen', '1'); } catch (_) {}
  }
  function replay() {
    openBag(false); closeWin(); won = false; winAnim = null;
    document.body.classList.remove('entered', 'locked', 'has3d');
    spin3d.style.backgroundPosition = '0% 0%';
    $('site').setAttribute('aria-hidden', 'true');
    done = false; p = 0; t0 = performance.now();
    clearTimeout(spinTimer); spin = false; ang = 0; crest.style.transform = '';
    chrome.removeAttribute('gradientTransform');
    setHint('Hold to <b>protect the ego</b>');
    window.scrollTo(0, 0); hold.focus({ preventScroll: true });
  }

  hold.addEventListener('pointerdown', start);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => hold.addEventListener(ev, stop));
  hold.addEventListener('contextmenu', e => e.preventDefault());
  hold.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
  hold.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stop(); });
  hold.addEventListener('blur', stop);
  $('skip').addEventListener('click', () => { startMusic(); p = 1; enter(); });
  $('replay').addEventListener('click', replay);
  // ---- bag (front-end only; checkout not wired) ----
  const items = [];
  const BAG_KEY = 'egoist-bag';
  try {   // restore the bag from last time; prices and names always come from the page, never from storage
    for (const s of JSON.parse(localStorage.getItem(BAG_KEY) || '[]').slice(0, 20)) {
      const card = document.querySelector(`.card[data-id="${CSS.escape(String(s.id))}"]`);
      const radio = card && [...card.querySelectorAll('.sizes input')].find(r => r.value === s.size && !r.disabled);
      if (radio) items.push({ id: card.dataset.id, name: card.dataset.name, img: card.dataset.img, size: radio.value, price: +card.dataset.price || 0 });
    }
  } catch (_) {}
  const bag = $('bag'), scrim = $('scrim'), list = $('bagList'), count = $('count');
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const naira = n => '₦' + n.toLocaleString('en-NG');
  let shown = 0;
  const setCount = n => { shown = n; count.textContent = n; count.dataset.n = n; };
  function drawBag() {
    try { localStorage.setItem(BAG_KEY, JSON.stringify(items.map(({ id, size }) => ({ id, size })))); } catch (_) {}
    let myCode = null; try { myCode = localStorage.getItem('egoist-code'); } catch (_) {}
    const bc = $('bagCode'); bc.hidden = !myCode;
    if (myCode) bc.innerHTML = `Your free-tee code: <b>${esc(myCode)}</b>. Use it at checkout.`;
    $('bagTotal').textContent = naira(items.reduce((t, it) => t + it.price, 0));
    list.innerHTML = items.length ? items.map((it, i) =>
      `<li><img src="${it.img}" alt=""><span>${esc(it.name)}<br><span style="color:var(--ash)">Size ${it.size} · ${naira(it.price)}</span></span><button type="button" data-i="${i}">Remove</button></li>`).join('')
      : '<li class="empty">Your bag is empty.</li>';
  }
  function openBag(on) {
    bag.classList.toggle('open', on); scrim.classList.toggle('open', on);
    bag.setAttribute('aria-hidden', String(!on));
    if (on) $('bagClose').focus();
  }

  // ---- add-to-bag animation. First add: the page goes black, the tee lifts off, arcs behind the handle into a black
  //      Egoist bag, the bag closes shut, the crest sticker seals it, then it flies into the header Bag.
  //      Every add after that: a small tee hops straight into the header Bag. ----
  // ---- feel: as the tee drops in, the bag snaps shut and the sticker slaps on, Android phones give short buzzes
  //      and, while the music is on, soft paper-bag sounds play (made in the browser, no sound files) ----
  const feel = (() => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    // iPhone and iPad speakers are small and quieter: they get the sounds pushed harder
    const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    let ctx = null, out = null, grit = null, hiss = null;
    const soundOn = () => !muted && !bgm.paused;
    const resume = () => { try { const r = ctx.resume(); if (r && r.catch) r.catch(() => {}); return r; } catch (_) {} };
    const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) {} };
    // called straight from the tap, because phones only allow sound to start from a tap
    function wake(force) {
      if (!Ctx || (!force && !soundOn())) return;
      try {
        // iPhones and iPads: play as media, so the sounds aren't silenced like a notification
        try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (_) {}
        if (!ctx) {
          ctx = new Ctx();
          // every sound goes: drive -> limiter -> out, so it can be loud without crackling
          const drive = ctx.createGain(), limit = ctx.createDynamicsCompressor(), post = ctx.createGain();
          drive.gain.value = apple ? 3.2 : 2.2;
          limit.threshold.value = -9; limit.knee.value = 4; limit.ratio.value = 14; limit.attack.value = .001; limit.release.value = .09;
          post.gain.value = .92;
          drive.connect(limit); limit.connect(post); post.connect(ctx.destination);
          out = drive;
          // a soft overdrive adds the higher tones phone speakers can actually play
          grit = ctx.createWaveShaper();
          const c = new Float32Array(1024);
          for (let i = 0; i < c.length; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(2.6 * x) / Math.tanh(2.6); }
          grit.curve = c; grit.oversample = '2x'; grit.connect(out);
          hiss = ctx.createBuffer(1, Math.round(ctx.sampleRate * .25), ctx.sampleRate);
          const d = hiss.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ctx.state !== 'running') resume();
        // iPhones and iPads only open the sound once something plays inside the tap itself: a silent blip does it
        const blip = ctx.createBufferSource();
        blip.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); blip.connect(ctx.destination); blip.start(0);
      } catch (_) { ctx = null; }
    }
    const ready = force => {
      if (!ctx || (!force && !soundOn())) return false;
      if (ctx.state !== 'running') resume();   // anything played meanwhile waits and plays as soon as it opens
      return true;
    };
    function env(g, t, peak, len) {
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + .005);
      g.gain.exponentialRampToValueAtTime(.0001, t + len);
    }
    function thud(from, to, len, peak) {   // a knock that drops in pitch: a low note, a body you can hear on small speakers, and a click on top
      const t = ctx.currentTime, g = ctx.createGain();
      env(g, t, peak, len); g.connect(grit);
      [['sine', 1, 1], ['triangle', 2.4, .7]].forEach(([type, mul, lvl]) => {
        const o = ctx.createOscillator(), v = ctx.createGain();
        o.type = type; o.frequency.setValueAtTime(from * mul, t); o.frequency.exponentialRampToValueAtTime(to * mul, t + len);
        v.gain.value = lvl; o.connect(v); v.connect(g); o.start(t); o.stop(t + len + .02);
      });
      rustle(.025, 1300, peak * .55);
    }
    function rustle(len, freq, peak, delay = 0) {   // a short burst of paper noise
      const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .9;
      env(g, t, peak, len); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len + .02);
    }
    const safe = fn => () => { try { fn(); } catch (_) {} };
    return {
      wake,
      drop: safe(() => { buzz(10); if (ready()) { thud(120, 70, .13, .4); rustle(.08, 1100, .22); } }),         // the tee lands inside
      shut: safe(() => { buzz(16); if (ready()) { rustle(.08, 1700, .38); rustle(.06, 2600, .24, .045); } }),   // the top folds shut
      seal: safe(() => { buzz(28); if (ready()) { thud(170, 62, .22, .7); rustle(.035, 3000, .2); } }),         // the crest sticker slaps on
      land: safe(() => { buzz(8); if (ready()) thud(620, 440, .06, .22); }),                                  // the bag lands in the header
      // sound check: plays the sticker thud straight from a tap, music or not, and reports what the phone says
      async test() {
        wake(true);
        if (!ctx) return { sound: Ctx ? 'blocked' : 'not supported', apple, music: soundOn() };
        await Promise.race([resume(), new Promise(r => setTimeout(r, 600))]);
        try { buzz(28); thud(170, 62, .22, .7); rustle(.035, 3000, .2); } catch (_) {}
        return { sound: ctx.state, apple, music: soundOn(), session: navigator.audioSession ? navigator.audioSession.type : 'n/a' };
      },
    };
  })();
  window.egoFeel = feel;

  const bagFx = (() => {
    const pbag = $('pbag'), pbagF = $('pbagF'), bagBack = $('bagBack'), gtop = $('gtop'), seal = $('seal'), pglow = $('pglow');
    const added = $('added'), fxScrim = $('fxScrim'), bico = $('bico'), bagBtn = $('bagBtn');
    $('sealImg').src = $('bagCrest').getAttribute('href');
    let played = false, busy = false, mine = [];
    const A = (el, kf, d, o = {}) => { const a = el.animate(kf, { duration: d, fill: 'forwards', easing: 'ease', ...o }); mine.push(a); return a; };
    const bagA = (kf, d, o) => { A(pbagF, kf, d, o); return A(pbag, kf, d, o); };   // both bag layers move as one
    const fin = a => a.finished.catch(() => {});
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const easeOut = t => 1 - Math.pow(1 - t, 2);
    const bez = (a, c, b, t) => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
    const mid = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
    const press = btn => btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(.96)', offset: .4 }, { transform: 'scale(1)' }], { duration: 220 });

    function land() {
      feel.land();
      setCount(Math.min(items.length, shown + 1));
      count.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)', offset: .35 }, { transform: 'scale(1)' }], { duration: 360, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      bico.animate([{ transform: 'none' }, { transform: 'translateY(-4px) rotate(-10deg)', offset: .4 }, { transform: 'none' }], { duration: 400 });
      bagBtn.animate([{ color: '#fbce0e' }, { color: '#fbce0e', offset: .6 }, { color: '#efe9e1' }], { duration: 900 });
    }

    async function full(card, shot, it) {
      busy = true; mine = [];
      const img = shot.querySelector('img'), src = img.currentSrc || img.src, btn = card.querySelector('.add');
      const r = shot.getBoundingClientRect();
      const padL = r.width * .06, padT = r.height * .05, cw = r.width * .88, ch = r.height * .9;
      const side = Math.min(cw, ch), ix = padL + (cw - side) / 2, iy = padT + (ch - side) / 2;
      const pcx = ix + side / 2, pcy = iy + side * .49;   // centre of the tee in the photo
      const startM = getComputedStyle(img).transform;

      const g = document.createElement('div'); g.className = 'flytee';
      g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;transform-origin:${pcx}px ${pcy}px`;
      const gl = document.createElement('div'); gl.className = 'g-glow';
      gl.style.cssText = `left:${pcx - side * .6}px;top:${pcy - side * .6}px;width:${side * 1.2}px;height:${side * 1.2}px`;
      const gin = document.createElement('div'); gin.className = 'g-in';
      const gim = document.createElement('div'); gim.className = 'g-img';
      gim.style.cssText = `left:${ix}px;top:${iy}px;width:${side}px;height:${side}px`;
      gim.innerHTML = `<img src="${esc(src)}" alt="">`;
      gin.append(gim); g.append(gl, gin); document.body.append(g);

      pbag.classList.add('on'); pbagF.classList.add('on');
      const br = pbag.getBoundingClientRect(), u = br.width / 200;
      const rimY = br.top + 70 * u, bagX = br.left + 92 * u, frontW = 156 * u;

      // press, the page goes black, the bag rises in front of the tee, the tee lifts off
      press(btn);
      A(fxScrim, [{ opacity: 0 }, { opacity: 1 }], 240);
      bagA([{ transform: `translateY(${innerHeight - br.top + 30}px)` }, { transform: 'translateY(-6px)', offset: .72 }, { transform: 'translateY(0px)' }], 340, { easing: 'cubic-bezier(.2,.75,.3,1)' });
      A(img, [{ opacity: 1 }, { opacity: .12 }], 220);
      await fin(A(gin, [{ transform: startM === 'none' ? 'none' : startM }, { transform: 'translateY(-4%) scale(1.05)', offset: .6 }, { transform: 'translateY(0%) scale(1)' }], 260, { easing: 'ease-out' }));

      // toss: an arc that shrinks the tee to fit the bag mouth, behind the front handle
      const visW = side * .98, visH = side * .84, sf = .84 * frontW / visW, h = visH * sf;
      const P0 = { x: r.left + pcx, y: r.top + pcy }, T = { x: bagX, y: rimY - h * .58 };
      const C = { x: (P0.x + T.x) / 2 + (T.x - P0.x) * .15, y: Math.min(P0.y, T.y) - Math.max(70, innerHeight * .12) };
      const kf = [];
      for (let i = 0, N = 20; i <= N; i++) {
        const t = i / N, p = bez(P0, C, T, easeIO(t)), s = 1 + (sf - 1) * easeOut(Math.min(1, t / .75));
        kf.push({ transform: `translate(${p.x - P0.x}px, ${p.y - P0.y}px) rotate(${-9 * Math.sin(Math.PI * t)}deg) scale(${s})` });
      }
      const end = kf[kf.length - 1].transform;
      A(gl, [{ opacity: 1 }, { opacity: 0 }], 460);
      await fin(A(g, kf, 460, { easing: 'linear' }));

      // drop all the way in, the bag gives, the top closes shut, the crest sticker seals it
      const dx = T.x - P0.x, dy = T.y - P0.y;
      await fin(A(g, [{ transform: end }, { transform: `translate(${dx}px, ${dy + h * 1.25}px) rotate(0deg) scale(${sf})` }], 200, { easing: 'cubic-bezier(.5,0,1,.6)' }));
      feel.drop();
      bagA([{ transform: 'scale(1,1)' }, { transform: 'scale(1.06,.93)', offset: .3 }, { transform: 'scale(.98,1.03)', offset: .65 }, { transform: 'scale(1,1)' }], 260, { easing: 'ease-out' });
      await wait(200);
      const shut = { easing: 'cubic-bezier(.6,0,.3,1)' };
      A(bagBack, [{ transform: 'translate(0%, 0%)' }, { transform: 'translate(-8%, 4.8%)' }], 280, shut);
      A(gtop, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], 280, shut);
      bagA([{ transform: 'scale(1,1)' }, { transform: 'scale(.96,1.015)', offset: .6 }, { transform: 'scale(1,1)' }], 320, { easing: 'ease-in-out' });
      setTimeout(feel.shut, 220);
      await wait(320);
      $('addedLine').textContent = `${it.name} · Size ${it.size} · ${naira(it.price)}`;
      A(seal, [{ opacity: 0, transform: 'scale(2.6) rotate(-30deg)' }, { opacity: 1, transform: 'scale(.9) rotate(-8deg)', offset: .7 }, { opacity: 1, transform: 'scale(1) rotate(-8deg)' }], 260, { easing: 'cubic-bezier(.5,0,.6,1)' });
      await wait(180);
      feel.seal();
      bagA([{ transform: 'scale(1,1)' }, { transform: 'scale(1.02,.97)', offset: .4 }, { transform: 'scale(1,1)' }], 160);
      A(added, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0px)' }], 260, { easing: 'ease-out' });
      await wait(620);

      // the bag flies up into the header Bag, which counts it (the tee is hidden inside by now)
      g.remove();
      const ir = bico.getBoundingClientRect(), ic = mid(ir);
      const ox = br.left + br.width * .46, oy = br.top + br.height * .97, k = Math.max(18, ir.width * 1.4) / br.width;
      const tx = ic.x - ox, ty = ic.y - oy + ir.height * .35;
      A(added, [{ opacity: 1, transform: 'translateY(0px)' }, { opacity: 0, transform: 'translateY(-12px)' }], 220);
      A(pglow, [{ opacity: 1 }, { opacity: 0 }], 160);
      A(fxScrim, [{ opacity: 1 }, { opacity: 0 }], 380, { delay: 80 });
      A(img, [{ opacity: .12 }, { opacity: 1 }], 420, { delay: 160 });
      await fin(bagA([
        { transform: 'translate(0px, 0px) rotate(0deg) scale(1)', opacity: 1 },
        { transform: `translate(${tx * .3}px, ${ty * .2 - 40}px) rotate(-8deg) scale(.72)`, opacity: 1, offset: .35 },
        { transform: `translate(${tx}px, ${ty}px) rotate(-14deg) scale(${k})`, opacity: 1, offset: .88 },
        { transform: `translate(${tx}px, ${ty}px) rotate(-14deg) scale(${k * .5})`, opacity: 0 }
      ], 480, { easing: 'cubic-bezier(.45,0,.25,1)' }));
      land();
      await wait(450);
      mine.forEach(a => a.cancel()); mine = [];
      pbag.classList.remove('on'); pbagF.classList.remove('on');
      busy = false;
    }

    function quick(card, shot) {
      const img = shot.querySelector('img'), btn = card.querySelector('.add'), b = btn.getBoundingClientRect(), ic = mid(bico.getBoundingClientRect());
      const t = document.createElement('div'); t.className = 'thumb';
      t.innerHTML = `<img src="${esc(img.currentSrc || img.src)}" alt="">`;
      const P0 = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
      t.style.left = (P0.x - 38) + 'px'; t.style.top = (P0.y - 38) + 'px';
      document.body.append(t);
      const C = { x: (P0.x + ic.x) / 2 - 30, y: Math.min(P0.y, ic.y) - 50 }, kf = [];
      for (let i = 0, N = 14; i <= N; i++) {
        const s = i / N, p = bez(P0, C, ic, easeIO(s));
        kf.push({ transform: `translate(${p.x - P0.x}px, ${p.y - P0.y}px) rotate(${-14 * s}deg) scale(${1 - .7 * s})`, opacity: s > .85 ? 1 - (s - .85) / .15 : 1 });
      }
      press(btn);
      t.animate(kf, { duration: 420, easing: 'linear', fill: 'forwards' }).finished.then(() => { t.remove(); land(); }, () => t.remove());
    }

    return (card, it) => {
      feel.wake();
      if (reduce) { setCount(items.length); feel.land(); return; }
      const views = card.querySelector('.views');
      const shot = (!matchMedia('(min-width: 900px)').matches && views.classList.contains('show-back')) ? views.querySelector('.back') : views.querySelector('.front');
      if (!played && !busy) {
        played = true;
        full(card, shot, it).catch(err => {
          console.error(err); busy = false; setCount(items.length);
          document.querySelectorAll('.flytee').forEach(n => n.remove());
          mine.forEach(a => a.cancel()); mine = [];
          pbag.classList.remove('on'); pbagF.classList.remove('on');
        });
      } else quick(card, shot);
    };
  })();

  document.querySelectorAll('.card').forEach(card => {
    const note = card.querySelector('.note');
    card.querySelector('.add').addEventListener('click', () => {
      const picked = card.querySelector('.sizes input:checked');
      if (!picked) {
        note.textContent = 'Pick a size first.'; note.classList.add('warn');
        if (!reduce) card.querySelector('.sizes').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 380 });
        return;
      }
      const it = { id: card.dataset.id, name: card.dataset.name, img: card.dataset.img, size: picked.value, price: +card.dataset.price || 0 };
      items.push(it);
      note.classList.remove('warn'); note.textContent = `Added: ${card.dataset.name}, size ${picked.value}.`;
      drawBag(); bagFx(card, it);
    });
    card.querySelectorAll('.sizes input').forEach(r => r.addEventListener('change', () => { note.textContent = ''; note.classList.remove('warn'); }));
  });
  list.addEventListener('click', e => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    items.splice(+b.dataset.i, 1); drawBag(); setCount(items.length);
  });
  $('bagBtn').addEventListener('click', () => openBag(true));
  $('bagClose').addEventListener('click', () => openBag(false));
  scrim.addEventListener('click', () => openBag(false));
  addEventListener('keydown', e => { if (e.key === 'Escape') openBag(false); });
  drawBag(); setCount(items.length);

  // ---- tap a tee to zoom into that spot; move/drag to look around; tap again to zoom out ----
  const ZOOM = 2.6;
  document.querySelectorAll('.shot').forEach(shot => {
    const img = shot.querySelector('img');
    let zoomed = false, down = null, moved = false, ox = 50, oy = 50, start = null;
    const point = e => {
      const r = shot.getBoundingClientRect();
      return [Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100)),
              Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100))];
    };
    const setOrigin = (x, y) => { ox = Math.max(0, Math.min(100, x)); oy = Math.max(0, Math.min(100, y)); img.style.transformOrigin = `${ox}% ${oy}%`; };
    const aim = e => { const [x, y] = point(e); setOrigin(x, y); };
    function zoomIn(e) {
      zoomed = true; shot.classList.add('zoomed');
      img.style.animation = 'none';
      aim(e);
      img.style.transform = `rotate(-8deg) scale(${ZOOM})`;
    }
    function zoomOut() {
      zoomed = false; shot.classList.remove('zoomed');
      img.style.transform = 'translateY(-2%) rotate(-8deg)';
      setTimeout(() => { if (!zoomed) { img.style.animation = ''; img.style.transform = ''; img.style.transformOrigin = ''; } }, 460);
    }
    shot.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; moved = false; start = [ox, oy]; });
    shot.addEventListener('pointermove', e => {
      if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) moved = true;
      if (!zoomed) return;
      if (e.pointerType === 'mouse') return aim(e);              // mouse: look where the cursor points
      if (down) {                                                 // touch: the shirt follows the finger
        const r = shot.getBoundingClientRect(), k = 100 / (ZOOM - 1);
        setOrigin(start[0] - (e.clientX - down[0]) / r.width * k, start[1] - (e.clientY - down[1]) / r.height * k);
      }
    });
    shot.addEventListener('pointerup', e => {
      const wasTap = down && !moved; down = null;
      if (!wasTap) return;
      zoomed ? zoomOut() : zoomIn(e);
    });
    shot.addEventListener('pointercancel', () => { down = null; });
    shot.addEventListener('pointerleave', e => { if (zoomed && e.pointerType === 'mouse') zoomOut(); });
  });


  // ---- front / back: tap the buttons or swipe sideways on the tee ----
  const views = $('views'), flipBtns = document.querySelectorAll('.flipper button');
  function showSide(back) {
    if (views.querySelector('.shot.zoomed')) return;
    views.classList.toggle('show-back', back);
    flipBtns.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.side === 'back') === back)));
  }
  flipBtns.forEach(b => b.addEventListener('click', () => showSide(b.dataset.side === 'back')));
  let swipe = null;
  views.addEventListener('pointerdown', e => { swipe = [e.clientX, e.clientY]; });
  views.addEventListener('pointerup', e => {
    if (!swipe) return;
    const dx = e.clientX - swipe[0], dy = e.clientY - swipe[1]; swipe = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) showSide(!views.classList.contains('show-back'));
  });
  views.addEventListener('pointercancel', () => { swipe = null; });

  // ---- hidden giveaway: double-tap (or double-click) the crest in the header ----
  const cv = $('confetti'), cx = cv.getContext('2d');
  let bits = [], confettiRaf = 0;
  function burst() {
    if (reduce) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const golds = ['#fbce0e', '#ffe14d', '#f5b800', '#ffd84a', '#e8a900'];
    for (let n = 0; n < 220; n++) {
      const side = n % 2 ? 1 : -1;
      bits.push({
        x: innerWidth / 2 + side * innerWidth * .1, y: innerHeight * .32,
        vx: side * (2 + Math.random() * 7) + (Math.random() - .5) * 3, vy: -(6 + Math.random() * 10),
        w: 5 + Math.random() * 7, h: 3 + Math.random() * 6, r: Math.random() * 6.3, vr: (Math.random() - .5) * .35,
        c: golds[n % golds.length], life: 0
      });
    }
    cancelAnimationFrame(confettiRaf);
    const step = () => {
      cx.clearRect(0, 0, innerWidth, innerHeight);
      bits = bits.filter(b => b.y < innerHeight + 30 && b.life < 420);
      for (const b of bits) {
        b.life++; b.vy += .28; b.vx *= .985; b.vy *= .99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.scale(1, Math.cos(b.life * .15));
        cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); cx.restore();
      }
      if (bits.length) confettiRaf = requestAnimationFrame(step); else cx.clearRect(0, 0, innerWidth, innerHeight);
    };
    step();
  }
  // the free-tee code comes from the server (limited number, each works once); this device remembers its own
  let claim = null, landedOnce = false;
  function prizeShow(r) {
    claim = r;
    const t = $('winTitle'), p = $('winText'), c = $('winCode'), s = $('winStamp'), how = $('winHow');
    const ok = r.status === 'won';
    c.hidden = s.hidden = !ok && r.status !== 'claiming'; how.hidden = !ok;
    if (r.status === 'claiming') { c.textContent = 'CHECKING…'; s.textContent = ''; p.textContent = 'Checking if a free tee is still left…'; return; }
    if (ok) {
      t.textContent = r.again ? 'STILL YOURS.' : 'YOU FOUND IT.';
      p.textContent = r.again ? 'You already found it. Here is your code again.' : 'A free Protect the Ego Tee is yours. You only pay delivery.';
      c.textContent = r.code;
      s.textContent = new Date(r.claimedAt || Date.now()).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });
      if (landedOnce) burst();
      drawBag();
      return;
    }
    const all = r.limit === 2 ? 'Both free tees' : `All ${r.limit || ''} free tees`.replace('  ', ' ');
    t.textContent = { gone: 'TOO LATE.', already: 'ALREADY CLAIMED.' }[r.status] || 'SO CLOSE.';
    p.textContent = {
      gone: `${all} have been claimed. Watch for the next drop.`,
      already: 'A free tee was already claimed from this connection. One per person.'
    }[r.status] || 'We could not reach the server. Close this and double-tap the crest again.';
  }
  async function claimCode() {
    let mine = null; try { mine = JSON.parse(localStorage.getItem('egoist-claim') || 'null'); } catch (_) {}
    if (mine && mine.code) return { status: 'won', code: mine.code, claimedAt: mine.claimedAt, again: true };
    try {
      const res = await fetch('/api/giveaway/claim', { method: 'POST' });
      const r = await res.json();
      if (r.status === 'won') try {
        localStorage.setItem('egoist-claim', JSON.stringify({ code: r.code, claimedAt: r.claimedAt }));
        localStorage.setItem('egoist-code', r.code);
      } catch (_) {}
      return r;
    } catch (_) { return { status: 'error' }; }
  }
  function win() {
    if (won || !document.body.classList.contains('entered')) return;
    won = true; openBag(false); landedOnce = false;
    prizeShow({ status: 'claiming' }); claimCode().then(prizeShow);
    const hero = $('crestHero');
    if (!hero.src) { hero.onload = () => document.body.classList.add('hero-ready'); hero.src = '/crest-hero.webp'; }
    document.body.classList.add('won');
    $('win').setAttribute('aria-hidden', 'false'); $('prize').setAttribute('aria-hidden', 'false');
    try { navigator.vibrate && navigator.vibrate([30, 60, 30, 60, 80]); } catch (_) {}
    const from = ang, to = Math.ceil(from / 360) * 360 + 1080;  // three fast turns, landing face-on
    winAnim = { t0: performance.now(), from, to, dur: reduce ? 1 : 1700 };
  }
  function closeWin() {
    document.body.classList.remove('won', 'landed');
    $('win').setAttribute('aria-hidden', 'true'); $('prize').setAttribute('aria-hidden', 'true');
    bits = []; cx.clearRect(0, 0, innerWidth, innerHeight);
    setTimeout(() => { won = false; }, 900);   // resume the header spin once it has flown back
  }
  let lastTap = 0;
  crest.addEventListener('pointerup', e => {
    if (!document.body.classList.contains('entered') || won) return;
    const now = performance.now();
    if (now - lastTap < 350) { lastTap = 0; e.preventDefault(); win(); } else lastTap = now;
  });
  crest.addEventListener('dblclick', e => e.preventDefault());
  $('winClose').addEventListener('click', closeWin);

  let seen = false; try { seen = localStorage.getItem('egoist-seen') === '1'; } catch (_) {}
  if (seen && !new URLSearchParams(location.search).has('intro')) { soundBtn.hidden = false; paintSound(); enter(); }

  render(performance.now());
  raf = requestAnimationFrame(tick);
})();
