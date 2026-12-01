/**
 * Builds the class presentation: dashboard.pptx (13 slides, about 10 minutes).
 *   node assets.cjs   (once: background, phone frames, shadows)
 *   node build.cjs     (writes the deck, then adds the theme and animations)
 *
 * Look: near-black with a faint blueprint grid, one accent color (the app's
 * neon teal), hairline lines instead of boxes, small numbered labels in a
 * code font (Consolas), Segoe UI Semibold titles and Light numbers.
 * Speaker notes ("note cards") are on every slide.
 */
const path = require("path");
const pptxgen = require("pptxgenjs");
const { THEME, applyTheme } = require("./theme.cjs");
const { animate } = require("./animate.cjs");

const A = (f) => path.join(__dirname, "assets", f);
const OUT = path.join(__dirname, "dashboard.pptx");

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.title = "My Dashboard";
pres.author = "Ethan Knudson";
pres.subject = "Class project: a personal dashboard built with Claude Code";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };

const C = pres.SchemeColor;
// Dark theme: dk1 is the background, lt1 is the text color.
const INK = C.background1;
const MUTED = C.background2;
const PANEL = C.text2;
const TEAL = C.accent1;
const HEX = { line: "222B3D", faint: "5B6579", red: "FF4D6D", teal: "2EE6C9", ink: "F2F5FA", muted: "8A94A8", panel: "0B1020" };
const HEAD = THEME.headFontFace;
const MONO = "Consolas";
const LIGHT = "Segoe UI Light";
const W = 13.333;
const L = 0.7; // left margin
const R = W - 0.7; // right edge
const PHONE = 1400 / 628; // frame height / width
const TOTAL = 13;

// Commit history straight from git (one date per commit).
const { execSync } = require("child_process");
const DATES = execSync("git log --format=%ad --date=short", { cwd: path.join(__dirname, "..") }).toString().trim().split(/\r?\n/);
const COMMITS = DATES.length;
const PER_DAY = Object.entries(DATES.reduce((m, d) => ((m[d] = (m[d] ?? 0) + 1), m), {})).sort(([a], [b]) => a.localeCompare(b));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLabel = (d) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8))}`;
const between = (from, to) => DATES.filter((d) => d >= from && d <= to).length;
const TESTS = "7,200+"; // vitest: 7,287 passing on Nov 30
const LINES = "40k"; // src + database migrations, Nov 30

// ---------- layouts ----------
const footer = [
  { line: { x: L, y: 7.0, w: R - L, h: 0, line: { color: HEX.line, width: 0.75 } } },
  { text: { text: "MY DASHBOARD  ·  ETHAN KNUDSON", options: { x: L, y: 7.06, w: 6, h: 0.25, fontFace: MONO, fontSize: 9, color: HEX.faint, charSpacing: 1, margin: 0 } } },
  { text: { text: `/ ${TOTAL}`, options: { x: R - 0.42, y: 7.06, w: 0.42, h: 0.25, fontFace: MONO, fontSize: 9, color: HEX.faint, align: "left", margin: 0 } } },
];
pres.defineSlideMaster({
  title: "CONTENT",
  background: { path: A("bg.png") },
  objects: [
    ...footer,
    { placeholder: { options: { name: "label", type: "body", x: L, y: 0.5, w: 9, h: 0.3, fontFace: MONO, fontSize: 12, color: TEAL, charSpacing: 1, margin: 0, valign: "bottom" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: L, y: 0.85, w: R - L, h: 0.75, fontSize: 32, color: INK, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
  slideNumber: { x: R - 1.04, y: 7.06, w: 0.62, h: 0.25, fontFace: MONO, fontSize: 9, color: "5B6579", align: "right" },
});
pres.defineSlideMaster({ title: "HERO", background: { path: A("bg-hero.png") } });

// ---------- helpers ----------
let n = 0;
/** Name for an object that animates in. Same group = appears together. */
const an = (group, kind = "float") => `anim-${group}-${kind}-${++n}`;

function slide(layout, label, title) {
  const s = pres.addSlide({ masterName: layout });
  if (label) s.addText(label, { placeholder: "label" });
  if (title) s.addText(title, { placeholder: "title" });
  return s;
}

function text(s, t, o) {
  s.addText(t, { isTextBox: true, margin: 0, color: INK, fontSize: 16, valign: "top", ...o });
}
const mono = (s, t, o) => text(s, t, { fontFace: MONO, fontSize: 10.5, color: MUTED, charSpacing: 1, ...o });

function hair(s, x, y, w, h, name, color = HEX.line) {
  s.addShape(pres.shapes.LINE, { x, y, w, h, line: { color, width: 0.75 }, objectName: name });
}

function panel(s, x, y, w, h, name, o = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: o.r ?? 0.08,
    fill: { color: o.fill ?? PANEL, transparency: o.fillT ?? 15 },
    line: { color: o.line ?? HEX.line, width: 0.75 },
    objectName: name,
  });
}

/** A phone screenshot with a soft shadow (and optional teal light) behind it. */
function phone(s, shot, x, y, h, name, o = {}) {
  const w = h / PHONE;
  if (o.glow) s.addImage({ path: A(`${o.glowFile ?? "glow"}.png`), x: x + w / 2 - h * 0.55, y: y + h / 2 - h * 0.55, w: h * 1.1, h: h * 1.1, transparency: o.glowT ?? 40, objectName: o.glowName ?? an(0, "fade") });
  s.addImage({ path: A("shadow.png"), x: x - w * 0.5, y: y - h * 0.08, w: w * 2, h: h * 1.25, transparency: 20, objectName: name.startsWith("anim-") ? an(Number(name.split("-")[1]), "fade") : `${name}-shadow` });
  s.addImage({ path: A(`frame-${shot}.png`), x, y, w, h, objectName: name, altText: `App screen: ${shot}`, transparency: o.t });
  return w;
}

const notes = (s, t) => s.addNotes(t.replace(/^\s+/gm, "").trim());

// =====================================================================
// 1. TITLE
// =====================================================================
{
  const s = pres.addSlide({ masterName: "HERO" });
  mono(s, "CLASS PROJECT  /  DECEMBER 2026", { x: L, y: 2.15, w: 6, h: 0.3, fontSize: 12, color: TEAL, objectName: an(1, "fade") });
  text(s, "My Dashboard", { x: L, y: 2.5, w: 7.2, h: 1.15, fontSize: 64, fontFace: HEAD, objectName: "!!hero-title" });
  text(s, "One app for school, work, gym, food and money,\nthat I can just talk to.", { x: L, y: 3.75, w: 7, h: 0.9, fontSize: 20, color: MUTED, objectName: an(2) });
  hair(s, L, 5.1, 5.6, 0, an(3, "wipe"));
  [["$0", "SPENT"], ["3 WEEKS", "TO BUILD"], [String(COMMITS), "COMMITS"]].forEach(([v, l], i) => {
    text(s, v, { x: L + i * 1.95, y: 5.3, w: 1.9, h: 0.4, fontSize: 20, fontFace: HEAD, objectName: an(4 + i) });
    mono(s, l, { x: L + i * 1.95, y: 5.72, w: 1.9, h: 0.25, fontSize: 9.5, objectName: an(4 + i) });
  });
  text(s, "Ethan Knudson", { x: L, y: 6.5, w: 5, h: 0.35, fontSize: 15, fontFace: HEAD, objectName: an(7, "fade") });
  phone(s, "gym", 7.75, 1.35, 5.35, "!!phone-back", { t: 35 });
  phone(s, "today", 9.55, 0.7, 6.3, "!!phone-main", { glow: true, glowName: "!!glow" });
  notes(s, `Hi, I'm Ethan. For this project I built my own personal dashboard: one app for school, my job, the gym, food and money.
  The big idea is that I can just talk to it. Everything on these slides is the real app, which runs in any web browser and installs on my iPhone.
  I built it in about three weeks with Claude Code, and it cost zero dollars.`);
}

// 2. THE IDEA
{
  const s = slide("CONTENT", "01 / THE IDEA", "My day was spread across five apps");
  text(s, [{ text: "One button.", options: { breakLine: true } }, { text: "Just talk.", options: { color: TEAL } }], { x: L, y: 2.2, w: 6, h: 1.8, fontSize: 52, fontFace: HEAD, objectName: an(1) });
  text(s, "I pick up my phone, press one button and say what I need. The app figures out where it goes.", { x: L, y: 4.15, w: 5.4, h: 0.8, fontSize: 17, color: MUTED, objectName: an(2) });
  // The real bottom bar from the app: the + in the middle is the button.
  s.addImage({ path: A("glow.png"), x: L + 1.95, y: 4.95, w: 1.7, h: 1.7, transparency: 45, objectName: an(7, "fade") });
  s.addImage({ path: A("nav.png"), x: L - 0.15, y: 5.15, w: 5.75, h: 5.75 * (332 / 1170), objectName: an(7, "zoom"), altText: "The app's bottom bar with the + talk button" });
  // Two ripples around the + button, so eyes go straight to it.
  [[1.2, 45, 8], [1.6, 72, 9]].forEach(([d, t, g]) =>
    s.addShape(pres.shapes.OVAL, { x: 3.42 - d / 2, y: 5.85 - d / 2, w: d, h: d, fill: { type: "none" }, line: { color: HEX.teal, width: 1, transparency: t }, objectName: an(g, "zoom") }));
  const areas = [["School", "classes · homework · grades"], ["Work", "PRMI · tasks for Mike"], ["Gym", "splits · lifts · progress"], ["Food", "calories · protein · photos"], ["Money", "in · out · categories"]];
  const x = 7.3;
  hair(s, x, 2.05, R - x, 0, an(1, "wipe"));
  areas.forEach(([a, sub], i) => {
    const y = 2.05 + i * 0.9;
    const g = 2 + i;
    mono(s, `0${i + 1}`, { x, y: y + 0.32, w: 0.5, h: 0.3, color: TEAL, objectName: an(g) });
    text(s, a, { x: x + 0.65, y: y + 0.25, w: 1.6, h: 0.4, fontSize: 20, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: x + 2.3, y: y + 0.32, w: 3.1, h: 0.3, fontSize: 13, color: MUTED, objectName: an(g) });
    hair(s, x, y + 0.9, R - x, 0, an(g, "wipe"));
  });
  notes(s, `Before this, my life was spread across five apps: homework, work tasks, the gym, calories and money.
  So the idea was simple: one button. I pick up my phone, press it, and say what I need, like "bench 3 by 10 at 135" or "speech journal due Friday." The app figures out where it belongs.
  At the bottom is the real button from the app: the plus in the middle of the bottom bar. These five areas on the right are what it covers. Everything else in the project is built around that one button.`);
}

// 3. RULES + STACK
{
  const s = slide("CONTENT", "02 / RULES & STACK", "Built for $0, in a web browser");
  const rules = [["$0", "No paid apps, no paid AI key"], ["Web", "Runs in any browser"], ["PWA", "Installs on my iPhone, no App Store"], ["Fresh", "Ideas only, never copied code"]];
  rules.forEach(([v, l], i) => {
    const y = 2.0 + i * 1.18;
    text(s, v, { x: L, y, w: 1.9, h: 0.75, fontSize: 40, fontFace: LIGHT, color: i === 0 ? TEAL : INK, objectName: an(1 + i) });
    text(s, l, { x: L + 2.0, y: y + 0.24, w: 3.4, h: 0.4, fontSize: 15, color: MUTED, objectName: an(1 + i) });
    if (i < 3) hair(s, L, y + 1.0, 5.4, 0, an(1 + i, "wipe"));
  });
  // The stack, top to bottom.
  const bx = 6.9, bw = 3.5;
  const box = (y, tag, name, sub, g, x = bx, w = bw, cost = "$0") => {
    panel(s, x, y, w, 1.12, an(g));
    mono(s, tag, { x: x + 0.22, y: y + 0.16, w: w - 0.4, h: 0.22, fontSize: 9, color: TEAL, objectName: an(g) });
    mono(s, cost, { x: x + w - 1.42, y: y + 0.16, w: 1.2, h: 0.22, fontSize: 9, color: HEX.faint, align: "right", objectName: an(g) });
    text(s, name, { x: x + 0.22, y: y + 0.4, w: w - 0.4, h: 0.32, fontSize: 16, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: x + 0.22, y: y + 0.74, w: w - 0.4, h: 0.28, fontSize: 11.5, color: MUTED, objectName: an(g) });
  };
  box(2.0, "CLIENT", "iPhone + browser", "mic · Apple Shortcut · home-screen app", 5);
  box(3.6, "APP", "Next.js on Vercel", "website + API · free plan", 6);
  box(5.2, "DATA", "Supabase", "Postgres · login · row-level security", 7);
  s.addImage({ path: A("glow.png"), x: 10.95 + (R - 10.95) / 2 - 1.3, y: 4.16 - 1.3, w: 2.6, h: 2.6, transparency: 55, objectName: an(8, "fade") });
  box(3.6, "AI", "Claude Pro", "MCP connector", 8, 10.95, R - 10.95, "+$0");
  // The punchline: what all of it costs per month.
  hair(s, 10.95, 5.35, R - 10.95, 0, an(9, "wipe"));
  mono(s, "MONTHLY BILL", { x: 10.95, y: 5.5, w: R - 10.95, h: 0.22, fontSize: 9, objectName: an(9, "fade") });
  text(s, "$0.00", { x: 10.95, y: 5.72, w: R - 10.95, h: 0.65, fontSize: 36, fontFace: LIGHT, color: TEAL, objectName: an(9) });
  const vline = (y, g) => s.addShape(pres.shapes.LINE, { x: bx + bw / 2, y, w: 0, h: 0.48, line: { color: HEX.teal, width: 1, endArrowType: "triangle" }, objectName: an(g, "wipe") });
  vline(3.12, 6);
  vline(4.72, 7);
  s.addShape(pres.shapes.LINE, { x: bx + bw, y: 4.16, w: 10.95 - bx - bw, h: 0, line: { color: HEX.teal, width: 1, beginArrowType: "triangle", endArrowType: "triangle" }, objectName: an(8, "wipe") });
  notes(s, `We set four rules on day one. Zero dollars: no paid apps and no paid AI. It has to run in a web browser, which was the teacher's one hard requirement. It installs on my iPhone like a real app without the App Store; that's called a PWA. And everything is written from scratch: we took ideas from other apps, never their code.
  On the right is the stack. The website is Next.js, hosted free on Vercel. Data lives in Supabase, a free database where only I can see my data. And Claude plugs in through a connector on my normal Claude Pro plan, so there's no AI bill.`);
}

// 4. ROADMAP
{
  const s = slide("CONTENT", "03 / ROADMAP", "Three weeks, start to now");
  const steps = [
    ["NOV 10", "Plan", "brainstorm, research,\nthe rules", null, ["2026-11-10", "2026-11-16"]],
    ["NOV 17", "Foundation", "Today, classes,\ncalendar, login", "calendar", ["2026-11-17", "2026-11-17"]],
    ["NOV 18–21", "Talk + Claude", "mic, review inbox,\nconnector, money", "inbox", ["2026-11-18", "2026-11-21"]],
    ["NOV 22–23", "Gym + voice", "exercise library,\ncoach, mic tests", "gym-live", ["2026-11-22", "2026-11-23"]],
    ["NOV 24–30", "Food", "calorie tracker,\nphotos, barcodes", "food", ["2026-11-24", "2026-11-30"]],
    ["NEXT", "Social", "friends,\nleaderboards", null, null],
  ];
  const x0 = 0.95, step = 2.1, y = 2.42;
  const ph = 2.75, pw = ph / PHONE, py = 3.98;
  // Done part of the line is teal; what's next is dashed.
  s.addShape(pres.shapes.LINE, { x: x0, y, w: step * 4, h: 0, line: { color: HEX.teal, width: 1.25, transparency: 35 }, objectName: an(1, "wipe") });
  s.addShape(pres.shapes.LINE, { x: x0 + step * 4, y, w: step, h: 0, line: { color: "33405A", width: 1.25, dashType: "dash" }, objectName: an(1, "wipe") });
  steps.forEach(([d, name, sub, shot, range], i) => {
    const x = x0 + i * step;
    const tx = x - 0.09;
    const g = 2 + i;
    const next = !range;
    if (i === 4) s.addShape(pres.shapes.OVAL, { x: x - 0.2, y: y - 0.2, w: 0.4, h: 0.4, fill: { color: HEX.teal, transparency: 82 }, line: { color: HEX.teal, width: 0.75, transparency: 50 }, objectName: an(g, "zoom") });
    s.addShape(pres.shapes.OVAL, { x: x - 0.09, y: y - 0.09, w: 0.18, h: 0.18, fill: { color: next ? HEX.panel : HEX.teal }, line: { color: HEX.teal, width: 1 }, objectName: an(g, "zoom") });
    mono(s, i === 4 ? `${d}  ·  NOW` : d, { x: tx, y: y - 0.5, w: 2, h: 0.25, fontSize: 10, color: next ? MUTED : TEAL, objectName: an(g) });
    text(s, name, { x: tx, y: y + 0.28, w: 2.05, h: 0.4, fontSize: 19, fontFace: HEAD, color: next ? MUTED : INK, objectName: an(g) });
    text(s, sub, { x: tx, y: y + 0.7, w: 2.05, h: 0.5, fontSize: 12, color: MUTED, objectName: an(g) });
    if (range) mono(s, `${between(...range)} COMMITS`, { x: tx, y: y + 1.24, w: 1.9, h: 0.22, fontSize: 9, color: HEX.faint, objectName: an(g, "fade") });
    const v = 8 + i; // the screens come in after the timeline
    if (shot) {
      phone(s, shot, tx, py, ph, an(v));
    } else if (!next) {
      // Plan: the docs we wrote before any code.
      panel(s, tx, py, pw, ph, an(v), { r: 0.16 });
      mono(s, "docs/", { x: tx + 0.14, y: py + 0.2, w: pw - 0.2, h: 0.2, fontSize: 8.5, color: TEAL, objectName: an(v) });
      ["brainstorm", "apps", "repos", "iphone + ai", "rules", "roadmap", "architecture", "schedule", "design"].forEach((f, k) =>
        mono(s, `0${k + 1} ${f}`, { x: tx + 0.14, y: py + 0.5 + k * 0.235, w: pw - 0.2, h: 0.2, fontSize: 8, charSpacing: 0, objectName: an(v) }));
    } else {
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: tx, y: py, w: pw, h: ph, rectRadius: 0.16, fill: { color: HEX.panel, transparency: 60 }, line: { color: "33405A", width: 1, dashType: "dash" }, objectName: an(v) });
      mono(s, "SOON", { x: tx, y: py + ph / 2 - 0.12, w: pw, h: 0.24, fontSize: 10, align: "center", objectName: an(v) });
    }
  });
  notes(s, `Here's the timeline. On November 10th we planned: what I wanted, research on other apps, and the rules. That's the docs folder on the left, written before any code.
  November 17th was the biggest building day: the Today screen, classes, calendar and login.
  Next came the mic, the review Inbox, the Claude connector and money. Then we rebuilt the gym and stress-tested how the app understands my voice.
  This last week was all food: a full calorie tracker with photos and barcodes. Under each step is a real screen from that week. Next up is the social part: friends and leaderboards.`);
}

// 5. TODAY
{
  const s = slide("CONTENT", "04 / HOME", "Today: what needs me, at a glance");
  const px = 8.9, py = 0.62, ph = 6.25;
  const pw = phone(s, "today", px, py, ph, "!!phone-main", { glow: true, glowName: "!!glow", glowT: 55 });
  const items = [
    ["01", "What's left today", "A ring that fills as I finish things", 0.315],
    ["02", "The class I'm in now", "From my real bell schedule", 0.475],
    ["03", "Gym, up next", "Today's split and a tip from last time", 0.74],
  ];
  items.forEach(([num, head, sub, fy], i) => {
    // Each row sits level with the part of the phone it's about, so the line runs straight.
    const ty = py + ph * fy;
    const y = ty - 0.2;
    const g = 1 + i;
    mono(s, num, { x: L, y: y + 0.06, w: 0.6, h: 0.3, fontSize: 12, color: TEAL, objectName: an(g) });
    text(s, head, { x: L + 0.7, y, w: 5, h: 0.42, fontSize: 22, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: L + 0.7, y: y + 0.48, w: 5, h: 0.35, fontSize: 14, color: MUTED, objectName: an(g) });
    const lx = L + 0.7 + Math.min(5, head.length * 0.155) + 0.3;
    const ex = px + pw * 0.08;
    s.addShape(pres.shapes.LINE, { x: lx, y: ty, w: ex - lx, h: 0, line: { color: HEX.teal, width: 0.75, transparency: 45, dashType: "sysDot" }, objectName: an(g, "wipe") });
    s.addShape(pres.shapes.OVAL, { x: ex - 0.13, y: ty - 0.13, w: 0.26, h: 0.26, fill: { color: HEX.teal, transparency: 75 }, line: { color: HEX.teal, width: 0 }, objectName: an(g, "zoom") });
    s.addShape(pres.shapes.OVAL, { x: ex - 0.06, y: ty - 0.06, w: 0.12, h: 0.12, fill: { color: HEX.teal }, line: { color: HEX.teal, width: 0 }, objectName: an(g, "zoom") });
  });
  notes(s, `This is the home screen, called Today. It's what I see first.
  Number one: a ring showing what's left to do today. It fills up as I check things off.
  Number two: it knows which class I'm in right now, because it has my real schedule.
  Number three: the gym card says which day of my split is next, with a tip from my last workout, like "bench felt easy, try 140."
  And the Talk button is right there at the top.`);
}

// 6. VOICE
{
  const s = slide("CONTENT", "05 / TALK TO IT", "Four things, one sentence");
  panel(s, L, 2.0, 6.7, 1.55, an(1));
  mono(s, "›  VOICE INPUT", { x: L + 0.3, y: 2.18, w: 4, h: 0.25, fontSize: 9.5, color: TEAL, objectName: an(1) });
  // The four parts in white; the "and"s that split them are dimmed.
  const said = ["bench 3x10 at 135", "spent 12 on lunch", "speech journal due friday", "send mike the henderson files by 5"];
  const runs = said.flatMap((p, i) => (i ? [{ text: " and ", options: { color: HEX.faint } }, { text: p }] : [{ text: p }]));
  text(s, runs, { x: L + 0.3, y: 2.5, w: 6.1, h: 1.1, fontSize: 16, fontFace: MONO, objectName: an(1) });
  s.addShape(pres.shapes.OVAL, { x: L + 6.7 - 1.12, y: 2.245, w: 0.1, h: 0.1, fill: { color: HEX.red }, line: { color: HEX.red, width: 0 }, objectName: an(1, "fade") });
  mono(s, "REC 0:07", { x: L + 6.7 - 0.95, y: 2.18, w: 0.8, h: 0.25, fontSize: 9.5, color: MUTED, objectName: an(1, "fade") });
  mono(s, "↓  SPLIT + SORTED", { x: L + 0.3, y: 3.95, w: 4, h: 0.25, fontSize: 9.5, objectName: an(2, "fade") });
  const rows = [["GYM", "Bench press", "3×10 @ 135 lb"], ["MONEY", "Lunch", "$12"], ["SCHOOL", "Speech: journal", "due Fri"], ["WORK", "Send Mike the Henderson files", "today 5 PM"]];
  hair(s, L, 4.35, 6.7, 0, an(2, "wipe"));
  rows.forEach(([d, item, det], i) => {
    const y = 4.35 + i * 0.58;
    const g = 3 + i;
    mono(s, d, { x: L + 0.05, y: y + 0.18, w: 1.1, h: 0.25, fontSize: 10, color: TEAL, objectName: an(g) });
    text(s, item, { x: L + 1.3, y: y + 0.14, w: 3.8, h: 0.32, fontSize: 15, objectName: an(g) });
    text(s, det, { x: L + 4.9, y: y + 0.16, w: 1.75, h: 0.3, fontSize: 13, color: MUTED, align: "right", objectName: an(g) });
    hair(s, L, y + 0.58, 6.7, 0, an(g, "wipe"));
  });
  const cw = 3.6, ch = cw * (1724 / 1170);
  s.addImage({ path: A("shadow.png"), x: 8.5 - 0.8, y: 1.25, w: cw + 1.6, h: ch + 0.6, transparency: 25, objectName: "!!phone-main-shadow" });
  s.addImage({ path: A("card-list-good.png"), x: 8.5, y: 1.4, w: cw, h: ch, objectName: "!!phone-main", altText: "Heard 4 things: Bench, Lunch, Speech journal, Send Mike the files" });
  notes(s, `This is the part I'm proudest of. Here's one real sentence I said: "bench 3x10 at 135 and spent 12 on lunch and speech journal due Friday and send Mike the Henderson files by 5."
  The app splits it into four separate things and sends each to the right place: a workout set to the gym, twelve dollars to money, a Speech assignment due Friday, and a work task for 5 PM.
  On the right is the real screen. I always see this preview before anything is saved, so nothing wrong gets saved by accident.
  We wrote our own code for this, and it's tested against more than a thousand made-up sentences written the way people actually talk.`);
}

// 7. TOUR
{
  const s = slide("CONTENT", "06 / THE APP", "Every part of my day, in one app");
  const set = [
    ["school", "SCHOOL", "Grades, homework, syllabus import", "blue"],
    ["gym", "GYM", "Live workouts, 483 exercises, a coach", "coral"],
    ["food", "FOOD", "14,000+ foods, photos, barcodes", "amber"],
    ["money", "MONEY", "Cash App import, spending by category", "green"],
  ];
  const ph = 4.5, pw = ph / PHONE, gap = 3.15;
  const x0 = (W - (gap * 3 + pw)) / 2;
  set.forEach(([shot, tag, cap, tint], i) => {
    const x = x0 + i * gap;
    const g = 1 + i;
    // Each area glows in its own color from the app.
    phone(s, shot, x, 1.65, ph, i === 1 ? "!!phone-main" : an(g), { glow: true, glowFile: `glow-${tint}`, glowName: an(g, "fade"), glowT: 25 });
    mono(s, tag, { x: x - 0.4, y: 6.24, w: pw + 0.8, h: 0.22, fontSize: 10, color: TEAL, align: "center", objectName: an(g, "fade") });
    text(s, cap, { x: x - 0.55, y: 6.47, w: pw + 1.1, h: 0.3, fontSize: 12, color: MUTED, align: "center", objectName: an(g, "fade") });
  });
  notes(s, `Here's a quick tour. School has my eight real classes, homework, and grades with "what do I need on the final." I can upload a syllabus and it turns into assignments.
  Gym follows my four-day split. Workouts open already filled in from last time, with a rest timer, 483 exercises and a coach that reads every set.
  Food is a full calorie tracker: over 14,000 foods, plus photos and barcode scanning.
  Money tracks what comes in from my paycheck and what goes out, and imports my Cash App statement.
  There's also a calendar, reminders, habits and a morning and evening planner, all in the same app.`);
}

// 8. AI FOR $0
{
  const s = slide("CONTENT", "07 / AI FOR $0", "Two kinds of AI, zero cost");
  const colW = (R - L - 0.3) / 2;
  [[L, 1], [L + colW + 0.3, 5]].forEach(([x, g]) => panel(s, x, 1.95, colW, 4.4, an(g)));
  // Left: Claude connector.
  const lx = L + 0.35;
  mono(s, "CLAUDE CONNECTOR  ·  MCP", { x: lx, y: 2.25, w: 5, h: 0.25, fontSize: 9.5, color: TEAL, objectName: an(1) });
  text(s, "Claude reads and writes my dashboard", { x: lx, y: 2.55, w: colW - 0.7, h: 0.4, fontSize: 19, fontFace: HEAD, objectName: an(1) });
  text(s, "On my regular Pro plan. No API key, no bill.", { x: lx, y: 3.0, w: colW - 0.7, h: 0.3, fontSize: 13, color: MUTED, objectName: an(1) });
  const bubble = (t, x, y, w, me, g) => {
    s.addText(t, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, x, y, w, h: me ? 0.46 : 0.78, rectRadius: 0.12, fill: { color: me ? HEX.teal : "151C2C" }, line: { color: me ? HEX.teal : HEX.line, width: 0.75 }, fontSize: 12.5, color: me ? "05070D" : INK, bold: me, margin: [10, 10, 4, 4], valign: "middle", objectName: an(g) });
  };
  mono(s, "ME", { x: lx + colW - 0.7 - 2.2, y: 3.42, w: 2.2, h: 0.2, fontSize: 8.5, align: "right", objectName: an(2) });
  mono(s, "CLAUDE", { x: lx, y: 4.02, w: 2, h: 0.2, fontSize: 8.5, objectName: an(3) });
  bubble("log my food photos", lx + colW - 0.7 - 2.2, 3.6, 2.2, true, 2);
  bubble("Found 2 photos: chicken bowl ≈ 650 cal, apple ≈ 95 cal. Save both?", lx, 4.2, 3.9, false, 3);
  bubble("yes", lx + colW - 0.7 - 0.8, 5.15, 0.8, true, 4);
  mono(s, "✓ SAVED TO FOOD", { x: lx, y: 5.95, w: 3, h: 0.25, fontSize: 10, color: TEAL, objectName: an(4, "fade") });
  // Right: on-phone vision.
  const rx = L + colW + 0.3 + 0.35;
  mono(s, "ON-PHONE VISION  ·  CLIP", { x: rx, y: 2.25, w: 5, h: 0.25, fontSize: 9.5, color: TEAL, objectName: an(5) });
  text(s, "The phone names the food", { x: rx, y: 2.55, w: colW - 0.7, h: 0.4, fontSize: 19, fontFace: HEAD, objectName: an(5) });
  text(s, "A free, open-source model running in the browser.", { x: rx, y: 3.0, w: colW - 0.7, h: 0.3, fontSize: 13, color: MUTED, objectName: an(5) });
  const steps = [["01", "Snap a photo"], ["02", "It guesses “apple”"], ["03", "I check the amount"], ["04", "Saved, never uploaded"]];
  steps.forEach(([num, t], i) => {
    const y = 3.62 + i * 0.68;
    mono(s, num, { x: rx, y: y + 0.05, w: 0.5, h: 0.25, fontSize: 10.5, color: TEAL, objectName: an(6 + i) });
    text(s, t, { x: rx + 0.55, y, w: 2.1, h: 0.35, fontSize: 14, objectName: an(6 + i) });
    if (i < 3) hair(s, rx, y + 0.52, 2.5, 0, an(6 + i, "wipe"));
  });
  // The real "Add food" sheet from the app, Photo tab open.
  const fw = 2.3, fh = fw * (880 / 1170);
  s.addImage({ path: A("shadow.png"), x: R - 0.35 - fw - 0.4, y: 3.95 - 0.25, w: fw + 0.8, h: fh + 0.6, transparency: 35, objectName: an(5, "fade") });
  s.addImage({ path: A("card-food-photo.png"), x: R - 0.35 - fw, y: 3.95, w: fw, h: fh, objectName: an(5, "float"), altText: "The app's Add food sheet with Take a photo and Choose a photo" });
  notes(s, `AI usually costs money through something called an API key. We found two ways around that.
  On the left: a connector, using a standard called MCP, that lets Claude on my regular Pro plan read and write my dashboard. I can say "log my food photos," Claude looks at them, estimates the food, and only saves after I say yes.
  On the right: for quick food photos, we found a free, open-source image model called CLIP that runs right inside the browser on my phone. It guesses the food, I check the amount, and it's saved. The photo never gets uploaded.`);
}

// 9. PERSONALIZED
{
  const s = slide("CONTENT", "08 / PERSONALIZED", "Built around my life, not a template");
  const cells = [
    ["CLASSES", "My 8 real classes", "World History to AutoCAD, with real grades"],
    ["WORK", "PRMI and Mike", "Knows LE, VOE, pre-approval and “primary”"],
    ["GYM", "My 4-day split", "Chest → back → legs → shoulders, plus a coach"],
    ["VOICE", "How I actually talk", "“tricep school crusher” → skull crushers"],
    ["TIME", "Arizona time", "No daylight-saving mix-ups"],
    ["FOOD", "My usual breakfast", "One tap, every morning"],
  ];
  // 2 x 3 grid on the left, the real Grades screen (my classes) on the right.
  const gw = 7.6, cw = gw / 2, top = 1.95, rh = 1.6;
  [0, 1, 2, 3].forEach((k) => hair(s, L, top + rh * k, gw, 0, an(1 + k * 2, "wipe")));
  hair(s, L + cw, top, 0, rh * 3, an(1, "fade"));
  cells.forEach(([tag, head, sub], i) => {
    const x = L + (i % 2) * cw + (i % 2 ? 0.35 : 0);
    const y = top + Math.floor(i / 2) * rh + 0.26;
    const g = 1 + i;
    mono(s, tag, { x, y, w: cw - 0.5, h: 0.25, fontSize: 9.5, color: TEAL, objectName: an(g) });
    text(s, head, { x, y: y + 0.3, w: cw - 0.5, h: 0.42, fontSize: 20, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x, y: y + 0.76, w: cw - 0.5, h: 0.5, fontSize: 13, color: MUTED, objectName: an(g) });
  });
  phone(s, "grades", 9.35, 0.62, 6.25, an(8), { glow: true, glowName: an(0, "fade"), glowT: 55 });
  notes(s, `This is what makes it mine instead of a generic app.
  It has my eight real classes. It knows my job at PRMI, my loan officer Mike, and loan words like LE and VOE. It follows my exact gym split.
  It understands how I talk. When the iPhone mic heard "tricep school crusher," we taught it that I meant skull crushers.
  It runs on Arizona time, since we don't do daylight saving. And it remembers what I usually eat for breakfast, so logging it is one tap.`);
}

// 10. NUMBERS
{
  const s = slide("CONTENT", "09 / BY THE NUMBERS", "Three weeks of building");
  const stats = [[String(COMMITS), "COMMITS"], [LINES, "LINES OF CODE"], [TESTS, "AUTOMATED TESTS"], ["$0", "SPENT"]];
  const cw = (R - L) / 4;
  stats.forEach(([v, l], i) => {
    const x = L + i * cw;
    const g = 1 + i;
    text(s, v, { x: x + (i ? 0.35 : 0), y: 1.85, w: cw - 0.4, h: 0.95, fontSize: 54, fontFace: LIGHT, color: i === 3 ? TEAL : INK, objectName: an(g) });
    mono(s, l, { x: x + (i ? 0.35 : 0), y: 2.85, w: cw - 0.4, h: 0.25, fontSize: 10, objectName: an(g) });
    if (i) hair(s, x, 1.95, 0, 1.15, an(g, "fade"));
  });
  hair(s, L, 3.45, R - L, 0, an(5, "wipe"));
  mono(s, "COMMITS PER DAY", { x: L, y: 3.65, w: 4, h: 0.25, fontSize: 10, color: TEAL, objectName: an(6, "fade") });
  // Commits per day, drawn by hand so each bar can rise in turn.
  const base = 6.5, maxH = 2.05, slot = (R - L) / PER_DAY.length, bw = Math.min(0.62, slot * 0.46);
  const max = Math.max(...PER_DAY.map(([, c]) => c));
  const story = { "2026-11-17": "FOUNDATION DAY", "2026-11-23": "GYM + VOICE TESTS" };
  hair(s, L, base, R - L, 0, an(6, "wipe"));
  PER_DAY.forEach(([d, c], i) => {
    const x = L + slot * i + (slot - bw) / 2;
    const h = Math.max(0.05, (c / max) * maxH);
    const g = 7 + i;
    const big = Boolean(story[d]);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: base - h, w: bw, h, rectRadius: 0.035, fill: { color: HEX.teal, transparency: big ? 0 : 55 }, line: { color: HEX.teal, width: 0, transparency: 100 }, objectName: an(g, "rise") });
    text(s, String(c), { x: x - 0.3, y: base - h - 0.36, w: bw + 0.6, h: 0.3, fontSize: 14, fontFace: big ? HEAD : LIGHT, color: big ? INK : MUTED, align: "center", objectName: an(g, "fade") });
    mono(s, dayLabel(d).toUpperCase(), { x: x - 0.3, y: base + 0.12, w: bw + 0.6, h: 0.22, fontSize: 8.5, align: "center", color: big ? TEAL : HEX.faint, objectName: an(g, "fade") });
    if (big) {
      const nx = x + bw + 0.12, ny = base - h + 0.02;
      hair(s, nx, ny + 0.11, 0.25, 0, an(7 + PER_DAY.length, "wipe"), HEX.teal);
      mono(s, story[d], { x: nx + 0.32, y: ny, w: 2.2, h: 0.22, fontSize: 9, color: TEAL, objectName: an(7 + PER_DAY.length, "fade") });
    }
  });
  notes(s, `Some numbers. ${COMMITS} commits: a commit is one saved step, and my teacher can read every one of them on GitHub.
  About 40,000 lines of code, all written from scratch. More than 7,000 automated tests run on every change, so new features don't break old ones. And still zero dollars.
  The chart shows commits per day. November 17th was the biggest day with 39, when the foundation went in. The second spike, November 23rd, was the gym rework and the voice stress tests. It came in bursts around school and work.`);
}

// 11. HARDEST BUG
{
  const s = slide("CONTENT", "10 / HARDEST BUG", "The iPhone mic only worked once");
  const x0 = 1.0, step = 1.05, y = 2.5;
  // What each try actually was.
  const tries = [["mute tap", "sounds"], ["one shared", "recognizer"], ["long / short", "modes"], ["iPhone audio", "session"], ["no sounds", "after mic"], ["fresh hidden", "page"]].map((t) => t.join("\n"));
  hair(s, x0, y, step * 5, 0, an(1, "wipe"), "33405A");
  for (let i = 0; i < 6; i++) {
    const x = x0 + i * step;
    const ok = i === 5;
    s.addShape(pres.shapes.OVAL, { x: x - 0.11, y: y - 0.11, w: 0.22, h: 0.22, fill: { color: ok ? HEX.teal : HEX.panel }, line: { color: ok ? HEX.teal : HEX.red, width: 1 }, objectName: an(2 + i, "zoom") });
    mono(s, ok ? "FIX" : `TRY ${i + 1}`, { x: x - 0.5, y: y + 0.25, w: 1.0, h: 0.25, fontSize: 9.5, align: "center", color: ok ? TEAL : MUTED, objectName: an(2 + i, "fade") });
    text(s, tries[i], { x: x - 0.52, y: y + 0.55, w: 1.04, h: 0.45, fontSize: 10.5, align: "center", color: ok ? INK : HEX.faint, objectName: an(2 + i, "fade") });
  }
  const col = (x, tag, head, body, color, g) => {
    mono(s, tag, { x, y: 4.35, w: 2.7, h: 0.25, fontSize: 9.5, color, objectName: an(g) });
    text(s, head, { x, y: 4.65, w: 2.7, h: 0.4, fontSize: 19, fontFace: HEAD, objectName: an(g) });
    text(s, body, { x, y: 5.1, w: 2.7, h: 1.3, fontSize: 13.5, color: MUTED, objectName: an(g) });
  };
  hair(s, L, 4.1, 6.1, 0, an(8, "wipe"));
  col(L, "TRIES 1–5", "Guessing", "Five different fixes based on guesses. None of them worked.", HEX.red, 8);
  col(L + 3.3, "TRY 6", "Measuring", "A tiny log showed the iPhone handed over a silent mic. Fix: a fresh hidden page each time.", TEAL, 9);
  hair(s, 7.55, 2.0, 0, 4.6, an(10, "fade"));
  text(s, [{ text: "Stop guessing.", options: { color: MUTED, breakLine: true } }, { text: "Measure.", options: { color: TEAL } }], { x: 8.05, y: 1.95, w: 4.6, h: 1.6, fontSize: 42, fontFace: HEAD, objectName: an(10) });
  // What the little log looked like (timings and errors only, never my words).
  const lx = 8.05, lw = R - lx, ly = 3.85;
  panel(s, lx, ly, lw, 2.25, an(11));
  mono(s, "[mic] LOG  ·  NO WORDS, JUST EVENTS", { x: lx + 0.25, y: ly + 0.2, w: lw - 0.5, h: 0.22, fontSize: 8.5, color: HEX.faint, objectName: an(11) });
  [
    ["listen 1", "words ✓", INK],
    ["listen 2", "error: audio-capture", HEX.red],
    ["listen 3", "error: audio-capture", HEX.red],
    ["fresh page", "words ✓", TEAL],
  ].forEach(([a, b, c], i) => {
    const y = ly + 0.58 + i * 0.38;
    mono(s, `›  ${a}`, { x: lx + 0.25, y, w: 1.8, h: 0.25, fontSize: 11, color: MUTED, charSpacing: 0, objectName: an(12 + i, "wipe") });
    mono(s, b, { x: lx + 2.0, y, w: lw - 2.2, h: 0.25, fontSize: 11, color: c, charSpacing: 0, objectName: an(12 + i, "wipe") });
  });
  mono(s, "FIXED NOV 24", { x: lx, y: 6.35, w: 3, h: 0.25, fontSize: 10.5, color: TEAL, objectName: an(16, "fade") });
  notes(s, `The hardest bug: the mic on my iPhone worked the first time I opened the app, and then never again.
  We tried five different fixes based on guesses, and none of them worked.
  So we stopped guessing. We made the phone send a tiny log of what the mic was doing, only timings, never my words. The log showed the iPhone was handing the page a silent microphone. The fix was to do every listen in a brand-new hidden page that gets thrown away afterward. It's been fixed since November 24th.
  The biggest lesson of the whole project: when you're stuck, stop guessing and measure.`);
}

// 12. IMPROVING + NEXT
{
  const s = slide("CONTENT", "11 / WHAT'S NEXT", "Still improving, and what comes next");
  const list = (x, w, tag, items, g0) => {
    mono(s, tag, { x, y: 2.0, w, h: 0.25, fontSize: 10, color: TEAL, objectName: an(g0, "fade") });
    hair(s, x, 2.4, w, 0, an(g0, "wipe"));
    items.forEach(([head, sub, tag, tone], i) => {
      const y = 2.4 + i * 1.08;
      const g = g0 + 1 + i;
      text(s, head, { x, y: y + 0.2, w: w - 1.5, h: 0.38, fontSize: 18, fontFace: HEAD, objectName: an(g) });
      // A small status tag on the right of each row.
      const tw = 0.16 + tag.length * 0.085;
      const col = { teal: HEX.teal, amber: "FFB547", grey: HEX.muted }[tone];
      s.addText(tag, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, x: x + w - tw, y: y + 0.24, w: tw, h: 0.27, rectRadius: 0.135, fill: { color: col, transparency: 86 }, line: { color: col, width: 0.75, transparency: 30 }, fontFace: MONO, fontSize: 8.5, charSpacing: 1, color: col, align: "center", valign: "middle", margin: 0, objectName: an(g, "zoom") });
      text(s, sub, { x, y: y + 0.6, w, h: 0.3, fontSize: 13, color: MUTED, objectName: an(g) });
      hair(s, x, y + 1.08, w, 0, an(g, "wipe"));
    });
  };
  list(L, 5.6, "STILL IMPROVING", [
    ["Long lists with commas", "Found while making this deck, fixed with 1,201 new tests", "FIXED", "teal"],
    ["Photo guesses on mixed plates", "That's why I always check before saving", "CHECK", "grey"],
    ["The first photo is slow", "The AI model downloads once, then it's quick", "ONCE", "grey"],
    ["My “Log It” iPhone Shortcut", "The guide is written; I still need to set it up", "TO DO", "amber"],
  ], 1);
  list(7.05, R - 7.05, "NEXT", [
    ["Friends + leaderboards", "School-wide challenges, live rankings", "PHASE 5", "teal"],
    ["Work email", "Sort my PRMI inbox, once IT says OK", "WAITING", "amber"],
    ["Rewards + budgets", "Coins for a wishlist, monthly budgets", "LATER", "grey"],
  ], 6);
  notes(s, `It's not perfect yet, and it keeps getting better. While making this presentation I found that a long list separated by commas got merged into the wrong items. We fixed it the same week and added 1,201 new tests, so now it gets all four.
  Photo guesses can be off on a mixed plate, which is why I always check before saving. The first photo is slow because the AI model downloads once. And I still need to set up the Log It shortcut on my phone.
  Next: friends and school-wide leaderboards, help sorting my work email once IT approves it, and rewards and budgets.`);
}

// 13. THANK YOU
{
  const s = pres.addSlide({ masterName: "HERO" });
  mono(s, "THANK YOU", { x: L, y: 2.4, w: 5, h: 0.3, fontSize: 12, color: TEAL, objectName: an(1, "fade") });
  text(s, "Questions?", { x: L, y: 2.75, w: 7, h: 1.15, fontSize: 64, fontFace: HEAD, objectName: "!!hero-title" });
  text(s, "One app for my whole day. Built from scratch, made for me, $0.", { x: L, y: 4.05, w: 7, h: 0.5, fontSize: 18, color: MUTED, objectName: an(2) });
  // The same numbers as the title slide, to close the loop.
  hair(s, L, 4.95, 5.6, 0, an(3, "wipe"));
  [["$0", "SPENT"], ["3 WEEKS", "TO BUILD"], [String(COMMITS), "COMMITS"]].forEach(([v, l], i) => {
    text(s, v, { x: L + i * 1.95, y: 5.15, w: 1.9, h: 0.4, fontSize: 20, fontFace: HEAD, objectName: an(4 + i) });
    mono(s, l, { x: L + i * 1.95, y: 5.57, w: 1.9, h: 0.25, fontSize: 9.5, objectName: an(4 + i) });
  });
  mono(s, "ETHAN-S-PERSONAL-DASHBOARD.VERCEL.APP", { x: L, y: 6.45, w: 6, h: 0.25, fontSize: 11, color: TEAL, objectName: an(7, "fade") });
  s.addImage({ path: A("glow.png"), x: 8.1, y: 0.95, w: 5.0, h: 5.0, transparency: 50, objectName: "!!glow" });
  panel(s, 9.05, 1.85, 3.1, 3.55, an(8, "zoom"), { fill: "FFFFFF", fillT: 0, line: "FFFFFF", r: 0.12 });
  s.addImage({ path: A("qr2.png"), x: 9.3, y: 2.1, w: 2.6, h: 2.6, objectName: an(8, "zoom"), altText: "QR code to the live site" });
  mono(s, "SCAN TO TRY IT", { x: 9.05, y: 4.88, w: 3.1, h: 0.25, fontSize: 10, color: "05070D", align: "center", objectName: an(8, "zoom") });
  notes(s, `That's my dashboard: one app for school, work, the gym, food and money that I can just talk to. Built from scratch, made for me, for zero dollars.
  The QR code opens the live site. Thank you! Any questions?`);
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  await animate(OUT);
  console.log("wrote", OUT);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
