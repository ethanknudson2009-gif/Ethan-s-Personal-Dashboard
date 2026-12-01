/**
 * Images for the deck (v2, cleaner look), written to assets/:
 *   bg.png / bg-hero.png   near-black background, faint blueprint grid, soft teal light
 *   frame-<shot>.png       a screenshot in a slim phone frame
 *   shadow.png, glow.png   soft shadow / light placed under phones
 *   card-<name>.png        part of a screenshot with a hairline border
 * Run: node assets.cjs
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const SHOTS = path.join(__dirname, "shots");
const OUT = path.join(__dirname, "assets");
fs.mkdirSync(OUT, { recursive: true });
const svg = (s) => Buffer.from(s);

/** 2400 x 1350 background. glowX/glowY in 0..1. */
async function background(file, glowX, glowY, strength) {
  const W = 2400, H = 1350, step = 60;
  let lines = "";
  for (let x = step; x < W; x += step) lines += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
  for (let y = step; y < H; y += step) lines += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
  const img = svg(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="glow" cx="${glowX}" cy="${glowY}" r="0.7" gradientTransform="translate(${glowX} ${glowY}) scale(0.5625 1) translate(${-glowX} ${-glowY})">
        ${[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((o) => `<stop offset="${o}" stop-color="#2ee6c9" stop-opacity="${(strength * Math.pow(1 - o, 2.2)).toFixed(4)}"/>`).join("")}
      </radialGradient>
      <radialGradient id="glow2" cx="0.05" cy="1.05" r="0.6">
        ${[0, 0.2, 0.4, 0.6, 0.8, 1].map((o) => `<stop offset="${o}" stop-color="#5b8cff" stop-opacity="${(0.1 * Math.pow(1 - o, 2)).toFixed(4)}"/>`).join("")}
      </radialGradient>
      <radialGradient id="fade" cx="${glowX}" cy="${glowY}" r="0.75">
        <stop offset="0" stop-color="#fff" stop-opacity="1"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0.15"/>
      </radialGradient>
      <mask id="m"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
    </defs>
    <rect width="${W}" height="${H}" fill="#05070d"/>
    <rect width="${W}" height="${H}" fill="url(#glow)"/>
    <rect width="${W}" height="${H}" fill="url(#glow2)"/>
    <g stroke="#9fb3d9" stroke-opacity="0.07" stroke-width="1.2" mask="url(#m)">${lines}</g>
  </svg>`);
  // Fine grain on top hides the color banding of a dark gradient.
  const noise = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const v = Math.random() < 0.5 ? 0 : 255;
    noise[i * 4] = noise[i * 4 + 1] = noise[i * 4 + 2] = v;
    noise[i * 4 + 3] = Math.floor(Math.random() * 7);
  }
  await sharp(img)
    .composite([{ input: noise, raw: { width: W, height: H, channels: 4 } }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, file));
}

/** Slim phone frame. Output 640 x ~1400, transparent corners. */
async function frame(name) {
  const W = 600, SB = 74, B = 14;
  const SH = Math.round((2532 / 1170) * W);
  const H = SH + SB;
  const shot = await sharp(path.join(SHOTS, `${name}.png`)).resize(W, SH).png().toBuffer();
  const { data } = await sharp(shot).extract({ left: 4, top: 4, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  const top = `rgb(${data[0]},${data[1]},${data[2]})`;
  const V = 780;
  const bar = svg(`<svg width="${W}" height="${SB}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${SB}" fill="${top}"/>
    <g transform="scale(${W / V})">
      <text x="96" y="62" font-family="Segoe UI" font-weight="600" font-size="30" fill="#e8eef9">10:15</text>
      <rect x="${V / 2 - 74}" y="20" width="148" height="44" rx="22" fill="#000"/>
      <g fill="#e8eef9"><rect x="${V - 196}" y="46" width="6" height="12" rx="2"/><rect x="${V - 186}" y="40" width="6" height="18" rx="2"/><rect x="${V - 176}" y="34" width="6" height="24" rx="2"/>
      <rect x="${V - 150}" y="36" width="44" height="22" rx="6" fill="none" stroke="#e8eef9" stroke-width="2.5"/><rect x="${V - 146}" y="40" width="30" height="14" rx="3"/></g>
    </g></svg>`);
  const R = 70;
  const screen = await sharp({ create: { width: W, height: H, channels: 4, background: top } })
    .composite([{ input: bar, left: 0, top: 0 }, { input: shot, left: 0, top: SB }, { input: svg(`<svg width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="${R}" fill="#fff"/></svg>`), blend: "dest-in" }])
    .png().toBuffer();
  const OW = W + B * 2, OH = H + B * 2;
  const body = svg(`<svg width="${OW}" height="${OH}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8c97ad"/><stop offset="0.25" stop-color="#2a3142"/><stop offset="0.7" stop-color="#1a1f2b"/><stop offset="1" stop-color="#5d6679"/></linearGradient></defs>
    <rect x="1.5" y="1.5" width="${OW - 3}" height="${OH - 3}" rx="${R + B}" fill="#020306" stroke="url(#rim)" stroke-width="3"/>
  </svg>`);
  await sharp(body).composite([{ input: screen, left: B, top: B }]).png({ compressionLevel: 9 }).toFile(path.join(OUT, `frame-${name}.png`));
}

/** Soft blurred shapes to sit under a phone. */
async function softs() {
  await sharp(svg(`<svg width="600" height="1200" xmlns="http://www.w3.org/2000/svg"><rect x="120" y="120" width="360" height="960" rx="120" fill="#000" fill-opacity="0.85"/></svg>`))
    .blur(60).png().toFile(path.join(OUT, "shadow.png"));
  // A round light in the app's colors: teal, plus one per area (school, gym, food, money).
  const glows = { glow: "#2ee6c9", "glow-blue": "#5b8cff", "glow-coral": "#ff6b4a", "glow-amber": "#ffb547", "glow-green": "#3ddc97" };
  for (const [file, c] of Object.entries(glows)) {
    await sharp(svg(`<svg width="800" height="800" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="g"><stop offset="0" stop-color="${c}" stop-opacity="0.55"/><stop offset="0.5" stop-color="${c}" stop-opacity="0.12"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="400" cy="400" r="400" fill="url(#g)"/></svg>`))
      .png().toFile(path.join(OUT, `${file}.png`));
  }
}

/** Part of a screenshot, rounded, with a hairline border. */
async function card(name, file, box, width = 840) {
  const img = await sharp(path.join(SHOTS, `${file}.png`)).extract(box).resize(width).png().toBuffer();
  const { width: w, height: h } = await sharp(img).metadata();
  const r = 28;
  await sharp(img)
    .composite([
      { input: svg(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" fill="#fff"/></svg>`), blend: "dest-in" },
      { input: svg(`<svg width="${w}" height="${h}"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="${r}" fill="none" stroke="#2a3346" stroke-width="2"/></svg>`) },
    ])
    .png({ compressionLevel: 9 }).toFile(path.join(OUT, `card-${name}.png`));
}

/** The app's real bottom bar (with the + talk button), edges faded into the slide. */
async function navBar() {
  const W = 1170, H = 332;
  const img = await sharp(path.join(SHOTS, "grades.png")).extract({ left: 0, top: 2200, width: W, height: H }).png().toBuffer();
  const mask = await sharp(svg(`<svg width="${W}" height="${H}"><rect x="40" y="30" width="${W - 80}" height="${H - 60}" rx="60" fill="#fff"/></svg>`)).blur(18).png().toBuffer();
  await sharp(img).ensureAlpha().composite([{ input: mask, blend: "dest-in" }]).png({ compressionLevel: 9 }).toFile(path.join(OUT, "nav.png"));
}

(async () => {
  await navBar();
  await background("bg.png", 0.92, 0.0, 0.16);
  await background("bg-hero.png", 0.78, 0.45, 0.24);
  await softs();
  for (const s of ["today", "school", "gym", "food", "money", "talk-list2", "gym-live", "food-photo", "inbox", "calendar", "grades", "life"]) await frame(s);
  await card("list-good", "talk-list2", { left: 0, top: 808, width: 1170, height: 1724 });
  await card("list-bad", "talk-list", { left: 0, top: 1150, width: 1170, height: 1382 });
  await card("food-photo", "food-photo", { left: 0, top: 1420, width: 1170, height: 880 });
  console.log("assets done");
})().catch((e) => { console.error(e); process.exit(1); });
