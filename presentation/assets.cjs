/**
 * Makes the images the slides use (written to assets/):
 *   - phone-<shot>.png   a screenshot inside a simple phone frame
 *   - crop-<name>.png    part of a screenshot as a rounded card
 *   - laptop.png         the laptop screenshot inside a laptop frame
 *   - orb-<color>.png    soft glowing light blobs for the background
 *   - icon-<name>.png    line icons (react-icons, Lucide set)
 *   - qr.png             QR code to the live site
 * Run: node assets.cjs
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const lu = require("react-icons/lu");
const QRCode = require("qrcode");

const SHOTS = path.join(__dirname, "shots");
const OUT = path.join(__dirname, "assets");
fs.mkdirSync(OUT, { recursive: true });

const roundMask = (w, h, r) => Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" ry="${r}" fill="#fff"/></svg>`);

/** A screenshot (1170 x 2532) in a phone body, with a status bar on top. */
async function phone(name) {
  const W = 600;
  const SB = 74; // status bar height
  const SH = Math.round((2532 / 1170) * W); // 1688 screenshot height
  const H = SH + SB;
  const B = 17; // bezel
  const shot = await sharp(path.join(SHOTS, `${name}.png`)).extract({ left: 0, top: 0, width: 1170, height: 2532 }).resize(W, SH).png().toBuffer();
  const { data } = await sharp(shot).extract({ left: 4, top: 4, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  const top = `rgb(${data[0]},${data[1]},${data[2]})`;
  // Drawn on a 780-wide grid, then scaled to W.
  const V = 780;
  const bar = Buffer.from(`<svg width="${W}" height="${SB}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${W}" height="${SB}" fill="${top}"/>
    <g transform="scale(${W / V})">
    <text x="96" y="62" font-family="Segoe UI" font-weight="600" font-size="30" fill="#e8eef9">10:15</text>
    <rect x="${V / 2 - 74}" y="20" width="148" height="44" rx="22" fill="#000"/>
    <g fill="#e8eef9"><rect x="${V - 196}" y="46" width="6" height="12" rx="2"/><rect x="${V - 186}" y="40" width="6" height="18" rx="2"/><rect x="${V - 176}" y="34" width="6" height="24" rx="2"/>
    <rect x="${V - 150}" y="36" width="44" height="22" rx="6" fill="none" stroke="#e8eef9" stroke-width="2.5"/><rect x="${V - 146}" y="40" width="30" height="14" rx="3"/><rect x="${V - 103}" y="43" width="4" height="8" rx="2"/></g>
    </g>
  </svg>`);
  const screen = await sharp({ create: { width: W, height: H, channels: 4, background: top } })
    .composite([{ input: bar, left: 0, top: 0 }, { input: shot, left: 0, top: SB }, { input: roundMask(W, H, 71), blend: "dest-in" }])
    .png()
    .toBuffer();
  const OW = W + B * 2;
  const OH = H + B * 2;
  const body = Buffer.from(`<svg width="${OW}" height="${OH}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4a5b82"/><stop offset="0.5" stop-color="#151d2e"/><stop offset="1" stop-color="#34446a"/>
    </linearGradient></defs>
    <rect x="2" y="2" width="${OW - 4}" height="${OH - 4}" rx="${71 + B}" fill="#05080f" stroke="url(#g)" stroke-width="4"/>
  </svg>`);
  await sharp(body).composite([{ input: screen, left: B, top: B }]).png({ compressionLevel: 9 }).toFile(path.join(OUT, `phone-${name}.png`));
}

/** Part of a screenshot (device pixels) as a rounded card. */
async function crop(name, file, box, width = 900) {
  const img = await sharp(path.join(SHOTS, `${file}.png`)).extract(box).resize(width).png().toBuffer();
  const { width: w, height: h } = await sharp(img).metadata();
  await sharp(img)
    .composite([{ input: roundMask(w, h, 36), blend: "dest-in" }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, `crop-${name}.png`));
}

/** The 1440 x 900 (x2) laptop screenshot in a thin laptop frame. */
async function laptop() {
  const W = 1600;
  const H = 1000;
  const screen = await sharp(path.join(SHOTS, "today-desktop.png")).resize(W, H).png().toBuffer();
  const B = 26;
  const OW = W + B * 2;
  const OH = H + B * 2;
  const baseH = 60;
  const svg = Buffer.from(`<svg width="${OW + 160}" height="${OH + baseH}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a475f"/><stop offset="1" stop-color="#151c2b"/></linearGradient></defs>
    <rect x="80" y="0" width="${OW}" height="${OH}" rx="30" fill="#05080f" stroke="#33415e" stroke-width="3"/>
    <path d="M0 ${OH} H${OW + 160} L${OW + 120} ${OH + baseH} H40 Z" fill="url(#b)"/>
    <rect x="${(OW + 160) / 2 - 120}" y="${OH}" width="240" height="14" rx="7" fill="#0b111e"/>
  </svg>`);
  await sharp(svg)
    .composite([{ input: await sharp(screen).composite([{ input: roundMask(W, H, 8), blend: "dest-in" }]).png().toBuffer(), left: 80 + B, top: B }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, "laptop.png"));
}

/** A soft round glow. Drawn big and blurred so it scales smoothly. */
async function orb(name, hex) {
  const S = 800;
  const svg = Buffer.from(`<svg width="${S}" height="${S}" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="r"><stop offset="0" stop-color="#${hex}" stop-opacity="0.9"/><stop offset="0.45" stop-color="#${hex}" stop-opacity="0.35"/><stop offset="1" stop-color="#${hex}" stop-opacity="0"/></radialGradient></defs>
    <circle cx="${S / 2}" cy="${S / 2}" r="${S / 2}" fill="url(#r)"/>
  </svg>`);
  await sharp(svg).png().toFile(path.join(OUT, `orb-${name}.png`));
}

/** A faint dot grid over the whole slide (16:9). */
async function dots() {
  const W = 1920;
  const H = 1080;
  let c = "";
  for (let y = 30; y < H; y += 48) for (let x = 30; x < W; x += 48) c += `<circle cx="${x}" cy="${y}" r="1.6" fill="#8494b0"/>`;
  await sharp(Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${c}</svg>`))
    .png()
    .toFile(path.join(OUT, "dots.png"));
}

async function icon(name, Comp, hex) {
  const svg = renderToStaticMarkup(React.createElement(Comp, { size: 256, color: `#${hex}`, strokeWidth: 1.75 }));
  await sharp(Buffer.from(svg)).resize(256, 256).png().toFile(path.join(OUT, `icon-${name}.png`));
}

const COLORS = {
  teal: "2ee6c9",
  blue: "5b8cff",
  amber: "ffb547",
  coral: "ff6b4a",
  green: "3ddc97",
  violet: "a78bfa",
  pink: "f472b6",
  red: "ff4d6d",
};

const PHONES = [
  "today", "talk-meal", "talk-workout", "talk-school", "gym", "gym-live", "school", "grades", "calendar",
  "plan", "plan-evening", "inbox", "gallery", "money", "life", "food", "food-search", "food-say", "food-photo",
  "talk-list2", "talk-list",
];

const ICONS = [
  ["mic", lu.LuMic, "teal"], ["school", lu.LuGraduationCap, "teal"], ["calendar", lu.LuCalendarDays, "blue"],
  ["work", lu.LuBriefcase, "amber"], ["gym", lu.LuDumbbell, "coral"], ["food", lu.LuApple, "amber"],
  ["money", lu.LuWallet, "green"], ["habits", lu.LuFlame, "violet"], ["friends", lu.LuUsers, "pink"],
  ["dollar", lu.LuBadgeDollarSign, "green"], ["browser", lu.LuGlobe, "blue"], ["phone", lu.LuSmartphone, "teal"],
  ["code", lu.LuCode, "violet"], ["db", lu.LuDatabase, "green"], ["cloud", lu.LuCloud, "blue"],
  ["sparkles", lu.LuSparkles, "violet"], ["shield", lu.LuShieldCheck, "teal"], ["inbox", lu.LuInbox, "amber"],
  ["camera", lu.LuCamera, "amber"], ["barcode", lu.LuScanBarcode, "amber"], ["search", lu.LuSearch, "amber"],
  ["bug", lu.LuBug, "red"], ["wrench", lu.LuWrench, "teal"], ["trophy", lu.LuTrophy, "amber"],
  ["mail", lu.LuMail, "blue"], ["palette", lu.LuPalette, "pink"], ["zap", lu.LuZap, "teal"],
  ["check", lu.LuCircleCheck, "green"], ["bell", lu.LuBell, "teal"], ["test", lu.LuFlaskConical, "violet"],
  ["layers", lu.LuLayers, "blue"], ["plug", lu.LuPlug, "violet"], ["user", lu.LuUserRound, "teal"],
  ["clock", lu.LuClock, "blue"], ["arrow", lu.LuArrowRight, "faint"], ["map", lu.LuMap, "teal"],
  ["msg", lu.LuMessageCircle, "violet"], ["eye", lu.LuEye, "teal"], ["git", lu.LuGitCommitHorizontal, "teal"],
];

(async () => {
  const only = process.argv[2];
  if (!only || only === "phones") for (const p of PHONES) await phone(p);
  if (!only || only === "crops") {
    // The "heard 4 things" list and the old "heard 2 things" one (device pixels).
    await crop("list-good", "talk-list2", { left: 0, top: 1080, width: 1170, height: 1452 });
    await crop("list-bad", "talk-list", { left: 0, top: 1150, width: 1170, height: 1382 });
    await crop("coach", "gym", { left: 0, top: 1560, width: 1170, height: 640 });
  }
  if (!only || only === "laptop") await laptop();
  if (!only || only === "orbs") {
    for (const [n, hex] of Object.entries(COLORS)) await orb(n, hex);
    await dots();
  }
  if (!only || only === "icons") {
    const hex = { ...COLORS, faint: "56647f", ink: "e8eef9" };
    for (const [n, C, col] of ICONS) await icon(n, C, hex[col]);
  }
  if (!only || only === "qr") {
    await QRCode.toFile(path.join(OUT, "qr.png"), "https://ethan-s-personal-dashboard.vercel.app", {
      width: 600,
      margin: 1,
      color: { dark: "#e8eef9", light: "#0f1625" },
    });
  }
  console.log("assets done");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
