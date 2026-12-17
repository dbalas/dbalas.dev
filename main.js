const canvas = document.getElementById("sky");
const core = document.querySelector(".core");
const heading = document.querySelector("h1");
const bio = document.querySelector("p");
const badges = [...document.querySelectorAll(".badge")];
const marks = [...document.querySelectorAll(".mark")];
const orbiters = [...badges, ...marks];
const ctx = canvas.getContext("2d", { alpha: false });
const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
let reduced = motionQuery.matches;
const stars = Array.from({ length: 460 }, () => ({
  a: Math.random() * Math.PI * 2,
  rf: Math.random() ** 0.72,
  s: Math.random() < 0.06 ? 1.8 : 0.45 + Math.random() * 0.7,
  b: 0.2 + Math.random() * 0.8,
  violet: Math.random() < 0.22,
}));

function pixelRatio() {
  return Math.min(2, window.devicePixelRatio || 1);
}

function fit() {
  const dpr = pixelRatio();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const pw = Math.floor(w * dpr);
  const ph = Math.floor(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  return { dpr, w, h };
}

let layoutCache = null;

function coreTextRadius(textPad) {
  const box = core.getBoundingClientRect();
  return Math.hypot(box.width, box.height) / 2 + textPad;
}

function fitNarrowCore(R, textPad, hPx, pPx) {
  const minH = 21;
  const minP = 11;
  let steps = 0;
  while (coreTextRadius(textPad) > R + 1 && steps < 48) {
    if (hPx <= minH && pPx <= minP) break;
    hPx = Math.max(minH, hPx * 0.95);
    pPx = Math.max(minP, pPx * 0.95);
    heading.style.fontSize = hPx + "px";
    bio.style.fontSize = pPx + "px";
    steps += 1;
  }
  const textR = coreTextRadius(textPad);
  if (textR > R + 0.5) {
    const scale = R / textR;
    core.style.transform = `translate(-50%, -50%) scale(${scale})`;
  } else {
    core.style.transform = "translate(-50%, -50%)";
  }
}

function measure(w, h) {
  if (layoutCache && layoutCache.w === w && layoutCache.h === h) return layoutCache;
  core.style.transform = "translate(-50%, -50%)";
  const narrow = w < 720;
  const badgeHalf = Math.max(...orbiters.map((badge) => badge.offsetWidth), 72) / 2 + 12;
  let R = 120;
  let orbit = 180;
  if (narrow) {
    const orbitMult = 1.2;
    const textPad = 16;
    const edgePad = 10;
    const maxOrbit = Math.min(w, h) / 2 - badgeHalf - edgePad;
    const rCap = maxOrbit / orbitMult;
    core.style.width = Math.min(258, w * 0.72) + "px";
    let hPx = 31;
    let pPx = 16;
    heading.style.fontSize = hPx + "px";
    bio.style.fontSize = pPx + "px";
    for (let step = 0; step < 24; step += 1) {
      const box = core.getBoundingClientRect();
      const nextR = Math.hypot(box.width, box.height) / 2 + textPad;
      if (nextR >= rCap * 0.86) break;
      hPx *= 1.04;
      pPx *= 1.04;
      heading.style.fontSize = hPx + "px";
      bio.style.fontSize = pPx + "px";
    }
    const box = core.getBoundingClientRect();
    let textR = Math.hypot(box.width, box.height) / 2 + textPad;
    R = Math.min(textR, rCap);
    orbit = Math.min(R * orbitMult, maxOrbit);
    R = orbit / orbitMult;
    fitNarrowCore(R, textPad, hPx, pPx);
  } else {
    let scale = 1;
    const textPad = 52;
    for (let pass = 0; pass < 10; pass += 1) {
      const block = Math.min(480, w * 0.4) * scale;
      core.style.width = block + "px";
      heading.style.fontSize = 50 * scale + "px";
      bio.style.fontSize = 17.5 * scale + "px";
      const box = core.getBoundingClientRect();
      const pad = textPad * Math.max(scale, 0.7);
      R = Math.hypot(box.width, box.height) / 2 + pad;
      orbit = R * 1.46;
      const limit = Math.min(w, h) / 2 - badgeHalf;
      if (orbit <= limit && R <= Math.min(w, h) * 0.44) break;
      scale *= 0.88;
    }
  }
  const gap = narrow ? 10 : 16;
  const offsets = arcOffsets(badges, gap, orbit);
  const markOffsets = arcOffsets(marks, gap, orbit);
  layoutCache = {
    R,
    orbit,
    cx: w / 2,
    cy: h / 2,
    w,
    h,
    offsets,
    mid: offsets[offsets.length - 1] / 2,
    markOffsets,
    markMid: markOffsets[markOffsets.length - 1] / 2,
    speed: diskSpeed(R, orbit) * 0.8,
  };
  hole.style.width = hole.style.height = 2 * R + "px";
  return layoutCache;
}

// Angles that space the pills along the orbit without overlap.
function arcOffsets(els, gap, orbit) {
  const offsets = [0];
  for (let i = 1; i < els.length; i += 1) {
    const need = (els[i - 1].offsetWidth + els[i].offsetWidth) / 2 + gap;
    offsets.push(offsets[i - 1] + 2 * Math.asin(Math.min(0.98, need / (2 * orbit))));
  }
  return offsets;
}

function diskSpeed(R, rad) {
  const t = Math.max(0, (rad / R - 1.06) / 2.15);
  return 0.00013 / (0.45 + t * 2.6);
}

const palettes = [
  {
    id: "quasar",
    sky: "#07040c",
    star: "230, 180, 255",
    nebula: ["130, 36, 170", "90, 48, 16"],
    wash: ["196, 90, 230", "190, 120, 40"],
    inner: "255, 246, 255",
    mid: "232, 180, 255",
    outer: "206, 124, 48",
    rim: "255, 220, 255",
    fade: "186, 78, 220",
  },
  {
    id: "violet",
    sky: "#06040c",
    star: "214, 186, 255",
    nebula: ["92, 48, 140", "48, 24, 82"],
    wash: ["186, 150, 230", "120, 70, 176"],
    inner: "255, 250, 255",
    mid: "226, 206, 255",
    outer: "150, 96, 196",
    rim: "226, 208, 255",
    fade: "160, 120, 220",
  },
  {
    id: "pulsar",
    sky: "#04080c",
    star: "160, 230, 255",
    nebula: ["20, 110, 160", "120, 70, 16"],
    wash: ["80, 200, 230", "210, 140, 40"],
    inner: "240, 252, 255",
    mid: "150, 230, 255",
    outer: "220, 150, 48",
    rim: "210, 245, 255",
    fade: "40, 160, 210",
  },
  {
    id: "jet",
    sky: "#03060c",
    star: "160, 210, 255",
    nebula: ["28, 88, 170", "10, 36, 78"],
    wash: ["120, 190, 255", "36, 90, 180"],
    inner: "240, 250, 255",
    mid: "170, 220, 255",
    outer: "56, 128, 220",
    rim: "190, 230, 255",
    fade: "70, 140, 230",
  },
  {
    id: "blazar",
    sky: "#06040e",
    star: "170, 190, 255",
    nebula: ["40, 60, 190", "140, 24, 90"],
    wash: ["110, 130, 255", "210, 60, 140"],
    inner: "244, 246, 255",
    mid: "176, 190, 255",
    outer: "220, 70, 150",
    rim: "220, 226, 255",
    fade: "80, 90, 220",
  },
  {
    id: "redshift",
    sky: "#0c0406",
    star: "255, 170, 186",
    nebula: ["150, 28, 48", "72, 10, 22"],
    wash: ["220, 90, 110", "150, 28, 48"],
    inner: "255, 236, 240",
    mid: "255, 170, 184",
    outer: "186, 42, 70",
    rim: "255, 200, 210",
    fade: "190, 48, 78",
  },
  {
    id: "seyfert",
    sky: "#060410",
    star: "190, 170, 255",
    nebula: ["70, 36, 160", "130, 62, 24"],
    wash: ["140, 90, 230", "210, 110, 48"],
    inner: "248, 244, 255",
    mid: "196, 160, 255",
    outer: "214, 112, 52",
    rim: "230, 214, 255",
    fade: "120, 70, 210",
  },
  {
    id: "hawking",
    sky: "#05070a",
    star: "190, 214, 230",
    nebula: ["78, 108, 138", "28, 44, 62"],
    wash: ["176, 198, 216", "88, 118, 148"],
    inner: "248, 252, 255",
    mid: "200, 220, 235",
    outer: "110, 142, 172",
    rim: "220, 235, 245",
    fade: "140, 170, 198",
  },
  {
    id: "tidal",
    sky: "#0c0608",
    star: "255, 186, 200",
    nebula: ["160, 36, 64", "16, 90, 96"],
    wash: ["230, 90, 120", "48, 170, 160"],
    inner: "255, 240, 244",
    mid: "255, 170, 190",
    outer: "56, 186, 170",
    rim: "255, 214, 224",
    fade: "200, 60, 96",
  },
  {
    id: "ember",
    sky: "#070403",
    star: "255, 196, 140",
    nebula: ["150, 64, 18", "72, 28, 8"],
    wash: ["220, 130, 48", "150, 58, 16"],
    inner: "255, 244, 230",
    mid: "255, 196, 130",
    outer: "196, 82, 28",
    rim: "255, 214, 170",
    fade: "210, 110, 36",
  },
  {
    id: "nova",
    sky: "#06080c",
    star: "186, 220, 255",
    nebula: ["30, 80, 150", "150, 48, 36"],
    wash: ["120, 180, 240", "230, 100, 70"],
    inner: "246, 250, 255",
    mid: "176, 214, 255",
    outer: "232, 112, 78",
    rim: "220, 236, 255",
    fade: "70, 130, 210",
  },
  {
    id: "copper",
    sky: "#0a0704",
    star: "230, 180, 130",
    nebula: ["120, 70, 28", "64, 36, 14"],
    wash: ["200, 130, 70", "140, 80, 36"],
    inner: "255, 244, 228",
    mid: "230, 176, 120",
    outer: "160, 96, 48",
    rim: "255, 220, 180",
    fade: "180, 110, 50",
  },
  {
    id: "radio",
    sky: "#08060a",
    star: "220, 200, 255",
    nebula: ["90, 70, 150", "140, 48, 18"],
    wash: ["170, 150, 230", "210, 90, 36"],
    inner: "250, 246, 255",
    mid: "214, 196, 255",
    outer: "214, 96, 40",
    rim: "236, 226, 255",
    fade: "140, 100, 210",
  },
  {
    id: "sage",
    sky: "#040806",
    star: "176, 220, 170",
    nebula: ["36, 100, 64", "16, 48, 32"],
    wash: ["110, 180, 120", "48, 110, 70"],
    inner: "244, 255, 242",
    mid: "176, 220, 170",
    outer: "70, 140, 90",
    rim: "214, 240, 210",
    fade: "60, 130, 80",
  },
  {
    id: "magnetar",
    sky: "#040c0a",
    star: "160, 240, 210",
    nebula: ["16, 120, 100", "120, 28, 48"],
    wash: ["70, 210, 170", "190, 50, 80"],
    inner: "240, 255, 250",
    mid: "150, 235, 200",
    outer: "200, 64, 96",
    rim: "214, 255, 236",
    fade: "36, 170, 140",
  },
];

const rgba = (rgb, alpha) => `rgba(${rgb}, ${alpha})`;
const spin = document.querySelector(".spin");
const spinIcon = spin.querySelector("svg");
const theme = document.querySelector('meta[name="theme-color"]');
let tone = palettes[0];
let turns = 0;

function dayIndex() {
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  return ((day % palettes.length) + palettes.length) % palettes.length;
}

function applyTone(index) {
  tone = palettes[index];
  document.documentElement.style.background = tone.sky;
  document.body.style.background = tone.sky;
  theme.setAttribute("content", tone.sky);
}

applyTone(dayIndex());

spin.addEventListener("click", () => {
  turns += 1;
  spinIcon.style.transform = `rotate(${turns * 180}deg)`;
  applyTone((palettes.indexOf(tone) + 1) % palettes.length);
});

const layers = { key: "", back: { alpha: false }, wash: { alpha: true }, front: { alpha: true } };
let field = null;
let fieldKey = "";

function layerContext(slot, dpr, w, h) {
  if (!slot.canvas) slot.canvas = document.createElement("canvas");
  const pw = Math.floor(w * dpr);
  const ph = Math.floor(h * dpr);
  if (slot.canvas.width !== pw || slot.canvas.height !== ph) {
    slot.canvas.width = pw;
    slot.canvas.height = ph;
    slot.ctx = null;
  }
  if (!slot.ctx) slot.ctx = slot.canvas.getContext("2d", { alpha: slot.alpha });
  return slot.ctx;
}

function ensureLayers(dpr, w, h, cx, cy, R) {
  const key = `${tone.id}|${dpr}|${w}|${h}|${R}`;
  if (layers.key === key) return layers;
  const reach = Math.hypot(w, h) * 0.62;

  const back = layerContext(layers.back, dpr, w, h);
  back.setTransform(dpr, 0, 0, dpr, 0, 0);
  back.fillStyle = tone.sky;
  back.fillRect(0, 0, w, h);
  back.translate(cx, cy);
  const nebula = back.createRadialGradient(-R * 1.3, -R * 0.15, R * 0.2, 0, 0, reach);
  nebula.addColorStop(0, rgba(tone.nebula[0], 0.3));
  nebula.addColorStop(0.5, rgba(tone.nebula[1], 0.12));
  nebula.addColorStop(1, "rgba(0,0,0,0)");
  back.fillStyle = nebula;
  back.fillRect(-w, -h, w * 2, h * 2);

  const wash = layerContext(layers.wash, dpr, w, h);
  wash.setTransform(dpr, 0, 0, dpr, cx * dpr, cy * dpr);
  wash.clearRect(-w, -h, w * 2, h * 2);
  const washPaint = wash.createRadialGradient(0, 0, R * 0.96, 0, 0, R * 3.1);
  washPaint.addColorStop(0, "rgba(0,0,0,0)");
  washPaint.addColorStop(0.34, rgba(tone.wash[0], 0.22));
  washPaint.addColorStop(0.55, rgba(tone.wash[1], 0.14));
  washPaint.addColorStop(1, "rgba(0,0,0,0)");
  wash.fillStyle = washPaint;
  wash.beginPath();
  wash.arc(0, 0, R * 3.1, 0, Math.PI * 2);
  wash.fill();

  const front = layerContext(layers.front, dpr, w, h);
  front.setTransform(dpr, 0, 0, dpr, cx * dpr, cy * dpr);
  front.clearRect(-w, -h, w * 2, h * 2);
  const rim = front.createRadialGradient(0, 0, R * 0.96, 0, 0, R * 1.22);
  rim.addColorStop(0, "rgba(255,255,255,0)");
  rim.addColorStop(0.12, rgba(tone.inner, 0.96));
  rim.addColorStop(0.34, rgba(tone.rim, 0.5));
  rim.addColorStop(1, rgba(tone.fade, 0));
  front.fillStyle = rim;
  front.beginPath();
  front.arc(0, 0, R * 1.22, 0, Math.PI * 2);
  front.fill();
  front.shadowColor = rgba(tone.inner, 0.9);
  front.shadowBlur = Math.max(18, R * 0.1);
  front.strokeStyle = rgba(tone.inner, 0.95);
  front.lineWidth = Math.max(4, R * 0.045);
  front.beginPath();
  front.arc(0, 0, R * 1.01, 0, Math.PI * 2);
  front.stroke();
  front.shadowBlur = 0;
  front.fillStyle = "#000";
  front.beginPath();
  front.arc(0, 0, R, 0, Math.PI * 2);
  front.fill();

  layers.key = key;
  return layers;
}

function starField(w, h, R) {
  const key = `${tone.id}|${w}|${h}|${R}`;
  if (field && fieldKey === key) return field;
  const reach = Math.hypot(w, h) * 0.62;
  const baked = stars.map((star) => {
    const rad = Math.max(R * 1.2, star.rf * reach);
    const streak = rad < R * 2.8 ? 5 * (1 - rad / (R * 2.8)) : 0;
    return {
      a: star.a,
      s: star.s,
      rad,
      speed: (0.000054 * (R * 3.2)) / rad,
      color: rgba(star.violet ? tone.star : "255, 252, 248", star.b),
      streak,
      r: star.s * 0.55,
    };
  });
  const rings = [];
  const ringGap = Math.max((R * 2.15) / 56, 10);
  for (let i = 0; i < 56; i += 1) {
    const t = i / 56;
    const rad = R * 1.06 + i * ringGap;
    const alpha = (1 - t) ** 1.6 * 0.55;
    const path = new Path2D();
    const segs = 4 + (i % 5);
    for (let s = 0; s < segs; s += 1) {
      const a0 = (s / segs) * Math.PI * 2 + ((i * 13) % 7) * 0.08;
      const len = 0.28 + ((i * 5 + s * 3) % 8) * 0.06;
      path.moveTo(Math.cos(a0) * rad, Math.sin(a0) * rad);
      path.arc(0, 0, rad, a0, a0 + len);
    }
    rings.push({
      path,
      color: t < 0.1 ? rgba(tone.inner, 0.45 + alpha) : t < 0.32 ? rgba(tone.mid, alpha) : rgba(tone.outer, alpha * 0.75),
      lineWidth: t < 0.12 ? 1.7 : 1.1,
      speed: 0.00013 / (0.45 + t * 2.6),
      rot0: i * 0.37,
    });
  }
  field = { baked, rings };
  fieldKey = key;
  return field;
}

function place(el, x, y, cx, cy) {
  el.style.transform = `translate3d(${x - cx}px, ${y - cy}px, 0) translate(-50%, -50%)`;
}

// Mini-game: hold to push a spark of light outward, release to fall. Points grow near the
// horizon, and the hole grows until it swallows you.
// The asset server ignores ?v=, so during a deploy an older cached page can load this script:
// detached stand-ins keep the page working there, just without the game.
const hole = document.querySelector(".hole") || document.createElement("button");
const hudScore = document.querySelector(".hud-score") || document.createElement("div");
const hudNote = document.querySelector(".hud-note") || document.createElement("div");
const touchQuery = window.matchMedia("(hover: none)");
const TAU = Math.PI * 2;
const GROW_SECONDS = 90;
const MAX_PARTS = 260;
const parts = []; // decorative particles, in px from the hole's center
let game = null;
let held = false;
let holeScale = 1;
let fling = 0;
let spinRate = 1;
let hintHover = false;
let dustClock = 0;
let best = readBest();

function readBest() {
  try {
    return Number(localStorage.getItem("dbalas.best")) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem("dbalas.best", String(score));
  } catch {
    // Private mode: the record just lasts this visit.
  }
}

// Blend two "r, g, b" palette colors.
function mix(a, b, t) {
  const x = a.split(",");
  const y = b.split(",");
  return x.map((v, i) => Math.round(+v + (+y[i] - +v) * t)).join(", ");
}

// Distances are in hole radii (R) so a resize mid-game keeps the same game.
function arena(L) {
  return { edge: (Math.min(L.w, L.h) / 2 - 14) / L.R, gap: 18 / L.R, spark: 4.5 / L.R };
}

// Leaves a thin gap at GROW_SECONDS, then keeps growing past the edge so every game ends.
function horizon(t, A) {
  return Math.min(A.edge + 0.1, 1 + Math.max(0, A.edge - A.gap - 1) * (t / GROW_SECONDS) ** 1.4);
}

function orbitSpeed(r) {
  return 1.35 * (1.35 / r) ** 1.2;
}

function polar(r, theta, R) {
  return { x: Math.cos(theta) * r * R, y: Math.sin(theta) * r * R };
}

function emit(x, y, vx, vy, life, color, size, pull, drag) {
  if (reduced) return;
  if (parts.length >= MAX_PARTS) parts.shift();
  parts.push({ x, y, vx, vy, life, max: life, color, size, pull, drag });
}

function burst(x, y, count, speed, color, pull, size = 1.6) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * TAU;
    const v = speed * (0.3 + Math.random() * 0.7);
    emit(x, y, Math.cos(a) * v, Math.sin(a) * v, 0.6 + Math.random() * 0.7, color, size * (0.6 + Math.random() * 0.8), pull, 2.2);
  }
}

// Particles with pull fall toward the hole and vanish at the horizon.
function stepParts(dt, R) {
  const edge = R * holeScale;
  for (let i = parts.length - 1; i >= 0; i -= 1) {
    const p = parts[i];
    p.life -= dt;
    const d = Math.hypot(p.x, p.y) || 1;
    if (p.life <= 0 || (p.pull && d < edge)) {
      parts[i] = parts[parts.length - 1];
      parts.pop();
      continue;
    }
    if (p.pull) {
      const a = p.pull * R * (R / d) ** 2;
      p.vx -= (p.x / d) * a * dt;
      p.vy -= (p.y / d) * a * dt;
    }
    const drag = Math.exp(-p.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

function ring(g, x, y, r0, r1, dur, color, width) {
  if (!reduced) g.rings.push({ x, y, r0, r1, dur, color, width, t: 0 });
}

function makeRock(A) {
  const sides = 6 + ((Math.random() * 3) | 0);
  return {
    r: A.edge + 0.08,
    theta: Math.random() * TAU,
    vr: -(0.12 + Math.random() * 0.12),
    w: 0.35 + Math.random() * 0.35,
    size: 4.5 + Math.random() * 3,
    spin: Math.random() * TAU,
    spinRate: (Math.random() - 0.5) * 4,
    shape: Array.from({ length: sides }, () => 0.68 + Math.random() * 0.5),
  };
}

function startGame() {
  game = {
    state: "ready",
    t: 0,
    overT: 0,
    r: 0,
    theta: -Math.PI / 2,
    vr: 0,
    score: 0,
    mult: 1,
    hot: 0,
    close: 0,
    rocks: [],
    photons: [],
    pops: [],
    rings: [],
    flares: [],
    trail: [],
    nextRock: 2.5,
    nextPhoton: 1.5,
    flash: -1,
    shake: -1,
    shown: "",
  };
  held = false;
  ring(game, 0, 0, layoutCache ? layoutCache.R : 100, Math.hypot(window.innerWidth, window.innerHeight) / 2, 0.8, tone.inner, 3);
  document.body.classList.add("playing");
  kick();
}

function endGame() {
  game = null;
  held = false;
  canvas.style.transform = "";
  document.body.classList.remove("playing");
  hudNote.textContent = "";
  kick();
}

function die(g, L, cause) {
  g.state = "over";
  g.overT = 0;
  g.deathR = g.r;
  g.deathScale = holeScale;
  g.cause = cause;
  held = false;
  const me = polar(g.r, g.theta, L.R);
  if (!reduced) {
    g.flash = 0;
    g.shake = 0;
  }
  if (cause === "rock") {
    // Shattered: the pieces fly out, then the hole pulls them in.
    burst(me.x, me.y, 34, 240, tone.inner, 1.4, 2);
    burst(me.x, me.y, 12, 160, tone.mid, 1.4, 2.4);
    ring(g, me.x, me.y, 6, 70, 0.5, tone.inner, 3);
  } else {
    // Swallowed: the light smears along its orbit into the hole.
    for (let i = 0; i < 30; i += 1) {
      const v = 60 + Math.random() * 120;
      const tx = -Math.sin(g.theta);
      const ty = Math.cos(g.theta);
      emit(me.x, me.y, tx * v + (Math.random() - 0.5) * 40, ty * v + (Math.random() - 0.5) * 40, 1.2, i % 3 ? tone.inner : tone.mid, 1.4 + Math.random(), 3, 0.4);
    }
    g.flares.push({ theta: g.theta, t: 0, dur: 0.9, power: 1.6 });
  }
  ring(g, 0, 0, holeScale * L.R, holeScale * L.R * 1.7, 0.7, tone.inner, 4);
  g.rocks.forEach((d) => {
    const p = polar(d.r, d.theta, L.R);
    burst(p.x, p.y, 5, 80, tone.mid, 2.5, 1.8);
  });
  g.rocks.length = 0;
  g.photons.length = 0;
  const final = Math.floor(g.score);
  g.newBest = final > best;
  if (g.newBest) {
    best = final;
    saveBest(best);
  }
}

function press() {
  if (!game) return;
  if (game.state === "over") {
    if (game.overT > 0.9) startGame();
    return;
  }
  held = true;
}

function release() {
  held = false;
}

function bumpNote() {
  hudNote.classList.remove("bump");
  void hudNote.offsetWidth;
  hudNote.classList.add("bump");
}

function spawnDust(dt, L, A) {
  if (reduced) return;
  dustClock += dt * (game && game.state === "play" ? 26 + game.t * 0.3 : 16);
  while (dustClock >= 1) {
    dustClock -= 1;
    const a = Math.random() * TAU;
    const d = A.edge * L.R * (0.8 + Math.random() * 0.3);
    const v = orbitSpeed(d / L.R) * d * (0.75 + Math.random() * 0.2);
    const color = Math.random() < 0.15 ? tone.outer : tone.mid;
    emit(Math.cos(a) * d, Math.sin(a) * d, -Math.sin(a) * v, Math.cos(a) * v, 3 + Math.random() * 2, color, 0.8 + Math.random() * 0.7, 2.2, 0.45);
  }
}

function stepGame(dt, L) {
  const settle = reduced ? 1 : Math.min(1, dt * 4);
  fling += ((game ? 1 : 0) - fling) * settle;
  if (Math.abs(fling - Math.round(fling)) < 0.001) fling = Math.round(fling);
  stepParts(dt, L.R);
  const g = game;
  const playing = g && g.state === "play";
  spinRate += ((playing ? 1 + 2.5 * Math.min(1, g.t / GROW_SECONDS) : 1) - spinRate) * Math.min(1, dt * 2);
  if (!g || g.state === "over") {
    holeScale += (1 - holeScale) * (g && g.overT < 0.35 ? 0 : settle);
    if (Math.abs(holeScale - 1) < 0.002) holeScale = 1;
  }
  if (!g) return;
  const A = arena(L);
  g.A = A;
  spawnDust(dt, L, A);
  for (let i = g.rings.length - 1; i >= 0; i -= 1) {
    g.rings[i].t += dt;
    if (g.rings[i].t >= g.rings[i].dur) g.rings.splice(i, 1);
  }
  for (let i = g.flares.length - 1; i >= 0; i -= 1) {
    g.flares[i].t += dt;
    if (g.flares[i].t >= g.flares[i].dur) g.flares.splice(i, 1);
  }
  for (let i = g.pops.length - 1; i >= 0; i -= 1) {
    g.pops[i].t += dt;
    if (g.pops[i].t > 0.9) g.pops.splice(i, 1);
  }
  if (g.shake >= 0) {
    g.shake += dt;
    const amp = 7 * (1 - g.shake / 0.4);
    canvas.style.transform = amp > 0 ? `translate(${(Math.random() - 0.5) * amp}px, ${(Math.random() - 0.5) * amp}px)` : "";
    if (amp <= 0) g.shake = -1;
  }
  if (g.flash >= 0) g.flash += dt;
  if (g.state === "ready") {
    if (!g.r) g.r = 1 + (A.edge - 1) * 0.5;
    g.theta += dt * orbitSpeed(g.r);
    holeScale = 1;
    if (held) g.state = "play";
  } else if (g.state === "play") {
    stepPlay(g, dt, L, A);
  } else {
    g.overT += dt;
    if (g.overT > 7) endGame();
  }
  if (game && g.state !== "over") {
    g.trail.push([g.r, g.theta]);
    if (g.trail.length > 26) g.trail.shift();
  }
}

function stepPlay(g, dt, L, A) {
  g.t += dt;
  const H = horizon(g.t, A);
  holeScale = H;
  g.vr += ((held ? 2.1 : 0) - 1.15 * (H / g.r) ** 2) * dt;
  g.vr = Math.max(-1.1, Math.min(1.1, g.vr * Math.exp(-1.4 * dt)));
  g.r += g.vr * dt;
  if (g.r >= A.edge) {
    g.r = Math.max(A.edge, H + A.spark * 0.5);
    g.vr = Math.min(0, g.vr);
    if (g.mult > 1) g.pops.push({ x: polar(g.r, g.theta, L.R).x, y: polar(g.r, g.theta, L.R).y, t: 0, text: "×1" });
    g.mult = 1;
    g.hot = 0;
  }
  g.theta += dt * orbitSpeed(g.r);
  const band = Math.max(1e-3, A.edge - H);
  g.close = Math.min(1, Math.max(0, 1 - (g.r - H) / band));
  const me = polar(g.r, g.theta, L.R);
  if (g.close > 0.7) {
    g.hot += dt;
    if (g.hot >= 2.5 && g.mult < 5) {
      g.mult += 1;
      g.hot = 0;
      ring(g, me.x, me.y, 8, 54, 0.6, tone.inner, 2.5);
      bumpNote();
    }
  }
  g.score += dt * 30 * g.close ** 3 * g.mult;
  if (held) {
    // Exhaust: pushed toward the hole and behind the spark.
    const ox = Math.cos(g.theta);
    const oy = Math.sin(g.theta);
    for (let k = 0; k < 2; k += 1) {
      const v = 70 + Math.random() * 60;
      const back = 30 + Math.random() * 40;
      emit(me.x, me.y, -ox * v + oy * back + (Math.random() - 0.5) * 30, -oy * v - ox * back + (Math.random() - 0.5) * 30, 0.35 + Math.random() * 0.2, tone.rim, 1.2 + Math.random(), 1.5, 2.5);
    }
  }
  g.nextRock -= dt;
  if (g.nextRock <= 0) {
    g.rocks.push(makeRock(A));
    g.nextRock = Math.max(0.7, 2.6 - g.t * 0.03) * (0.6 + Math.random() * 0.8);
  }
  for (let i = g.rocks.length - 1; i >= 0; i -= 1) {
    const d = g.rocks[i];
    d.r += d.vr * dt;
    d.theta += d.w * dt * (1.3 / d.r);
    d.spin += d.spinRate * dt;
    const p = polar(d.r, d.theta, L.R);
    if (d.r < H) {
      // The hole eats it: a flare on the horizon and embers sucked in.
      g.flares.push({ theta: d.theta, t: 0, dur: 0.6, power: 1 });
      burst(p.x, p.y, 10, 70, mix(tone.mid, tone.inner, 0.5), 3, 1.6);
      g.rocks.splice(i, 1);
      continue;
    }
    const gap2 = (p.x - me.x) ** 2 + (p.y - me.y) ** 2;
    // Hitbox matches the drawn rock, whose corners average 0.9 of its size.
    if (gap2 < (d.size * 0.8 + 3.5) ** 2) return die(g, L, "rock");
    // A close shave pays once, when the rock has passed without touching.
    if (gap2 < (d.size + 18) ** 2) d.near = true;
    else if (d.near && !d.grazed) {
      d.grazed = true;
      const gain = 25 * g.mult;
      g.score += gain;
      g.pops.push({ x: me.x, y: me.y, t: 0, text: "Close! +" + gain });
      ring(g, me.x, me.y, 6, 40, 0.5, mix(tone.mid, tone.inner, 0.5), 2);
      burst(me.x, me.y, 10, 120, tone.inner, 0, 1.4);
    }
  }
  g.nextPhoton -= dt;
  if (g.nextPhoton <= 0) {
    g.photons.push({ r: H + A.gap * 0.6 + Math.random() * band * 0.3, theta: g.theta + 1.5 + Math.random() * 2.5, life: 7, seed: Math.random() });
    g.nextPhoton = 2 + Math.random() * 1.5;
  }
  for (let i = g.photons.length - 1; i >= 0; i -= 1) {
    const p = g.photons[i];
    p.life -= dt;
    p.theta += 0.25 * dt;
    const at = polar(p.r, p.theta, L.R);
    if (p.life <= 0 || p.r < H + A.spark) {
      if (p.r < H + A.spark) burst(at.x, at.y, 6, 40, tone.inner, 3, 1.4);
      g.photons.splice(i, 1);
      continue;
    }
    if ((at.x - me.x) ** 2 + (at.y - me.y) ** 2 < 13 * 13) {
      const gain = 40 * g.mult;
      g.score += gain;
      g.pops.push({ x: at.x, y: at.y, t: 0, text: "+" + gain });
      ring(g, at.x, at.y, 4, 34, 0.45, tone.inner, 2);
      burst(at.x, at.y, 14, 150, tone.inner, 0, 1.6);
      g.photons.splice(i, 1);
    }
  }
  if (g.r - H < A.spark) die(g, L, "horizon");
}

function renderHud() {
  const g = game;
  if (!g) return;
  const touch = touchQuery.matches;
  let note = "";
  if (g.state === "ready") note = touch ? "Hold to rise" : "Hold click or Space to rise";
  else if (g.state === "play") note = g.mult > 1 ? `×${g.mult}` : best ? `Best ${best}` : "";
  else note = `${g.newBest ? "New best!" : `Best ${best}`} · ${touch ? "Tap" : "Click or Space"} to retry`;
  const score = String(Math.floor(g.score));
  if (hudScore.textContent !== score) hudScore.textContent = score;
  if (g.shown !== note) {
    g.shown = note;
    hudNote.textContent = note;
  }
}

function drawParts(ctx, cx, cy) {
  ctx.lineCap = "round";
  for (let i = 0; i < parts.length; i += 1) {
    const p = parts[i];
    const k = p.life / p.max;
    const x = cx + p.x;
    const y = cy + p.y;
    ctx.strokeStyle = rgba(p.color, Math.min(1, k * 1.6) * 0.85);
    ctx.lineWidth = p.size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - p.vx * 0.035, y - p.vy * 0.035);
    ctx.stroke();
  }
}

// A glowing arc hugging the horizon at one angle.
function drawFlare(ctx, cx, cy, radius, theta, power) {
  const spread = 0.16 + 0.22 * power;
  for (let k = 0; k < 3; k += 1) {
    ctx.strokeStyle = rgba(k ? tone.rim : tone.inner, Math.min(1, power) * (0.85 - k * 0.25));
    ctx.lineWidth = (1.5 + power * 2.5) * (1 + k * 1.6);
    ctx.globalAlpha = 1 / (1 + k * 1.5);
    ctx.beginPath();
    ctx.arc(cx, cy, radius, theta - spread * (1 + k * 0.4), theta + spread * (1 + k * 0.4));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawRock(ctx, d, cx, cy, R, H) {
  const x = cx + Math.cos(d.theta) * d.r * R;
  const y = cy + Math.sin(d.theta) * d.r * R;
  const heat = Math.min(1, Math.max(0, 1 - (d.r - H) / 0.45));
  const lit = mix(tone.mid, tone.inner, 0.4 + heat * 0.6);
  ctx.globalCompositeOperation = "lighter";
  // Its own streak along the orbit, in the disk's colors.
  const len = Math.min(0.7, (30 + heat * 60) / (d.r * R));
  ctx.lineCap = "butt";
  for (let k = 0; k < 6; k += 1) {
    const f = k / 6;
    ctx.strokeStyle = rgba(lit, (0.32 + heat * 0.35) * (1 - f));
    ctx.lineWidth = d.size * (0.5 - f * 0.4);
    ctx.beginPath();
    ctx.arc(cx, cy, d.r * R, d.theta - len * (f + 1 / 6), d.theta - len * f - 0.03 * (k === 0));
    ctx.stroke();
  }
  if (heat > 0) {
    const glow = d.size * (2 + heat * 2.4);
    const halo = ctx.createRadialGradient(x, y, 0, x, y, glow);
    halo.addColorStop(0, rgba(tone.inner, 0.5 * heat));
    halo.addColorStop(1, rgba(tone.inner, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, glow, 0, TAU);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  // A dark fragment lit from the hole's side, stretched by tides near the horizon.
  const stretch = 1 + heat * 1.6;
  const cos = Math.cos(d.spin);
  const sin = Math.sin(d.spin);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(d.theta);
  ctx.scale(stretch, 1 / Math.sqrt(stretch));
  ctx.beginPath();
  for (let i = 0; i < d.shape.length; i += 1) {
    const a = (i / d.shape.length) * TAU;
    const px = Math.cos(a) * d.shape[i] * d.size;
    const py = Math.sin(a) * d.shape[i] * d.size;
    const rx = px * cos - py * sin;
    const ry = px * sin + py * cos;
    if (i) ctx.lineTo(rx, ry);
    else ctx.moveTo(rx, ry);
  }
  ctx.closePath();
  ctx.fillStyle = tone.sky;
  ctx.fill();
  ctx.clip();
  // The hole is toward -x here, so the lit crescent faces it.
  const light = ctx.createLinearGradient(-d.size * 1.2, 0, d.size * 0.5, 0);
  light.addColorStop(0, rgba(lit, 0.95));
  light.addColorStop(0.45, rgba(lit, 0.35 + heat * 0.4));
  light.addColorStop(1, rgba(lit, heat * 0.3));
  ctx.fillStyle = light;
  ctx.fillRect(-d.size * 2, -d.size * 2, d.size * 4, d.size * 4);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = rgba(lit, 0.6);
  ctx.stroke();
  ctx.restore();
}

function drawPhoton(ctx, x, y, fade, now, seed) {
  const twinkle = reduced ? 1 : 0.7 + 0.3 * Math.sin(now / 140 + seed * 40);
  const halo = ctx.createRadialGradient(x, y, 0, x, y, 16);
  halo.addColorStop(0, rgba(tone.mid, 0.5 * fade));
  halo.addColorStop(1, rgba(tone.mid, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(reduced ? 0 : now / 1800 + seed * TAU);
  ctx.strokeStyle = rgba(tone.inner, 0.9 * fade);
  ctx.lineCap = "round";
  for (let k = 0; k < 4; k += 1) {
    const len = (k % 2 ? 6 : 11) * twinkle;
    ctx.lineWidth = k % 2 ? 1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos((k * Math.PI) / 2) * len, Math.sin((k * Math.PI) / 2) * len);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = rgba("255, 255, 255", fade);
  ctx.beginPath();
  ctx.arc(x, y, 2.6, 0, TAU);
  ctx.fill();
}

function drawSpark(ctx, g, cx, cy, R) {
  let r = g.r;
  let theta = g.theta;
  let alpha = 1;
  if (g.state === "over") {
    if (g.cause === "rock") return;
    const p = Math.min(1, g.overT / 0.6);
    r = g.deathR * (1 - p * p * 0.15);
    theta += p * 0.6;
    alpha = 1 - p;
    if (alpha <= 0) return;
  }
  const heat = g.close;
  const tint = mix(tone.mid, tone.outer, heat * 0.7);
  const trail = g.trail;
  ctx.lineCap = "round";
  for (let i = 1; i < trail.length; i += 1) {
    const k = i / trail.length;
    ctx.strokeStyle = rgba(tint, k * k * 0.75 * alpha);
    ctx.lineWidth = 1 + k * 5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(trail[i - 1][1]) * trail[i - 1][0] * R, cy + Math.sin(trail[i - 1][1]) * trail[i - 1][0] * R);
    ctx.lineTo(cx + Math.cos(trail[i][1]) * trail[i][0] * R, cy + Math.sin(trail[i][1]) * trail[i][0] * R);
    ctx.stroke();
  }
  const x = cx + Math.cos(theta) * r * R;
  const y = cy + Math.sin(theta) * r * R;
  const glow = (held ? 30 : 22) * (1 + heat * 0.25);
  const halo = ctx.createRadialGradient(x, y, 0, x, y, glow);
  halo.addColorStop(0, rgba("255, 255, 255", 0.95 * alpha));
  halo.addColorStop(0.3, rgba(mix(tone.inner, tone.outer, heat * 0.6), 0.5 * alpha));
  halo.addColorStop(1, rgba(tint, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, glow, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rgba("255, 255, 255", alpha);
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, TAU);
  ctx.fill();
}

function drawGame(ctx, dpr, L, now) {
  const g = game;
  if (!g && !parts.length) return;
  const { cx, cy, R } = L;
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  drawParts(ctx, cx, cy);
  ctx.globalCompositeOperation = "source-over";
  if (!g || !g.A) {
    ctx.restore();
    return;
  }
  const A = g.A;
  const H = R * holeScale;
  if (g.state !== "over") {
    // Soft outer limit: barely there, it lights up where the spark presses on it.
    ctx.strokeStyle = rgba(tone.rim, 0.09);
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, A.edge * R, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    const near = Math.max(0, 1 - (A.edge - g.r) / 0.2);
    if (near > 0) {
      ctx.strokeStyle = rgba(tone.rim, 0.5 * near);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, A.edge * R, g.theta - 0.45, g.theta + 0.45);
      ctx.stroke();
    }
  }
  ctx.globalCompositeOperation = "lighter";
  if (g.state === "play" && g.close > 0.35) drawFlare(ctx, cx, cy, H * 1.01, g.theta, ((g.close - 0.35) / 0.65) ** 2);
  for (const f of g.flares) drawFlare(ctx, cx, cy, H * 1.01, f.theta, f.power * (1 - f.t / f.dur));
  ctx.globalCompositeOperation = "source-over";
  for (const d of g.rocks) drawRock(ctx, d, cx, cy, R, holeScale);
  ctx.globalCompositeOperation = "lighter";
  for (const p of g.photons) {
    const fade = Math.min(1, p.life / 1.2, (7 - p.life) / 0.4);
    drawPhoton(ctx, cx + Math.cos(p.theta) * p.r * R, cy + Math.sin(p.theta) * p.r * R, fade, now, p.seed);
  }
  drawSpark(ctx, g, cx, cy, R);
  for (const rg of g.rings) {
    const k = rg.t / rg.dur;
    const ease = 1 - (1 - k) ** 3;
    ctx.strokeStyle = rgba(rg.color, 0.75 * (1 - k));
    ctx.lineWidth = rg.width * (1 - k) + 0.5;
    ctx.beginPath();
    ctx.arc(cx + rg.x, cy + rg.y, rg.r0 + (rg.r1 - rg.r0) * ease, 0, TAU);
    ctx.stroke();
  }
  if (g.flash >= 0 && g.flash < 0.35) {
    ctx.fillStyle = rgba(tone.inner, 0.22 * (1 - g.flash / 0.35));
    ctx.fillRect(0, 0, L.w, L.h);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.font = "500 14px Sora, sans-serif";
  ctx.textAlign = "center";
  for (const pop of g.pops) {
    const k = pop.t / 0.9;
    const rise = reduced ? 0 : (1 - (1 - k) ** 3) * 30;
    ctx.fillStyle = rgba(tone.inner, 1 - k * k);
    ctx.fillText(pop.text, cx + pop.x, cy + pop.y - 14 - rise);
  }
  ctx.restore();
}

// Discreet invitation: the rim beats every few seconds, and steadily under the pointer.
function drawHint(ctx, dpr, L, now) {
  if (game) return;
  const periodic = !reduced;
  if (!hintHover && !periodic) return;
  let k = 0.3;
  if (!reduced) {
    const t = hintHover ? now % 1400 : now % 5000;
    if (t > 1400) return;
    k = t / 1400;
  }
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.strokeStyle = rgba(tone.inner, 0.8 * (1 - k));
  ctx.lineWidth = 3 * (1 - k) + 1;
  ctx.beginPath();
  ctx.arc(L.cx, L.cy, L.R * holeScale * (1.04 + 0.3 * k), 0, TAU);
  ctx.stroke();
  ctx.restore();
}

hole.addEventListener("click", () => {
  if (!game) startGame();
});
hole.addEventListener("pointerenter", () => {
  hintHover = true;
  kick();
});
hole.addEventListener("pointerleave", () => {
  hintHover = false;
  kick();
});
canvas.addEventListener(
  "pointerdown",
  (event) => {
    if (!game || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    press();
  },
  { passive: false },
);
window.addEventListener("pointerup", release);
window.addEventListener("pointercancel", release);
window.addEventListener("blur", release);
window.addEventListener("keydown", (event) => {
  if (!game) return;
  if (event.key === "Escape") {
    endGame();
  } else if (event.key === " " || event.key === "ArrowUp") {
    event.preventDefault();
    if (!event.repeat) press();
  } else if (event.key === "Enter") {
    event.preventDefault();
  }
});
window.addEventListener("keyup", (event) => {
  if (game && (event.key === " " || event.key === "ArrowUp")) {
    event.preventDefault();
    release();
  }
});

let looping = false;
let lastNow = 0;
let spinClock = 0;

function frame(now) {
  if (document.hidden) {
    looping = false;
    lastNow = 0;
    return;
  }
  const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
  lastNow = now;
  const { dpr, w, h } = fit();
  const L = measure(w, h);
  const { R, orbit, cx, cy, offsets, mid, markOffsets, markMid, speed } = L;
  stepGame(dt, L);
  renderHud();
  if (!reduced) spinClock += dt * 1000 * spinRate;
  const clock = spinClock;
  const { back, wash, front } = ensureLayers(dpr, w, h, cx, cy, R);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(back.canvas, 0, 0, w, h);
  ctx.setTransform(dpr, 0, 0, dpr, cx * dpr, cy * dpr);
  const { baked, rings } = starField(w, h, R);
  // Gravitational lensing: light bends around the hole, so stars behind it move outward
  // and stretch along an Einstein ring that widens as the hole grows.
  const einstein = R * 1.3 * holeScale;
  const e4 = 4 * einstein * einstein;
  for (let i = 0; i < baked.length; i += 1) {
    const star = baked[i];
    const a = star.a + clock * star.speed;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const rad = (star.rad + Math.sqrt(star.rad * star.rad + e4)) / 2;
    const u = star.rad / einstein;
    const mag = Math.min(2.2, (u * u + 2) / (u * Math.sqrt(u * u + 4)));
    const x = cos * rad;
    const y = sin * rad;
    const streak = star.streak + (mag - 1) * 14;
    if (streak > 1.2) {
      ctx.strokeStyle = star.color;
      ctx.lineWidth = Math.min(2, mag);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - sin * (star.s + streak), y + cos * (star.s + streak));
      ctx.stroke();
    } else {
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(x, y, star.r * Math.sqrt(mag), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.drawImage(wash.canvas, 0, 0, w, h);
  for (let i = 0; i < rings.length; i += 1) {
    const ring = rings[i];
    const rot = clock * ring.speed + ring.rot0;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, cx * dpr, cy * dpr);
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.lineWidth;
    ctx.stroke(ring.path);
  }
  if (fling) {
    // Dim the disk while playing so the spark, debris and photons read clearly.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 0.45 * fling;
    ctx.fillStyle = tone.sky;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  const grow = holeScale;
  ctx.setTransform(dpr * grow, 0, 0, dpr * grow, cx * dpr * (1 - grow), cy * dpr * (1 - grow));
  ctx.drawImage(front.canvas, 0, 0, w, h);
  drawGame(ctx, dpr, L, now);
  drawHint(ctx, dpr, L, now);
  const away = orbit + fling * Math.hypot(w, h) * 0.6;
  const center = clock * speed - Math.PI / 2;
  for (let i = 0; i < badges.length; i += 1) {
    const ang = center + offsets[i] - mid;
    place(badges[i], cx + Math.cos(ang) * away, cy + Math.sin(ang) * away, cx, cy);
  }
  for (let i = 0; i < marks.length; i += 1) {
    const ang = center + Math.PI + markOffsets[i] - markMid;
    place(marks[i], cx + Math.cos(ang) * away, cy + Math.sin(ang) * away, cx, cy);
  }
  if (reduced && !game && holeScale === 1 && fling === 0) {
    looping = false;
    return;
  }
  requestAnimationFrame(frame);
}

function kick() {
  if (looping) return;
  looping = true;
  requestAnimationFrame(frame);
}

document.fonts.ready.then(() => {
  layoutCache = null;
  kick();
});
motionQuery.addEventListener("change", (event) => {
  reduced = event.matches;
  kick();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) kick();
});
window.addEventListener("resize", () => {
  layoutCache = null;
  kick();
});
