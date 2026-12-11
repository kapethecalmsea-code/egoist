  // ---- feel: as the tee drops in, the bag snaps shut and the sticker slaps on, Android phones give short buzzes
  //      and, while the music is on, soft paper-bag sounds play (made in the browser, no sound files) ----
  const feel = (() => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    let ctx = null, out = null, hiss = null;
    const soundOn = () => !muted && !bgm.paused;
    const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) {} };
    // called straight from the tap, because phones only allow sound to start from a tap
    function wake() {
      if (!Ctx || !soundOn()) return;
      try {
        if (!ctx) {
          ctx = new Ctx();
          out = ctx.createGain(); out.gain.value = .7; out.connect(ctx.destination);
          hiss = ctx.createBuffer(1, Math.round(ctx.sampleRate * .25), ctx.sampleRate);
          const d = hiss.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === 'suspended') ctx.resume();
      } catch (_) { ctx = null; }
    }
    const ready = () => ctx && ctx.state === 'running' && soundOn();
    function env(g, t, peak, len) {
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + .005);
      g.gain.exponentialRampToValueAtTime(.0001, t + len);
    }
    function thud(from, to, len, peak) {   // a low knock that drops in pitch
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
      env(g, t, peak, len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02);
    }
    function rustle(len, freq, peak, delay = 0) {   // a short burst of paper noise
      const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = hiss; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .9;
      env(g, t, peak, len); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len + .02);
    }
    const safe = fn => () => { try { fn(); } catch (_) {} };
    return {
      wake,
      drop: safe(() => { buzz(10); if (ready()) { thud(90, 50, .12, .28); rustle(.08, 900, .12); } }),          // the tee lands inside
      shut: safe(() => { buzz(16); if (ready()) { rustle(.07, 1600, .2); rustle(.05, 2400, .12, .045); } }),   // the top folds shut
      seal: safe(() => { buzz(28); if (ready()) { thud(140, 48, .2, .55); rustle(.03, 3000, .1); } }),         // the crest sticker slaps on
      land: safe(() => { buzz(8); if (ready()) thud(520, 380, .05, .08); }),                                  // the bag lands in the header
    };
  })();

