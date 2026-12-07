// The Major Scale: sound. Real acoustic guitar recordings (the same set as the
// Progression Builder and Sing From a Chord: nbrosowsky/tonejs-instruments,
// CC-BY 3.0), each one's tuning measured and corrected when it loads. Until a
// recording has loaded, or if the student is offline, a plucked string
// (Karplus-Strong, as in the Ear Trainer) stands in.
//
//   Sound.note(midi)                 one note now
//   Sound.chord([midi, ...])         a gentle strum
//   Sound.run([midi | [midi..]], gapSeconds, onStep)  one after another;
//                                    onStep(i) fires as each sounds, onStep(-1) at the end
//   Sound.stop()                     stop everything
//   Sound.warm([midi, ...])          start loading recordings early
(function () {
  "use strict";
  let ctx = null, bus = null;
  const plucks = new Map(), samples = new Map();
  let ringing = [], timers = [];
  const voices = new Set();   // every voice started or queued, so stop() can reach them all

  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -26; comp.knee.value = 6; comp.ratio.value = 5;
      comp.attack.value = 0.003; comp.release.value = 0.25;
      bus = ctx.createGain(); bus.gain.value = 1.1;
      comp.connect(bus).connect(ctx.destination);
      bus.input = comp;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function pluck(midi) {
    if (plucks.has(midi)) return plucks.get(midi);
    const sr = ctx.sampleRate, len = Math.floor(sr * 2.2);
    const period = sr / (440 * Math.pow(2, (midi - 69) / 12)), N = Math.floor(period), frac = period - N;
    const buf = ctx.createBuffer(1, len, sr), out = buf.getChannelData(0);
    const line = new Float32Array(N + 2);
    let prev = 0;
    for (let i = 0; i < line.length; i++) { const r = Math.random() * 2 - 1; prev = prev * 0.5 + r * 0.5; line[i] = prev; }
    const decay = midi < 52 ? 0.996 : 0.994;
    let p = 0;
    for (let i = 0; i < len; i++) {
      const a = line[p], b = line[(p + 1) % line.length];
      out[i] = a + (b - a) * frac;
      line[p] = decay * 0.5 * (a + b);
      p = (p + 1) % line.length;
    }
    const fade = Math.floor(sr * 0.08);
    for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
    plucks.set(midi, buf);
    return buf;
  }

  // How far out of tune a recording is (McLeod pitch method), so it can be corrected.
  function detectPitch(buf, sr, fMin, fMax) {
    const n = buf.length, maxTau = Math.min(n >> 1, Math.floor(sr / fMin)), minTau = Math.floor(sr / fMax);
    const nsdf = new Float32Array(maxTau);
    let sq = 0; for (let i = 0; i < n; i++) sq += buf[i] * buf[i];
    let m = 2 * sq;
    for (let tau = 0; tau < maxTau; tau++) {
      let acf = 0;
      for (let i = 0; i < n - tau; i++) acf += buf[i] * buf[i + tau];
      nsdf[tau] = m > 0 ? 2 * acf / m : 0;
      m -= buf[tau] * buf[tau] + buf[n - 1 - tau] * buf[n - 1 - tau];
    }
    const peaks = [];
    let tau = 1;
    while (tau < maxTau - 1 && nsdf[tau] > 0) tau++;
    while (tau < maxTau - 1) {
      while (tau < maxTau - 1 && nsdf[tau] <= 0) tau++;
      let best = -1;
      while (tau < maxTau - 1 && nsdf[tau] > 0) { if (best < 0 || nsdf[tau] > nsdf[best]) best = tau; tau++; }
      if (best > 0 && best >= minTau && nsdf[best] > nsdf[best - 1] && nsdf[best] >= nsdf[best + 1]) peaks.push(best);
    }
    if (!peaks.length) return null;
    let maxVal = 0; for (const p of peaks) maxVal = Math.max(maxVal, nsdf[p]);
    const pick = peaks.find(p => nsdf[p] >= 0.9 * maxVal);
    const a = nsdf[pick - 1], b = nsdf[pick], c = nsdf[pick + 1];
    const shift = (a - c) / (2 * (a - 2 * b + c) || 1);
    return { freq: sr / (pick + shift), clarity: b };
  }
  function measureTuning(buf, sm) {
    const d = buf.getChannelData(0), sr = buf.sampleRate;
    const n = sm < 48 ? 8192 : 4096, readings = [];
    for (const at of [0.2, 0.45, 0.7]) {
      const s = Math.floor(sr * at);
      if (s + n > d.length) break;
      const r = detectPitch(d.subarray(s, s + n), sr, 30, 2500);
      if (!r || r.clarity < 0.85) continue;
      let c = 1200 * Math.log2(r.freq / (440 * Math.pow(2, (sm - 69) / 12)));
      c -= 1200 * Math.round(c / 1200);
      if (Math.abs(c) <= 40) readings.push(c);
    }
    readings.sort((x, y) => x - y);
    return readings.length ? readings[readings.length >> 1] : 0;
  }

  const SAMPLE_BASE = "https://nbrosowsky.github.io/tonejs-instruments/samples/guitar-acoustic/";
  const FILE = ["C", "Cs", "D", "Ds", "E", "F", "Fs", "G", "Gs", "A", "As", "B"];
  const nearest = m => Math.max(38, Math.min(74, m));
  function load(midi) {
    const sm = nearest(midi);
    if (!samples.has(sm)) {
      const p = (async () => {
        const res = await fetch(SAMPLE_BASE + FILE[sm % 12] + (Math.floor(sm / 12) - 1) + ".mp3");
        if (!res.ok) throw new Error(res.status);
        const ab = await res.arrayBuffer();
        const buf = await new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no));
        return { buf, tune: measureTuning(buf, sm) };
      })().catch(() => null);
      p.done = undefined;
      p.then(v => { p.done = v; });
      samples.set(sm, p);
    }
    return samples.get(sm);
  }

  function voice(m, time, vol) {
    const s = ctx.createBufferSource();
    const real = samples.get(nearest(m));
    if (real && real.done) {
      s.buffer = real.done.buf;
      s.playbackRate.value = Math.pow(2, (m - nearest(m)) / 12 - real.done.tune / 1200);
    } else {
      load(m);
      s.buffer = pluck(m);
      vol *= 0.55;
    }
    const g = ctx.createGain(); g.gain.value = vol;
    s.connect(g).connect(bus.input);
    s.start(time);
    const v = { s, g };
    ringing.push(v); voices.add(v);
    s.onended = () => voices.delete(v);
  }

  // Stop whatever is still sounding at `time`, quickly but without a click,
  // like a hand on the strings. Every new note or chord does this first, so
  // a run sounds like one string being played and chords don't pile up.
  // Notes meant to be heard together are struck together in one chord.
  function damp(time) {
    ringing.forEach(r => {
      r.g.gain.setTargetAtTime(0, time, 0.035);
      try { r.s.stop(time + 0.3); } catch (e) {}
    });
    ringing = [];
  }

  function strike(notes, time) {
    damp(time);
    const list = (Array.isArray(notes) ? notes : [notes]).slice().sort((a, b) => a - b);
    const per = 0.9 / Math.sqrt(list.length);
    list.forEach((m, i) => voice(m, time + i * 0.03, per));
  }

  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  const Sound = {
    warm(list) { audio(); list.forEach(load); },
    stop() {
      clearTimers();
      if (!ctx) return;
      const t = ctx.currentTime;
      voices.forEach(r => { r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(0, t, 0.03); try { r.s.stop(t + 0.2); } catch (e) {} });
      voices.clear();
      ringing = [];
    },
    note(m) { audio(); strike(m, ctx.currentTime + 0.01); },
    chord(list) { audio(); strike(list, ctx.currentTime + 0.01); },
    run(list, gap, onStep) {
      Sound.stop(); audio();
      const t0 = ctx.currentTime + 0.05;
      list.forEach((n, i) => {
        strike(n, t0 + i * gap);
        if (onStep) timers.push(setTimeout(() => onStep(i), (0.05 + i * gap) * 1000));
      });
      if (onStep) timers.push(setTimeout(() => onStep(-1), (0.05 + list.length * gap + 0.4) * 1000));
    }
  };
  window.Sound = Sound;
})();
