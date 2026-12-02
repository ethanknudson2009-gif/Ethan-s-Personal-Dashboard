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
const PHONE = 2730 / 1224; // frame height / width (assets.cjs frame size)
const TOTAL = 14;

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
  { text: { text: "MY DASHBOARD  ·  ETHAN KNUDSON", options: { x: L, y: 7.06, w: 6, h: 0.25, fontFace: MONO, fontSize: 10, color: HEX.faint, charSpacing: 0.5, margin: 0 } } },
  { text: { text: `/ ${TOTAL}`, options: { x: R - 0.42, y: 7.06, w: 0.42, h: 0.25, fontFace: MONO, fontSize: 10, color: HEX.faint, align: "left", margin: 0 } } },
];
pres.defineSlideMaster({
  title: "CONTENT",
  background: { path: A("bg.png") },
  objects: [
    ...footer,
    { placeholder: { options: { name: "label", type: "body", x: L, y: 0.5, w: 9, h: 0.3, fontFace: MONO, fontSize: 13, color: TEAL, charSpacing: 0.5, margin: 0, valign: "bottom" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: L, y: 0.85, w: R - L, h: 0.75, fontSize: 32, color: INK, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
  slideNumber: { x: R - 1.04, y: 7.06, w: 0.62, h: 0.25, fontFace: MONO, fontSize: 10, color: "5B6579", align: "right" },
});
pres.defineSlideMaster({ title: "HERO", background: { path: A("bg-hero.png") } });

// ---------- helpers ----------
let n = 0;
/** Slower animation pace for some slides: { slideNumber: ms between groups }. */
const PACE = {};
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
const mono = (s, t, o) => text(s, t, { fontFace: MONO, fontSize: 12, color: MUTED, charSpacing: 0, ...o });

function hair(s, x, y, w, h, name, color = HEX.line) {
  s.addShape(pres.shapes.LINE, { x, y, w, h, line: { color, width: 0.75 }, objectName: name });
}

function panel(s, x, y, w, h, name, o = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    // Soft glass: rounder corners, see-through fill and a faint edge, so panels sit in the background.
    x, y, w, h, rectRadius: o.r ?? 0.16,
    fill: { color: o.fill ?? PANEL, transparency: o.fillT ?? 35 },
    line: { color: o.line ?? "2A3550", width: 0.75, transparency: o.line ? 0 : 35 },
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
  mono(s, "CLASS PROJECT  /  DECEMBER 2026", { x: L, y: 2.15, w: 6, h: 0.3, fontSize: 14, color: TEAL, objectName: an(1, "fade") });
  text(s, "My Dashboard", { x: L, y: 2.5, w: 7.2, h: 1.15, fontSize: 64, fontFace: HEAD, objectName: "!!hero-title" });
  text(s, "One app for school, work, gym, food and money,\nthat I can just talk to.", { x: L, y: 3.75, w: 7, h: 0.9, fontSize: 20, color: MUTED, objectName: an(2) });
  hair(s, L, 5.1, 5.6, 0, an(3, "wipe"));
  [["$0", "+ $20/MO CLAUDE PRO"], ["3 WEEKS", "TO BUILD"], [String(COMMITS), "COMMITS"]].forEach(([v, l], i) => {
    text(s, v, { x: L + i * 1.95, y: 5.3, w: 1.9, h: 0.4, fontSize: 20, fontFace: HEAD, objectName: an(4 + i) });
    mono(s, l, { x: L + i * 1.95, y: 5.72, w: 1.9, h: 0.25, fontSize: 11, objectName: an(4 + i) });
  });
  text(s, "Ethan Knudson", { x: L, y: 6.5, w: 5, h: 0.35, fontSize: 15, fontFace: HEAD, objectName: an(7, "fade") });
  phone(s, "gym", 7.75, 1.35, 5.35, "!!phone-back", { t: 35 });
  phone(s, "today", 9.55, 0.7, 6.3, "!!phone-main", { glow: true, glowName: "!!glow" });
  notes(s, `Hi, I'm Ethan. For this project I built my own personal dashboard: one app for school, my job, the gym, food and money.
  The big idea is that I can just talk to it. Everything on these slides is the real app, which runs in any web browser and installs on my iPhone.
  I built it in about three weeks with Claude Code. Apart from the $20 a month I pay for Claude Pro, it cost nothing.`);
}

// 2. THE IDEA
{
  const s = slide("CONTENT", "01 / THE IDEA", "My day was spread across five apps");
  text(s, "One button.", { x: L, y: 2.1, w: 6.5, h: 1.0, fontSize: 60, fontFace: HEAD, objectName: an(1) });
  text(s, "Just talk.", { x: L, y: 3.08, w: 6.5, h: 1.0, fontSize: 60, fontFace: HEAD, color: TEAL, objectName: an(3, "zoom") });
  text(s, "I press one button and say it. The app puts it in the right place.", { x: L, y: 4.25, w: 5.6, h: 0.8, fontSize: 20, color: MUTED, objectName: an(5) });
  // The five apps it replaces, one word each.
  hair(s, L, 5.5, 6.3, 0, an(6, "wipe"));
  mono(s, "REPLACES", { x: L, y: 5.68, w: 3, h: 0.25, fontSize: 12, color: TEAL, objectName: an(6, "fade") });
  // One word at a time, with even gaps: School · Work · Gym · Food · Money (x measured from the render).
  const words = [["School", 0.7], ["Work", 1.925], ["Gym", 2.975], ["Food", 3.925], ["Money", 4.94]];
  words.forEach(([w, x], i) => {
    text(s, w, { x, y: 6.0, w: 1.3, h: 0.42, fontSize: 20, fontFace: HEAD, objectName: an(7 + i, "zoom") });
    if (i) text(s, "·", { x: x - 0.25, y: 6.0, w: 0.2, h: 0.42, fontSize: 20, fontFace: HEAD, color: HEX.faint, align: "center", objectName: an(7 + i, "fade") });
  });
  // The real talk screen, right after one sentence.
  phone(s, "talk-workout", 9.35, 0.62, 6.25, "!!phone-main", { glow: true, glowName: "!!glow", glowT: 45 });
  notes(s, `Before this, my life was spread across five apps: homework, work tasks, the gym, calories and money.
  So the idea was simple: one button. I pick up my phone, press it, and say what I need. The app figures out where it belongs.
  The phone shows a real example: I said "chest day bench 3x10 at 135, incline 3 sets of 8 at 50 and cable flys," and it came back as one whole workout, ready to save to the gym.
  Everything else in the project is built around that one button.`);
}

// 3. RULES + STACK
{
  const s = slide("CONTENT", "02 / RULES & STACK", "Free to run, except Claude Pro");
  const rules = [["$0", "Free hosting, database and tools"], ["Web", "Runs in any browser"], ["App", "A real app on my home screen"], ["Fresh", "Ideas only, never copied code"]];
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
    mono(s, tag, { x: x + 0.22, y: y + 0.16, w: w - 0.4, h: 0.22, fontSize: 10.5, color: TEAL, objectName: an(g) });
    mono(s, cost, { x: x + w - 1.42, y: y + 0.16, w: 1.2, h: 0.22, fontSize: 10.5, color: HEX.faint, align: "right", objectName: an(g) });
    text(s, name, { x: x + 0.22, y: y + (sub ? 0.4 : 0.52), w: w - 0.4, h: 0.32, fontSize: 18, fontFace: HEAD, objectName: an(g) });
    if (sub) text(s, sub, { x: x + 0.22, y: y + 0.74, w: w - 0.4, h: 0.3, fontSize: 14, color: MUTED, objectName: an(g) });
  };
  box(2.0, "CLIENT", "iPhone app + browser", "", 5);
  box(3.6, "APP", "Next.js on Vercel", "", 6);
  box(5.2, "DATA", "Supabase", "only I see my data", 7);
  s.addImage({ path: A("glow.png"), x: 10.75 + (R - 10.75) / 2 - 1.3, y: 4.16 - 1.3, w: 2.6, h: 2.6, transparency: 55, objectName: an(8, "fade") });
  box(3.6, "AI", "Claude Pro", "MCP connector", 8, 10.75, R - 10.75, "$20/mo");
  // The punchline: what all of it costs per month.
  hair(s, 10.75, 5.35, R - 10.75, 0, an(9, "wipe"));
  mono(s, "MY MONTHLY BILL", { x: 10.75, y: 5.5, w: R - 10.75, h: 0.22, fontSize: 10.5, objectName: an(9, "fade") });
  text(s, "$20", { x: 10.75, y: 5.66, w: R - 10.75, h: 0.65, fontSize: 36, fontFace: LIGHT, color: TEAL, objectName: an(9) });
  mono(s, "CLAUDE PRO · REST $0", { x: 10.75, y: 6.36, w: R - 10.75, h: 0.22, fontSize: 10.5, objectName: an(9, "fade") });
  const vline = (y, g) => s.addShape(pres.shapes.LINE, { x: bx + bw / 2, y, w: 0, h: 0.48, line: { color: HEX.teal, width: 1, endArrowType: "triangle" }, objectName: an(g, "wipe") });
  vline(3.12, 6);
  vline(4.72, 7);
  s.addShape(pres.shapes.LINE, { x: bx + bw, y: 4.16, w: 10.75 - bx - bw, h: 0, line: { color: HEX.teal, width: 1, beginArrowType: "triangle", endArrowType: "triangle" }, objectName: an(8, "wipe") });
  notes(s, `We set four rules on day one. Free to run: free hosting, a free database and free tools. It has to run in a web browser, which was the teacher's one hard requirement. And we made it a real app, not just a website: it installs on my iPhone's home screen, opens full screen with its own icon, and doesn't need the App Store. That's called a PWA, and it makes it way easier to use every day, because it's one tap away like any other app. And everything is written from scratch: we took ideas from other apps, never their code.
  On the right is the stack. The website is Next.js, hosted free on Vercel. Data lives in Supabase, a free database where only I can see my data. And Claude plugs in through a connector on my Claude Pro plan. That's my one real cost, $20 a month, and it's also what I used to help write the code. Everything else is free.`);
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
  const x0 = 0.85, step = 2.05, y = 2.42;
  const ph = 3.4, pw = ph / PHONE, py = 3.45;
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
    mono(s, i === 4 ? `${d}  ·  NOW` : d, { x: tx, y: y - 0.5, w: 2, h: 0.25, fontSize: 11.5, color: next ? MUTED : TEAL, objectName: an(g) });
    text(s, name, { x: tx, y: y + 0.28, w: 2.05, h: 0.4, fontSize: 19, fontFace: HEAD, color: next ? MUTED : INK, objectName: an(g) });
    if (range) mono(s, `${between(...range)} COMMITS`, { x: tx, y: y + 0.66, w: 1.9, h: 0.25, fontSize: 10.5, color: HEX.faint, objectName: an(g, "fade") });
    const v = 8 + i; // the screens come in after the timeline
    if (shot) {
      phone(s, shot, tx, py, ph, an(v));
    } else if (!next) {
      // Plan: the docs we wrote before any code.
      panel(s, tx, py, pw, ph, an(v), { r: 0.16 });
      mono(s, "docs/", { x: tx + 0.16, y: py + 0.25, w: pw - 0.2, h: 0.22, fontSize: 11.5, color: TEAL, objectName: an(v) });
      ["brainstorm", "apps", "repos", "iphone + ai", "rules", "roadmap", "architecture", "schedule", "design"].forEach((f, k) =>
        mono(s, `0${k + 1} ${f}`, { x: tx + 0.16, y: py + 0.62 + k * 0.31, w: pw - 0.2, h: 0.22, fontSize: 10.5, charSpacing: 0, objectName: an(v) }));
    } else {
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: tx, y: py, w: pw, h: ph, rectRadius: 0.16, fill: { color: HEX.panel, transparency: 60 }, line: { color: "33405A", width: 1, dashType: "dash" }, objectName: an(v) });
      mono(s, "SOON", { x: tx, y: py + ph / 2 - 0.12, w: pw, h: 0.24, fontSize: 11.5, align: "center", objectName: an(v) });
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
    // Rows are evenly spaced; each line steps once to reach its spot on the phone.
    const ty = py + ph * fy;
    const y = 2.35 + i * 1.4;
    const y1 = y + 0.21;
    const g = 1 + i;
    mono(s, num, { x: L, y: y + 0.06, w: 0.6, h: 0.3, fontSize: 14, color: TEAL, objectName: an(g) });
    text(s, head, { x: L + 0.7, y, w: 5, h: 0.42, fontSize: 22, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: L + 0.7, y: y + 0.48, w: 5, h: 0.35, fontSize: 14, color: MUTED, objectName: an(g) });
    const lx = L + 0.7 + Math.min(5, head.length * 0.155) + 0.3;
    const ex = px + pw * 0.08;
    const xm = px - 0.45;
    const seg = (x, yy, w, h) => s.addShape(pres.shapes.LINE, { x, y: yy, w, h, line: { color: HEX.teal, width: 0.75, transparency: 45, dashType: "sysDot" }, objectName: an(g, "wipe") });
    seg(lx, y1, xm - lx, 0);
    if (Math.abs(ty - y1) > 0.02) seg(xm, Math.min(ty, y1), 0, Math.abs(ty - y1));
    seg(xm, ty, ex - xm, 0);
    s.addShape(pres.shapes.OVAL, { x: ex - 0.13, y: ty - 0.13, w: 0.26, h: 0.26, fill: { color: HEX.teal, transparency: 75 }, line: { color: HEX.teal, width: 0 }, objectName: an(g, "zoom") });
    s.addShape(pres.shapes.OVAL, { x: ex - 0.06, y: ty - 0.06, w: 0.12, h: 0.12, fill: { color: HEX.teal }, line: { color: HEX.teal, width: 0 }, objectName: an(g, "zoom") });
  });
  notes(s, `This is the home screen, called Today. It's what I see first.
  Number one: a ring showing what's left to do today. It fills up as I check things off.
  Number two: it knows which class I'm in right now, because it has my real schedule.
  Number three: the gym card says which day of my split is next, with a tip from my last workout, like "bench felt easy, try 140."
  And the Talk button is right there at the top.`);
}

// 6. VOICE: how one sentence flows through the app
{
  const s = slide("CONTENT", "05 / HOW TALKING WORKS", "One sentence, four places");
  const fx = L, fw = 7.85; // the flow fills the left; the phone (the review step) is on the right
  PACE[pres.slides.length] = 330; // play the flow out step by step
  const arrow = (x, y, w, h, g) => s.addShape(pres.shapes.LINE, { x, y, w, h, line: { color: HEX.teal, width: 1, endArrowType: "triangle" }, objectName: an(g, h ? "drop" : "wipe") });
  // 0. What I said. The "and"s that split it are dimmed.
  mono(s, "I SAY", { x: fx, y: 1.88, w: 2, h: 0.22, fontSize: 11, color: TEAL, objectName: an(1, "fade") });
  const said = ["bench 3x10 at 135", "spent 12 on lunch", "speech journal due friday", "send mike the henderson files by 5"];
  const runs = said.flatMap((t, i) => (i ? [{ text: " and ", options: { color: HEX.faint } }, { text: t }] : [{ text: `“${t}` }])).concat([{ text: "”" }]);
  text(s, runs, { x: fx, y: 2.14, w: fw, h: 0.62, fontSize: 14, fontFace: MONO, objectName: an(1) });
  // 1-4. Steps that happen on my phone.
  const nw = (fw - 0.27 * 3) / 4, ny = 3.08, nh = 1.15;
  const steps = [["01 HEAR", "iPhone speech", "voice → text"], ["02 SPLIT", "My parser", "1 sentence → 4"], ["03 SORT", "Area + day", "type, day, class"], ["04 REVIEW", "I check it", "tap Save all  →"]];
  arrow(fx + nw / 2, 2.8, 0, 0.26, 2);
  steps.forEach(([tag, name, sub], i) => {
    const x = fx + i * (nw + 0.27);
    const g = 2 + i;
    if (i) arrow(x - 0.23, ny + nh / 2, 0.19, 0, g);
    panel(s, x, ny, nw, nh, an(g), i === 3 ? { line: HEX.teal } : {});
    mono(s, tag, { x: x + 0.18, y: ny + 0.15, w: nw - 0.3, h: 0.22, fontSize: 10.5, color: TEAL, objectName: an(g) });
    text(s, name, { x: x + 0.18, y: ny + 0.42, w: nw - 0.3, h: 0.32, fontSize: 15, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: x + 0.18, y: ny + 0.75, w: nw - 0.25, h: 0.28, fontSize: 13, color: MUTED, objectName: an(g) });
  });
  // 5. Sent over the internet to my database.
  const by = 4.62, bh = 0.62;
  arrow(fx + 3 * (nw + 0.27) + nw / 2, ny + nh + 0.04, 0, by - ny - nh - 0.08, 6);
  panel(s, fx, by, fw, bh, an(6));
  mono(s, "05 SAVE", { x: fx + 0.22, y: by + 0.2, w: 1.0, h: 0.22, fontSize: 10.5, color: TEAL, objectName: an(6) });
  text(s, [{ text: "Supabase", options: { fontFace: HEAD } }, { text: "   only I can see my data", options: { color: MUTED, fontSize: 14 } }], { x: fx + 1.25, y: by + 0.15, w: 4.6, h: 0.32, fontSize: 15, objectName: an(6) });
  mono(s, "CLAUDE SAVES HERE TOO", { x: fx + fw - 2.4, y: by + 0.21, w: 2.2, h: 0.22, fontSize: 10, color: HEX.faint, align: "right", objectName: an(6, "fade") });
  // 6. Each item lands on its own page.
  const dests = [["GYM", "Bench press", "3×10 @ 135 lb", "FF6B4A"], ["MONEY", "Lunch", "$12", "3DDC97"], ["SCHOOL", "Speech journal", "due Fri", "5B8CFF"], ["WORK", "Send files", "Mike · today 5 PM", "FFB547"]];
  const dy = 5.6, dh = 1.05;
  dests.forEach(([tag, item, det, col], i) => {
    const x = fx + i * (nw + 0.27);
    const g = 8 + i;
    arrow(x + nw / 2, by + bh + 0.04, 0, dy - by - bh - 0.08, 7);
    panel(s, x, dy, nw, dh, an(g), { line: col });
    mono(s, tag, { x: x + 0.18, y: dy + 0.13, w: nw - 0.3, h: 0.22, fontSize: 10.5, color: col, objectName: an(g) });
    text(s, item, { x: x + 0.18, y: dy + 0.38, w: nw - 0.3, h: 0.32, fontSize: 15, fontFace: HEAD, objectName: an(g) });
    text(s, det, { x: x + 0.18, y: dy + 0.68, w: nw - 0.3, h: 0.28, fontSize: 13, color: MUTED, objectName: an(g) });
  });
  // Step 04 points at the phone: the real review screen.
  s.addShape(pres.shapes.LINE, { x: fx + fw + 0.08, y: ny + nh / 2, w: 9.45 - fx - fw - 0.08, h: 0, line: { color: HEX.teal, width: 1, dashType: "sysDot", endArrowType: "oval" }, objectName: an(5, "wipe") });
  phone(s, "talk-list2", 9.35, 0.62, 6.25, "!!phone-main", { glow: true, glowName: "!!glow", glowT: 55 });
  notes(s, `This is how the app actually works when I talk to it. Here's one real sentence: "bench 3x10 at 135 and spent 12 on lunch and speech journal due Friday and send Mike the Henderson files by 5."
  Step one, the iPhone's speech recognition turns my voice into text. Step two, our own parser splits that one sentence into four separate things. Step three, it sorts each one: is it gym, money, school or work, what day, and which class. All of that happens right on my phone.
  Step four is the screen on the right: I always see this review before anything is saved, so nothing wrong gets saved by accident. I tap Save all.
  Step five, it's sent over the internet to my Supabase database, where only I can see my data. Claude saves to the same place when I use it.
  And then each item shows up on its own page: the workout in Gym, twelve dollars in Money, the Speech assignment due Friday, and a work task for 5 PM.
  We wrote the parser ourselves, and it's tested against thousands of made-up sentences written the way people actually talk.`);
}

// 7. TOUR
{
  const s = slide("CONTENT", "06 / THE APP", "Every part of my day, in one app");
  const set = [
    ["school", "SCHOOL", "Grades + homework", "blue"],
    ["gym", "GYM", "Live workouts + coach", "coral"],
    ["food", "FOOD", "14,000+ foods", "amber"],
    ["money", "MONEY", "In, out, where it went", "green"],
  ];
  const ph = 4.5, pw = ph / PHONE, gap = 3.15;
  const x0 = (W - (gap * 3 + pw)) / 2;
  set.forEach(([shot, tag, cap, tint], i) => {
    const x = x0 + i * gap;
    const g = 1 + i;
    // Each area glows in its own color from the app.
    phone(s, shot, x, 1.65, ph, i === 1 ? "!!phone-main" : an(g), { glow: true, glowFile: `glow-${tint}`, glowName: an(g, "fade"), glowT: 25 });
    mono(s, tag, { x: x - 0.4, y: 6.24, w: pw + 0.8, h: 0.22, fontSize: 11.5, color: TEAL, align: "center", objectName: an(g, "fade") });
    text(s, cap, { x: x - 0.55, y: 6.47, w: pw + 1.1, h: 0.34, fontSize: 15, color: MUTED, align: "center", objectName: an(g, "fade") });
  });
  notes(s, `Here's a quick tour. School has my eight real classes, homework, and grades with "what do I need on the final." I can upload a syllabus and it turns into assignments.
  Gym follows my four-day split. Workouts open already filled in from last time, with a rest timer, 483 exercises and a coach that reads every set.
  Food is a full calorie tracker: over 14,000 foods, plus photos and barcode scanning.
  Money tracks what comes in from my paycheck and what goes out, and imports my Cash App statement.
  There's also a calendar, reminders, habits and a morning and evening planner, all in the same app.`);
}

// 8. AI, NO API BILL
{
  const s = slide("CONTENT", "07 / AI, NO API BILL", "Two kinds of AI, no API bill");
  // Left: Claude connector, as a chat.
  const pw = 5.55;
  panel(s, L, 1.95, pw, 4.55, an(1));
  const lx = L + 0.35, iw = pw - 0.7;
  mono(s, "CLAUDE CONNECTOR  ·  MCP", { x: lx, y: 2.25, w: iw, h: 0.25, fontSize: 11, color: TEAL, objectName: an(1) });
  text(s, "Claude reads and writes my dashboard", { x: lx, y: 2.55, w: iw, h: 0.4, fontSize: 19, fontFace: HEAD, objectName: an(1) });
  text(s, "Uses my $20 Claude Pro plan.", { x: lx, y: 3.0, w: iw, h: 0.3, fontSize: 14, color: MUTED, objectName: an(1) });
  const bubble = (t, x, y, w, me, g) => {
    s.addText(t, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, x, y, w, h: me ? 0.46 : 0.78, rectRadius: 0.12, fill: { color: me ? HEX.teal : "151C2C" }, line: { color: me ? HEX.teal : HEX.line, width: 0.75 }, fontSize: 14, color: me ? "05070D" : INK, bold: me, margin: [10, 10, 4, 4], valign: "middle", objectName: an(g) });
  };
  mono(s, "ME", { x: lx + iw - 2.2, y: 3.5, w: 2.2, h: 0.2, fontSize: 10, align: "right", objectName: an(2) });
  bubble("log my food photos", lx + iw - 2.2, 3.68, 2.2, true, 2);
  mono(s, "CLAUDE", { x: lx, y: 4.22, w: 2, h: 0.2, fontSize: 10, objectName: an(3) });
  bubble("Found 2 photos: chicken bowl ≈ 650 cal, apple ≈ 95 cal. Save both?", lx, 4.4, 3.9, false, 3);
  bubble("yes", lx + iw - 0.8, 5.35, 0.8, true, 4);
  mono(s, "✓ SAVED TO FOOD", { x: lx, y: 6.0, w: 3, h: 0.25, fontSize: 11.5, color: TEAL, objectName: an(4, "fade") });
  // Right: on-phone vision, next to the real Add food screen.
  const rx = 6.75, rw = 2.85;
  mono(s, "ON-PHONE VISION  ·  CLIP", { x: rx, y: 2.25, w: rw + 0.3, h: 0.25, fontSize: 11, color: TEAL, objectName: an(5) });
  text(s, ["The phone", "names the food"].join("\n"), { x: rx, y: 2.55, w: rw, h: 0.75, fontSize: 19, fontFace: HEAD, objectName: an(5) });
  const steps = [["01", "Snap a photo"], ["02", "It guesses “apple”"], ["03", "I check the amount"], ["04", "Saved, never uploaded"]];
  hair(s, rx, 4.0, rw, 0, an(6, "wipe"));
  steps.forEach(([num, t], i) => {
    const y = 4.0 + i * 0.62;
    mono(s, num, { x: rx, y: y + 0.21, w: 0.5, h: 0.25, fontSize: 12, color: TEAL, objectName: an(6 + i) });
    text(s, t, { x: rx + 0.5, y: y + 0.16, w: rw - 0.5, h: 0.35, fontSize: 14, objectName: an(6 + i) });
    hair(s, rx, y + 0.62, rw, 0, an(6 + i, "wipe"));
  });
  phone(s, "food-photo", 9.83, 0.62, 6.25, an(5, "fade"), { glow: true, glowFile: "glow-amber", glowName: an(0, "fade"), glowT: 50 });
  notes(s, `Apps usually pay for AI per use, through something called an API key. We found two ways around that.
  On the left: a connector, using a standard called MCP, that lets Claude on the Pro plan I already pay for read and write my dashboard. I can say "log my food photos," Claude looks at them, estimates the food, and only saves after I say yes.
  On the right, and completely free: for quick food photos, we found an open-source image model called CLIP that runs right inside the browser on my phone. That's the real Add food screen. It guesses the food, I check the amount, and it's saved. The photo never gets uploaded.`);
}

// 9. OPEN SOURCE
{
  const s = slide("CONTENT", "08 / OPEN SOURCE", "Open source did the heavy lifting");
  // Three panels: what we installed, the AI and camera pieces, and the free data.
  const cols = [
    ["THE APP", [["Next.js + React", "the app itself", "MIT"], ["Supabase", "database + login", "Apache-2.0"], ["Tailwind", "the look", "MIT"], ["@date-fns/tz", "my time zone, Arizona", "MIT"]]],
    ["AI + CAMERA", [["OpenAI CLIP", "names food in a photo", "MIT"], ["Transformers.js", "runs CLIP on my phone", "Apache-2.0"], ["MCP", "plugs Claude in", "MIT"], ["ZXing", "reads barcodes", "Apache-2.0"]]],
    ["DATA + TESTS", [["USDA FoodData", "14,000+ foods", "PUBLIC DOMAIN"], ["Open Food Facts", "barcode products", "ODbL"], ["pdf.js", "reads my syllabus PDFs", "Apache-2.0"], ["Vitest", "runs my 7,200+ tests", "MIT"]]],
  ];
  const gap = 0.3, cw = (R - L - gap * 2) / 3, top = 1.95, ch = 3.75;
  cols.forEach(([tag, rows], c) => {
    const x = L + c * (cw + gap);
    const g = 1 + c * 5;
    panel(s, x, top, cw, ch, an(g));
    mono(s, tag, { x: x + 0.3, y: top + 0.26, w: cw - 0.6, h: 0.25, fontSize: 12, color: TEAL, objectName: an(g) });
    rows.forEach(([name, what, lic], i) => {
      const y = top + 0.7 + i * 0.74;
      text(s, name, { x: x + 0.3, y, w: cw - 1.7, h: 0.36, fontSize: 18, fontFace: HEAD, objectName: an(g + 1 + i) });
      mono(s, lic, { x: x + cw - 1.65, y: y + 0.07, w: 1.35, h: 0.22, fontSize: 10, color: HEX.faint, align: "right", objectName: an(g + 1 + i, "fade") });
      text(s, what, { x: x + 0.3, y: y + 0.34, w: cw - 0.6, h: 0.3, fontSize: 14, color: MUTED, objectName: an(g + 1 + i) });
    });
  });
  // How AI helped me build it, in one line.
  hair(s, L, 5.92, R - L, 0, an(16, "wipe"));
  mono(s, "HOW I USED AI TO BUILD IT", { x: L, y: 6.06, w: 4, h: 0.25, fontSize: 11.5, color: TEAL, objectName: an(16, "fade") });
  const how = ["Claude Code as my coding partner", "Studied 30 open-source apps for ideas", "Installed, never copied"]
    .flatMap((w, i) => (i ? [{ text: "   ·   ", options: { color: HEX.faint } }, { text: w }] : [{ text: w }]));
  text(s, how, { x: L, y: 6.4, w: R - L, h: 0.35, fontSize: 15, objectName: an(17, "wipe") });
  notes(s, `I didn't build everything from nothing. Open source did a lot of the heavy lifting, and I want to give it credit.
  The app itself runs on free, open-source tools: Next.js and React for the app, Supabase for the database and login, Tailwind for the look, and a small date library so times are right in Arizona.
  The AI parts are open too. OpenAI's CLIP model names the food in a photo, and Transformers.js runs it right on my phone. MCP is the open standard that plugs Claude in. ZXing reads barcodes.
  And the data is free: 14,000 foods from the USDA, which is public domain, and packaged foods from Open Food Facts. pdf.js reads my class syllabus PDFs, and Vitest runs all 7,200 of my tests.
  How I used AI to build it: Claude Code was my coding partner. Before writing anything, we studied about 30 open-source apps for ideas. And the rule was: we install these tools as packages, the normal way, and never copy anyone's code into my project. Their licenses are on the slide.`);
}

// 10. PERSONALIZED
{
  const s = slide("CONTENT", "09 / PERSONALIZED", "Built around my life, not a template");
  const cells = [
    ["CLASSES", "My 8 real classes", "World History to AutoCAD"],
    ["WORK", "PRMI and Mike", "Knows LE, VOE and “primary”"],
    ["GYM", "My 4-day split", "Chest, back, legs, shoulders"],
    ["VOICE", "How I actually talk", "Hears “skull crushers” right"],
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
    mono(s, tag, { x, y, w: cw - 0.5, h: 0.25, fontSize: 11, color: TEAL, objectName: an(g) });
    text(s, head, { x, y: y + 0.3, w: cw - 0.5, h: 0.42, fontSize: 20, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x, y: y + 0.76, w: cw - 0.5, h: 0.5, fontSize: 15, color: MUTED, objectName: an(g) });
  });
  phone(s, "grades", 9.35, 0.62, 6.25, an(8), { glow: true, glowName: an(0, "fade"), glowT: 55 });
  notes(s, `This is what makes it mine instead of a generic app.
  It has my eight real classes. It knows my job at PRMI, my loan officer Mike, and loan words like LE and VOE. It follows my exact gym split.
  It understands how I talk. When the iPhone mic heard "tricep school crusher," we taught it that I meant skull crushers.
  It runs on Arizona time, since we don't do daylight saving. And it remembers what I usually eat for breakfast, so logging it is one tap.`);
}

// 11. NUMBERS
{
  const s = slide("CONTENT", "10 / BY THE NUMBERS", "Three weeks of building");
  const stats = [[String(COMMITS), "COMMITS"], [LINES, "LINES OF CODE"], [TESTS, "AUTOMATED TESTS"], ["$0", "+ $20/MO CLAUDE PRO"]];
  const cw = (R - L) / 4;
  stats.forEach(([v, l], i) => {
    const x = L + i * cw;
    const g = 1 + i;
    text(s, v, { x: x + (i ? 0.35 : 0), y: 1.85, w: cw - 0.4, h: 0.95, fontSize: 54, fontFace: LIGHT, color: i === 3 ? TEAL : INK, objectName: an(g) });
    mono(s, l, { x: x + (i ? 0.35 : 0), y: 2.85, w: cw - 0.4, h: 0.25, fontSize: 11.5, objectName: an(g) });
    if (i) hair(s, x, 1.95, 0, 1.15, an(g, "fade"));
  });
  hair(s, L, 3.45, R - L, 0, an(5, "wipe"));
  mono(s, "COMMITS PER DAY", { x: L, y: 3.65, w: 4, h: 0.25, fontSize: 11.5, color: TEAL, objectName: an(6, "fade") });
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
    mono(s, dayLabel(d).toUpperCase(), { x: x - 0.3, y: base + 0.12, w: bw + 0.6, h: 0.22, fontSize: 10, align: "center", color: big ? TEAL : HEX.faint, objectName: an(g, "fade") });
    if (big) {
      const nx = x + bw + 0.12, ny = base - h + 0.02;
      hair(s, nx, ny + 0.11, 0.25, 0, an(7 + PER_DAY.length, "wipe"), HEX.teal);
      mono(s, story[d], { x: nx + 0.32, y: ny, w: 2.2, h: 0.22, fontSize: 10.5, color: TEAL, objectName: an(7 + PER_DAY.length, "fade") });
    }
  });
  notes(s, `Some numbers. ${COMMITS} commits: a commit is one saved step, and my teacher can read every one of them on GitHub.
  About 40,000 lines of code, all written from scratch. More than 7,000 automated tests run on every change, so new features don't break old ones. And besides Claude Pro, zero dollars.
  The chart shows commits per day. November 17th was the biggest day with 39, when the foundation went in. The second spike, November 23rd, was the gym rework and the voice stress tests. It came in bursts around school and work.`);
}

// 12. HARDEST BUG
{
  const s = slide("CONTENT", "11 / HARDEST BUG", "The iPhone mic only worked once");
  // Six tries: five guesses (red), then the fix (teal).
  const x0 = 1.1, step = 1.29, y = 2.35;
  const tries = [["mute tap", "sounds"], ["one shared", "recognizer"], ["long / short", "modes"], ["iPhone audio", "session"], ["no sounds", "after mic"], ["fresh hidden", "page"]].map((t) => t.join("\n"));
  hair(s, x0, y, step * 5, 0, an(1, "wipe"), "33405A");
  for (let i = 0; i < 6; i++) {
    const x = x0 + i * step;
    const ok = i === 5;
    s.addShape(pres.shapes.OVAL, { x: x - 0.14, y: y - 0.14, w: 0.28, h: 0.28, fill: { color: ok ? HEX.teal : HEX.panel }, line: { color: ok ? HEX.teal : HEX.red, width: 1.25 }, objectName: an(2 + i, "zoom") });
    mono(s, ok ? "FIX" : `TRY ${i + 1}`, { x: x - 0.58, y: y + 0.3, w: 1.16, h: 0.25, fontSize: 12, align: "center", color: ok ? TEAL : MUTED, objectName: an(2 + i, "fade") });
    text(s, tries[i], { x: x - 0.63, y: y + 0.62, w: 1.26, h: 0.55, fontSize: 13, align: "center", color: ok ? INK : HEX.faint, objectName: an(2 + i, "fade") });
  }
  // The log that found it (events only, never my words).
  const lx = L, lw = 7.05, ly = 4.0;
  panel(s, lx, ly, lw, 2.55, an(8));
  mono(s, "[mic] LOG  ·  NO WORDS, JUST EVENTS", { x: lx + 0.3, y: ly + 0.25, w: lw - 0.6, h: 0.22, fontSize: 11, color: HEX.faint, objectName: an(8) });
  [["listen 1", "words ✓", INK], ["listen 2", "error: audio-capture", HEX.red], ["listen 3", "error: audio-capture", HEX.red], ["fresh page", "words ✓", TEAL]].forEach(([a, b, c], i) => {
    const yy = ly + 0.66 + i * 0.44;
    mono(s, `›  ${a}`, { x: lx + 0.3, y: yy, w: 2.3, h: 0.3, fontSize: 14, color: MUTED, charSpacing: 0, objectName: an(9 + i, "wipe") });
    mono(s, b, { x: lx + 2.7, y: yy, w: lw - 2.9, h: 0.3, fontSize: 14, color: c, charSpacing: 0, objectName: an(9 + i, "wipe") });
  });
  // The lesson, and the score.
  hair(s, 8.2, 2.0, 0, 4.6, an(13, "fade"));
  text(s, [{ text: "Stop guessing.", options: { color: INK, breakLine: true } }, { text: "Measure.", options: { color: TEAL } }], { x: 8.6, y: 1.95, w: 4.1, h: 1.6, fontSize: 40, fontFace: HEAD, objectName: an(13) });
  [["5", "GUESSES\nNOT FIXED", HEX.red], ["1", "LOG\nFIXED IT", HEX.teal]].forEach(([v, l, c], i) => {
    const x = 8.6 + i * 2.1;
    text(s, v, { x, y: 3.85, w: 2, h: 1.1, fontSize: 72, fontFace: HEAD, color: c, objectName: an(14 + i, "zoom") });
    mono(s, l, { x, y: 5.0, w: 2, h: 0.5, fontSize: 12, objectName: an(14 + i, "fade") });
  });
  mono(s, "FIXED NOV 24", { x: 8.6, y: 6.3, w: 3, h: 0.25, fontSize: 12, color: TEAL, objectName: an(16, "fade") });
  notes(s, `The hardest bug: the mic on my iPhone worked the first time I opened the app, and then never again.
  We tried five different fixes based on guesses, and none of them worked.
  So we stopped guessing. We made the phone send a tiny log of what the mic was doing, only events, never my words. The log showed the iPhone was handing the page a silent microphone. The fix was to do every listen in a brand-new hidden page that gets thrown away afterward. It's been fixed since November 24th.
  The biggest lesson of the whole project: when you're stuck, stop guessing and measure.`);
}

// 13. WHAT I'M FIXING
{
  const s = slide("CONTENT", "12 / WHAT I'M FIXING", "What I'm fixing right now");
  const list = (x, w, tag, items, g0) => {
    mono(s, tag, { x, y: 1.95, w, h: 0.25, fontSize: 13, color: TEAL, objectName: an(g0, "fade") });
    // A small meter: one segment per item, colored by its status.
    const done = items.filter((it) => it[2] === "FIXED").length;
    mono(s, `${done} OF ${items.length} FIXED`, { x: x + w - 3.2, y: 1.95, w: 1.95, h: 0.25, fontSize: 11, color: MUTED, align: "right", objectName: an(g0, "fade") });
    items.forEach((it, k) => {
      const col = { teal: HEX.teal, amber: "FFB547", grey: "3A4560" }[it[3]];
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + w - 1.1 + k * 0.37, y: 2.03, w: 0.31, h: 0.09, rectRadius: 0.045, fill: { color: col, transparency: it[3] === "amber" ? 40 : 0 }, line: { color: col, width: 0, transparency: 100 }, objectName: an(g0 + 1 + k, "wipe") });
    });
    hair(s, x, 2.35, w, 0, an(g0, "wipe"));
    items.forEach(([head, sub, tag, tone], i) => {
      const y = 2.35 + i * 1.2;
      const g = g0 + 1 + i;
      text(s, head, { x, y: y + 0.25, w: w - 1.9, h: 0.42, fontSize: 20, fontFace: HEAD, objectName: an(g) });
      text(s, sub, { x, y: y + 0.7, w: w - 0.2, h: 0.32, fontSize: 15, color: MUTED, objectName: an(g) });
      // A small status tag on the right of each row.
      const tw = 0.24 + tag.length * 0.1;
      const col = { teal: HEX.teal, amber: "FFB547", grey: HEX.muted }[tone];
      s.addText(tag, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, x: x + w - tw, y: y + 0.32, w: tw, h: 0.29, rectRadius: 0.145, fill: { color: col, transparency: 86 }, line: { color: col, width: 0.75, transparency: 30 }, fontFace: MONO, fontSize: 10.5, charSpacing: 0, color: col, align: "center", valign: "middle", margin: 0, objectName: an(g, "zoom") });
      hair(s, x, y + 1.2, w, 0, an(g, "wipe"));
    });
  };
  const cw = (R - L - 0.6) / 2;
  list(L, cw, "THE MIC", [
    ["Long lists in one breath", "Comma lists got merged. Fixed, plus 1,201 tests.", "FIXED", "teal"],
    ["Hearing how I really talk", "Every word it mishears becomes a new test", "ALWAYS", "amber"],
    ["A Lock Screen button", "My “Log It” shortcut, still to set up", "TO DO", "grey"],
  ], 1);
  list(L + cw + 0.6, cw, "THE FOOD CAMERA", [
    ["Barcode misreads", "Now reads twice and checks the last digit", "FIXED", "teal"],
    ["Full plates of food", "It picks one food; Claude helps with the rest", "WORKING ON IT", "amber"],
    ["The first photo is slow", "The AI model downloads once, then it's quick", "WORKING ON IT", "amber"],
  ], 5);
  mono(s, "AFTER THAT  ·  FRIENDS + SCHOOL-WIDE CHALLENGES", { x: L, y: 6.45, w: 8, h: 0.25, fontSize: 12, color: HEX.faint, objectName: an(9, "fade") });
  notes(s, `This is what I'm working on right now. I use the mic and the food camera every single day, so those come first.
  The mic: while making this presentation I found that when I said a long list with commas, it merged things together. I fixed it that same week and added 1,201 new tests. Every time it mishears something I actually said, like "skull crushers," that sentence becomes a new test, so it only gets better. And I still need to set up my one-tap Lock Screen button.
  The food camera: barcodes sometimes read wrong, so now it reads twice and checks the last digit. A full plate is harder, because the phone picks one food, so for now Claude helps with those. And the first photo is slow because the AI model has to download once.
  After that comes the social part: friends and school-wide challenges.`);
}

// 14. THANK YOU
{
  const s = pres.addSlide({ masterName: "HERO" });
  mono(s, "THANK YOU", { x: L, y: 2.4, w: 5, h: 0.3, fontSize: 14, color: TEAL, objectName: an(1, "fade") });
  text(s, "Questions?", { x: L, y: 2.75, w: 7, h: 1.15, fontSize: 64, fontFace: HEAD, objectName: "!!hero-title" });
  text(s, "One app for my whole day. Built from scratch, made for me.", { x: L, y: 4.05, w: 7, h: 0.5, fontSize: 18, color: MUTED, objectName: an(2) });
  // The same numbers as the title slide, to close the loop.
  hair(s, L, 4.95, 5.6, 0, an(3, "wipe"));
  [["$0", "+ $20/MO CLAUDE PRO"], ["3 WEEKS", "TO BUILD"], [String(COMMITS), "COMMITS"]].forEach(([v, l], i) => {
    text(s, v, { x: L + i * 1.95, y: 5.15, w: 1.9, h: 0.4, fontSize: 20, fontFace: HEAD, objectName: an(4 + i) });
    mono(s, l, { x: L + i * 1.95, y: 5.57, w: 1.9, h: 0.25, fontSize: 11, objectName: an(4 + i) });
  });
  mono(s, "ethan-s-personal-dashboard.vercel.app", { x: L, y: 6.35, w: 6.5, h: 0.35, fontSize: 15, color: TEAL, objectName: an(7, "fade") });
  s.addImage({ path: A("glow.png"), x: 8.1, y: 0.95, w: 5.0, h: 5.0, transparency: 50, objectName: "!!glow" });
  panel(s, 9.05, 1.85, 3.1, 3.55, an(8, "zoom"), { fill: "FFFFFF", fillT: 0, line: "FFFFFF", r: 0.12 });
  s.addImage({ path: A("qr2.png"), x: 9.3, y: 2.1, w: 2.6, h: 2.6, objectName: an(8, "zoom"), altText: "QR code to the live site" });
  mono(s, "SCAN TO TRY IT", { x: 9.05, y: 4.88, w: 3.1, h: 0.25, fontSize: 11.5, color: "05070D", align: "center", objectName: an(8, "zoom") });
  notes(s, `That's my dashboard: one app for school, work, the gym, food and money that I can just talk to. Built from scratch and made for me, and the only thing it costs is my Claude Pro plan.
  The QR code opens the live site. Thank you! Any questions?`);
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  await animate(OUT, PACE);
  console.log("wrote", OUT);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
