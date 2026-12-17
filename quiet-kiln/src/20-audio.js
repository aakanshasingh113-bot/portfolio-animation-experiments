// Studio sound, synthesised so the file stays self-contained.
// Continuous contact sound is driven by how fast your hand moves on the clay,
// not by random taps, so it behaves like a real material.
const Audio = (() => {
  let ctx = null, master, room, roomFilter, motorGain, motorOsc, swishGain, swishFilter, contactGain, contactFilter, kilnGain, kilnFilter;
  let enabled = store.get('sound', true), started = false, birdTimer = 0, night = false;
  const noise = (sec, brown) => {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.2; }
      else { b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .2; }
    }
    return b;
  };
  const loop = (buf, ...chain) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; let n = s; for (const c of chain) n = n.connect(c); s.start(); return s; };
  function init() {
    if (ctx) return;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; return; }
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master = ctx.createGain(); master.gain.value = 0; master.connect(comp).connect(ctx.destination);
    const pink = noise(4, false), brown = noise(4, true);
    // Room tone: distant air, a little breeze through the window.
    roomFilter = ctx.createBiquadFilter(); roomFilter.type = 'lowpass'; roomFilter.frequency.value = 520;
    room = ctx.createGain(); room.gain.value = .05; loop(pink, roomFilter, room, master);
    const breeze = ctx.createOscillator(), bz = ctx.createGain(); breeze.frequency.value = .07; bz.gain.value = 180; breeze.connect(bz).connect(roomFilter.frequency); breeze.start();
    // Wheel motor and the soft swish of the head turning.
    motorOsc = ctx.createOscillator(); motorOsc.type = 'sawtooth'; motorOsc.frequency.value = 48;
    const mf = ctx.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 150;
    motorGain = ctx.createGain(); motorGain.gain.value = 0; motorOsc.connect(mf).connect(motorGain).connect(master); motorOsc.start();
    swishFilter = ctx.createBiquadFilter(); swishFilter.type = 'bandpass'; swishFilter.frequency.value = 420; swishFilter.Q.value = .9;
    swishGain = ctx.createGain(); swishGain.gain.value = 0; loop(pink, swishFilter, swishGain, master);
    // Wet contact: filtered brown noise with a slow "squelch" wobble.
    contactFilter = ctx.createBiquadFilter(); contactFilter.type = 'bandpass'; contactFilter.frequency.value = 380; contactFilter.Q.value = .8;
    contactGain = ctx.createGain(); contactGain.gain.value = 0; loop(brown, contactFilter, contactGain, master);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 3.1; lg.gain.value = 90; lfo.connect(lg).connect(contactFilter.frequency); lfo.start();
    // Kiln roar.
    kilnFilter = ctx.createBiquadFilter(); kilnFilter.type = 'lowpass'; kilnFilter.frequency.value = 160;
    kilnGain = ctx.createGain(); kilnGain.gain.value = 0; loop(brown, kilnFilter, kilnGain, master);
  }
  function setEnabled(on) {
    enabled = on; store.set('sound', on);
    if (on) { init(); if (!ctx) return; ctx.resume(); started = true; }
    if (ctx) master.gain.setTargetAtTime(on ? .9 : 0, ctx.currentTime, .4);
  }
  const live = () => ctx && enabled && started;
  function blip(freq, to, dur, vol, type = 'sine', when = 0) {
    if (!live()) return;
    const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + .05);
  }
  function burst(freq, q, dur, vol, when = 0) {
    if (!live()) return;
    const t = ctx.currentTime + when, len = Math.ceil(dur * ctx.sampleRate), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    s.connect(f).connect(g).connect(master); s.start(t);
  }
  function bird() {
    if (!live() || night) return;
    const base = 2600 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) blip(base * (1 + Math.random() * .2), base * (1.3 + Math.random() * .4), .07 + Math.random() * .05, .012, 'sine', i * (.11 + Math.random() * .06));
  }
  function cricket() { if (!live() || !night) return; for (let i = 0; i < 3; i++) blip(4300, 4200, .035, .006, 'sine', i * .06); }
  return {
    get enabled() { return enabled; },
    setEnabled, init,
    setNight(n) { night = n; },
    tick(dt, s) {
      if (!live()) return;
      const t = ctx.currentTime;
      motorGain.gain.setTargetAtTime(s.spin ? .022 : 0, t, .35);
      motorOsc.frequency.setTargetAtTime(s.spin ? 52 : 38, t, .6);
      swishGain.gain.setTargetAtTime(s.spin ? .03 : 0, t, .4);
      const c = clamp(s.contact, 0, 1);
      contactGain.gain.setTargetAtTime(c * (s.tool === 'needle' ? .1 : s.tool === 'rib' ? .16 : .3), t, .05);
      contactFilter.frequency.setTargetAtTime(s.tool === 'needle' ? 2600 : s.tool === 'rib' ? 950 : s.tool === 'brush' ? 1500 : 360, t, .05);
      contactFilter.Q.setTargetAtTime(s.tool === 'needle' ? 3 : .8, t, .1);
      kilnGain.gain.setTargetAtTime(s.heat * .5, t, .5);
      kilnFilter.frequency.setTargetAtTime(120 + s.heat * 260, t, .5);
      room.gain.setTargetAtTime(s.heat > .05 ? .025 : .05, t, 1);
      birdTimer -= dt;
      if (birdTimer < 0) { birdTimer = 4 + Math.random() * 9; night ? cricket() : bird(); }
    },
    click() { burst(2200, 1.2, .035, .12); },
    drip() { blip(700 + Math.random() * 300, 1500, .09, .05); },
    dip() { burst(300, .5, .7, .25); for (let i = 0; i < 4; i++) blip(500 + Math.random() * 500, 1100, .08, .03, 'sine', .25 + i * .13 + Math.random() * .1); },
    clunk() { blip(85, 50, .35, .35); burst(900, .8, .08, .2); },
    ping() { const f = 3000 + Math.random() * 3000; blip(f, f * .995, 1.6, .025); },
    chime() { [523.25, 783.99, 1046.5, 1318.5].forEach((f, i) => blip(f, f * .998, 3.2, .03, 'sine', i * .09)); },
    shutter() { burst(3000, .7, .05, .18); burst(1200, .7, .06, .14, .07); },
  };
})();
