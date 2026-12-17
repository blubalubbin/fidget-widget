// Rainbow Dial: the dial of the first Fidget Shuffle, on its own. A tap spins the pen a random 15 to 90 degrees, always forward,
// and draws that sweep in the next rainbow colour as the newest turn of a tapering spiral. The red record lamp blinks when a tap lands.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);

// The console: 1 dark ground in both modes, gold for what is lit, a red lamp, a metal knob.
const S = system({ ground: "#15171F", well: "#2A2F3D", ink: "#F2F0EA", gray: "#F2F0EAB3", accent: "#FFD166", muted: "#F2F0EA8C" });
const GOLD = "#FFD166", REC = "#FF4D3D", DROP = "#00000099";
const STEPS = 12, ARCS = 16;
// Each spin paints its sweep on the rim in the next colour, over the ones before.
const RAINBOW = ["#FF4D3D", "#FF8A3D", "#FFD166", "#7BE07B", "#3DD6C6", "#4DA8FF", "#8A7CFF", "#E06CFF", "#FF5FA8"];
const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));   // only in actions: render stays pure
const degOf = s => s.deg ?? (s.click || 0) * 30;   // the dial's whole travel in degrees, never wound back
// Fixed-arrow mode: the arrow stays put, heading 270° (west), so it sits at the bottom of the dial, and the spiral turns under it.
const FIX = 180;
const TRI = [["M", 0.05, 0.2], ["L", 0.98, 0.5], ["L", 0.05, 0.8], ["Z"]];
// An angle brought to -180...180, so a switch always takes the short way round.
const norm = a => ((a % 360) + 540) % 360 - 180;
// The spiral's own turn, kept in the state and never reset, so nothing has to wind back through many full circles.
// With the arrow moving it is a whole number of turns; in fixed mode it holds the arrow (deg + rot) at FIX.
const rotOf = s => s.rot ?? (s.rel ? FIX - degOf(s) : 0);

// The room of the dial in each family.
const dims = ctx => {
  const f = ctx.family, w = ctx.width - 40;
  if (f === "small") return { bw: w + 8, bh: 90 };
  if (f === "medium") return { bw: w + 8, bh: 86 };
  if (f === "large") return { bw: w + 8, bh: 200 };
  if (f === "extraLarge") return { bw: w + 8, bh: 310 };
  return { bw: (w - 32) / 2 + 8, bh: 326 };   // extraWide: the right column
};

const info = s => { const deg = degOf(s);
  return { short: (deg % 360) + "°", line: s.spin ? "Last spin " + s.spin + "°" : s.click ? count(Math.floor(deg / 360), "full turn") : "No spins yet" }; };

// 1 sweep of the spiral: from angle `from` (clockwise from 12 o'clock) over `len` degrees, its radius going from r0 to r1 (shares of the frame).
const sweep = (from, len, r0, r1) => { const n = Math.max(2, Math.ceil(len / 10)), d = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (from + len * t) * Math.PI / 180, r = r0 + (r1 - r0) * t;
    d.push([i ? "L" : "M", Math.round((0.5 + r * Math.sin(a)) * 1e4) / 1e4, Math.round((0.5 - r * Math.cos(a)) * 1e4) / 1e4]); }
  return d; };
// No knob: the spiral is the dial. The newest sweep ends on the outer edge, thickest; each older one sits 1 step further in and thinner.
// The sweeps are always drawn at their own angles; the whole spiral turns as 1 rigid piece by `rot`, and the arrow sits at deg + rot.
// So in fixed mode a tap turns the spiral back under a still arrow, and the switch moves both together by half a turn at most.
const spiral = (s, d) => { const deg = degOf(s), rel = !!s.rel, rot = rotOf(s), big = d > 150, keep = big ? ARCS : 10, arcs = (s.arcs || []).slice(-keep);
  const R = 0.5 - (big ? 13 : 9) / d, step = (R - 0.06) / keep, T = big ? 20 : 12.5, pen = big ? 26 : 17;
  const rad = age => R - age * step, mv = deg * 2 + (rel ? 1 : 0), turn = { curve: "bouncy", duration: 1.2, value: mv };
  return Button({ action: "turn" }, ZStack({ width: d, height: d, label: "Dial at " + (deg % 360) + " degrees, " + (rel ? "arrow fixed" : "arrow turning") + ", " + count(arcs.length, "turn") + " in the spiral" },
    // The round clip keeps the turned spiral inside its own square, off the text beside it.
    ZStack({ width: d, height: d, clip: "circle" }, ZStack({ width: d, height: d, rotation: rot, animation: turn },
      // Each sweep is a coloured tube with a thin glossy streak along its middle, so the lines look shiny.
      arcs.map((a, j) => { const age = arcs.length - 1 - j, lw = Math.max(1.5, Math.round(T * (1 - age / keep) * 10) / 10), p = sweep(a.from, a.len, rad(age + 1), rad(age));
        return ZStack({ width: d, height: d, opacity: Math.max(0.45, 1 - age * 0.04), id: "arc" + a.n, transition: age === 0 ? "opacity" : undefined, animation: { curve: "smooth", value: deg } },
          Path({ d: p, stroke: RAINBOW[a.k % RAINBOW.length], lineWidth: lw, lineCap: "round", width: d, height: d }),
          lw >= 3 ? Path({ d: p, stroke: "#FFFFFF", opacity: 0.4, lineWidth: Math.max(1, Math.round(lw * 0.3 * 10) / 10), lineCap: "round", width: d, height: d, offset: { x: -lw * 0.12, y: -lw * 0.12 } }) : null); }))),
    ZStack({ width: d, height: d, rotation: deg + rot, animation: turn },
      Path({ d: TRI, fill: DROP, width: pen + 4, height: pen + 4, offset: { x: 0, y: -R * d + 1.5 } }),
      Path({ d: TRI, fill: "#111111", width: pen, height: pen, offset: { x: 0, y: -R * d } }),
      Path({ d: TRI, fill: "#FFFFFF", width: pen * 0.55, height: pen * 0.55, offset: { x: -pen * 0.063, y: -R * d } })))); };

// The coloured line: the kept spins laid flat, each a segment as long as its turn, in its spiral colour, oldest at the left.
// The segments touch with no gap, always span the whole line, in proportion to each other; past 16 spins the oldest drops off the left.
const strip = (s, w, h = 12) => { const arcs = (s.arcs || []).slice(-ARCS);
  const scale = Math.max(1, arcs.reduce((t, a) => t + a.len, 0));
  let used = 0;
  const widths = arcs.map((a, i) => { const x = i === arcs.length - 1 ? w - used : Math.floor(w * a.len / scale * 10) / 10; used += x; return x; });
  return ZStack({ align: "leading", width: w, height: h, clip: "capsule", label: "Coloured line, " + count(arcs.length, "spin") },
    Capsule({ fill: "#2A2F3D", width: w, height: h }),
    HStack({ spacing: 0, height: h },
      arcs.map((a, i) => Rectangle({ fill: RAINBOW[a.k % RAINBOW.length], width: widths[i], height: h, id: "seg" + a.n, transition: "opacity",
        animation: { curve: "smooth", value: a.n } })))); };

// The dial with its marks, laid out for the room.
const knob = (ctx, w, h, inf) => {
  const s = ctx.state, f = ctx.family;
  if (f === "small") return VStack({ spacing: 8, width: w, height: h }, spiral(s, h - 16), strip(s, w - 8, 8));
  if (f === "medium") { const mw = w - h - 20;
    // The spiral stands at the right, under the thumb of a right hand.
    return HStack({ spacing: 16, width: w, height: h }, VStack({ align: "leading", spacing: 8, ...LEFT, padding: { leading: 4 } },
      S.t(count(s.click || 0, "press", "presses"), 28, "bold", { contentTransition: "numericText", accentable: true, minScale: 0.8 }), strip(s, mw), S.second(inf.line)), spiral(s, h)); }
  const mw = Math.min(w - 8, 280), d = Math.min(w - 8, h - 12 - 10);
  return VStack({ spacing: 12, width: w, height: h }, spiral(s, d), strip(s, mw));
};

widget = {
  layout: 2,
  initialState: { deg: null, spin: 0, best: 0, click: 0, arcs: [], taps: 0, rel: false, rot: 0 },
  actions: {
    // The dial spins a random 15 to 90 degrees, always forward, and adds 1 sweep to the spiral.
    // In fixed mode the spiral turns back by the same amount, so the arrow stays where it is.
    turn(ctx) { const s = ctx.state, spin = rnd(15, 90), rot = rotOf(s), from = degOf(s) % 360, n = (s.click || 0) + 1;
      s.arcs = [...(s.arcs || []), { from, len: spin, k: n - 1, n }].slice(-ARCS); s.rot = s.rel ? rot - spin : rot;
      s.deg = degOf(s) + spin; s.spin = spin; s.best = Math.max(s.best || 0, spin); s.click = n; s.taps = (s.taps || 0) + 1; },
    // Fixed arrow on or off: the spiral and arrow turn together the short way, so the arrow lands at 270° (on)
    // or the spiral lands back upright (off), never more than half a turn.
    fix(ctx, args) { const s = ctx.state, on = !!(args?.value ?? !s.rel), rot = rotOf(s);
      s.rot = on ? rot + norm(FIX - (degOf(s) + rot)) : rot + norm(-rot); s.rel = on; },
  },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, s = ctx.state, inf = info(s), { bw, bh } = dims(ctx), taps = s.taps || 0, deg = degOf(s), rel = !!s.rel;
    const root = { ...S.root, containerBackground: { linear: ["#1D2029", "#111319"], from: "top", to: "bottom" }, design: "rounded" };
    const lamp = Icon("record", { font: 17, style: "fill", color: REC, effect: { value: taps }, label: "Record lamp, blinks when a tap lands" });
    // The fixed-arrow switch, at the right of the title line. Small has room only for an icon button.
    const sw = () => f === "small"
      ? Button({ action: "fix", args: { value: !rel } }, Icon(rel ? "lock-simple" : "lock-simple-open", { font: 17, style: rel ? "fill" : undefined, color: rel ? GOLD : S.gray, width: 32, height: 32, label: rel ? "Fixed arrow on" : "Fixed arrow off" }))
      : Toggle({ isOn: rel, action: "fix", style: "switch", tint: GOLD, fixedSize: true, height: 32 }, S.second(f === "medium" ? "Fixed" : "Fixed arrow", 15));
    const head = (kids, h = 32, sp = 8) => HStack({ spacing: sp, height: h, maxWidth: "infinity" }, lamp, kids, Spacer({ minLength: 0 }), sw());
    const body = (o = {}) => VStack({ width: bw, height: bh, margin: { horizontal: -4, ...o } }, knob(ctx, bw, bh, inf));
    const hero = (more = false) => HStack({ spacing: 8, height: 66, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 6, ...LEFT },
      S.t(inf.short, 34, "bold", { contentTransition: "numericText", accentable: true }), S.second(inf.line)),
      more ? VStack({ align: "trailing", spacing: 6 }, S.t(count(s.click || 0, "press", "presses"), 15, "semibold", { contentTransition: "numericText" }), S.second(count(Math.floor(deg / 360), "full turn"))) : null);
    const stat = (icon, value, unit) => VStack({ align: "leading", spacing: 8, ...LEFT }, Icon(icon, { font: 17, color: GOLD, label: unit }), S.t(String(value), 15, "semibold", { contentTransition: "numericText" }), S.second(unit, 13));
    const totals = () => HStack({ spacing: 8, height: 70, maxWidth: "infinity" },
      stat("hand-tap", s.click || 0, s.click === 1 ? "press" : "presses"), stat("circle-notch", Math.floor(deg / 360), "full turns"));
    if (f === "small") return VStack({ ...root, spacing: 4 }, head([S.t(String(s.click || 0), 17, "bold", { contentTransition: "numericText", monospacedDigit: true, accentable: true, fixedSize: true, label: count(s.click || 0, "press", "presses") })], 32, 6), body({ bottom: -4 }));
    if (f === "medium") return VStack({ ...root, spacing: 8 }, head([S.t("Rainbow dial", 17, "semibold", { minScale: 0.8 }), S.second(inf.short, 17, { contentTransition: "numericText", fixedSize: true })]), body({ bottom: -4 }));
    if (f === "large") return VStack({ ...root, spacing: 12 }, head([S.t("Rainbow dial", 17, "semibold")]), hero(true), body({ bottom: -4 }));
    if (f === "extraLarge") return VStack({ ...root, spacing: 12 }, head([S.t("Rainbow dial", 17, "semibold")]), hero(), body(), totals());
    const cw = (ctx.width - 40 - 32) / 2;
    return HStack({ ...root, spacing: 32 },
      VStack({ spacing: 12, width: cw, maxHeight: "infinity" }, head([S.t("Rainbow dial", 17, "semibold")]), hero(), Spacer({ minLength: 0 }), totals()),
      VStack({ width: bw, height: bh, margin: { vertical: -4, trailing: -4 } }, knob(ctx, bw, bh, inf)));
  },
};
