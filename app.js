// The Major Scale: a step-by-step journey for students.
// Each main page ends with a quick check; answering it opens the next page.
// "Questions you might have" open an answer in place, and some lead to a
// side page that explains more, with a way back.
// Add ?teacher=1 to the address to open every page (for lessons).
(function () {
  "use strict";

  // ---------- Music helpers ----------
  const SHARP = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT  = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
  const KEYNAME = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
  const BLACK = new Set([1, 3, 6, 8, 10]);
  const MAJOR = [2, 2, 1, 2, 2, 2, 1];
  const MINOR = [2, 1, 2, 2, 1, 2, 2];
  const LET = "CDEFGAB", NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const accStr = n => n === 0 ? "" : n > 0 ? "♯".repeat(n) : "♭".repeat(-n);
  function pcOf(name) {
    let a = 0;
    for (const ch of name.slice(1)) { if (ch === "♯") a++; if (ch === "♭") a--; }
    return (NAT[name[0]] + a + 12) % 12;
  }
  // Spell a seven-note scale from a root, each letter once.
  function spell(root, steps = MAJOR) {
    const li = LET.indexOf(root[0]);
    let pc = pcOf(root);
    const out = [root];
    for (let i = 0; i < 6; i++) {
      pc = (pc + steps[i]) % 12;
      const L = LET[(li + i + 1) % 7];
      let d = ((pc - NAT[L]) % 12 + 12) % 12;
      if (d > 6) d -= 12;
      out.push(L + accStr(d));
    }
    return out;
  }
  const cumulative = steps => steps.reduce((a, s) => (a.push(a[a.length - 1] + s), a), [0]);
  const MAJ_SEMIS = cumulative(MAJOR);               // 0 2 4 5 7 9 11 12
  const stepName = n => n === 1 ? "S" : "T";

  // ---------- DOM helpers ----------
  const NS = "http://www.w3.org/2000/svg";
  function S(tag, attrs = {}, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function H(tag, attrs = {}, ...kids) {
    const e = document.createElement(tag);
    for (const k in attrs) {
      const v = attrs[k];
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    kids.flat().forEach(c => { if (c != null) e.append(c); });
    return e;
  }
  const vis = (...kids) => H("div", { class: "vis" }, ...kids);
  const cap = t => H("p", { class: "cap", html: t });
  const controls = (...kids) => H("div", { class: "controls" }, ...kids);
  const pill = (label, fn, cls = "") => H("button", { class: "pill " + cls, onclick: fn }, label);
  const playBtn = (label, fn) => pill(label, fn, "play");
  function choice(labels, start, fn, aria) {
    const row = H("div", { class: "controls", role: "group", "aria-label": aria || "Choose" });
    const btns = labels.map((l, i) => {
      const b = pill(l, () => { btns.forEach(x => x.classList.remove("on")); b.classList.add("on"); fn(i, l); });
      if (i === start) b.classList.add("on");
      return b;
    });
    row.append(...btns);
    return row;
  }

  // A mark is { cls: "scale" | "root" | "low" | "hot", text }
  function dot(x, y, r, mark, size) {
    const g = S("g", { class: "kmark" });
    g.append(S("circle", { cx: x, cy: y, r, class: "on-" + mark.cls }));
    if (mark.text != null) {
      const t = String(mark.text);
      const fs = t.length > 1 && r < 16 ? Math.min(size, r * 0.85) : size;
      g.append(S("text", { x, y: y + 0.5, class: "dottext dt-" + mark.cls, "font-size": fs }, t));
    }
    return g;
  }
  function arcPath(x1, x2, base, label, semi) {
    const g = S("g");
    const mx = (x1 + x2) / 2, lift = Math.min(30, 12 + Math.abs(x2 - x1) * 0.18);
    g.append(S("path", { d: `M${x1 + 4},${base} Q${mx},${base - lift * 2} ${x2 - 4},${base}`, class: "arc" + (semi ? " semi" : "") }));
    g.append(S("text", { x: mx, y: base - lift - 6, class: "arclab" + (semi ? " semi" : "") }, label));
    return g;
  }

  // ---------- Piano ----------
  function piano(o = {}) {
    const from = o.from ?? 60, to = o.to ?? 72, labels = o.labels || "letters";
    const top = o.arcs ? 48 : 2, WW = 44, WH = 170, BW = 28, BH = 106;
    const whites = [];
    for (let m = from; m <= to; m++) if (!BLACK.has(m % 12)) whites.push(m);
    const W = whites.length * WW;
    const svg = S("svg", { viewBox: `0 0 ${W} ${WH + top + 2}`, role: "img", "aria-label": o.aria || "Piano keyboard" });
    const xOf = {}, gW = S("g"), gB = S("g"), gL = S("g"), gA = S("g"), gM = S("g"), gR = S("g");
    whites.forEach((m, i) => {
      const x = i * WW; xOf[m] = x + WW / 2;
      gW.append(S("rect", { x: x + 0.75, y: top + 0.75, width: WW - 1.5, height: WH - 1.5, rx: 5, class: "wk key", "data-m": m }));
      if (labels !== "none") gL.append(S("text", { x: x + WW / 2, y: top + WH - 14, class: "klab" }, SHARP[m % 12]));
    });
    for (let m = from; m <= to; m++) {
      if (!BLACK.has(m % 12)) continue;
      const left = whites.indexOf(m - 1);
      if (left < 0 || left === whites.length - 1) continue;
      const x = (left + 1) * WW - BW / 2; xOf[m] = x + BW / 2;
      gB.append(S("rect", { x, y: top, width: BW, height: BH, rx: 4, class: "bk key", "data-m": m }));
      if (labels === "all") {
        gB.append(S("text", { x: x + BW / 2, y: top + BH - 30, class: "klab blk" }, SHARP[m % 12]));
        gB.append(S("text", { x: x + BW / 2, y: top + BH - 14, class: "klab blk" }, FLAT[m % 12]));
      }
    }
    svg.append(gW, gL, gB, gA, gM, gR);
    const pos = m => BLACK.has(m % 12) ? [xOf[m], top + 38, 13, 12] : [xOf[m], top + WH - 52, 17, 14];
    const api = {
      el: svg, xOf,
      mark(map = {}) {
        gM.textContent = "";
        for (const k in map) { const m = +k; if (xOf[m] == null) continue; const [x, y, r, f] = pos(m); gM.append(dot(x, y, r, map[k], f)); }
      },
      arcs(list = []) {
        gA.textContent = "";
        list.forEach(([a, b, label, semi]) => gA.append(arcPath(xOf[a], xOf[b], top - 4, label, semi)));
      },
      now(m) {
        gR.textContent = "";
        if (m == null || xOf[m] == null) return;
        const [x, y, r] = pos(m);
        gR.append(S("circle", { cx: x, cy: y, r: r + 5, fill: "none", class: "lit", "pointer-events": "none" }));
      }
    };
    svg.addEventListener("pointerdown", e => {
      const k = e.target.closest(".key"); if (!k) return;
      const m = +k.dataset.m;
      Sound.note(m); api.now(m);
      setTimeout(() => api.now(null), 500);
      if (o.onTap) o.onTap(m);
    });
    if (o.marks) api.mark(o.marks);
    if (o.arcs) api.arcs(o.arcs);
    return api;
  }

  // ---------- One guitar string ----------
  function oneString(o = {}) {
    const open = o.open ?? 45, from = o.from ?? 0, to = o.to ?? 12;
    const CW = o.cw || 52, PAD = 8, top = o.arcs !== undefined ? 56 : 8;
    const n = to - from + 1, W = PAD * 2 + n * CW;
    const sy = top + 22, H_ = top + 44 + (o.names ? 46 : 26);
    const svg = S("svg", { viewBox: `0 0 ${W} ${H_}`, role: "img", "aria-label": o.aria || "One guitar string" });
    const cx = f => PAD + (f - from) * CW + CW / 2;
    svg.append(S("rect", { x: PAD, y: top, width: n * CW, height: 44, rx: 6, class: "board" }));
    for (let i = 1; i < n; i++) {
      const f = from + i - 1, x = PAD + i * CW;
      svg.append(S("line", { x1: x, y1: top, x2: x, y2: top + 44, class: f === 0 ? "nut" : "fret" }));
    }
    svg.append(S("line", { x1: PAD, y1: sy, x2: PAD + n * CW, y2: sy, class: "str" }));
    for (let f = from; f <= to; f++) {
      svg.append(S("text", { x: cx(f), y: top + 62, class: "fnum" }, f === 0 ? "open" : f));
      if (o.names) svg.append(S("text", { x: cx(f), y: top + 82, class: "fname" }, o.names(open + f)));
      svg.append(S("rect", { x: cx(f) - CW / 2, y: top, width: CW, height: 44, class: "cell", "data-f": f }));
    }
    const gG = S("g"), gA = S("g"), gM = S("g"), gR = S("g");
    svg.append(gG, gA, gM, gR);
    const api = {
      el: svg, cx,
      ghosts(fn) {
        gG.textContent = "";
        for (let f = from; f <= to; f++) {
          const t = fn(open + f, f); if (t == null) continue;
          gG.append(S("circle", { cx: cx(f), cy: sy, r: 13, class: "ghost-dot" }));
          gG.append(S("text", { x: cx(f), y: sy + 0.5, class: "ghost-text" }, t));
        }
      },
      mark(map = {}) {
        gM.textContent = "";
        for (const k in map) { const f = +k; if (f < from || f > to) continue; gM.append(dot(cx(f), sy, 16, map[k], 14)); }
      },
      arcs(list = []) {
        gA.textContent = "";
        list.forEach(([a, b, label, semi]) => gA.append(arcPath(cx(a), cx(b), top - 4, label, semi)));
      },
      now(f) {
        gR.textContent = "";
        if (f == null) return;
        gR.append(S("circle", { cx: cx(f), cy: sy, r: 21, fill: "none", class: "lit", "pointer-events": "none" }));
      }
    };
    svg.addEventListener("pointerdown", e => {
      const c = e.target.closest(".cell"); if (!c) return;
      const f = +c.dataset.f;
      Sound.note(open + f); api.now(f);
      setTimeout(() => api.now(null), 500);
      if (o.onTap) o.onTap(f, open + f);
    });
    if (o.marks) api.mark(o.marks);
    if (o.arcs) api.arcs(o.arcs);
    return api;
  }

  // ---------- Six-string neck ----------
  const TUNING = [40, 45, 50, 55, 59, 64];   // low E (0) to high E (5)
  function neck(o = {}) {
    const from = o.from ?? 0, to = o.to ?? 12, CW = 46, SH = 30, PAD = 8, top = 8;
    const n = to - from + 1, W = PAD * 2 + n * CW, H_ = top + 6 * SH + 26;
    const svg = S("svg", { viewBox: `0 0 ${W} ${H_}`, role: "img", "aria-label": "Guitar neck" });
    const cx = f => PAD + (f - from) * CW + CW / 2;
    const sy = s => top + (5 - s) * SH + SH / 2;
    svg.append(S("rect", { x: PAD, y: top, width: n * CW, height: 6 * SH, rx: 6, class: "board" }));
    for (const f of [3, 5, 7, 9, 15]) if (f >= from && f <= to) svg.append(S("circle", { cx: cx(f), cy: top + 3 * SH, r: 5, class: "inlay" }));
    if (12 >= from && 12 <= to) { svg.append(S("circle", { cx: cx(12), cy: top + 1.5 * SH, r: 5, class: "inlay" })); svg.append(S("circle", { cx: cx(12), cy: top + 4.5 * SH, r: 5, class: "inlay" })); }
    for (let i = 1; i < n; i++) {
      const f = from + i - 1, x = PAD + i * CW;
      svg.append(S("line", { x1: x, y1: top, x2: x, y2: top + 6 * SH, class: f === 0 ? "nut" : "fret" }));
    }
    for (let s = 0; s < 6; s++) svg.append(S("line", { x1: PAD, y1: sy(s), x2: PAD + n * CW, y2: sy(s), class: "str" }));
    for (let f = from; f <= to; f++) {
      svg.append(S("text", { x: cx(f), y: top + 6 * SH + 18, class: "fnum" }, f === 0 ? "open" : f));
      for (let s = 0; s < 6; s++) svg.append(S("rect", { x: cx(f) - CW / 2, y: sy(s) - SH / 2, width: CW, height: SH, class: "cell", "data-s": s, "data-f": f }));
    }
    const gM = S("g"), gR = S("g");
    svg.append(gM, gR);
    const api = {
      el: svg,
      mark(list = []) { gM.textContent = ""; list.forEach(m => gM.append(dot(cx(m.f), sy(m.s), 13, m, 13))); },
      now(s, f) {
        gR.textContent = "";
        if (s == null) return;
        gR.append(S("circle", { cx: cx(f), cy: sy(s), r: 18, fill: "none", class: "lit", "pointer-events": "none" }));
      }
    };
    svg.addEventListener("pointerdown", e => {
      const c = e.target.closest(".cell"); if (!c) return;
      const s = +c.dataset.s, f = +c.dataset.f;
      Sound.note(TUNING[s] + f); api.now(s, f);
      setTimeout(() => api.now(null), 500);
    });
    return api;
  }

  // ---------- Staircase: one step per note, height = semitones from 1 ----------
  // Faint lines mark every semitone, so a tone step visibly climbs two lines
  // and a semitone step only one. Each step's climb is a coloured band: sky
  // for a tone, amber for a semitone (half the height).
  function stairs(o = {}) {
    const semis = o.semis || MAJ_SEMIS, base = o.base ?? 60;
    const colW = 76, unit = 24, foot = 26, topPad = 12;
    const baseY = topPad + foot + 12 * unit;
    const W = semis.length * colW, H_ = baseY + (o.sub ? 64 : 44);
    const svg = S("svg", { viewBox: `0 0 ${W} ${H_}`, role: "img", "aria-label": "The scale as a staircase" });
    const topOf = sm => baseY - foot - sm * unit;
    const gGrid = S("g"), cols = [];
    for (let k = 0; k <= 12; k++) gGrid.append(S("line", { x1: 0, y1: topOf(k), x2: W, y2: topOf(k), class: "sgrid" }));
    svg.append(gGrid);
    semis.forEach((sm, i) => {
      const x = i * colW + 4, w = colW - 8, y = topOf(sm), h = baseY - y;
      const root = sm % 12 === 0;
      const r = S("rect", { x, y, width: w, height: h, rx: 6, class: "step" + (root ? " root" : ""), "data-i": i });
      svg.append(r); cols.push(r);
      let labelY = y + 15;
      if (i > 0) {
        const d = sm - semis[i - 1], semi = d === 1;
        svg.append(S("rect", { x, y, width: w, height: d * unit, rx: 6, class: "rise " + (semi ? "s" : "t"), "pointer-events": "none" }));
        svg.append(S("text", { x: x + w / 2, y: y + d * unit / 2 + 0.5, class: "riselab " + (semi ? "s" : "t") }, semi ? "S" : "T"));
        labelY = y + d * unit + 15;
      }
      svg.append(S("text", { x: x + w / 2, y: labelY, class: "stairs-note", fill: "currentColor" }, o.top ? o.top[i] : i + 1));
      svg.append(S("text", { x: x + w / 2, y: baseY + 20, class: "stairs-note", fill: "currentColor" }, o.names[i]));
      if (o.sub) svg.append(S("text", { x: x + w / 2, y: baseY + 42, class: "fname" }, o.sub[i]));
    });
    svg.style.color = "var(--ink)";
    svg.addEventListener("pointerdown", e => {
      const r = e.target.closest(".step"); if (!r) return;
      const i = +r.dataset.i;
      Sound.note(base + semis[i]); api.now(i); setTimeout(() => api.now(null), 500);
    });
    const api = { el: svg, now(i) { cols.forEach((c, j) => c.classList.toggle("now", j === i)); } };
    return api;
  }

  // ---------- Small pieces ----------
  function recipeChips(steps = MAJOR) {
    const row = H("div", { class: "recipe", "aria-label": "Recipe" });
    const chips = steps.map(s => H("span", { class: s === 1 ? "s" : "t" }, s === 1 ? "S" : "T"));
    row.append(...chips);
    return {
      el: row,
      progress(k) { chips.forEach((c, i) => { c.classList.toggle("done", i < k); c.classList.toggle("next", i === k); }); },
      all() { chips.forEach(c => { c.classList.add("done"); c.classList.remove("next"); }); }
    };
  }
  function noteRow(cells) {
    const row = H("div", { class: "noterow", style: `grid-template-columns:repeat(${cells.length}, minmax(0,1fr))` });
    const els = cells.map(c => H("div", { class: "n " + (c.cls || "") }, c.name, c.small != null ? H("small", {}, c.small) : null));
    row.append(...els);
    return { el: row, els };
  }

  // ======================================================================
  //                                PAGES
  // ======================================================================
  const PARTS = {
    start: "Start", notes: "Part 1 · The notes", major: "Part 2 · The major scale",
    why: "Part 3 · Why these notes?", chords: "Part 4 · Chords from the scale",
    minor: "Part 5 · The minor scale", end: "Part 6 · Putting it together"
  };
  const C_NAMES = ["C", "D", "E", "F", "G", "A", "B", "C"];
  const SOLFA = ["Do", "Re", "Mi", "Fa", "So", "La", "Ti", "Do"];

  const SLIDES = [
  // ---------------------------------------------------------------- Start
  {
    id: "welcome", part: "start", title: "The major scale, from the start",
    body: `<p class="lead">Almost every song you know is built from one set of seven notes: the major scale. Once you understand it, scales, chords and keys stop being things to memorise and start making sense.</p>
      <p>Each page ends with a quick question. Answer it and the next page opens. If something doesn't make sense, look under <b>Questions you might have</b>. Someone has almost certainly wondered the same thing.</p>`,
    vis(el) {
      const st = stairs({ names: C_NAMES, sub: SOLFA });
      el.append(vis(
        H("div", { class: "scroll-x" }, st.el),
        controls(playBtn("Play the scale", () => Sound.run(MAJ_SEMIS.map(s => 60 + s), 0.5, i => st.now(i)))),
        cap("Each step is one note of the scale. Tap a step to hear it. Look at how much each step climbs: most climb two lines, but two of them climb only one. By the end you'll know why.")
      ));
    },
    check: {
      q: "Press Play the scale and count. How many notes do you hear going up?",
      opts: ["7", "8", "12"], a: 1,
      hint: "Count again, including the very first note and the very last one.",
      why: "Eight. Seven different notes, then the first note again, only higher. That's why it's called an <b>octave</b>: <i>octo</i> means eight."
    },
    qs: [
      { q: "Do I need to read music for this?", a: "<p>No. Everything here uses note names, numbers and pictures of the guitar and piano.</p>" },
      { q: "I've played for years. Will this be too basic?", a: "<p>Plenty of players who've played for years have never had this explained properly. Move quickly through the parts you know. The questions at the bottom of each page will tell you if you really do.</p>" },
      { q: "What is a scale, exactly?", a: "<p>A set of notes in order, going up or down. Music uses 12 different notes, and a scale picks some of them. Think of it as the box of colours a song paints with.</p>" },
      { q: "What are Do, Re, Mi?", a: "<p>Names for the steps of the scale that you can sing. They're about a thousand years old. You'll find where they came from in Part 3.</p>", go: "history", goLabel: "Take me there" }
    ]
  },

  // ---------------------------------------------------------------- Part 1
  {
    id: "alphabet", part: "notes", title: "The musical alphabet",
    body: `<p class="lead">Music names its notes with just seven letters: <b>A B C D E F G</b>. After G, you start again at A.</p>
      <p>The new A sounds like the first A, only higher. Each time the letters come round again, you've gone up an octave.</p>`,
    vis(el) {
      const p = piano({ from: 60, to: 84, aria: "Two octaves of piano keys" });
      const run = [69, 71, 72, 74, 76, 77, 79, 81];
      el.append(vis(p.el,
        controls(playBtn("Play A to A", () => Sound.run(run, 0.45, i => p.now(i < 0 ? null : run[i])))),
        cap("The white keys on a piano are the seven letters, over and over. Tap any key to hear it, then try two keys with the same letter.")
      ));
    },
    check: {
      q: "What letter comes after G?", opts: ["H", "A", "G♯"], a: 1,
      hint: "There are only seven letters. What happens when you run out?",
      why: "A. The letters go round in a circle: …E F G A B C…"
    },
    qs: [
      { q: "Why does it go back to A instead of carrying on to H?", a: "<p>Because the eighth note sounds like the first one again, just higher. Our ears hear them as the same note, so they get the same name.</p>", go: "octave", goLabel: "Show me why they sound the same" },
      { q: "Why do lessons start on C, not A?", a: "<p>The letters were named starting from A long ago. But the major scale that needs no sharps or flats starts on C, so pianos and lessons usually start there. You'll see why on the next few pages.</p>" },
      { q: "What are the black keys for?", a: "<p>They're the notes in between the letters. That's the next page.</p>" }
    ]
  },
  {
    id: "twelve", part: "notes", title: "Twelve notes, and the gaps between them",
    body: `<p class="lead">Between most letters there's an extra note. On a piano they're the black keys. Count them all and there are <b>12 different notes</b> before the names repeat.</p>
      <p>On the guitar, every fret is the next of those 12 notes. Moving one fret is a <b>semitone</b>. Moving two frets is a <b>tone</b>.</p>
      <div class="key-idea">1 fret = a <b>semitone</b> &nbsp;·&nbsp; 2 frets = a <b>tone</b></div>`,
    vis(el) {
      const p = piano({ from: 60, to: 72, labels: "all", aria: "One octave of piano keys with every note named" });
      const st = oneString({
        open: 45, from: 0, to: 12, arcs: [], aria: "The A string, open to fret 12",
        onTap: (f, m) => { const k = 60 + ((m % 12) + 12) % 12; p.now(k); setTimeout(() => p.now(null), 500); }
      });
      st.ghosts(m => SHARP[m % 12]);
      const nat = {}; [0, 2, 3, 5, 7, 8, 10, 12].forEach(f => nat[f] = { cls: "scale", text: SHARP[(45 + f) % 12] });
      st.mark(nat);
      const fr = [0, 2, 3, 5, 7, 8, 10, 12];
      st.arcs(fr.slice(1).map((f, i) => [fr[i], f, stepName(f - fr[i]), f - fr[i] === 1]));
      const chrom = Array.from({ length: 13 }, (_, i) => 45 + i);
      el.append(vis(H("div", { class: "scroll-x" }, st.el),
        cap("The A string. The letters are the big dots. Letters with a fret between them are a tone apart (T). B to C and E to F sit right next to each other: a semitone (S)."),
        controls(playBtn("Play all 12, fret by fret", () => Sound.run(chrom, 0.32, i => st.now(i < 0 ? null : i))))
      ), vis(p.el, cap("The same 12 notes on a piano. Every key, black or white, is one semitone from the next.")));
    },
    check: {
      q: "How many frets make a tone?", opts: ["1", "2", "3"], a: 1,
      hint: "A semitone is one fret. A tone is two semitones.",
      why: "Two frets. A semitone is one fret, and a tone is two semitones."
    },
    qs: [
      { q: "Why is there no black key between B and C, or between E and F?", a: "<p>B and C are already only a semitone apart, and so are E and F. There's no room for another note in between.</p>", go: "gaps", goLabel: "Why are they so close?" },
      { q: "What's the difference between a sharp (♯) and a flat (♭)?", a: "<p>♯ means one semitone higher. ♭ means one semitone lower. The note between C and D can be called C♯ (C raised) or D♭ (D lowered). Same sound, two names.</p>", go: "names", goLabel: "When do I use which name?" },
      { q: "Is a semitone the same as a half step?", a: "<p>Yes. American books say half step and whole step. British books usually say semitone and tone. They mean the same thing.</p>" },
      { q: "Why does fret 12 have the same name as the open string?", a: "<p>Twelve semitones takes you through all 12 notes and back to the start, an octave higher.</p>", go: "octave", goLabel: "Show me the octave" }
    ]
  },

  // ---------------------------------------------------------------- Part 2
  {
    id: "recipe", part: "major", title: "The recipe",
    body: `<p class="lead">A major scale picks 7 of the 12 notes, always with the same pattern of steps:</p>
      <div class="key-idea"><b>Tone, Tone, Semitone, Tone, Tone, Tone, Semitone</b><br>On one string: 2, 2, 1, 2, 2, 2, 1 frets</div>
      <p>Build it yourself. Press Start to hear C (fifth string, fret 3), then use the recipe to find each next note.</p>`,
    vis(el, api) {
      const st = oneString({ open: 45, from: 0, to: 15, arcs: [], aria: "The A string, open to fret 15" });
      const rc = recipeChips();
      const msg = H("p", { class: "msg" });
      let pos, k, marks, arcs;
      // Nothing to press until the student has heard the 1: Start plays C,
      // then each step plays the note it came from and the note it lands on,
      // so every step is heard as a step from somewhere.
      const startBtn = playBtn("Start: hear C, the 1", () => {
        Sound.note(48); st.now(3); setTimeout(() => st.now(null), 600);
        startBtn.hidden = true; steps.hidden = false;
        msg.className = "msg"; msg.textContent = "That's C, the 1. What's the first step?";
      });
      const soFar = () => {
        const frets = [3].concat(arcs.map(a => a[1]));
        Sound.run(frets.map(f => 45 + f), 0.42, i => st.now(i < 0 ? null : frets[i]));
      };
      const tone = pill("Tone: +2 frets", () => step(2), "on");
      const semi = pill("Semitone: +1 fret", () => step(1), "on");
      const steps = controls(tone, semi, playBtn("Play from C", soFar), pill("Start again", () => reset()));
      const reset = () => {
        pos = 3; k = 0; marks = { 3: { cls: "root", text: "1" } }; arcs = [];
        st.mark(marks); st.arcs(arcs); rc.progress(0);
        Sound.stop();
        startBtn.hidden = false; steps.hidden = true;
        tone.disabled = semi.disabled = false;
        msg.className = "msg"; msg.textContent = "Press Start to hear the note you begin on.";
      };
      const step = n => {
        if (k >= 7) return;
        if (n !== MAJOR[k]) {
          msg.className = "msg bad";
          msg.textContent = `Not that one. Look at the recipe: step ${k + 1} is a ${MAJOR[k] === 2 ? "tone (2 frets)" : "semitone (1 fret)"}.`;
          return;
        }
        const from = pos;
        arcs.push([pos, pos + n, stepName(n), n === 1]);
        pos += n; k++;
        marks[pos] = { cls: k === 7 ? "root" : "scale", text: String(k + 1) };
        st.mark(marks); st.arcs(arcs); rc.progress(k);
        if (k === 7) {
          rc.all();
          tone.disabled = semi.disabled = true;
          msg.className = "msg good";
          msg.textContent = "That's C major: C D E F G A B C. Listen.";
          Sound.run(MAJ_SEMIS.map(s => 48 + s), 0.45, i => st.now(i < 0 ? null : 3 + MAJ_SEMIS[i]));
          api.pass();
        } else {
          Sound.run([45 + from, 45 + pos], 0.45, i => st.now(i < 0 ? null : i === 0 ? from : pos));
          msg.className = "msg";
          msg.textContent = `${SHARP[(45 + from) % 12]} to ${SHARP[(45 + pos) % 12]}: that's note ${k + 1}. Next step?`;
        }
      };
      reset();
      el.append(vis(H("div", { class: "scroll-x" }, st.el), rc.el,
        controls(startBtn), steps,
        msg));
    },
    check: { custom: true, q: "Build the whole scale above to open the next page." },
    qs: [
      { q: "Is there a trick to remember the pattern?", a: "<p>Say it in two groups: <b>tone, tone, semitone</b>, then <b>tone, tone, tone, semitone</b>. Two tones, then three. In frets: 2 2 1, 2 2 2 1.</p><p>There's another neat trick on the last page.</p>" },
      { q: "Why that pattern and not another one?", a: "<p>Short answer: it's the set of notes you get by stacking one of the sweetest-sounding gaps in music, and it gives a strong feeling of home. The full story is in Part 3.</p>", go: "history", goLabel: "Tell me the story" },
      { q: "Why does it land on only the white keys?", a: "<p>Because the white keys were laid out to be exactly this scale, starting from C. Pianos were built around the major scale, not the other way round.</p>" },
      { q: "Do I always have to start on C?", a: "<p>No. You can start the recipe on any note, which you'll do in a few pages.</p>" }
    ]
  },
  {
    id: "degrees", part: "major", title: "Degrees: counting notes, not frets",
    body: `<p class="lead">We number the notes of the scale 1 to 7. These numbers are called <b>degrees</b>. The 1 is home (also called the root or tonic).</p>
      <p>This is the part that trips most people up. <b>The 3rd is the third note of the scale. It is not three frets up.</b> Degrees count notes in the scale. Semitones count frets.</p>`,
    vis(el) {
      const names = Array.from({ length: 13 }, (_, i) => SHARP[i % 12]);
      const inScale = new Set(MAJ_SEMIS);
      const msg = H("p", { class: "msg" }, "Tap a degree.");
      const rowN = H("div", { class: "ruler" }), rowD = H("div", { class: "ruler" }), rowS = H("div", { class: "ruler" });
      const semEls = [], degEls = [];
      for (let i = 0; i <= 12; i++) {
        rowN.append(H("div", { class: "c nm" + (inScale.has(i) ? " sc" : "") }, names[i]));
        const d = MAJ_SEMIS.indexOf(i);
        if (d >= 0) {
          const b = H("button", { class: "c deg" + (d === 0 || d === 7 ? " root" : ""), "aria-label": `Degree ${d + 1}` }, H("i", {}, String(d + 1)));
          b.addEventListener("click", () => pick(d));
          degEls[d] = b; rowD.append(b);
        } else rowD.append(H("div", { class: "c" }));
        const sc = H("div", { class: "c sem" }, String(i));
        semEls.push(sc); rowS.append(sc);
      }
      const ORD = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];
      function pick(d) {
        const n = MAJ_SEMIS[d];
        degEls.forEach((b, j) => b && b.classList.toggle("sel", j === d));
        semEls.forEach((c, j) => c.classList.toggle("in", j > 0 && j <= n));
        if (d === 0) msg.innerHTML = "The 1st is home: 0 frets from itself.";
        else if (d === 7) msg.innerHTML = "The 8th is the 1 again, an octave up: <b>12</b> frets above the 1.";
        else msg.innerHTML = `The <b>${ORD[d]}</b> is the ${ORD[d]} note of the scale, but it's <b>${n}</b> frets above the 1.`;
        Sound.run([60, 60 + n], 0.55);
      }
      el.append(vis(
        H("div", { class: "ruler" }, H("div", { class: "c lbl" }, "Note names (C major)")), rowN,
        H("div", { class: "ruler" }, H("div", { class: "c lbl" }, "Degree")), rowD,
        H("div", { class: "ruler" }, H("div", { class: "c lbl" }, "Frets (semitones) above the 1")), rowS,
        msg));
    },
    check: {
      q: "In a major scale, how many frets above the 1 is the 3rd?", opts: ["3", "4", "5"], a: 1,
      hint: "From 1 to 2 is a tone, and from 2 to 3 is another tone. How many frets is that?",
      why: "Four. 1 to 2 is a tone (2 frets) and 2 to 3 is another tone (2 frets): 2 + 2 = 4."
    },
    qs: [
      { q: "If it's called the 3rd, why isn't it 3 frets up?", a: "<p>\"Third\" means the third note you land on, counting the 1 as the first. To get there you take two steps, and both are tones: 2 + 2 = 4 frets.</p><p>Think of a staircase where some steps are taller than others. The 3rd step isn't always 3 metres up.</p>" },
      { q: "Is \"the 2nd\" the same as \"the second fret\"?", a: "<p>No, and it's easy to mix them up. The 2nd is a note of the scale. The second fret is a place on the neck. The 2nd of C major is D, which is 2 frets above C, but only by coincidence. The 4th is 5 frets above, the 5th is 7 above.</p>" },
      { q: "Why do we start counting at 1, not 0?", a: "<p>Degrees are names for positions, like 1st, 2nd and 3rd place in a race. There's no 0th place, so home is 1.</p>" },
      { q: "What does \"major 3rd\" or \"perfect 5th\" mean?", a: "<p>Those are names for <b>distances</b> (intervals), taken from the degrees. The distance from 1 up to the 3rd of a major scale is called a major 3rd: 4 semitones. From 1 to the 5th is a perfect 5th: 7 semitones.</p><p>2nd = 2 frets · 3rd = 4 · 4th = 5 · 5th = 7 · 6th = 9 · 7th = 11 · octave = 12.</p>" },
      { q: "Is the 8th a new note?", a: "<p>No. It's the 1 again, an octave higher. We usually just call it 1 (or 8 when counting up the scale).</p>" }
    ]
  },
  {
    id: "semitones", part: "major", title: "Where the semitones live",
    body: `<p class="lead">In every major scale, the two semitones fall in the same places: <b>between 3 and 4</b>, and <b>between 7 and 8</b>. Every other step is a tone.</p>
      <p>Those two small steps are what give the major scale its sound.</p>`,
    vis(el) {
      const st = stairs({ names: C_NAMES });
      el.append(vis(H("div", { class: "scroll-x" }, st.el),
        controls(
          playBtn("The scale", () => Sound.run(MAJ_SEMIS.map(s => 60 + s), 0.45, i => st.now(i))),
          playBtn("3 to 4", () => Sound.run([64, 65], 0.6, i => st.now(i < 0 ? null : 2 + i))),
          playBtn("7 to 8", () => Sound.run([71, 72], 0.6, i => st.now(i < 0 ? null : 6 + i))),
          playBtn("1 to 2", () => Sound.run([60, 62], 0.6, i => st.now(i < 0 ? null : i)))),
        cap("Each faint line is one semitone. A tone (blue) climbs two lines; a semitone (orange) climbs just one. Compare 3 to 4 with 1 to 2.")));
    },
    check: {
      q: "Between which degrees are the semitones in a major scale?",
      opts: ["1–2 and 5–6", "2–3 and 6–7", "3–4 and 7–8"], a: 2,
      hint: "Look for the two small steps on the staircase.",
      why: "3–4 and 7–8. In C major, that's E to F and B to C."
    },
    qs: [
      { q: "Why is there only a semitone between the 3rd and the 4th?", a: "<p>Because that's where the recipe puts it: T T <b>S</b> T T T <b>S</b>. In C major the 3rd and 4th are E and F, the two letters with no note between them.</p><p>That close step matters. The 4th sits right on top of the 3rd and tends to fall back down onto it, which gives melodies a gentle pull.</p>", go: "history", goLabel: "Where did the recipe come from?" },
      { q: "Why does the 7th sound like it wants to go up?", a: "<p>The 7th sits just one semitone below home. It's so close that your ear expects it to rise and land on the 1. Musicians call it the <b>leading note</b>, because it leads you home. Play 7 to 8 above and listen for the \"arriving\" feeling.</p>" },
      { q: "Do all scales have the semitones in these places?", a: "<p>No. That's what makes a major scale a major scale. The minor scale moves them, and you'll meet it in Part 5.</p>" }
    ]
  },
  {
    id: "keys", part: "major", title: "Same recipe, any starting note",
    body: `<p class="lead">You can start the recipe on any of the 12 notes. Wherever you start, the scale takes that note's name: start on G and you're playing <b>G major</b>.</p>
      <p>To keep the recipe, most keys need a sharp or a flat or two. That's all a key signature is.</p>`,
    vis(el) {
      const roots = ["C", "G", "D", "A", "E", "F", "B♭"];
      const p = piano({ from: 60, to: 84, arcs: [], aria: "Piano keys showing the chosen major scale" });
      const rc = recipeChips(); rc.all();
      const rowBox = H("div");
      const msg = H("p", { class: "cap" });
      let mids = [];
      function show(root) {
        const names = spell(root);
        let r = pcOf(root); if (r < 0) r += 12;
        const start = 60 + r;
        mids = MAJ_SEMIS.map(s => start + s);
        const marks = {};
        mids.forEach((m, i) => marks[m] = { cls: i === 0 || i === 7 ? "root" : "scale", text: i + 1 });
        p.mark(marks);
        p.arcs(mids.slice(1).map((m, i) => [mids[i], m, stepName(m - mids[i]), m - mids[i] === 1]));
        const nr = noteRow(names.concat(names[0]).map((n, i) => ({ name: n, small: i + 1, cls: i === 0 || i === 7 ? "root" : (n.length > 1 ? "low" : "in") })));
        rowBox.textContent = ""; rowBox.append(nr.el);
        const acc = names.filter(n => n.length > 1);
        msg.innerHTML = acc.length ? `${root} major needs ${acc.join(", ")} to keep the recipe. They're shown in purple.` : "C major is the only major key with no sharps or flats.";
      }
      show("C");
      el.append(vis(choice(roots, 0, (i, r) => { show(r); Sound.run(mids, 0.4, j => p.now(j < 0 ? null : mids[j])); }, "Starting note"),
        H("div", { class: "scroll-x", style: "margin-top:12px" }, p.el), rc.el, rowBox, msg,
        controls(playBtn("Play it", () => Sound.run(mids, 0.42, j => p.now(j < 0 ? null : mids[j]))))));
    },
    check: {
      q: "In G major, is the 7th note F or F♯?", opts: ["F", "F♯"], a: 1,
      hint: "The 6th of G major is E. From 6 to 7 the recipe wants a tone. Is E to F a tone?",
      why: "F♯. The 6th is E, and 6 to 7 must be a tone. E to F is only a semitone, so F is raised to F♯. Then F♯ to G is the semitone that 7 to 8 needs."
    },
    qs: [
      { q: "Why does G major need an F♯?", a: "<p>Count it out: G A B C D E, then the recipe wants a tone from E. E to F is only a semitone, so we use F♯. F♯ to G is then the final semitone. Recipe kept.</p>" },
      { q: "Why is the 4th of F major B♭ and not A♯?", a: "<p>Every major scale uses each letter once. F major already has an A (its 3rd), so the next note must be some kind of B. That makes it B♭.</p>", go: "names", goLabel: "More on note names" },
      { q: "Does every key sound the same, just higher or lower?", a: "<p>Yes, the pattern of the scale is identical in every key, so a tune sounds like the same tune in any key. That's why you can move a song to a key that suits your voice.</p>" },
      { q: "How many major keys are there?", a: "<p>Twelve sounds, one for each starting note. A few have two names, like F♯ major and G♭ major, which sound the same.</p>" }
    ]
  },
  {
    id: "guitar", part: "major", title: "The major scale on the guitar",
    body: `<p class="lead">There are two good ways to see the scale on the neck.</p>
      <p><b>Along one string</b> shows the recipe as distances: 2 2 1 2 2 2 1 frets. <b>In one position</b> gives you a shape your hand can play without moving, and you can slide it anywhere.</p>`,
    vis(el) {
      const box = H("div");
      let labels = "deg", view = 0, root = 3;
      const ctl = H("div");
      const run = H("div", { class: "controls" });
      function draw() {
        box.textContent = ""; ctl.textContent = ""; run.textContent = "";
        if (view === 0) {
          const st = oneString({ open: 45, from: 0, to: 15, arcs: [], aria: "C major along the A string" });
          const names = spell("C");
          const marks = {};
          MAJ_SEMIS.forEach((s, i) => marks[3 + s] = { cls: i % 7 === 0 ? "root" : "scale", text: labels === "deg" ? i + 1 : names[i % 7] });
          st.mark(marks);
          st.arcs(MAJ_SEMIS.slice(1).map((s, i) => [3 + MAJ_SEMIS[i], 3 + s, String(s - MAJ_SEMIS[i]), s - MAJ_SEMIS[i] === 1]));
          box.append(H("div", { class: "scroll-x" }, st.el), cap("C major on the fifth string, from fret 3 to fret 15. The numbers above are how many frets each step moves."));
          run.append(playBtn("Play it", () => Sound.run(MAJ_SEMIS.map(s => 48 + s), 0.42, i => st.now(i < 0 ? null : 3 + MAJ_SEMIS[i]))));
        } else {
          const nk = neck({ from: 0, to: 12 });
          const pc = (4 + root) % 12, key = KEYNAME[pc], names = spell(key);
          const shape = [[0, 0], [0, 2], [1, -1], [1, 0], [1, 2], [2, -1], [2, 1], [2, 2]];
          const notes = shape.map(([s, d], i) => ({ s, f: root + d, cls: i % 7 === 0 ? "root" : "scale", text: labels === "deg" ? i + 1 : names[i % 7] }));
          nk.mark(notes);
          box.append(H("div", { class: "scroll-x" }, nk.el), cap(`${key} major, one octave from the sixth string. Fingers: 2 4 on the sixth string, 1 2 4 on the fifth, 1 3 4 on the fourth.`));
          ctl.append(controls(H("span", { class: "lab" }, "Move the shape"),
            pill("Down a fret", () => { if (root > 1) { root--; draw(); } }),
            pill("Up a fret", () => { if (root < 10) { root++; draw(); } }),
            H("span", { class: "lab" }, `1 at fret ${root}: ${key} major`)));
          run.append(playBtn("Play it", () => Sound.run(notes.map(n => TUNING[n.s] + n.f), 0.42, i => i < 0 ? nk.now(null) : nk.now(notes[i].s, notes[i].f))));
        }
      }
      el.append(vis(
        choice(["Along one string", "In one position"], 0, i => { view = i; draw(); }, "View"),
        H("div", { style: "margin-top:12px" }, box), ctl, run,
        choice(["Show degrees", "Show note names"], 0, i => { labels = i ? "name" : "deg"; draw(); }, "Labels")));
      draw();
    },
    check: {
      q: "Play the shape with its 1 at fret 5 on the sixth string. Which major scale is it?", opts: ["G major", "A major", "B major"], a: 1,
      hint: "Which note is at fret 5 on the low E string? Try moving the shape in the picture.",
      why: "A major. The 1 is A (fret 5 on the low E string), so the whole shape is A major."
    },
    qs: [
      { q: "Why can I move the shape anywhere?", a: "<p>The shape holds the recipe. Slide it and every gap stays exactly the same, so you get the major scale of whatever note the 1 lands on.</p>" },
      { q: "Why does the pattern change when it crosses to the next string?", a: "<p>Neighbouring strings are 5 frets apart (except G to B, which is 4). So the next string already starts several notes further up the scale. The fingering rearranges, but the notes still follow the recipe.</p>" },
      { q: "Should I learn it on one string or as a shape?", a: "<p>Both. One string shows the distances clearly, which is the understanding. The shape is what you'll actually play with. Start on one string, then learn the shape, saying the numbers out loud.</p>" },
      { q: "Is this the same as the pentatonic scale?", a: "<p>Not quite. The major pentatonic is the major scale with the 4th and 7th left out: 1 2 3 5 6. Those are the two notes that sit a semitone from their neighbours, which is why the pentatonic is so hard to play a wrong note in.</p>" }
    ]
  },

  // ---------------------------------------------------------------- Part 3
  {
    id: "bright", part: "why", title: "Why does it sound bright?",
    body: `<p class="lead">People often call the major scale happy or bright. A lot of that comes from the <b>3rd</b>: it sits 4 semitones above home.</p>
      <p>Lower the 3rd by just one semitone and the whole mood changes. Try it.</p>`,
    vis(el) {
      const st = oneString({ open: 45, from: 3, to: 10, aria: "C to G on the A string" });
      const show = low => st.mark({ 3: { cls: "root", text: "1" }, [low ? 6 : 7]: { cls: low ? "low" : "scale", text: low ? "♭3" : "3" }, 10: { cls: "scale", text: "5" } });
      show(false);
      const tune = low => [48, 50, low ? 51 : 52, 53, 55, low ? 51 : 52, 48];
      const fretOf = m => m - 45;
      el.append(vis(H("div", { class: "scroll-x" }, st.el),
        controls(H("span", { class: "lab" }, "3rd 4 frets up"),
          playBtn("Chord", () => { show(false); Sound.chord([48, 52, 55]); }),
          playBtn("Tune", () => { show(false); const t = tune(false); Sound.run(t, 0.38, i => st.now(i < 0 ? null : fretOf(t[i]))); })),
        controls(H("span", { class: "lab" }, "3rd lowered to 3 frets"),
          playBtn("Chord", () => { show(true); Sound.chord([48, 51, 55]); }),
          playBtn("Tune", () => { show(true); const t = tune(true); Sound.run(t, 0.38, i => st.now(i < 0 ? null : fretOf(t[i]))); })),
        cap("Only one note moves, by one fret. Everything else stays the same.")));
    },
    check: {
      q: "Play both versions. What happens when the 3rd is lowered by a semitone?",
      opts: ["It sounds darker or sadder", "It sounds higher", "Nothing changes"], a: 0,
      hint: "Play the two chords one after the other and listen to the mood.",
      why: "It sounds darker. That lowered 3rd is the heart of the minor sound, which you'll meet in Part 5."
    },
    qs: [
      { q: "Is it really happy, or do we just learn that?", a: "<p>Both. The notes of a major chord fit together very smoothly, so it sounds settled and bright. But calling it \"happy\" is partly something we learn from the music we grow up with. Lots of sad songs are in major keys.</p>" },
      { q: "Can a song in a major key sound sad?", a: "<p>Yes. Speed, rhythm, the words and which chords get the most time all change the mood. The scale is the paint, not the whole picture.</p>" },
      { q: "Why does the 1 feel like home?", a: "<p>The other notes lean towards it. The 7th sits a semitone below and pulls upwards, the 4th leans down onto the 3rd, and the 5th points back to 1. When a tune lands on 1, all that tension settles.</p>" }
    ]
  },
  {
    id: "history", part: "why", title: "Where did the major scale come from?",
    body: `<p class="lead">The story goes back about 2,500 years. Thinkers in ancient Greece, Pythagoras most famously, noticed that a string two-thirds the length of another sounds especially good with it. That gap is a <b>fifth</b>: 7 frets on the guitar.</p>
      <p>Stack fifths one on top of another, starting from F, and something neat happens. Try it.</p>`,
    vis(el) {
      const chain = [5, 0, 7, 2, 9, 4, 11];        // F C G D A E B
      const R = 108, cx = 150, cy = 140;
      const svg = S("svg", { viewBox: "0 0 300 280", role: "img", "aria-label": "Twelve notes in a circle" });
      const pt = pc => { const a = (pc / 12) * Math.PI * 2 - Math.PI / 2; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
      const gL = S("g"), gD = S("g");
      svg.append(S("circle", { cx, cy, r: R, fill: "none", class: "arc" }), gL, gD);
      let k = 0, ordered = false;
      function draw() {
        gL.textContent = ""; gD.textContent = "";
        for (let i = 1; i < k; i++) {
          const [x1, y1] = pt(chain[i - 1]), [x2, y2] = pt(chain[i]);
          gL.append(S("line", { x1, y1, x2, y2, class: "arc", "stroke-dasharray": ordered ? "4 5" : "" }));
        }
        if (ordered) {
          const sc = [0, 2, 4, 5, 7, 9, 11];
          sc.forEach((pc, i) => { const [x1, y1] = pt(pc), [x2, y2] = pt(sc[(i + 1) % 7]); gL.append(S("line", { x1, y1, x2, y2, class: "arc semi" })); });
        }
        for (let pc = 0; pc < 12; pc++) {
          const [x, y] = pt(pc), idx = chain.indexOf(pc), on = idx >= 0 && idx < k;
          if (on) gD.append(dot(x, y, 17, { cls: ordered ? (pc === 0 ? "root" : "scale") : (idx === k - 1 ? "hot" : "scale"), text: ordered ? [0, 2, 4, 5, 7, 9, 11].indexOf(pc) + 1 : SHARP[pc] }, 14));
          else { gD.append(S("circle", { cx: x, cy: y, r: 13, class: "ghost-dot" })); gD.append(S("text", { x, y: y + 0.5, class: "ghost-text" }, SHARP[pc])); }
        }
      }
      const msg = H("p", { class: "msg" });
      const addBtn = playBtn("Add a fifth", () => {
        if (k >= 7) return;
        k++; draw();
        // F3 upwards in fifths, folded down an octave when it climbs too high
        let m = 53; const ms = [53];
        for (let i = 1; i < k; i++) { m += 7; if (m > 67) m -= 12; ms.push(m); }
        if (k > 1) Sound.run([ms[k - 2], ms[k - 1]], 0.5); else Sound.note(53);
        const sofar = chain.slice(0, k).map(pc => SHARP[pc]).join(" ");
        msg.className = "msg";
        msg.textContent = k === 1 ? "Start on F." : k < 7 ? `A fifth above gives ${SHARP[chain[k - 1]]}. So far: ${sofar}` : `Seven notes: ${sofar}. One more fifth would give F♯, a black key, so stop here.`;
        if (k === 7) { addBtn.hidden = true; orderBtn.hidden = false; }
      });
      const orderBtn = playBtn("Put them in order from C", () => {
        ordered = true; draw();
        msg.className = "msg good";
        msg.textContent = "C D E F G A B: the major scale. Stacking fifths gives you exactly these seven notes.";
        Sound.run(MAJ_SEMIS.map(s => 60 + s), 0.42);
      });
      orderBtn.hidden = true;
      const again = pill("Start again", () => { k = 0; ordered = false; draw(); addBtn.hidden = false; orderBtn.hidden = true; msg.textContent = ""; });
      draw();
      el.append(vis(H("div", { style: "max-width:340px;margin:0 auto" }, svg), controls(addBtn, orderBtn, again), msg));
      el.append(H("ul", { class: "timeline" },
        H("li", {}, H("b", {}, "About 500 BC"), H("span", {}, "Pythagoras and his followers study how string lengths make pleasing sounds.")),
        H("li", {}, H("b", {}, "About 1030"), H("span", {}, "Guido of Arezzo, a monk, teaches singers with the syllables ut re mi fa sol la, taken from the first words of each line of a hymn. Ut later became Do, and Ti was added.")),
        H("li", {}, H("b", {}, "1547"), H("span", {}, "Glarean, a Swiss scholar, gives this scale a name: the Ionian mode.")),
        H("li", {}, H("b", {}, "1600s–1700s"), H("span", {}, "Major and minor keys become the basis of Western music, from Bach onwards.")),
        H("li", {}, H("b", {}, "1700s–1800s"), H("span", {}, "Equal temperament spreads: all 12 semitones are made exactly the same size, so you can play in any key. That's why guitar frets work in every key."))
      ));
    },
    check: {
      q: "Which gap were the notes of the major scale stacked from?", opts: ["A semitone", "A third", "A fifth"], a: 2,
      hint: "Look back at the circle: each new note was 7 frets above the last.",
      why: "A fifth, 7 semitones. Stack six of them from F and you get all seven notes of the major scale."
    },
    qs: [
      { q: "Why start stacking from F?", a: "<p>You can start anywhere and you'll always get a major scale. Starting from F happens to give the one with no sharps or flats: C major. Start from C instead and you get C G D A E B F♯, which is G major.</p>" },
      { q: "What happens if you keep stacking fifths?", a: "<p>You get the black keys, one at a time: F♯, C♯, G♯, and so on. After twelve fifths you're back where you started. That loop is called the <b>circle of fifths</b>, and it's the map of all the keys.</p>" },
      { q: "Did every culture use this scale?", a: "<p>No. Indian ragas, Arabic maqam and Indonesian gamelan use different scales, some with notes in between our semitones. The five-note pentatonic scale turns up all over the world, though, and it's hidden inside the major scale.</p>" },
      { q: "Did Pythagoras really invent it?", a: "<p>Probably not single-handedly. The stories about him were written down long after he lived, and other ancient peoples knew about fifths too. But the idea of building notes from simple string lengths is very old, and his name stuck to it.</p>" }
    ]
  },

  // ---------------------------------------------------------------- Part 4
  {
    id: "chords", part: "chords", title: "Chords: stacking every other note",
    body: `<p class="lead">Chords come straight out of the scale. Pick a note, skip one, take the next, skip one, take the next. Those three notes are a chord, called a <b>triad</b>.</p>
      <p>Start on 1 and you get 1, 3 and 5. In C major that's C, E and G: the C major chord.</p>`,
    vis(el) {
      const names = ["C", "D", "E", "F", "G", "A", "B"];
      const cells = Array.from({ length: 13 }, (_, i) => ({ name: names[i % 7], small: (i % 7) + 1 }));
      const nr = noteRow(cells);
      const msg = H("p", { class: "msg" });
      const ORD = ["1", "2", "3", "4", "5", "6", "7"];
      function pick(d) {
        const idx = [d, d + 2, d + 4];
        nr.els.forEach((e, i) => { e.className = "n" + (i === d ? " root" : idx.includes(i) ? " in" : ""); });
        const mids = idx.map(i => 60 + MAJ_SEMIS[i % 7] + 12 * Math.floor(i / 7));
        const q = mids[1] - mids[0] === 4 ? (mids[2] - mids[1] === 3 ? "major" : "") : (mids[2] - mids[1] === 4 ? "minor" : "diminished");
        const nm = idx.map(i => names[i % 7]);
        msg.className = "msg";
        msg.innerHTML = `Degrees ${idx.map(i => (i % 7) + 1).join(", ")} → ${nm.join(" ")}: <b>${names[d]} ${q}</b>`;
        Sound.chord(mids);
      }
      el.append(vis(nr.el,
        choice(ORD.map(d => "Chord on " + d), -1, i => pick(i), "Chord"),
        msg, cap("The scale is written twice so that chords near the top have notes to reach. Tap a button to build and hear each chord.")));
    },
    check: {
      q: "Which notes make the chord on 2 in C major?", opts: ["D E F", "D F A", "D F♯ A"], a: 1,
      hint: "Start on D, skip one, take one, skip one, take one. And C major has no sharps.",
      why: "D F A: the 2nd, 4th and 6th notes of the scale. That's D minor."
    },
    qs: [
      { q: "Why skip a note? Why not use notes next to each other?", a: "<p>Neighbouring notes rub against each other. Play D and E together and it sounds crunchy. Skipping one gives gaps of 3 or 4 semitones, which blend.</p>" },
      { q: "A C chord on guitar uses five or six strings. How is that three notes?", a: "<p>An open C chord is C E G C E: still only three different notes, some of them doubled in different octaves. Every major or minor chord you strum is just a 1, 3 and 5.</p>" },
      { q: "Why is it called a triad?", a: "<p><i>Tri</i> means three, as in tricycle and triangle. A triad is a chord of three different notes.</p>" }
    ]
  },
  {
    id: "chordtypes", part: "chords", title: "Major, minor and the odd one out",
    body: `<p class="lead">Measure the first gap in each chord. <b>4 semitones</b> makes a major chord. <b>3 semitones</b> makes a minor chord.</p>
      <p>In every major key the pattern is the same: <b>Major, minor, minor, Major, Major, minor, diminished</b>.</p>`,
    vis(el) {
      const RN = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
      const FN = ["home", "away", "home", "away", "tension", "home", "tension"];
      const grid = H("div", { class: "chords" });
      function show(key) {
        grid.textContent = "";
        const names = spell(key), base = 48 + pcOf(key);
        RN.forEach((rn, d) => {
          const idx = [d, d + 2, d + 4];
          const mids = idx.map(i => base + MAJ_SEMIS[i % 7] + 12 * Math.floor(i / 7));
          const g1 = mids[1] - mids[0], g2 = mids[2] - mids[1];
          const suffix = g1 === 4 ? "" : g2 === 4 ? "m" : "dim";
          const card = H("button", { class: "chordcard " + FN[d] },
            H("span", { class: "rn" }, rn), H("span", { class: "nm" }, names[d] + suffix), H("span", { class: "q" }, `${g1} + ${g2}`));
          card.addEventListener("click", () => { grid.querySelectorAll(".sel").forEach(x => x.classList.remove("sel")); card.classList.add("sel"); Sound.chord(mids.concat(mids[0] + 12)); });
          grid.append(card);
        });
      }
      show("C");
      el.append(vis(choice(["C", "G", "D", "A", "E", "F"], 0, (i, k) => show(k), "Key"),
        H("div", { style: "margin-top:12px" }, grid),
        H("div", { class: "legend" },
          H("span", {}, H("i", { style: "background:var(--moss)" }), "Home"),
          H("span", {}, H("i", { style: "background:var(--amber)" }), "Away"),
          H("span", {}, H("i", { style: "background:var(--clay)" }), "Tension")),
        cap("Tap a chord to hear it. The small numbers are the two gaps in semitones. Change the key: the pattern never moves.")));
    },
    check: {
      q: "In any major key, the chord on 6 is…", opts: ["major", "minor", "diminished"], a: 1,
      hint: "Major, minor, minor, Major, Major, …",
      why: "Minor. In C it's A minor, in G it's E minor. Its first gap is 3 semitones."
    },
    qs: [
      { q: "Why are songs in G so often G, C, D and Em?", a: "<p>They're chords I, IV, V and vi of G major: the three major chords plus the most-used minor one. Thousands of songs use just those four.</p>" },
      { q: "What are the Roman numerals for?", a: "<p>They let you talk about chords in any key at once. \"I, IV, V\" means C F G in C major, and G C D in G major. Capitals are major chords, lower case are minor.</p>" },
      { q: "What does the little circle on vii mean?", a: "<p>Diminished. Both of its gaps are 3 semitones, which makes it tense and unstable. Pop songs often skip it.</p>" },
      { q: "What do Home, Away and Tension mean?", a: "<p>They describe what each chord does. <b>Home</b> chords feel settled. <b>Away</b> chords move you somewhere else. <b>Tension</b> chords want to go back home, especially V. Lots of songs go home, away, tension, home.</p>" }
    ]
  },

  // ---------------------------------------------------------------- Part 5
  {
    id: "minor", part: "minor", title: "The minor scale",
    body: `<p class="lead">Play the same seven notes as C major, but start and finish on the 6th, A. A different note feels like home, and the mood turns darker. That's <b>A minor</b>.</p>
      <p>The notes haven't changed, but the semitones now fall in different places: <b>T S T T S T T</b>. Compared with the major scale that starts on the same note, the 3rd, 6th and 7th are each a semitone lower.</p>`,
    vis(el) {
      const VIEWS = [
        { label: "C major", root: "C", start: 60, steps: MAJOR, degs: ["1", "2", "3", "4", "5", "6", "7", "1"], text: "C major: home is C." },
        { label: "A minor (same notes)", root: "A", start: 69, steps: MINOR, degs: ["1", "2", "♭3", "4", "5", "♭6", "♭7", "1"], text: "A minor uses exactly the same notes as C major, starting from A. They're called <b>relative</b> keys." },
        { label: "C minor (same home)", root: "C", start: 60, steps: MINOR, degs: ["1", "2", "♭3", "4", "5", "♭6", "♭7", "1"], text: "C minor keeps C as home and lowers the 3rd, 6th and 7th. C major and C minor are called <b>parallel</b> keys." }
      ];
      const p = piano({ from: 60, to: 84, arcs: [], aria: "Piano keys showing the chosen scale" });
      const rcBox = H("div"), rowBox = H("div"), msg = H("p", { class: "cap" });
      let mids = [];
      function show(i) {
        const v = VIEWS[i], semis = cumulative(v.steps);
        mids = semis.map(s => v.start + s);
        const names = spell(v.root, v.steps);
        const marks = {};
        mids.forEach((m, j) => marks[m] = { cls: j % 7 === 0 ? "root" : v.degs[j].startsWith("♭") ? "low" : "scale", text: v.degs[j] });
        p.mark(marks);
        p.arcs(mids.slice(1).map((m, j) => [mids[j], m, stepName(m - mids[j]), m - mids[j] === 1]));
        const rc = recipeChips(v.steps); rc.all(); rcBox.textContent = ""; rcBox.append(rc.el);
        const nr = noteRow(names.concat(names[0]).map((n, j) => ({ name: n, small: v.degs[j], cls: j % 7 === 0 ? "root" : v.degs[j].startsWith("♭") ? "low" : "in" })));
        rowBox.textContent = ""; rowBox.append(nr.el);
        msg.innerHTML = v.text;
      }
      show(0);
      el.append(vis(choice(VIEWS.map(v => v.label), 0, i => { show(i); Sound.run(mids, 0.42, j => p.now(j < 0 ? null : mids[j])); }, "Scale"),
        H("div", { class: "scroll-x", style: "margin-top:12px" }, p.el), rcBox, rowBox, msg,
        controls(playBtn("Play it", () => Sound.run(mids, 0.42, j => p.now(j < 0 ? null : mids[j]))))));
    },
    check: {
      q: "A minor uses the same notes as which major scale?", opts: ["A major", "C major", "G major"], a: 1,
      hint: "A is the 6th note of which major scale?",
      why: "C major. Every major key has a relative minor that starts on its 6th: C major and A minor, G major and E minor."
    },
    qs: [
      { q: "If A minor and C major have the same notes, what's the difference?", a: "<p>Which note feels like home. A song in A minor keeps coming back to A and to the A minor chord. A song in C major keeps landing on C. Same notes, different centre of gravity.</p>" },
      { q: "What's the difference between relative and parallel minor?", a: "<p><b>Relative</b>: same notes, different home. C major and A minor.</p><p><b>Parallel</b>: same home, different notes. C major and C minor.</p>" },
      { q: "Why does minor sound sadder?", a: "<p>Mostly because of the ♭3: the 3rd is only 3 semitones above home instead of 4. You heard that on the \"Why does it sound bright?\" page.</p>", go: "bright", goLabel: "Hear it again" },
      { q: "How do I find the relative minor of any key?", a: "<p>Go to the 6th note of the major scale. Or, on the guitar, go down 3 frets from the root: G major → E minor, D major → B minor.</p>" },
      { q: "Are there other minor scales?", a: "<p>Yes. The harmonic and melodic minor scales raise the 7th again so it leads home more strongly. They're a story for another day. The one here is called the natural minor.</p>" }
    ]
  },

  // ---------------------------------------------------------------- Part 6
  {
    id: "remember", part: "end", title: "How to remember it all",
    body: `<p class="lead">Here's everything on one page.</p>`,
    vis(el) {
      el.append(H("div", { class: "mem" },
        H("div", {}, H("b", {}, "T T S T T T S"), H("span", {}, "The recipe. On one string: 2 2 1 2 2 2 1 frets.")),
        H("div", {}, H("b", {}, "Two matching halves"), H("span", {}, "1 2 3 4 goes tone, tone, semitone. So does 5 6 7 8. A tone joins the two halves.")),
        H("div", {}, H("b", {}, "Semitones at 3–4 and 7–8"), H("span", {}, "Every other step is a tone.")),
        H("div", {}, H("b", {}, "Degrees count notes"), H("span", {}, "Frets count semitones. The 3rd is 4 frets up, the 5th is 7.")),
        H("div", {}, H("b", {}, "Maj min min Maj Maj min dim"), H("span", {}, "The chords on 1 to 7, in every major key.")),
        H("div", {}, H("b", {}, "Relative minor = the 6th"), H("span", {}, "Same notes, new home. C major and A minor."))
      ));
      const halves = noteRow(["C", "D", "E", "F", "G", "A", "B", "C"].map((n, i) => ({ name: n, small: i + 1, cls: i < 4 ? "in" : "root" })));
      el.append(vis(halves.el,
        H("div", { class: "recipe", style: "justify-content:space-around" }, ...["T", "T", "S", "T", "T", "T", "S"].map((t, i) => H("span", { class: (t === "S" ? "s " : "t ") + "done", style: i === 3 ? "outline:2px dashed var(--mute)" : "" }, t))),
        controls(playBtn("First half", () => Sound.run([60, 62, 64, 65], 0.4)), playBtn("Second half", () => Sound.run([67, 69, 71, 72], 0.4))),
        cap("The two halves are the same shape: listen. The dashed T in the middle joins them.")));
      el.append(H("p", { html: "<b>Ways to practise it</b>" }),
        H("ol", { class: "practice" },
          H("li", {}, "Play C major along the fifth string from fret 3, saying the numbers out loud: \"one, two, three…\""),
          H("li", {}, "Play it again and sing Do Re Mi with it."),
          H("li", {}, "Start on a different fret and build the scale with only the recipe. Name the key you're in."),
          H("li", {}, "Play the one-position shape and stop on every 3rd. Then every 5th."),
          H("li", {}, "Strum the chords of G major in order: G Am Bm C D Em F♯dim G.")));
    },
    check: {
      q: "Which is the recipe of the major scale?", opts: ["T S T T S T T", "T T S T T T S", "T T T S T T S"], a: 1,
      hint: "Two tones, a semitone, then three tones and a semitone.",
      why: "T T S T T T S. (T S T T S T T is the minor scale.)"
    },
    qs: [
      { q: "What should I learn next?", a: "<p>Ask in your lesson. Good next steps are the major pentatonic scale, the chords of your favourite songs written as numbers, and the Ear Trainer, which uses the same numbers you've learned here.</p>" }
    ]
  },
  {
    id: "quiz", part: "end", title: "Test yourself",
    body: `<p class="lead">Eight questions on the whole journey. Get them all right to finish.</p>`,
    quiz: [
      { q: "How many different notes are there before the names repeat?", opts: ["7", "8", "12"], a: 2, why: "Twelve: seven letters plus five in-between notes." },
      { q: "A tone is how many frets?", opts: ["1", "2", "4"], a: 1, why: "Two frets. A semitone is one." },
      { q: "Which two pairs of letters have no note between them?", opts: ["A–B and D–E", "B–C and E–F", "C–D and F–G"], a: 1, why: "B–C and E–F." },
      { q: "The 5th of a major scale is how many frets above the 1?", opts: ["5", "7", "8"], a: 1, why: "Seven: T T S T is 2 + 2 + 1 + 2." },
      { q: "What is the 3rd of C major?", opts: ["D", "D♯", "E"], a: 2, why: "E. C is 1, D is 2, E is 3." },
      { q: "What is the 6th of D major?", opts: ["B", "B♭", "C♯"], a: 0, why: "B. D major is D E F♯ G A B C♯." },
      { q: "In a major key, the chord on 4 is…", opts: ["major", "minor", "diminished"], a: 0, why: "Major. In C it's F, in G it's C." },
      { q: "What is the relative minor of G major?", opts: ["G minor", "E minor", "A minor"], a: 1, why: "E minor: the 6th of G major is E." }
    ],
    check: { custom: true, q: "Answer every question correctly to finish." },
    qs: []
  },

  // ---------------------------------------------------------------- Side pages
  {
    id: "octave", detour: true, title: "What is an octave?",
    body: `<p class="lead">Fret 12 is exactly halfway along the string. When you press it, only half the string vibrates, so it vibrates <b>twice as fast</b>.</p>
      <p>Our ears hear "twice as fast" as the same note, only higher. That's an octave, and it's why both notes get the same name.</p>`,
    vis(el) {
      const L = 560, x0 = 20, y = 70;
      const svg = S("svg", { viewBox: "0 0 600 130", role: "img", "aria-label": "A guitar string with real fret spacing" });
      svg.append(S("rect", { x: x0, y: y - 26, width: L, height: 52, rx: 6, class: "board" }));
      for (let f = 1; f <= 19; f++) {
        const x = x0 + L * (1 - Math.pow(2, -f / 12));
        svg.append(S("line", { x1: x, y1: y - 26, x2: x, y2: y + 26, class: "fret" }));
        if ([3, 5, 7, 9, 12, 15, 17, 19].includes(f)) svg.append(S("text", { x: x - (x - (x0 + L * (1 - Math.pow(2, -(f - 1) / 12)))) / 2, y: y + 44, class: "fnum" }, f));
      }
      svg.append(S("line", { x1: x0, y1: y - 26, x2: x0, y2: y + 26, class: "nut" }));
      svg.append(S("line", { x1: x0, y1: y, x2: x0 + L, y2: y, class: "str" }));
      const mid = x0 + L / 2;
      svg.append(S("line", { x1: mid, y1: 18, x2: mid, y2: y + 26, class: "arc semi" }));
      svg.append(S("text", { x: x0 + L / 4, y: 28, class: "arclab" }, "half"));
      svg.append(S("text", { x: x0 + 3 * L / 4, y: 28, class: "arclab" }, "half"));
      svg.append(S("text", { x: mid, y: 12, class: "arclab semi" }, "fret 12"));
      el.append(vis(svg,
        controls(playBtn("Open A", () => Sound.note(45)), playBtn("Fret 12", () => Sound.note(57)), playBtn("Both together", () => Sound.chord([45, 57])), playBtn("All the way up", () => Sound.run([45, 47, 48, 50, 52, 53, 55, 57], 0.38))),
        cap("Real fret spacing. The frets get closer together as you go up, and fret 12 sits at the halfway point. Play both together: they blend almost into one sound.")));
    },
    qs: [
      { q: "Is it the same on every string?", a: "<p>Yes. Fret 12 is always halfway, so it's always the open string's note an octave higher.</p>" }
    ]
  },
  {
    id: "gaps", detour: true, title: "Why are B–C and E–F so close?",
    body: `<p class="lead">The letters came first. Long before pianos, musicians used seven notes, the ones you get by stacking fifths. In that set most gaps were tones, but two were semitones: <b>E to F</b> and <b>B to C</b>.</p>
      <p>Later, extra notes were squeezed into the bigger gaps so music could start from other notes. Those became the black keys. E–F and B–C were already a semitone apart, so there was no room for anything in between.</p>`,
    vis(el) {
      const whites = [60, 62, 64, 65, 67, 69, 71, 72];
      const p = piano({ from: 60, to: 72, arcs: whites.slice(1).map((m, i) => [whites[i], m, stepName(m - whites[i]), m - whites[i] === 1]) });
      el.append(vis(p.el, cap("Tones (T) have a black key in between. The two semitones (S) don't.")));
    },
    qs: [
      { q: "Do E♯ and B♯ exist?", a: "<p>Yes, as names. E♯ is the same sound as F, and B♯ is the same sound as C. They turn up in a few keys with lots of sharps, so that each letter is used only once. You'll rarely need them.</p>" }
    ]
  },
  {
    id: "names", detour: true, title: "Two names for one note",
    body: `<p class="lead">Every black key has two names. The note between C and D is <b>C♯</b> (C raised) or <b>D♭</b> (D lowered). Same sound, same fret.</p>
      <p>Which name you use depends on the scale. A major scale uses <b>each letter exactly once</b>, so the name that keeps the letters in order wins.</p>`,
    vis(el) {
      const p = piano({ from: 60, to: 72, labels: "all" });
      const good = noteRow(["F", "G", "A", "B♭", "C", "D", "E", "F"].map((n, i) => ({ name: n, small: i + 1, cls: i === 0 || i === 7 ? "root" : n.length > 1 ? "low" : "in" })));
      const bad = noteRow(["F", "G", "A", "A♯", "C", "D", "E", "F"].map((n, i) => ({ name: n, small: i + 1, cls: i === 3 ? "" : "" })));
      bad.els[3].style.textDecoration = "line-through";
      el.append(vis(p.el, cap("Tap a black key to hear it. Both names are the same sound.")),
        vis(H("p", { class: "cap", style: "margin:0 0 8px" }, "F major, spelled correctly: every letter once."), good.el,
          H("p", { class: "cap", style: "margin:14px 0 8px" }, "Spelled with A♯: two As and no B. Same sounds, but confusing to read."), bad.el));
    },
    qs: [
      { q: "So which keys use sharps and which use flats?", a: "<p>Keys going round the circle of fifths from C (G, D, A, E, B) use sharps. Keys going the other way (F, B♭, E♭, A♭) use flats. A key never mixes the two.</p>" }
    ]
  }
  ];

  // ======================================================================
  //                             THE PLAYER
  // ======================================================================
  const ORDER = SLIDES.filter(s => !s.detour).map(s => s.id);
  const BY = Object.fromEntries(SLIDES.map(s => [s.id, s]));
  const params = new URLSearchParams(location.search);
  const TEACHER = params.has("teacher");
  const STORE = "majorScale.v1";
  let state = { passed: [], at: "welcome" };
  try { Object.assign(state, JSON.parse(localStorage.getItem(STORE) || "{}")); } catch (e) {}
  const passed = new Set(state.passed);
  let current = state.at, returnTo = null, lastMain = "welcome";
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify({ passed: [...passed], at: current })); } catch (e) {} };

  // the furthest main page a student may open: up to and including the first unpassed one
  function furthest() {
    if (TEACHER) return ORDER.length - 1;
    for (let i = 0; i < ORDER.length; i++) if (!passed.has(ORDER[i])) return i;
    return ORDER.length - 1;
  }
  const stage = document.getElementById("stage");
  const nextBtn = document.getElementById("next"), backBtn = document.getElementById("back");

  function go(id, opts = {}) {
    if (!BY[id]) id = "welcome";
    if (opts.from) returnTo = opts.from;
    else if (!opts.keepReturn) returnTo = null;
    current = id; save();
    Sound.stop();
    if (!BY[id].detour) lastMain = id;
    history.replaceState(null, "", location.pathname + location.search + "#" + id);
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    const sl = BY[current];
    const idx = ORDER.indexOf(current);
    stage.textContent = "";
    const box = H("section", { class: "slide" });
    if (returnTo) {
      const back = BY[returnTo];
      box.append(H("button", { class: "go", style: "padding:0 0 8px;text-align:left", onclick: () => go(returnTo) }, `← Back to “${back.title}”`));
    }
    if (sl.detour) box.append(H("span", { class: "detour-flag" }, "A closer look"));
    else box.append(H("p", { class: "eyebrow" }, PARTS[sl.part]));
    box.append(H("h2", {}, sl.title), H("div", { html: sl.body }));
    const api = { pass: () => markPassed(sl.id), go: id => go(id, { from: current }) };
    if (sl.vis) sl.vis(box, api);
    if (sl.quiz) renderQuiz(box, sl);
    if (sl.qs && sl.qs.length) box.append(renderQs(sl));
    if (sl.check) box.append(renderCheck(sl));
    stage.append(box);

    document.getElementById("part").textContent = sl.detour ? "A closer look" : PARTS[sl.part];
    renderProgress();
    updateNav();
  }

  function renderQs(sl) {
    const wrap = H("div", { class: "qs" }, H("h3", {}, "Questions you might have"), H("p", { class: "hint" }, "Tap one to see the answer."));
    const list = H("div", { class: "qlist" });
    sl.qs.forEach(q => {
      const ans = H("div", { class: "ans", html: q.a, hidden: "" });
      if (q.go) ans.append(H("button", { class: "go", onclick: () => go(q.go, { from: current }) }, (q.goLabel || "Show me") + " →"));
      const item = H("div", { class: "q" });
      const b = H("button", { "aria-expanded": "false" }, q.q);
      b.addEventListener("click", () => { const open = ans.hidden; ans.hidden = !open; item.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open)); });
      item.append(b, ans);
      list.append(item);
    });
    wrap.append(list);
    return wrap;
  }

  function renderCheck(sl) {
    const c = sl.check, done = passed.has(sl.id);
    const box = H("div", { class: "check" + (done ? " passed" : ""), id: "check" });
    box.append(H("h3", {}, done ? "Check: done" : "Check"), H("p", { class: "cq" }, c.q));
    if (c.custom) return box;
    const why = H("p", { class: "why msg" });
    const opts = H("div", { class: "opts" });
    c.opts.forEach((o, i) => {
      const b = H("button", { class: "opt" }, o);
      if (done && i === c.a) b.classList.add("right");
      b.addEventListener("click", () => {
        if (i === c.a) {
          opts.querySelectorAll(".opt").forEach(x => x.classList.remove("wrong"));
          b.classList.add("right");
          why.className = "why msg good"; why.innerHTML = "Yes. " + c.why;
          box.classList.add("passed"); box.querySelector("h3").textContent = "Check: done";
          markPassed(sl.id);
        } else {
          b.classList.add("wrong");
          why.className = "why msg bad"; why.innerHTML = "Not quite. " + c.hint;
        }
      });
      opts.append(b);
    });
    box.append(opts, why);
    if (done) { why.className = "why msg good"; why.innerHTML = c.why; }
    return box;
  }

  function renderQuiz(box, sl) {
    const wrap = H("div", { class: "quiz" });
    const score = H("p", { class: "score" });
    const right = new Set(), firstTry = new Set(), tried = new Set();
    sl.quiz.forEach((q, qi) => {
      const fb = H("p", { class: "msg" });
      const opts = H("div", { class: "opts" });
      q.opts.forEach((o, i) => {
        const b = H("button", { class: "opt" }, o);
        b.addEventListener("click", () => {
          if (right.has(qi)) return;
          if (i === q.a) {
            b.classList.add("right"); right.add(qi);
            if (!tried.has(qi)) firstTry.add(qi);
            fb.className = "msg good"; fb.textContent = q.why;
            if (right.size === sl.quiz.length) {
              score.innerHTML = `Finished. You got ${firstTry.size} of ${sl.quiz.length} right first time. You now know more about how music works than most people who play it.`;
              markPassed(sl.id);
            }
          } else {
            tried.add(qi); b.classList.add("wrong");
            fb.className = "msg bad"; fb.textContent = "Not quite. Try another answer.";
          }
        });
        opts.append(b);
      });
      wrap.append(H("div", { class: "qq" }, H("p", { class: "cq", style: "font-weight:700;margin:0 0 8px" }, `${qi + 1}. ${q.q}`), opts, fb));
    });
    box.append(wrap, score);
    if (passed.has(sl.id)) score.textContent = "You've finished this before. Try it again any time.";
  }

  function markPassed(id) {
    if (!passed.has(id)) { passed.add(id); save(); }
    const box = document.getElementById("check");
    if (box) { box.classList.add("passed"); box.querySelector("h3").textContent = "Check: done"; }
    renderProgress(); updateNav();
  }

  function renderProgress() {
    const nav = document.getElementById("progress");
    nav.textContent = "";
    const far = furthest();
    let lastPart = null;
    ORDER.forEach((id, i) => {
      const sl = BY[id];
      if (lastPart && sl.part !== lastPart) nav.append(H("span", { class: "gap" }));
      lastPart = sl.part;
      const b = H("button", { "aria-label": `Page ${i + 1}: ${sl.title}`, title: sl.title });
      if (id === current) b.classList.add("now");
      else if (passed.has(id)) b.classList.add("done");
      else if (i <= far) b.classList.add("seen");
      if (i > far) b.disabled = true;
      else b.addEventListener("click", () => go(id));
      nav.append(b);
    });
  }

  function updateNav() {
    const sl = BY[current], idx = ORDER.indexOf(current);
    const count = document.getElementById("count");
    if (sl.detour || returnTo) {
      count.textContent = sl.detour ? "A closer look" : `Page ${idx + 1} of ${ORDER.length}`;
      backBtn.hidden = true;
      nextBtn.disabled = false;
      nextBtn.textContent = "Back to the lesson";
      return;
    }
    backBtn.hidden = false;
    backBtn.disabled = idx === 0;
    count.textContent = `Page ${idx + 1} of ${ORDER.length}`;
    if (idx === ORDER.length - 1) {
      nextBtn.textContent = passed.has(current) ? "Finished" : "Finish";
      nextBtn.disabled = true;
      return;
    }
    nextBtn.textContent = "Next";
    nextBtn.disabled = !(TEACHER || passed.has(current));
  }

  nextBtn.addEventListener("click", () => {
    const sl = BY[current];
    if (sl.detour || returnTo) { go(returnTo || lastMain); return; }
    if (nextBtn.disabled) return;
    const idx = ORDER.indexOf(current);
    if (idx < ORDER.length - 1) go(ORDER[idx + 1]);
  });
  backBtn.addEventListener("click", () => {
    const idx = ORDER.indexOf(current);
    if (idx > 0) go(ORDER[idx - 1]);
  });
  document.addEventListener("keydown", e => {
    if (e.target.closest("input, textarea")) return;
    if (e.key === "ArrowRight" && !nextBtn.disabled) nextBtn.click();
    if (e.key === "ArrowLeft" && !backBtn.hidden && !backBtn.disabled) backBtn.click();
  });

  // Footer: start again, and teacher mode note
  const teacher = document.getElementById("teacher");
  teacher.append(
    TEACHER ? "Teacher mode: every page is open. " : "Your place is saved on this device. ",
    H("button", { onclick: () => { if (confirm("Start again from the first page? Your ticks will be cleared.")) { passed.clear(); go("welcome"); } } }, "Start again"));

  // Where to begin: the address (#page), else where the student left off.
  const fromHash = location.hash.slice(1);
  let startAt = BY[fromHash] ? fromHash : current;
  if (!BY[startAt]) startAt = "welcome";
  const i0 = ORDER.indexOf(startAt);
  if (i0 > furthest()) startAt = ORDER[furthest()];
  go(startAt);

  // A link to another page (#id) while the app is open.
  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (!BY[id] || id === current) return;
    const i = ORDER.indexOf(id);
    go(i > furthest() ? ORDER[furthest()] : id);
  });

  // Warm up the recordings the first time the student touches anything.
  window.addEventListener("pointerdown", () => Sound.warm([45, 47, 48, 50, 52, 53, 55, 57, 60, 62, 64, 65, 67, 69, 71, 72]), { once: true });
})();
