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

