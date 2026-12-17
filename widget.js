// Fidget widget: 1 tactile tap toy at a time on a dark studio console. The shuffle key moves to the next one, the red record lamp blinks when a tap lands.
// Eccentric: the dial spins a random angle and draws a tapering rainbow spiral, bubbles sometimes pop a neighbour, a switch sometimes drags another along, the shutter whirls a random amount and fires bursts, paint sometimes runs into a cell of the same number.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, { hidden, ...o } = {}) => Button({ action, args, hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

// The console: 1 dark ground in both modes, lit gold for what is on, a red lamp, metal and glossy plastic for what you press.
const S = system({ ground: "#15171F", well: "#2A2F3D", ink: "#F2F0EA", gray: "#F2F0EAB3", accent: "#FFD166", muted: "#F2F0EA8C" });
const GOLD = "#FFD166", REC = "#FF4D3D", DROP = "#00000099";
const METAL = { angular: ["#E9ECF2", "#8A91A1", "#F7F8FA", "#6F7686", "#D5D9E1", "#8A91A1", "#E9ECF2"] };
const CAP = { linear: ["#F4F5F8", "#A7ADBA"], from: "topLeading", to: "bottomTrailing" };
const BUBBLE = { linear: ["#D9F6FF", "#6CC6E8", "#2F86AD"], from: "topLeading", to: "bottomTrailing" };
const LIT = { linear: ["#FFE7A3", "#FFC53D"], from: "top", to: "bottom" };
const ROLL = 36, STEPS = 12, ARCS = 16;
// Each dial spin draws its sweep in the next colour on the outer edge, thickest. Older sweeps thin out and sink toward the centre: a spiral with no end.
const RAINBOW = ["#FF4D3D", "#FF8A3D", "#FFD166", "#7BE07B", "#3DD6C6", "#4DA8FF", "#8A7CFF", "#E06CFF", "#FF5FA8"];
const MODES = [
  { key: "b", name: "Bubble wrap", icon: "circles-four", unit: "popped" },
  { key: "s", name: "Switches", icon: "toggle-right", unit: "flips" },
  { key: "c", name: "Shutter", icon: "aperture", unit: "shots" },
  { key: "d", name: "Dial", icon: "gauge", unit: "spins" },
  { key: "p", name: "Colour by numbers", tag: "Colour in", icon: "palette", unit: "cells" },
];
const modeOf = ctx => (+ctx.state.mode || 0) % MODES.length;   // 1 mode for all sizes: a shuffle anywhere moves them all
const wob = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; };   // the same small shake for the same tap
const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));   // only in actions: render stays pure
const degOf = s => s.deg ?? (s.click || 0) * 30;   // the dial's whole travel in degrees, never wound back
const apOf = s => s.ap ?? (s.shots || 0) * 60;     // the aperture's whole travel in degrees

// The room of the fidget in each family, and the grids that fill it.
const dims = ctx => {
  const f = ctx.family, w = ctx.width - 40;
  if (f === "small" || f === "medium") return { bw: w + 8, bh: 86 };
  if (f === "large") return { bw: w + 8, bh: 200 };
  if (f === "extraLarge") return { bw: w + 8, bh: 310 };
  return { bw: (w - 32) / 2 + 8, bh: 326 };   // extraWide: the right column
};
const fit = (w, h, cw, ch, gx, gy) => ({ cols: Math.max(1, Math.floor((w + gx) / (cw + gx))), rows: Math.max(1, Math.floor((h + gy) / (ch + gy))) });
const bubbleGrid = ctx => { const { bw, bh } = dims(ctx); return fit(bw, bh, 36, 36, 8, 8); };
const switchGrid = ctx => { const { bw, bh } = dims(ctx); return fit(bw, bh, 52, 36, 12, 8); };
const cellGrid = ctx => { const { bw, bh } = dims(ctx), f = ctx.family, tight = f === "small" || f === "medium", c = f === "extraLarge" || f === "extraWide" ? 40 : 32; return fit(bw, bh, c, c, tight ? 2 : 4, tight ? 2 : 4); };
const gapOf = ctx => (ctx.family === "small" || ctx.family === "medium" ? 2 : 4);
const listOf = (ctx, key, n) => { const a = ctx.state[key]?.[ctx.family]; return a && a.length === n ? a : Array(n).fill(0); };
const sheetN = ctx => { const g = bubbleGrid(ctx); return g.cols * g.rows; };
const switchN = ctx => { const g = switchGrid(ctx); return g.cols * g.rows; };
const cellN = ctx => { const g = cellGrid(ctx); return g.cols * g.rows; };

// Colour by numbers: each picture says which of its 5 paints a cell takes, from where the cell sits. X and Y run -1 to 1 across the short side, u and v 0 to 1 across the room.
const PICS = [
  { name: "Sunset", ink: ["#3B2C7A", "#E85D75", "#FFB347", "#FFE08A", "#1F6FA3"], at: (X, Y, u, v, r, rows, c, k) => {
    const hz = 0.6, sy = (hz * rows - rows / 2) / k;
    if (v > hz) return Math.abs(X) < 0.6 && (r % 2 === 0 || rows < 4) ? 3 : 5;
    if (Math.hypot(X, Y - sy) < 0.9) return 4;
    return v < 0.2 ? 1 : v < 0.4 ? 2 : 3; } },
  { name: "Hills", ink: ["#8ECDF5", "#FFD166", "#F2F0EA", "#7CC46A", "#2F8F5B"], at: (X, Y, u, v) => {
    if (v > 0.72 + 0.15 * Math.cos(2 * Math.PI * (u - 0.2))) return 5;
    if (v > 0.5 + 0.15 * Math.cos(2 * Math.PI * (u - 0.75))) return 4;
    if (((u - 0.8) / 0.12) ** 2 + ((v - 0.25) / 0.22) ** 2 < 1) return 2;
    if (((u - 0.3) / 0.16) ** 2 + ((v - 0.25) / 0.14) ** 2 < 1) return 3;
    return 1; } },
  { name: "Heart", ink: ["#2B2350", "#FF4D6D", "#FFB3C1", "#FFD166"], at: (X, Y, u, v, r, rows, c) => {
    const x = X * (rows < 4 ? 0.5 : 1.2), y = -Y * 1.2 + 0.12, q = x * x + y * y - 1;   // a short room gets a wider heart
    if (q * q * q - x * x * y * y * y <= 0) return x < -0.35 && y > 0.5 && y < 1 ? 3 : 2;
    return (c * 7 + r * 3) % 11 === 0 ? 4 : 1; } },
];
const WORD = ["zero", "one", "two", "three", "four", "five"];
const picOf = ctx => (+ctx.state.pic?.[ctx.family] || 0) % PICS.length;
const plan = ctx => { const { cols, rows } = cellGrid(ctx), k = Math.min(cols, rows) / 2, P = PICS[picOf(ctx)];
  return Array.from({ length: cols * rows }, (_, i) => { const c = i % cols, r = Math.floor(i / cols);
    return P.at((c + 0.5 - cols / 2) / k, (r + 0.5 - rows / 2) / k, (c + 0.5) / cols, (r + 0.5) / rows, r, rows, c, k); }); };

const info = ctx => {
  const s = ctx.state, m = modeOf(ctx);
  if (m === 0) { const left = listOf(ctx, "sheet", sheetN(ctx)).filter(x => !x).length; return { short: left + " left", line: s.tot.b + " popped in all" }; }
  if (m === 1) { const on = listOf(ctx, "sw", switchN(ctx)).filter(Boolean).length; return { short: on + " on", line: count(s.tot.s, "flip") + " in all" }; }
  if (m === 2) return { short: s.shots + " of " + ROLL, line: count(s.tot.c, "shot") + " in all" };
  if (m === 4) { const left = listOf(ctx, "paint", cellN(ctx)).filter(x => !x).length;
    return { short: left ? left + " to go" : "Done", line: PICS[picOf(ctx)].name + ", " + count(s.pics || 0, "picture") + " done" }; }
  const deg = degOf(s);
  return { short: (deg % 360) + "°", line: s.spin ? "Last spin " + s.spin + "°" : count(Math.floor(deg / 360), "full turn") };
};

// A star of plastic where a bubble burst. n spikes, valleys at k of the box.
const BURST = (() => { const d = []; for (let i = 0; i < 18; i++) { const a = Math.PI * i / 9 - Math.PI / 2, q = i % 2 ? 0.2 : 0.5 - (i % 4 ? 0.04 : 0); d.push([i ? "L" : "M", 0.5 + Math.cos(a) * q, 0.5 + Math.sin(a) * q]); } return [...d, ["Z"]]; })();

// The fidgets. Each takes the room w x h.
const bubbles = (ctx, w, h) => {
  const s = ctx.state, { cols, rows } = bubbleGrid(ctx), n = cols * rows, a = listOf(ctx, "sheet", n), d = Math.min((w + 8) / cols - 8, (h + 8) / rows - 8), last = [].concat(s.last?.[ctx.family] ?? []), taps = s.taps || 0;
  const grid = Grid({ hSpacing: 8, vSpacing: 8, width: w, height: h }, Array.from({ length: rows }, (_, r) => GridRow(Array.from({ length: cols }, (_, c) => { const i = r * cols + c;
    if (a[i]) return ZStack({ width: d, height: d, label: "Popped bubble " + (i + 1) }, last.includes(i)
      ? Path({ d: BURST, fill: GOLD, width: d, height: d, rotation: (taps % 5) * 9 + i * 23, transition: "scale", animation: { curve: "bouncy", value: taps } })
      : Path({ d: BURST, fill: "#6CC6E8", opacity: 0.22, width: d * 0.7, height: d * 0.7 }));
    const jig = { x: Math.round(wob(taps, i) * 30) / 10, y: Math.round(wob(i, taps) * 30) / 10 };   // the sheet jumps a little at each pop
    return Button({ action: "pop", args: { i, n, c: cols } }, ZStack({ width: d, height: d, label: "Bubble " + (i + 1) },
      ZStack({ width: d - 4, height: d - 4, offset: jig, animation: { curve: "bouncy", value: taps } },
        Circle({ fill: DROP, width: d - 6, height: d - 6, offset: { x: 1.5, y: 2.5 } }),
        Circle({ fill: BUBBLE, width: d - 6, height: d - 6 }),
        Capsule({ fill: "#FFFFFF", opacity: 0.75, width: d * 0.26, height: d * 0.1, rotation: -35, offset: { x: -d * 0.15, y: -d * 0.17 } })))); }))));
  return a.some(x => !x) ? grid : ZStack({ width: w, height: h }, grid, S.main("New sheet", "sheet", undefined, w > 150 ? { icon: "arrow-counter-clockwise" } : {}));
};
const switches = (ctx, w, h) => {
  const { cols, rows } = switchGrid(ctx), n = cols * rows, a = listOf(ctx, "sw", n);
  const hs = cols > 1 ? (w - cols * 52) / (cols - 1) : 0, vs = rows > 1 ? Math.min(24, (h - rows * 36) / (rows - 1)) : 0;
  return Grid({ hSpacing: hs, vSpacing: vs, width: w, height: h }, Array.from({ length: rows }, (_, r) => GridRow(Array.from({ length: cols }, (_, c) => { const i = r * cols + c, on = !!a[i];
    return Button({ action: "flip", args: { i, n } }, ZStack({ width: 52, height: 36, label: "Switch " + (i + 1) + (on ? ", on" : ", off") },
      Capsule({ fill: on ? LIT : "#0B0C11", width: 52, height: 32 }),
      Capsule({ stroke: on ? "#FFE7A3" : "#3A4152", lineWidth: 1.5, width: 51, height: 31 }),
      ZStack({ width: 26, height: 26, offset: { x: on ? 10 : -10, y: 0 }, animation: { curve: "bouncy", value: on } },
        Circle({ fill: DROP, width: 24, height: 24, offset: { x: 0, y: 1.5 } }), Circle({ fill: CAP, width: 24, height: 24 })))); }))));
};
// Numbered cells: a tap fills the cell with its paint, which pops in with a bounce.
const paints = (ctx, w, h) => {
  const s = ctx.state, { cols, rows } = cellGrid(ctx), n = cols * rows, a = listOf(ctx, "paint", n), P = PICS[picOf(ctx)], want = plan(ctx);
  const g = gapOf(ctx), d = Math.floor(Math.min((w + g) / cols - g, (h + g) / rows - g)), last = [].concat(s.lastp?.[ctx.family] ?? []), taps = s.taps || 0;
  const grid = Grid({ hSpacing: g, vSpacing: g, width: w, height: h }, Array.from({ length: rows }, (_, r) => GridRow(Array.from({ length: cols }, (_, c) => { const i = r * cols + c, k = want[i], col = P.ink[k - 1];
    if (a[i]) return ZStack({ width: d, height: d, label: "Cell " + (i + 1) + ", painted" },
      RoundedRectangle({ fill: col, radius: 6, width: d, height: d, transition: "scale", animation: { curve: "bouncy", value: taps } }),
      Capsule({ fill: "#FFFFFF", opacity: last.includes(i) ? 0.5 : 0.18, width: d * 0.44, height: d * 0.14, offset: { x: -d * 0.16, y: -d * 0.28 } }));
    const nb = [i - cols, i + cols, c ? i - 1 : -1, c < cols - 1 ? i + 1 : -1].filter(j => j >= 0 && j < n && want[j] === k && !a[j]);
    return Button({ action: "fill", args: { i, n, nb } }, ZStack({ width: d, height: d, label: "Cell " + (i + 1) + ", colour " + k },
      RoundedRectangle({ fill: "#2A2F3D", radius: 6, width: d, height: d }),
      RoundedRectangle({ stroke: col, opacity: 0.5, lineWidth: 1.5, radius: 6, width: d - 2, height: d - 2 }),
      Icon("number-" + WORD[k], { font: d > 36 ? 17 : d > 28 ? 15 : 13, weight: "bold", color: S.gray }))); }))));
  return grid;   // a finished picture stays whole: the key for the next one sits in the header
};
const film = (s, w) => Dots({ data: Array.from({ length: ROLL }, (_, i) => (i < s.shots ? 1 : 0)), columns: 12, gap: 0.3, shape: "rounded", color: GOLD, empty: "#2A2F3D", width: w, height: w / 4 });
const steps = (s, w) => { const k = Math.floor((degOf(s) % 360) / 30);
  return Dots({ data: Array.from({ length: STEPS }, (_, i) => (i < k ? 1 : 0)), columns: 12, gap: 0.3, shape: "circle", color: GOLD, empty: "#2A2F3D", width: w, height: w / 12 }); };
const shutter = (s, d) => Button({ action: "snap" }, ZStack({ width: d, height: d, label: "Shutter, " + s.shots + " of " + ROLL },   // after the last frame the next shot starts a new roll
  Circle({ fill: DROP, width: d - 4, height: d - 4, offset: { x: 0, y: 3 } }), Circle({ fill: METAL, width: d - 4, height: d - 4 }), Circle({ fill: "#0B0C11", width: d - 14, height: d - 14 }),
  Circle({ fill: LIT, width: d - 24, height: d - 24 }),
  Icon("aperture", { font: d > 120 ? 48 : 34, weight: "bold", color: "#4A3500", rotation: apOf(s), animation: { curve: "bouncy", value: apOf(s) }, effect: { value: s.shots } })));
// 1 sweep of the spiral: from angle `from` (clockwise from 12 o'clock) over `len` degrees, its radius going from r0 to r1 (shares of the frame).
const sweep = (from, len, r0, r1) => { const n = Math.max(2, Math.ceil(len / 10)), d = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (from + len * t) * Math.PI / 180, r = r0 + (r1 - r0) * t;
    d.push([i ? "L" : "M", Math.round((0.5 + r * Math.sin(a)) * 1e4) / 1e4, Math.round((0.5 - r * Math.cos(a)) * 1e4) / 1e4]); }
  return d; };
// No knob: the spiral is the dial. The newest sweep ends on the outer edge, thickest; each older one sits 1 step further in and thinner.
// A red pen dot rides the edge and swings round by the spin.
const dial = (s, d) => { const deg = degOf(s), big = d > 150, keep = big ? ARCS : 10, arcs = (s.arcs || []).slice(-keep);
  const R = 0.5 - (big ? 8 : 5) / d, step = (R - 0.06) / keep, T = big ? 11 : 6.5, pen = big ? 16 : 11;
  const rad = age => R - age * step;
  return Button({ action: "turn" }, ZStack({ width: d, height: d, label: "Dial at " + (deg % 360) + " degrees, " + count(arcs.length, "turn") + " in the spiral" },
    Circle({ stroke: "#2A2F3D", lineWidth: 1.5, width: 2 * R * d, height: 2 * R * d }),
    Circle({ fill: "#2A2F3D", width: pen * 0.6, height: pen * 0.6 }),
    arcs.map((a, j) => { const age = arcs.length - 1 - j;
      return Path({ d: sweep(a.from, a.len, rad(age + 1), rad(age)), stroke: RAINBOW[a.k % RAINBOW.length], lineWidth: Math.max(1, Math.round(T * (1 - age / keep) * 10) / 10), lineCap: "round",
        opacity: Math.max(0.45, 1 - age * 0.04), width: d, height: d, id: "arc" + a.n, transition: age === 0 ? "opacity" : undefined, animation: { curve: "smooth", value: deg } }); }),
    ZStack({ width: d, height: d, rotation: deg, animation: { curve: "bouncy", duration: 1.2, value: deg } },
      Circle({ fill: DROP, width: pen + 4, height: pen + 4, offset: { x: 0, y: -R * d + 1.5 } }),
      Circle({ fill: REC, width: pen, height: pen, offset: { x: 0, y: -R * d } }),
      Circle({ fill: "#FFFFFF", opacity: 0.7, width: pen * 0.3, height: pen * 0.3, offset: { x: -pen * 0.15, y: -R * d - pen * 0.15 } })))); };

// A knob (shutter or dial) with its marks, laid out for the room.
const knob = (ctx, m, w, h, inf) => {
  const s = ctx.state, f = ctx.family, big = m === 2 ? shutter : dial, marks = m === 2 ? film : steps;
  if (f === "small") return ZStack({ width: w, height: h }, big(s, h));
  if (f === "medium") { const mw = w - h - 20;
    return HStack({ spacing: 16, width: w, height: h }, big(s, h), VStack({ align: "leading", spacing: 8, ...LEFT, padding: { trailing: 4 } }, marks(s, mw), S.second(inf.line))); }
  const mw = Math.min(w - 8, 280), mh = m === 2 ? mw / 4 : mw / 12, d = Math.min(w - 8, h - 12 - mh);
  return VStack({ spacing: 12, width: w, height: h }, big(s, d), marks(s, mw));
};
const fidget = (ctx, m, w, h, inf) => ZStack({ width: w, height: h, id: "mode" + m, transition: "push:trailing" },
  m === 0 ? bubbles(ctx, w, h) : m === 1 ? switches(ctx, w, h) : m === 4 ? paints(ctx, w, h) : knob(ctx, m, w, h, inf));

const tap = ctx => { ctx.state.taps = (ctx.state.taps || 0) + 1; };   // the lamp blinks once for each tap that lands
const setList = (ctx, key, n, fn) => { const s = ctx.state; s[key] = s[key] || {}; const a = listOf(ctx, key, n).slice(); fn(a); s[key][ctx.family] = a; };
// The list behind a grid mode, for the bar and the reset key.
const gridList = (ctx, m) => m === 0 ? listOf(ctx, "sheet", sheetN(ctx)) : m === 1 ? listOf(ctx, "sw", switchN(ctx)) : m === 4 ? listOf(ctx, "paint", cellN(ctx)) : null;

widget = {
  layout: 2,
  leftOut: { small: ["off"], medium: ["off"] },   // there each switch flips back by itself
  initialState: { mode: 0, sheet: {}, sw: {}, shots: 0, click: 0, tot: { b: 0, s: 0, c: 0, d: 0, p: 0 }, taps: 0, last: {}, deg: null, spin: 0, ap: null, paint: {}, pic: {}, pics: 0, lastp: {}, arcs: [] },
  actions: {
    shuffle(ctx) { ctx.state.mode = (modeOf(ctx) + 1) % MODES.length; tap(ctx); },
    // A pop sometimes takes a neighbour with it.
    pop(ctx, args) { const hit = [args.i];
      setList(ctx, "sheet", args.n, a => { if (a[args.i]) return; a[args.i] = 1; ctx.state.tot.b++;
        const c = args.c || 1, r = args.i % c, near = [args.i - c, args.i + c, r ? args.i - 1 : -1, r < c - 1 ? args.i + 1 : -1].filter(j => j >= 0 && j < args.n && !a[j]);
        if (near.length && Math.random() < 0.35) { const j = near[rnd(0, near.length - 1)]; a[j] = 1; ctx.state.tot.b++; hit.push(j); } });
      ctx.state.last = { ...(ctx.state.last || {}), [ctx.family]: hit }; tap(ctx); },
    sheet(ctx) { ctx.state.sheet = ctx.state.sheet || {}; ctx.state.sheet[ctx.family] = null; tap(ctx); },
    off(ctx) { ctx.state.sw = ctx.state.sw || {}; ctx.state.sw[ctx.family] = null; tap(ctx); },
    // A flip sometimes drags another switch along.
    flip(ctx, args) { setList(ctx, "sw", args.n, a => { a[args.i] = a[args.i] ? 0 : 1; ctx.state.tot.s++;
      if (args.n > 1 && Math.random() < 0.3) { let j = rnd(0, args.n - 2); if (j >= args.i) j++; a[j] = a[j] ? 0 : 1; ctx.state.tot.s++; } }); tap(ctx); },
    // The aperture whirls a random amount, and 1 shot in 5 is a burst of 2 or 3.
    snap(ctx) { const s = ctx.state, k = Math.random() < 0.2 ? rnd(2, 3) : 1;
      for (let x = 0; x < k; x++) { s.shots = s.shots >= ROLL ? 1 : s.shots + 1; s.tot.c++; }
      s.ap = apOf(s) + rnd(40, 320); tap(ctx); },
    // The dial spins a random 15 to 345 degrees, always forward, and adds 1 sweep to the spiral.
    turn(ctx) { const s = ctx.state, spin = rnd(15, 345), from = degOf(s) % 360, n = (s.click || 0) + 1;
      s.arcs = [...(s.arcs || []), { from, len: spin, k: n - 1, n }].slice(-ARCS); s.deg = degOf(s) + spin; s.spin = spin; s.click = (s.click || 0) + 1; s.tot.d++; tap(ctx); },
    // A cell takes its paint, and 1 time in 3 the paint runs into a touching cell of the same number.
    fill(ctx, args) { const s = ctx.state, hit = [args.i];
      setList(ctx, "paint", args.n, a => { if (a[args.i]) return; a[args.i] = 1; s.tot.p = (s.tot.p || 0) + 1;
        const near = (args.nb || []).filter(j => j >= 0 && j < args.n && !a[j]);
        if (near.length && Math.random() < 0.33) { const j = near[rnd(0, near.length - 1)]; a[j] = 1; s.tot.p++; hit.push(j); } });
      s.lastp = { ...(s.lastp || {}), [ctx.family]: hit }; tap(ctx); },
    next(ctx, args) { const s = ctx.state; s.pic = s.pic || {}; s.pic[ctx.family] = (picOf(ctx) + 1) % PICS.length;
      s.paint = s.paint || {}; s.paint[ctx.family] = null; if (args?.done) s.pics = (s.pics || 0) + 1; tap(ctx); },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, m = modeOf(ctx), M = MODES[m], inf = info(ctx), { bw, bh } = dims(ctx), taps = s.taps || 0, tot = k => s.tot?.[k] || 0;
    const root = { ...S.root, containerBackground: { linear: ["#1D2029", "#111319"], from: "top", to: "bottom" }, design: "rounded" };
    const lamp = Icon("record", { font: 17, style: "fill", color: REC, effect: { value: taps }, label: "Record lamp, blinks when a tap lands" });
    const shuffle = S.round("shuffle", "Next fidget", "shuffle", undefined, { color: S.ink, background: "#2A2F3D", clip: "circle", effect: { value: m } });
    const head = (kids, tail = null) => HStack({ spacing: 8, height: 32, maxWidth: "infinity" }, lamp, kids, Spacer({ minLength: 0 }), tail, VStack({ margin: { trailing: -4 } }, shuffle));
    const body = (o = {}) => VStack({ width: bw, height: bh, margin: { horizontal: -4, ...o } }, fidget(ctx, m, bw, bh, inf));
    const L = gridList(ctx, m), done = !!L && L.every(Boolean), used = !!L && L.some(Boolean), share = L ? L.filter(Boolean).length / L.length : 0;
    const reset = !L ? null : VStack({ margin: { trailing: -4 } }, m === 4
      ? (done ? S.quiet("Next picture", "next", { done: 1 }, { icon: "palette" }) : S.quiet("Skip", "next", { done: 0 }))
      : S.quiet(["New sheet", "All off"][m], ["sheet", "off"][m], undefined, { hidden: !used }));
    const title = M.tag || M.name;
    // In small and medium a key in the header starts again: a fresh sheet, the next picture, or skip this one. In small it shows only once a picture is done.
    const next = done ? S.round("palette", "Next picture", "next", { done: 1 }, { color: GOLD, background: "#2A2F3D", clip: "circle" }) : S.round("arrow-counter-clockwise", "Skip this picture", "next", { done: 0 });
    const again = m === 0 ? (f === "medium" ? S.round("arrow-counter-clockwise", "Start a fresh sheet", "sheet", undefined, { hidden: !used }) : null) : m === 4 ? next : null;
    const bw2 = Math.max(40, Math.floor(ctx.width - 40 - 40 - 24 - 25 - title.length * 10.2 - inf.short.length * 11.9 - 12));
    const bar = ZStack({ align: "leading", width: bw2, height: 10, clip: "capsule" }, Capsule({ fill: "#2A2F3D", width: bw2, height: 10 }), Rectangle({ fill: GOLD, width: bw2 * share, height: 10, animation: { curve: "bouncy", value: share } }));
    const hero = () => HStack({ spacing: 8, height: 66, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 6, ...LEFT },
      S.t(inf.long || inf.short, 34, "bold", { contentTransition: "numericText", accentable: true }), S.second(inf.line)), reset);
    const totals = () => HStack({ spacing: 8, height: 70, maxWidth: "infinity" }, MODES.map(x =>
      VStack({ align: "leading", spacing: 8, ...LEFT }, Icon(x.icon, { font: 17, color: x === M ? GOLD : S.gray, label: x.name, effect: { value: tot(x.key) } }), S.t(String(tot(x.key)), 15, "semibold", { contentTransition: "numericText" }), S.second(x.unit, 13))));
    if (f === "small") return VStack({ ...root, spacing: 8 }, m === 4 && done ? head([], next) : head([S.t(inf.short, 15, "semibold", { minScale: 0.7, contentTransition: "numericText" })]), body({ bottom: -4 }));
    if (f === "medium") return VStack({ ...root, spacing: 8 }, head([S.t(title, 17, "semibold"), S.second(inf.short, 17, { contentTransition: "numericText" }), m === 1 ? bar : null], again), body({ bottom: -4 }));
    if (f === "large") return VStack({ ...root, spacing: 12 }, head([S.t(M.name, 17, "semibold")]), hero(), body({ bottom: -4 }));
    if (f === "extraLarge") return VStack({ ...root, spacing: 12 }, head([S.t(M.name, 17, "semibold")]), hero(), body(), totals());
    const cw = (ctx.width - 40 - 32) / 2;
    return HStack({ ...root, spacing: 32 },
      VStack({ spacing: 12, width: cw, maxHeight: "infinity" }, head([S.t(M.name, 17, "semibold")]), hero(), Spacer({ minLength: 0 }), totals()),
      VStack({ width: bw, height: bh, margin: { vertical: -4, trailing: -4 } }, fidget(ctx, m, bw, bh, inf)));
  },
};
