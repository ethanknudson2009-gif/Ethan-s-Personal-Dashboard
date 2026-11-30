/**
 * Builds the class presentation: dashboard.pptx
 *   node assets.cjs   (once, makes the phone frames, glows and icons)
 *   node build.cjs    (writes the deck, then adds the theme and animations)
 *
 * The look copies our own app (docs/09): dark navy, glowing teal, small
 * spaced-out "eyebrow" labels over big titles, rounded glowing cards.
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
// Our dark theme: dk1 is the navy background, lt1 is the ink (text) color.
const INK = C.background1;
const NAVY = C.text1;
const SURFACE = C.text2;
const MUTED = C.background2;
const TEAL = C.accent1;
const BLUE = C.accent2;
const AMBER = C.accent3;
const CORAL = C.accent4;
const GREEN = C.accent5;
const VIOLET = C.accent6;
const HEX = { line: "1F2B44", raised: "151E31", faint: "56647F", pink: "F472B6", red: "FF4D6D", teal: "2EE6C9", ink: "E8EEF9", muted: "8494B0" };
const HEAD = "+mj-lt"; // theme heading font (Bahnschrift)
const W = 13.333;
const H = 7.5;
const PHONE = 1406 / 634; // phone frame height / width

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: "070B14" },
  objects: [
    { placeholder: { options: { name: "eyebrow", type: "body", x: 0.75, y: 0.5, w: 9, h: 0.36, fontSize: 13, bold: true, color: TEAL, charSpacing: 4, margin: 0, valign: "bottom" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.75, y: 0.86, w: 11.8, h: 0.9, fontSize: 38, bold: true, color: INK, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
  slideNumber: { x: 12.35, y: 6.95, w: 0.6, h: 0.3, color: "56647F", fontSize: 10, align: "right" },
});
pres.defineSlideMaster({
  title: "STAGE",
  background: { color: "070B14" },
  slideNumber: { x: 12.35, y: 6.95, w: 0.6, h: 0.3, color: "56647F", fontSize: 10, align: "right" },
});

// ---------- helpers ----------
let n = 0;
/** Name for an object that animates in. Same group = appears together. */
const an = (group, kind = "float") => `anim-${group}-${kind}-${++n}`;

const ORB_SIZE = { s: 5, m: 7, l: 9.5 };
/** Background: faint dot grid + two glowing light blobs that drift between slides (Morph). */
function stage(s, a, b) {
  s.addImage({ path: A("dots.png"), x: 0, y: 0, w: W, h: H, transparency: 88, objectName: "!!dots" });
  for (const [i, o] of [a, b].entries()) {
    if (!o) continue;
    const size = ORB_SIZE[o.size ?? "m"];
    s.addImage({ path: A(`orb-${o.c}.png`), x: o.x - size / 2, y: o.y - size / 2, w: size, h: size, transparency: o.t ?? 55, objectName: i === 0 ? "!!orbA" : "!!orbB" });
  }
}

function slide(layout, section, eyebrow, title, orbs) {
  const s = pres.addSlide({ masterName: layout, sectionTitle: section });
  stage(s, ...(orbs ?? []));
  if (eyebrow) s.addText(eyebrow.toUpperCase(), { placeholder: "eyebrow" });
  if (title) s.addText(title, { placeholder: "title" });
  return s;
}

/** A phone screenshot. h = height in inches. */
function phone(s, shot, x, y, h, name, rotate = 0) {
  const w = h / PHONE;
  s.addImage({ path: A(`phone-${shot}.png`), x, y, w, h, rotate, objectName: name, altText: `App screen: ${shot}` });
  return w;
}

function text(s, t, o) {
  s.addText(t, { isTextBox: true, margin: 0, color: INK, fontSize: 18, valign: "top", ...o });
}

/** A rounded glowing card (optionally holding text). */
function card(s, x, y, w, h, o = {}) {
  const color = o.color ?? HEX.line;
  s.addText(o.text ?? "", {
    isTextBox: true,
    shape: pres.shapes.ROUNDED_RECTANGLE,
    x, y, w, h,
    rectRadius: o.radius ?? 0.18,
    fill: { color: o.fill ?? SURFACE, transparency: o.fillT ?? 8 },
    line: { color, width: o.lineW ?? 1.25, transparency: o.lineT ?? 0, dashType: o.dash ?? "solid" },
    margin: o.margin ?? [16, 16, 12, 12], // pptxgenjs order: left, right, bottom, top (points)
    valign: o.valign ?? "top",
    align: o.align ?? "left",
    fontSize: o.fontSize ?? 16,
    bold: o.bold,
    color: o.ink ?? INK,
    objectName: o.name,
    paraSpaceAfter: o.paraSpaceAfter,
  });
}

function icon(s, name, x, y, size, objectName) {
  s.addImage({ path: A(`icon-${name}.png`), x, y, w: size, h: size, objectName, altText: `${name} icon` });
}

/** Icon in a soft colored circle (the deck's repeated motif). */
function badge(s, name, x, y, size, color, group) {
  s.addShape(pres.shapes.OVAL, { x, y, w: size, h: size, fill: { color, transparency: 84 }, line: { color, width: 1, transparency: 45 }, objectName: an(group, "zoom") });
  icon(s, name, x + size * 0.22, y + size * 0.22, size * 0.56, an(group, "zoom"));
}

/** Width of a tag pill for its text (12 pt bold, spaced letters). */
const tagW = (t) => 0.4 + t.length * 0.132;

/** A small tag like the app's "→ GYM". Returns its width. */
function tag(s, t, x, y, color, group, w) {
  w = Math.max(w ?? 0, tagW(t));
  s.addText(t, {
    isTextBox: true,
    shape: pres.shapes.ROUNDED_RECTANGLE,
    x, y, w, h: 0.36,
    rectRadius: 0.18,
    fill: { color, transparency: 82 },
    line: { color, width: 1, transparency: 30 },
    fontSize: 12, bold: true, color, charSpacing: 2, align: "center", valign: "middle", margin: 0,
    objectName: an(group),
  });
  return w;
}

/** Tags in a row that wrap to a new line at maxX. */
function tagRow(s, words, x, y, maxX, color, group) {
  let cx = x;
  let cy = y;
  words.forEach((t, i) => {
    const w = tagW(t);
    if (cx + w > maxX) {
      cx = x;
      cy += 0.5;
    }
    tag(s, t, cx, cy, color, group + i);
    cx += w + 0.15;
  });
}

const notes = (s, t) => s.addNotes(t.replace(/^\s+/gm, "").trim());

// =====================================================================
// 1. TITLE
// =====================================================================
{
  pres.addSection({ title: "Intro" });
  const s = slide("STAGE", "Intro", null, null, [{ c: "teal", x: 10.8, y: 2.2, size: "l", t: 45 }, { c: "blue", x: 1.2, y: 7.2, size: "l", t: 60 }]);
  text(s, "CLASS PROJECT  ·  DECEMBER 2026", { x: 0.8, y: 2.05, w: 7, h: 0.4, fontSize: 14, bold: true, color: TEAL, charSpacing: 5, objectName: "!!kicker" });
  text(s, "My Dashboard", { x: 0.8, y: 2.5, w: 7.4, h: 1.3, fontSize: 72, bold: true, fontFace: HEAD, objectName: "!!bigtitle" });
  text(s, "School, work, gym, food and money.\nOne button. Just talk.", { x: 0.8, y: 3.95, w: 7, h: 1.0, fontSize: 22, color: MUTED, objectName: an(1) });
  text(s, "Ethan Knudson", { x: 0.8, y: 5.9, w: 5, h: 0.4, fontSize: 16, bold: true, objectName: an(2, "fade") });
  text(s, "Built with Claude Code  ·  $0", { x: 0.8, y: 6.3, w: 5, h: 0.4, fontSize: 13, color: MUTED, objectName: an(2, "fade") });
  phone(s, "gym", 8.15, 1.0, 5.9, "!!phoneB", -7);
  phone(s, "today", 9.85, 0.55, 6.5, "!!phoneA", 4);
  notes(s, `Hi, I'm Ethan. For this project I built my own personal dashboard: one app for school, my job, the gym, food and money.
  The idea was simple: I pick up my phone, press one button, talk, and it ends up in the right place.
  Everything you'll see is real: these are screenshots of the actual app, which runs in any web browser and installs on my iPhone like a normal app.
  I built it with Claude Code, and it cost zero dollars.`);
}

// 2. THE IDEA
{
  const s = slide("STAGE", "Intro", null, null, [{ c: "teal", x: 6.67, y: 2.6, size: "l", t: 40 }, { c: "violet", x: 12.5, y: 7.5, size: "m", t: 70 }]);
  s.addShape(pres.shapes.OVAL, { x: 5.67, y: 1.15, w: 2, h: 2, fill: { color: TEAL, transparency: 80 }, line: { color: TEAL, width: 2 }, objectName: an(1, "zoom") });
  icon(s, "mic", 6.17, 1.65, 1, an(1, "zoom"));
  text(s, "Pick up my phone.\nPress one button.\nTalk.", { x: 1.5, y: 3.5, w: 10.33, h: 2.3, fontSize: 40, bold: true, fontFace: HEAD, align: "center", objectName: an(2) });
  text(s, "…and it lands in the right place.", { x: 1.5, y: 5.85, w: 10.33, h: 0.6, fontSize: 22, color: TEAL, align: "center", italic: true, objectName: an(3, "fade") });
  notes(s, `This is the whole idea in one slide.
  Normally if I want to write down homework, log a workout and track what I spent, that's three different apps.
  I wanted one button. I press it, I talk like I normally talk, and the app figures out what's homework, what's a workout, what's food and what's money.
  Everything else in this presentation is built around that one wish.`);
}

// 3. BRAINSTORM
{
  const s = slide("CONTENT", "Intro", "The brainstorm · Nov 10", "Everything in one place", [{ c: "teal", x: 1, y: 1, size: "m", t: 75 }, { c: "blue", x: 12, y: 6.5, size: "l", t: 70 }]);
  const tiles = [
    ["school", "School", "classes · homework · grades", TEAL],
    ["calendar", "Calendar", "week · reminders", BLUE],
    ["work", "Work", "PRMI · Mike", AMBER],
    ["gym", "Gym", "lifts · splits", CORAL],
    ["food", "Food", "calories · macros", AMBER],
    ["money", "Money", "in · out", GREEN],
    ["habits", "Habits", "streaks · XP", VIOLET],
    ["friends", "Friends", "later", HEX.pink],
  ];
  tiles.forEach(([ic, label, sub, col], i) => {
    const x = 0.75 + (i % 4) * 3.0;
    const y = 2.15 + Math.floor(i / 4) * 2.3;
    const g = 1 + i;
    card(s, x, y, 2.75, 2.05, { name: an(g), color: i === 7 ? HEX.faint : HEX.line, dash: i === 7 ? "dash" : "solid" });
    badge(s, ic, x + 0.3, y + 0.3, 0.75, col, g);
    text(s, label, { x: x + 0.3, y: y + 1.17, w: 2.3, h: 0.4, fontSize: 20, bold: true, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: x + 0.3, y: y + 1.55, w: 2.3, h: 0.35, fontSize: 13, color: MUTED, objectName: an(g) });
  });
  notes(s, `On November 10th I brainstormed everything I wanted. School: classes, homework and grades. A calendar with reminders. My job: I'm a Loan Officer Assistant at PRMI and work with my loan officer, Mike. The gym, food and calories, money, and habits.
  Friends and leaderboards are on the list too, but I saved those for later.
  The point was to stop jumping between apps: one place, made for how I actually live.`);
}

// 4. RULES
{
  const s = slide("CONTENT", "Intro", "The rules", "Four rules from day one", [{ c: "green", x: 2.5, y: 4.5, size: "l", t: 75 }, { c: "teal", x: 11.5, y: 1.5, size: "m", t: 70 }]);
  const rules = [
    ["$0", "No paid apps,\nno AI bill", GREEN, "dollar"],
    ["Web", "Runs in any\nbrowser", BLUE, "browser"],
    ["iPhone", "Home-screen app,\nno App Store", TEAL, "phone"],
    ["Fresh", "Ideas only,\nnever copied code", VIOLET, "code"],
  ];
  rules.forEach(([big, sub, col, ic], i) => {
    const x = 0.75 + i * 3.0;
    const g = 1 + i;
    card(s, x, 2.3, 2.75, 3.9, { name: an(g), color: col, lineT: 45 });
    badge(s, ic, x + 0.3, 2.6, 0.7, col, g);
    text(s, big, { x: x + 0.3, y: 3.55, w: 2.3, h: 1.0, fontSize: 48, bold: true, fontFace: HEAD, color: col, objectName: an(g) });
    text(s, sub, { x: x + 0.3, y: 4.7, w: 2.3, h: 1.0, fontSize: 16, color: MUTED, objectName: an(g) });
  });
  notes(s, `Before writing any code we set four rules.
  One: zero dollars. No paid apps and no paid AI. Everything runs on free plans.
  Two: it has to run in a web browser, because that was the teacher's one hard requirement.
  Three: it has to feel like a real app on my iPhone, without going through the App Store.
  Four: everything is written from scratch. We looked at other apps for ideas, but we never copied anyone's code.`);
}

// 5. RESEARCH
{
  const s = slide("CONTENT", "Intro", "Research", "No app did all of it", [{ c: "violet", x: 2, y: 5, size: "m", t: 75 }, { c: "teal", x: 10.3, y: 4.3, size: "l", t: 55 }]);
  const apps = ["To-do app", "Calendar", "Gym log", "Calorie counter", "Budget app", "Habit tracker"];
  apps.forEach((a, i) => {
    card(s, 0.75 + (i % 2) * 2.55, 2.2 + Math.floor(i / 2) * 1.35, 2.35, 1.1, { text: a, name: an(1 + Math.floor(i / 2)), fontSize: 16, ink: MUTED, valign: "middle", align: "center", fill: HEX.raised, fillT: 30 });
  });
  s.addShape(pres.shapes.LINE, { x: 6.1, y: 4.1, w: 1.3, h: 0, line: { color: TEAL, width: 3, endArrowType: "triangle" }, objectName: an(4, "wipe") });
  card(s, 7.75, 2.4, 4.85, 3.4, { name: an(5, "zoom"), color: TEAL, lineW: 2 });
  badge(s, "zap", 8.15, 2.8, 0.85, TEAL, 5);
  text(s, "One dashboard", { x: 8.15, y: 3.85, w: 4.2, h: 0.7, fontSize: 32, bold: true, fontFace: HEAD, objectName: an(5, "zoom") });
  text(s, "+ one button to talk to it", { x: 8.15, y: 4.55, w: 4.2, h: 0.5, fontSize: 18, color: TEAL, objectName: an(5, "zoom") });
  notes(s, `Before building, we researched about two dozen apps and open-source projects.
  Every one of them did one piece well: a to-do list, a calendar, a gym log, a calorie counter, a budget app, a habit tracker. None did all of it together, and none let me just talk to it.
  So we built our own from scratch. We took ideas from the research, like features and layouts, but all the code is ours.`);
}

// 6. ARCHITECTURE
{
  const s = slide("CONTENT", "Intro", "How it's built", "Free tools, wired together", [{ c: "blue", x: 6.7, y: 4.3, size: "l", t: 65 }, { c: "violet", x: 12.5, y: 1, size: "m", t: 75 }]);
  const node = (x, y, ic, col, title, sub, g) => {
    card(s, x, y, 3.0, 1.75, { name: an(g), color: col, lineT: 40 });
    badge(s, ic, x + 0.25, y + 0.28, 0.65, col, g);
    text(s, title, { x: x + 1.05, y: y + 0.3, w: 1.9, h: 0.45, fontSize: 18, bold: true, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: x + 1.05, y: y + 0.75, w: 1.9, h: 0.85, fontSize: 12.5, color: MUTED, objectName: an(g) });
  };
  node(0.75, 2.35, "phone", TEAL, "iPhone", "mic · Shortcut ·\nhome-screen app", 1);
  node(5.17, 2.35, "browser", BLUE, "Website", "Next.js + React\non Vercel (free)", 2);
  node(9.6, 2.35, "db", GREEN, "Database", "Supabase (free)\nlogin · security", 3);
  node(5.17, 4.9, "sparkles", VIOLET, "Claude", "my Pro plan,\nvia a connector", 4);
  const arrow = (x, y, w, h, g, col) => s.addShape(pres.shapes.LINE, { x, y, w, h, line: { color: col, width: 2.5, endArrowType: "triangle", beginArrowType: "triangle" }, objectName: an(g, "wipe") });
  arrow(3.85, 3.22, 1.2, 0, 2, TEAL);
  arrow(8.27, 3.22, 1.2, 0, 3, GREEN);
  arrow(6.67, 4.2, 0, 0.6, 4, VIOLET);
  tag(s, "$0 / MONTH", 9.6, 5.5, GREEN, 5, 1.6);
  notes(s, `Here's how it's built, with all free tools.
  On my iPhone, I use the in-app mic or an Apple Shortcut, and the app installs on my home screen.
  The website is Next.js and React, hosted free on Vercel. Every time we save a change to GitHub, it goes live in about a minute.
  Data lives in Supabase, a free database with logins and security so only I can see my data.
  And Claude connects through a "connector" on my normal Claude Pro plan, so there's no AI bill. Total: zero dollars a month.`);
}

// 7. ROADMAP
{
  const s = slide("CONTENT", "Intro", "Roadmap", "Three weeks, six steps", [{ c: "teal", x: 3, y: 6.5, size: "l", t: 75 }, { c: "pink", x: 12.5, y: 2, size: "m", t: 75 }]);
  const steps = [
    ["Nov 10", "Plan", "brainstorm · research · rules", TEAL],
    ["Nov 17", "Foundation", "Today · classes · calendar · login", BLUE],
    ["Nov 18–19", "Talk + Claude", "mic · inbox · connector · money", VIOLET],
    ["Nov 22–23", "Gym + voice", "exercise library · coach · mic tests", CORAL],
    ["Nov 24–30", "Food", "food tracker · photos · barcodes", AMBER],
    ["Next", "Social", "friends · leaderboards", HEX.pink],
  ];
  s.addShape(pres.shapes.LINE, { x: 1.2, y: 4.05, w: 11.0, h: 0, line: { color: HEX.line, width: 3 }, objectName: an(1, "wipe") });
  steps.forEach(([date, name, sub, col], i) => {
    const x = 1.2 + i * 2.2;
    const g = 2 + i;
    const last = i === steps.length - 1;
    s.addShape(pres.shapes.OVAL, { x: x - 0.22, y: 3.83, w: 0.44, h: 0.44, fill: { color: col, transparency: last ? 85 : 0 }, line: { color: col, width: 2, dashType: last ? "dash" : "solid" }, objectName: an(g, "zoom") });
    text(s, date, { x: x - 1.0, y: 3.0, w: 2.0, h: 0.4, fontSize: 14, bold: true, color: col, align: "center", objectName: an(g) });
    text(s, name, { x: x - 1.05, y: 4.55, w: 2.1, h: 0.5, fontSize: 20, bold: true, fontFace: HEAD, align: "center", objectName: an(g) });
    text(s, sub, { x: x - 1.0, y: 5.05, w: 2.0, h: 0.9, fontSize: 12.5, color: MUTED, align: "center", objectName: an(g) });
  });
  notes(s, `This is our roadmap. On November 10th we planned: the brainstorm, the research, and the rules.
  November 17th was the biggest building day: the Today screen, classes, calendar and login.
  Then the mic, the review Inbox, the Claude connector and money. Around Thanksgiving week we rebuilt the gym and stress-tested the voice parser. The last week was all about food: a full calorie tracker with photos and barcodes.
  Next on the list is the social part: friends and leaderboards.`);
}

// =====================================================================
// THE APP
// =====================================================================
{
  pres.addSection({ title: "The app" });
  const s = slide("STAGE", "The app", null, null, [{ c: "teal", x: 3, y: 3.5, size: "l", t: 50 }, { c: "coral", x: 11, y: 6, size: "l", t: 65 }]);
  text(s, "PART 2", { x: 0.8, y: 2.6, w: 5, h: 0.4, fontSize: 14, bold: true, color: TEAL, charSpacing: 5, objectName: "!!kicker" });
  text(s, "The app", { x: 0.8, y: 3.0, w: 6, h: 1.3, fontSize: 72, bold: true, fontFace: HEAD, objectName: "!!bigtitle" });
  const fan = [["school", -10], ["gym", -4], ["today", 0], ["food", 5], ["money", 11]];
  fan.forEach(([shot, rot], i) => phone(s, shot, 5.2 + i * 1.5, 1.2 + Math.abs(i - 2) * 0.35, 5.3, i === 2 ? "!!phoneA" : an(1 + Math.abs(i - 2), "float"), rot));
  notes(s, `Now let me show you the actual app. Every screen in this part is a real screenshot of the app running.`);
}

// TODAY
{
  const s = slide("CONTENT", "The app", "Home", "Today, at a glance", [{ c: "teal", x: 4, y: 4, size: "l", t: 55 }, { c: "coral", x: 11, y: 6.5, size: "m", t: 75 }]);
  phone(s, "today", 8.6, 0.55, 6.65, "!!phoneA");
  // Callouts on the left; the dashed line ends at the part of the phone it's about.
  const call = [
    ["What needs me today", "the ring fills as I finish things", TEAL, 2.15, 2.75],
    ["The class I'm in now", "from my real schedule", BLUE, 3.6, 3.85],
    ["Gym: up next", "today's split + a coach tip", CORAL, 5.05, 4.75],
  ];
  call.forEach(([t1, t2, col, y, target], i) => {
    const g = 1 + i;
    card(s, 0.75, y, 5.6, 1.05, { name: an(g), color: col, lineT: 40, text: [{ text: t1, options: { bold: true, fontSize: 20, fontFace: HEAD, breakLine: true } }, { text: t2, options: { fontSize: 14, color: MUTED } }], valign: "middle" });
    const y1 = y + 0.52;
    s.addShape(pres.shapes.LINE, { x: 6.4, y: Math.min(y1, target), w: 2.35, h: Math.abs(target - y1), flipV: target < y1, line: { color: col, width: 1.5, dashType: "dash" }, objectName: an(g, "wipe") });
    s.addShape(pres.shapes.OVAL, { x: 8.67, y: target - 0.08, w: 0.16, h: 0.16, fill: { color: col }, line: { color: col, width: 0 }, objectName: an(g, "zoom") });
  });
  notes(s, `This is the home screen, called Today. It's the first thing I see.
  The ring at the top shows how many things I need to get done today and fills up as I finish them.
  Right under it, it knows what class I'm in right now, because it has my real schedule.
  Then the gym card tells me what day of my split is up next and gives me a tip from my last workout, like "bench felt easy, try 140."
  And the big Talk button is right there.`);
}

// LAPTOP
{
  const s = slide("CONTENT", "The app", "Anywhere", "Same app on my phone and laptop", [{ c: "blue", x: 6, y: 4.5, size: "l", t: 60 }, { c: "teal", x: 12, y: 6, size: "m", t: 70 }]);
  s.addImage({ path: A("laptop.png"), x: 0.6, y: 2.0, w: 8.6, h: 8.6 * (1112 / 1812), objectName: an(1, "zoom"), altText: "The app on a laptop" });
  phone(s, "today", 9.75, 1.95, 4.75, "!!phoneA");
  text(s, "Add to Home Screen → app", { x: 9.35, y: 6.8, w: 3.4, h: 0.35, fontSize: 13, color: TEAL, align: "center", objectName: an(2, "fade") });
  notes(s, `It's one website that changes shape. On a laptop you get a sidebar with every page, and on my phone you get a bottom bar with big buttons for my thumb.
  On the iPhone I tap "Add to Home Screen" and it becomes a full-screen app with its own icon. No App Store needed. It even sends me reminder notifications.`);
}

// TALK
{
  const s = slide("CONTENT", "The app", "Talk to it", "Say it the way I'd say it", [{ c: "teal", x: 6.7, y: 5, size: "l", t: 60 }, { c: "amber", x: 1.5, y: 6.5, size: "m", t: 75 }]);
  const set = [["talk-meal", "FOOD", AMBER, '"chicken bowl from chipotle and a large coke"'], ["talk-workout", "GYM", CORAL, '"bench 3x10 at 135, incline 3 sets of 8 at 50…"'], ["talk-school", "SCHOOL", TEAL, '"anatomy lab report due thursday, it needs 2 sources…"']];
  set.forEach(([shot, label, col], i) => {
    const x = 1.55 + i * 4.05;
    const pw = phone(s, shot, x, 1.9, 4.75, ["!!phoneB", "!!phoneA", "!!phoneC"][i]);
    tag(s, `→ ${label}`, x + pw / 2 - tagW(`→ ${label}`) / 2, 6.8, col, 1 + i);
  });
  notes(s, `This is the part I'm proudest of. I tap the plus button and just talk.
  On the left I said "for lunch I had a chicken bowl from Chipotle and a large Coke". It found both items, about a thousand calories, and it knows that goes to Food.
  In the middle I said my whole chest workout in one breath, with sets, reps and weights, and it goes to Gym.
  On the right I rambled about an anatomy lab report, and it made the assignment, set the due date to Thursday and kept the details as notes.
  Every time, I see what it understood before anything is saved.`);
}

// ONE BREATH
{
  const s = slide("CONTENT", "The app", "One breath", "Four things, one sentence", [{ c: "violet", x: 3, y: 4.5, size: "l", t: 65 }, { c: "teal", x: 10, y: 4, size: "m", t: 70 }]);
  card(s, 0.75, 2.2, 6.2, 2.6, { name: an(1), color: TEAL, lineT: 50, fontSize: 24, text: "“bench 3x10 at 135 and spent 12 on lunch and speech journal due friday and send mike the henderson files by 5”", valign: "middle", margin: [24, 24, 16, 16] });
  const dest = [["GYM", CORAL], ["MONEY", GREEN], ["SCHOOL", TEAL], ["WORK", AMBER]];
  let tx = 0.75;
  dest.forEach(([t, col], i) => (tx += tag(s, `→ ${t}`, tx, 5.15, col, 2 + i) + 0.15));
  s.addImage({ path: A("crop-list-good.png"), x: 8.15, y: 1.75, w: 4.15, h: 4.15 * (1452 / 1170), objectName: "!!phoneA", altText: "Heard 4 things: Bench, Lunch, Speech journal, Send Mike the files" });
  notes(s, `Here's a real sentence: "bench 3x10 at 135 and spent 12 on lunch and speech journal due Friday and send Mike the Henderson files by 5."
  The app splits it into four things: a workout set for the gym, twelve dollars of spending, a Speech assignment due Friday, and a work task for 5 PM.
  We wrote our own parser for this, which is the code that reads the sentence. It's tested against more than a thousand made-up sentences written the way a teenager actually talks.`);
}

// REVIEW FIRST
{
  const s = slide("CONTENT", "The app", "Review first", "No silent mistakes", [{ c: "amber", x: 10, y: 3.5, size: "l", t: 65 }, { c: "teal", x: 2, y: 6.5, size: "m", t: 75 }]);
  const pts = [["eye", "See it before it saves", TEAL], ["inbox", "Not sure? It waits in the Inbox", AMBER], ["msg", "It asks: “Which history?”", VIOLET]];
  pts.forEach(([ic, t, col], i) => {
    const y = 2.3 + i * 1.35;
    badge(s, ic, 0.75, y, 0.85, col, 1 + i);
    text(s, t, { x: 1.85, y: y + 0.15, w: 5.6, h: 0.6, fontSize: 22, bold: true, fontFace: HEAD, objectName: an(1 + i) });
  });
  phone(s, "inbox", 8.6, 0.55, 6.65, "!!phoneA");
  notes(s, `A rule from the start: the app never quietly saves wrong data.
  Everything I say shows a preview first. If it's not sure, it puts the item in the Inbox for me to approve.
  For example, I have two history classes, World History and Church History. So when I said "history reading notes due Monday," it asked me which one I meant instead of guessing.`);
}

// SCHOOL
{
  const s = slide("CONTENT", "The app", "School", "Classes, homework, grades", [{ c: "teal", x: 3, y: 4, size: "l", t: 60 }, { c: "blue", x: 12, y: 2, size: "m", t: 75 }]);
  phone(s, "school", 0.9, 1.9, 5.3, "!!phoneB");
  phone(s, "grades", 3.6, 1.9, 5.3, "!!phoneA");
  const classes = [["World History", "5B8CFF"], ["Choir", "F472B6"], ["Human Anatomy", "FF6B4A"], ["AI Mastermind", "A78BFA"], ["College Algebra", "2EE6C9"], ["Speech", "FFB547"], ["AutoCAD", "3DDC97"], ["Church History", "F59E0B"]];
  text(s, "MY 8 CLASSES", { x: 7.0, y: 2.0, w: 5, h: 0.35, fontSize: 12, bold: true, color: MUTED, charSpacing: 4, objectName: an(1, "fade") });
  classes.forEach(([c, col], i) => {
    const x = 7.0 + (i % 2) * 2.85;
    const y = 2.5 + Math.floor(i / 2) * 0.72;
    card(s, x, y, 2.65, 0.56, { name: an(2 + Math.floor(i / 2)), color: col, lineT: 35, fill: col, fillT: 88, text: c, fontSize: 14, bold: true, valign: "middle", margin: [12, 12, 0, 0], radius: 0.28 });
  });
  card(s, 7.0, 5.65, 5.5, 0.85, { name: an(6), color: VIOLET, lineT: 40, valign: "middle", text: [{ text: "Syllabus PDF  →  ", options: { bold: true } }, { text: "assignments to approve", options: { color: MUTED } }], fontSize: 16 });
  notes(s, `School has all eight of my real classes, each with its own color, the same color everywhere in the app.
  The School page shows what's overdue, due today and coming up. Grades shows my average for each class with weighted categories, and it can tell me what I need on the final to keep an A.
  I can also upload a syllabus PDF. Claude reads it and turns it into a batch of assignments I approve with one tap.`);
}

// PLAN
{
  const s = slide("CONTENT", "The app", "Plan", "Week view, morning plan, evening shutdown", [{ c: "blue", x: 6.7, y: 5, size: "l", t: 60 }, { c: "violet", x: 12.5, y: 1, size: "m", t: 75 }]);
  [["calendar", "Week"], ["plan", "Morning"], ["plan-evening", "Evening"]].forEach(([shot, label], i) => {
    const x = 1.55 + i * 4.05;
    const pw = phone(s, shot, x, 1.9, 4.75, ["!!phoneB", "!!phoneA", "!!phoneC"][i]);
    tag(s, label.toUpperCase(), x + pw / 2 - tagW(label) / 2, 6.8, [BLUE, AMBER, VIOLET][i], 1 + i);
  });
  notes(s, `Planning has three parts. The calendar shows my week with classes, homework, work tasks and gym days.
  In the morning, Plan My Day shows what's due and helps me pick my top three.
  At night, Evening Shutdown asks what got done today, so nothing slips through.
  It also sends notifications to my phone, like a reminder an hour before something's due, and I can snooze them.`);
}

// WORK
{
  const s = slide("CONTENT", "The app", "Work · PRMI", "My job has its own space", [{ c: "amber", x: 4, y: 4.5, size: "l", t: 60 }, { c: "teal", x: 12, y: 6.8, size: "m", t: 75 }]);
  const tasks = [["Send Mike the Henderson loan files", "Today · 5:00 PM"], ["Order VOE for the Garcia file", "Today"], ["Order the appraisal for the Garcia file", "Thu"]];
  tasks.forEach(([t, when], i) => {
    card(s, 0.75, 2.2 + i * 1.05, 6.4, 0.85, { name: an(1 + i), color: AMBER, lineT: 45, valign: "middle", text: [{ text: t, options: { bold: true, fontSize: 17 } }, { text: `   ${when}`, options: { fontSize: 13, color: MUTED } }] });
  });
  text(s, "IT UNDERSTANDS", { x: 0.75, y: 5.5, w: 4, h: 0.35, fontSize: 12, bold: true, color: MUTED, charSpacing: 4, objectName: an(4, "fade") });
  tagRow(s, ["MIKE", "PRIMARY", "THE OFFICE", "LE", "VOE", "PRE-APPROVAL", "APPRAISAL"], 0.75, 5.95, 7.3, AMBER, 5);
  phone(s, "plan-evening", 8.6, 0.55, 6.65, "!!phoneA");
  notes(s, `I work as a Loan Officer Assistant at PRMI, and my loan officer is Mike. So work gets its own area and its own progress ring.
  The app understands how I talk about work: I call it "work," "primary" or "the office," and it knows loan words like LE, VOE, pre-approval and appraisal.
  If I say "primary, send Mike the Henderson files by 5," it becomes a work task due at 5 PM.`);
}

// GYM
{
  const s = slide("CONTENT", "The app", "Gym", "Lifts, splits and a coach", [{ c: "coral", x: 4, y: 4, size: "l", t: 50 }, { c: "amber", x: 12, y: 1.5, size: "m", t: 75 }]);
  phone(s, "gym", 0.9, 1.9, 5.3, "!!phoneB");
  phone(s, "gym-live", 3.6, 1.9, 5.3, "!!phoneA");
  const stats = [["483", "exercises"], ["750+", "nicknames: RDL, pec deck…"], ["4-day", "split: chest → back → legs → shoulders"]];
  stats.forEach(([big, sub], i) => {
    const y = 2.0 + i * 1.3;
    text(s, big, { x: 7.0, y, w: 2.2, h: 0.8, fontSize: 40, bold: true, fontFace: HEAD, color: CORAL, objectName: an(1 + i, "zoom") });
    text(s, sub, { x: 9.2, y: y + 0.22, w: 3.6, h: 0.6, fontSize: 15, color: MUTED, objectName: an(1 + i) });
  });
  card(s, 7.0, 5.95, 5.6, 0.8, { name: an(4), color: CORAL, lineT: 40, valign: "middle", fontSize: 16, text: [{ text: "Coach: ", options: { bold: true, color: CORAL } }, { text: "“3×10 at 135 felt easy. Try 140.”" }] });
  notes(s, `The gym part follows my four-day split: chest, back and biceps, legs, then shoulders and triceps. It always knows what's up next.
  When I tap Start, the workout opens already filled in with what I did last time, and a rest timer runs between sets.
  It knows 483 exercises and over 750 nicknames, so "RDL" or "pec deck" just work.
  The coach reads every set I've logged and gives tips, like when to add weight, and it notices muscles I haven't trained.`);
}

// FOOD
{
  const s = slide("CONTENT", "The app", "Food", "Five ways to log a meal", [{ c: "amber", x: 6.7, y: 4.5, size: "l", t: 55 }, { c: "blue", x: 12, y: 1.2, size: "m", t: 75 }]);
  [["food", "!!phoneB"], ["food-search", "!!phoneA"], ["food-photo", "!!phoneC"]].forEach(([shot, nm], i) => phone(s, shot, 0.8 + i * 2.7, 1.95, 5.3, nm));
  const ways = [["search", "Search"], ["mic", "Say it"], ["camera", "Photo"], ["barcode", "Barcode"], ["check", "My foods"]];
  ways.forEach(([ic, t], i) => {
    const y = 1.95 + i * 0.86;
    badge(s, ic, 9.0, y, 0.62, AMBER, 1 + i);
    text(s, t, { x: 9.8, y: y + 0.1, w: 3, h: 0.45, fontSize: 19, bold: true, fontFace: HEAD, objectName: an(1 + i) });
  });
  tag(s, "14,000+ FOODS", 9.0, 6.4, AMBER, 6, 1.9);
  notes(s, `The newest part is a full calorie tracker. It shows calories left in a big ring, plus protein, carbs and fat.
  There are five ways to add food: search, just say the meal, take a photo, scan a barcode, or tap one of "my foods."
  Search knows more than 14,000 foods: our own list of over a thousand foods with real serving sizes, including fast-food menus, plus 13,000 foods from the USDA's free public database.
  It even remembers my usual breakfast, so it's one tap.`);
}

// PHOTO AI
{
  const s = slide("CONTENT", "The app", "On-phone AI", "The phone names the food", [{ c: "violet", x: 4, y: 4.2, size: "l", t: 55 }, { c: "amber", x: 11, y: 6.5, size: "m", t: 70 }]);
  const flow = [["camera", "Snap a photo", AMBER], ["sparkles", "A free AI model\nruns on the phone", VIOLET], ["eye", "I check the amount", TEAL], ["check", "Saved", GREEN]];
  flow.forEach(([ic, t, col], i) => {
    const y = 2.1 + i * 1.18;
    badge(s, ic, 0.85, y, 0.8, col, 1 + i);
    text(s, t, { x: 1.9, y: y + 0.05, w: 5.4, h: 0.8, fontSize: 20, bold: true, fontFace: HEAD, valign: "middle", objectName: an(1 + i) });
    if (i < 3) s.addShape(pres.shapes.LINE, { x: 1.25, y: y + 0.85, w: 0, h: 0.3, line: { color: HEX.faint, width: 1.5 }, objectName: an(1 + i, "fade") });
  });
  tag(s, "THE PHOTO NEVER LEAVES THE PHONE · $0", 0.85, 6.85, VIOLET, 5, 4.6);
  phone(s, "food-photo", 8.6, 0.55, 6.65, "!!phoneA");
  notes(s, `I wanted something like the photo calorie apps, but every one we found needs a paid AI key.
  So we found a free, open-source image model called CLIP that runs right inside the browser on my phone. I take a photo, the phone itself guesses the food, I check the amount, and it's saved.
  The photo is never uploaded anywhere, and it costs nothing. Claude can also look at food photos through the connector when I want a closer estimate.`);
}

// MONEY + LIFE
{
  const s = slide("CONTENT", "The app", "Money · Habits", "Money in, money out. Habits that stick.", [{ c: "green", x: 3, y: 4.5, size: "l", t: 55 }, { c: "violet", x: 10.5, y: 4.5, size: "l", t: 60 }]);
  phone(s, "money", 1.2, 1.95, 5.3, "!!phoneB");
  text(s, "Cash App import\nauto categories\n6-month chart", { x: 3.85, y: 3.2, w: 2.6, h: 1.6, fontSize: 16, color: MUTED, objectName: an(1), paraSpaceAfter: 6 });
  phone(s, "life", 7.1, 1.95, 5.3, "!!phoneA");
  text(s, "streaks\nstrength rings\nXP + levels", { x: 9.75, y: 3.2, w: 2.6, h: 1.6, fontSize: 16, color: MUTED, objectName: an(2), paraSpaceAfter: 6 });
  notes(s, `Money tracks what comes in from my paycheck and what goes out. I can say "spent 12 on lunch," add it by hand, or import my Cash App statement, and it sorts everything into categories.
  Life is for habits, like drinking water, reading or meditating. Each habit has a streak and a strength ring. Finishing things earns XP, so I level up. Right now I'm level 6, a "Grinder."`);
}

// CLAUDE CONNECTOR
{
  const s = slide("CONTENT", "The app", "Claude connector", "Claude can read and write my dashboard", [{ c: "violet", x: 3.5, y: 4.5, size: "l", t: 50 }, { c: "teal", x: 11, y: 5, size: "m", t: 70 }]);
  card(s, 3.4, 2.15, 3.6, 0.7, { name: an(1), fill: TEAL, fillT: 20, color: TEAL, text: "log my food photos", fontSize: 16, bold: true, ink: NAVY, valign: "middle", radius: 0.3 });
  card(s, 0.75, 3.05, 5.6, 1.6, { name: an(2), color: VIOLET, lineT: 40, fontSize: 15, text: [{ text: "Claude", options: { bold: true, color: VIOLET, breakLine: true } }, { text: "Found 2 photos: chicken bowl ≈ 650 cal, apple ≈ 95 cal. Save both?" }] });
  card(s, 5.6, 4.85, 1.4, 0.6, { name: an(3), fill: TEAL, fillT: 20, color: TEAL, text: "yes", fontSize: 16, bold: true, ink: NAVY, valign: "middle", align: "center", radius: 0.3 });
  text(s, "Saved ✓", { x: 0.75, y: 5.0, w: 3, h: 0.5, fontSize: 18, bold: true, color: GREEN, objectName: an(4) });
  const tools = ["get_today", "list_due", "add_task", "log_food", "log_workout", "get_gym_history", "fix_workout_set", "get_food_week", "process_inbox", "search_foods"];
  text(s, "TOOLS CLAUDE CAN USE", { x: 7.9, y: 2.1, w: 4.5, h: 0.35, fontSize: 12, bold: true, color: MUTED, charSpacing: 4, objectName: an(5, "fade") });
  tools.forEach((t, i) => {
    card(s, 7.9 + (i % 2) * 2.4, 2.6 + Math.floor(i / 2) * 0.72, 2.25, 0.56, { name: an(5 + Math.floor(i / 2)), color: VIOLET, lineT: 50, fill: VIOLET, fillT: 88, text: t, fontSize: 12.5, valign: "middle", align: "center", margin: 0, radius: 0.28 });
  });
  tag(s, "ON MY PRO PLAN · NO API KEY", 7.9, 6.35, VIOLET, 10, 3.2);
  notes(s, `AI usually costs money through something called an API key. We got around that.
  We built a "connector," using a standard called MCP, that lets Claude on my regular Pro plan read and write my dashboard.
  So I can open Claude and say "log my food photos." It looks at the pictures, estimates the food, shows me the list, and saves it only when I say yes.
  These are the tools Claude can use: see my day, add tasks, log food and workouts, read my gym history, and even fix a past workout.`);
}

// PERSONALIZED
{
  const s = slide("CONTENT", "The app", "Personalized", "Built around my life", [{ c: "pink", x: 2, y: 6.5, size: "l", t: 70 }, { c: "teal", x: 11, y: 2.5, size: "l", t: 70 }]);
  const items = [
    ["school", "My 8 real classes", "each in its own color", TEAL],
    ["work", "PRMI + Mike", "work words I actually use", AMBER],
    ["gym", "My split", "chest → back → legs → shoulders", CORAL],
    ["mic", "How I talk", "“tricep school crusher” → skull crushers", VIOLET],
    ["clock", "Arizona time", "no daylight-saving mix-ups", BLUE],
    ["food", "My usual breakfast", "one tap", GREEN],
  ];
  items.forEach(([ic, t, sub, col], i) => {
    const x = 0.75 + (i % 3) * 4.0;
    const y = 2.15 + Math.floor(i / 3) * 2.25;
    const g = 1 + i;
    card(s, x, y, 3.75, 2.0, { name: an(g), color: col, lineT: 50 });
    badge(s, ic, x + 0.3, y + 0.3, 0.7, col, g);
    text(s, t, { x: x + 0.3, y: y + 1.1, w: 3.2, h: 0.45, fontSize: 19, bold: true, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: x + 0.3, y: y + 1.5, w: 3.3, h: 0.4, fontSize: 13, color: MUTED, objectName: an(g) });
  });
  notes(s, `This is what makes it mine and not a generic app.
  It has my eight real classes. It knows my job and my loan officer. It follows my exact gym split.
  It understands how I talk. When the iPhone mic heard "tricep school crusher," it learned that I meant skull crushers.
  It runs on Arizona time, where we don't do daylight saving. And it remembers what I usually eat for breakfast.`);
}

// DESIGN
{
  const s = slide("CONTENT", "The app", "Design", "Dark, glowing, mine", [{ c: "teal", x: 9.5, y: 3.5, size: "l", t: 45 }, { c: "pink", x: 13, y: 7, size: "m", t: 65 }]);
  const sw = [["070B14", "Navy"], ["0F1625", "Card"], ["2EE6C9", "Neon teal"], ["5B8CFF", "Electric"], ["FFB547", "Amber"], ["FF6B4A", "Coral"], ["3DDC97", "Green"], ["A78BFA", "Violet"]];
  sw.forEach(([hex, label], i) => {
    const x = 0.85 + (i % 4) * 1.7;
    const y = 2.2 + Math.floor(i / 4) * 1.75;
    s.addShape(pres.shapes.OVAL, { x, y, w: 1.0, h: 1.0, fill: { color: hex }, line: { color: "33415E", width: 1.5 }, objectName: an(1 + Math.floor(i / 4) * 2 + (i % 4 > 1 ? 1 : 0), "zoom") });
    text(s, label, { x: x - 0.25, y: y + 1.08, w: 1.5, h: 0.3, fontSize: 12, color: MUTED, align: "center", objectName: an(1 + Math.floor(i / 4) * 2 + (i % 4 > 1 ? 1 : 0), "fade") });
  });
  card(s, 0.85, 5.9, 6.0, 0.8, { name: an(5), color: TEAL, lineT: 45, valign: "middle", fontSize: 16, text: [{ text: "20 colors · 20 layouts", options: { bold: true, color: TEAL } }, { text: "   tap one, it all changes", options: { color: MUTED } }] });
  phone(s, "gallery", 8.6, 0.55, 6.65, "!!phoneA");
  notes(s, `For the look, I wanted dark navy with a glowing neon teal, soft rounded cards and big clear numbers. This presentation uses the same colors as the app.
  Each area has its own color: teal for school, amber for work and food, coral for the gym, green for money.
  There's also a design gallery with 20 color themes and 20 layout ideas. Tap one and the whole app changes on every device.`);
}

// =====================================================================
// BY THE NUMBERS
// =====================================================================
{
  pres.addSection({ title: "By the numbers" });
  const s = slide("STAGE", "By the numbers", null, null, [{ c: "blue", x: 4, y: 3.5, size: "l", t: 50 }, { c: "teal", x: 11, y: 5, size: "l", t: 60 }]);
  text(s, "PART 3", { x: 0.8, y: 2.6, w: 5, h: 0.4, fontSize: 14, bold: true, color: TEAL, charSpacing: 5, objectName: "!!kicker" });
  text(s, "By the numbers", { x: 0.8, y: 3.0, w: 9, h: 1.3, fontSize: 72, bold: true, fontFace: HEAD, objectName: "!!bigtitle" });
  notes(s, `Now some numbers about what went into it.`);
}

// BIG STATS
{
  const s = slide("CONTENT", "By the numbers", "Build", "Three weeks of building", [{ c: "teal", x: 3, y: 5, size: "l", t: 60 }, { c: "blue", x: 11, y: 3, size: "l", t: 65 }]);
  const st = [["137", "commits", "saved steps in GitHub", TEAL], ["38k", "lines of code", "all written fresh", BLUE], ["5,400+", "tests", "run on every change", VIOLET], ["$0", "spent", "free plans only", GREEN]];
  st.forEach(([big, label, sub, col], i) => {
    const x = 0.75 + i * 3.0;
    const g = 1 + i;
    card(s, x, 2.45, 2.75, 3.15, { name: an(g), color: col, lineT: 50 });
    text(s, big, { x: x + 0.25, y: 2.95, w: 2.3, h: 1.1, fontSize: 54, bold: true, fontFace: HEAD, color: col, objectName: an(g, "zoom") });
    text(s, label, { x: x + 0.25, y: 4.2, w: 2.3, h: 0.45, fontSize: 20, bold: true, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: x + 0.25, y: 4.7, w: 2.3, h: 0.7, fontSize: 14, color: MUTED, objectName: an(g) });
  });
  notes(s, `In about three weeks the project has 137 commits. A commit is one saved step in GitHub, and my teacher can read every one of them.
  It's about 38,000 lines of code, all written from scratch.
  There are more than 5,400 automated tests that run on every change, so new features don't break old ones. That matters a lot for the voice parser.
  And the total cost is still zero dollars.`);
}

// COMMITS CHART
{
  const s = slide("CONTENT", "By the numbers", "Build log", "When it got built", [{ c: "teal", x: 4, y: 2.2, size: "l", t: 65 }, { c: "violet", x: 12, y: 7, size: "m", t: 75 }]);
  const days = ["Nov 10", "Nov 17", "Nov 18", "Nov 19", "Nov 22", "Nov 23", "Nov 24", "Nov 29", "Nov 30"];
  const vals = [2, 39, 9, 20, 11, 29, 12, 14, 1];
  s.addChart(pres.charts.BAR, [{ name: "Commits", labels: days, values: vals }], {
    x: 0.6, y: 2.0, w: 8.6, h: 4.9, barDir: "col", barGapWidthPct: 45,
    chartColors: ["2EE6C9"],
    showValue: true, dataLabelPosition: "outEnd", dataLabelColor: "E8EEF9", dataLabelFontSize: 14, dataLabelFontBold: true, dataLabelFontFace: "+mn-lt",
    catAxisLabelColor: "8494B0", catAxisLabelFontSize: 12, catAxisLabelFontFace: "+mn-lt", catAxisLineShow: false,
    valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    showLegend: false, showTitle: false,
    objectName: an(1, "wipe"),
  });
  card(s, 9.6, 2.4, 3.0, 1.9, { name: an(2), color: TEAL, lineT: 40, text: [{ text: "39", options: { fontSize: 44, bold: true, fontFace: HEAD, color: TEAL, breakLine: true } }, { text: "commits on Nov 17, the biggest day", options: { fontSize: 14, color: MUTED } }] });
  card(s, 9.6, 4.55, 3.0, 1.9, { name: an(3), color: VIOLET, lineT: 40, text: [{ text: "29", options: { fontSize: 44, bold: true, fontFace: HEAD, color: VIOLET, breakLine: true } }, { text: "on Nov 23: gym rework + mic stress tests", options: { fontSize: 14, color: MUTED } }] });
  notes(s, `This chart shows how many commits we made on each day we worked.
  November 17th was the biggest day, with 39 commits. That's when the foundation went in: the Today screen, classes, calendar and login.
  November 23rd was second, with the gym rework and three rounds of mic stress tests.
  The work came in bursts around school and my job, which is how a real project goes.`);
}

// CODE + LIBRARIES
{
  const s = slide("CONTENT", "By the numbers", "What's inside", "Where the code goes", [{ c: "blue", x: 3.5, y: 4.5, size: "l", t: 60 }, { c: "amber", x: 11.5, y: 5, size: "m", t: 70 }]);
  s.addChart(pres.charts.BAR, [{ name: "Lines of code", labels: ["Logic (parser, food, gym…)", "Screen pieces", "Database setup", "Pages", "Docs"], values: [17884, 8683, 6147, 5499, 1437] }], {
    x: 0.6, y: 2.0, w: 7.0, h: 4.8, barDir: "bar", barGapWidthPct: 40,
    chartColors: ["5B8CFF"],
    showValue: true, dataLabelPosition: "outEnd", dataLabelColor: "E8EEF9", dataLabelFontSize: 13, dataLabelFontBold: true, dataLabelFormatCode: "#,##0", dataLabelFontFace: "+mn-lt",
    catAxisLabelColor: "8494B0", catAxisLabelFontSize: 13, catAxisLabelFontFace: "+mn-lt", catAxisOrientation: "maxMin", catAxisLineShow: false,
    valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    showLegend: false, showTitle: false,
    objectName: an(1, "wipe"),
  });
  const libs = [["483", "exercises", CORAL], ["1,000+", "foods we typed in", AMBER], ["13,224", "USDA foods", GREEN], ["23", "database updates", BLUE]];
  libs.forEach(([big, sub, col], i) => {
    const x = 8.1 + (i % 2) * 2.35;
    const y = 2.2 + Math.floor(i / 2) * 2.25;
    const g = 2 + i;
    card(s, x, y, 2.15, 2.0, { name: an(g), color: col, lineT: 50, text: [{ text: big, options: { fontSize: 32, bold: true, fontFace: HEAD, color: col, breakLine: true } }, { text: sub, options: { fontSize: 13, color: MUTED } }], valign: "middle" });
  });
  notes(s, `Here's where the code goes. The biggest part is the logic, almost 18,000 lines. That's the brain: the voice parser, the food matching, the gym coach and the grade math.
  The rest is the screens, the database setup and the pages.
  On the right is the data the app knows: 483 exercises, more than a thousand foods we entered with real serving sizes, and 13,224 foods from the USDA's free public database.`);
}

// =====================================================================
// STRUGGLES + NEXT
// =====================================================================
{
  pres.addSection({ title: "Lessons" });
  const s = slide("CONTENT", "Lessons", "Hardest bug", "The iPhone mic only worked once", [{ c: "red", x: 4, y: 4.5, size: "l", t: 65 }, { c: "green", x: 12, y: 4.5, size: "m", t: 60 }]);
  s.addShape(pres.shapes.LINE, { x: 1.2, y: 3.6, w: 10.4, h: 0, line: { color: HEX.line, width: 3 }, objectName: an(1, "wipe") });
  for (let i = 0; i < 6; i++) {
    const x = 1.2 + i * 2.08;
    const ok = i === 5;
    const col = ok ? GREEN : HEX.red;
    s.addShape(pres.shapes.OVAL, { x: x - (ok ? 0.4 : 0.28), y: 3.6 - (ok ? 0.4 : 0.28), w: ok ? 0.8 : 0.56, h: ok ? 0.8 : 0.56, fill: { color: col, transparency: ok ? 10 : 75 }, line: { color: col, width: 2 }, objectName: an(2 + i, "zoom") });
    text(s, ok ? "✓" : "✕", { x: x - 0.4, y: 3.6 - 0.3, w: 0.8, h: 0.6, fontSize: ok ? 26 : 18, bold: true, align: "center", valign: "middle", color: ok ? NAVY : HEX.red, objectName: an(2 + i, "zoom") });
    text(s, ok ? "Fix #6" : `Try ${i + 1}`, { x: x - 0.8, y: 4.15, w: 1.6, h: 0.4, fontSize: 14, bold: true, align: "center", color: ok ? GREEN : MUTED, objectName: an(2 + i, "fade") });
  }
  card(s, 0.75, 5.0, 5.6, 1.5, { name: an(8), color: HEX.red, lineT: 50, text: [{ text: "Guessing", options: { bold: true, color: HEX.red, fontSize: 20, fontFace: HEAD, breakLine: true } }, { text: "5 fixes that didn't work", options: { color: MUTED, fontSize: 15 } }] });
  card(s, 6.95, 5.0, 5.65, 1.5, { name: an(9), color: GREEN, lineT: 40, text: [{ text: "Measuring", options: { bold: true, color: GREEN, fontSize: 20, fontFace: HEAD, breakLine: true } }, { text: "a tiny log showed a silent mic → a fresh hidden page every time", options: { color: MUTED, fontSize: 15 } }] });
  notes(s, `The hardest bug: the mic on my iPhone worked the first time I opened the app, and then never again.
  We tried five different fixes based on guesses, and none of them worked.
  So we stopped guessing. We made the phone send a tiny log of what the mic was doing, just timings and never my words, and read it on the server.
  The log showed the iPhone was handing the page a silent microphone. The fix was to do every listen in a brand-new hidden page that gets thrown away afterward. It's been fixed since November 24th.
  The lesson: when you're stuck, measure instead of guessing.`);
}

// ROADBLOCKS
{
  const s = slide("CONTENT", "Lessons", "Roadblocks", "Problem → what we did", [{ c: "amber", x: 2, y: 6.5, size: "l", t: 70 }, { c: "teal", x: 11.5, y: 2.5, size: "l", t: 70 }]);
  const rows = [
    ["AI usually costs money", "Claude connector on my Pro plan", "plug"],
    ["Apps need the App Store", "Home-screen web app (PWA)", "phone"],
    ["“tricep school crusher”", "Our own parser + 1,260-sentence test", "test"],
    ["Photo AI needs a paid key", "Free open-source model on the phone", "camera"],
  ];
  rows.forEach(([prob, fix, ic], i) => {
    const y = 2.1 + i * 1.15;
    const g = 1 + i;
    card(s, 0.75, y, 5.0, 0.92, { name: an(g), color: HEX.red, lineT: 55, text: prob, fontSize: 18, valign: "middle", ink: MUTED });
    s.addShape(pres.shapes.LINE, { x: 5.95, y: y + 0.46, w: 0.8, h: 0, line: { color: TEAL, width: 2.5, endArrowType: "triangle" }, objectName: an(g, "wipe") });
    card(s, 6.95, y, 5.65, 0.92, { name: an(g), color: TEAL, lineT: 40, text: fix, fontSize: 18, bold: true, valign: "middle", margin: [72, 16, 0, 0] });
    icon(s, ic, 7.2, y + 0.21, 0.5, an(g));
  });
  notes(s, `Here are some other roadblocks and how we got past them.
  AI usually costs money, so we used a connector on my Pro plan instead.
  Real apps usually need the App Store, so we made a web app that installs on the home screen.
  The mic heard words like "tricep school crusher" when I said "tricep skull crusher," so we wrote our own parser and a test with 1,260 generated sentences that runs on every change.
  And photo calorie AI normally needs a paid key, so we found a free model that runs right on the phone.`);
}

// STILL IMPROVING
{
  const s = slide("CONTENT", "Lessons", "Still improving", "Not perfect yet", [{ c: "amber", x: 3.5, y: 4.5, size: "l", t: 60 }, { c: "violet", x: 11.5, y: 3, size: "m", t: 70 }]);
  s.addImage({ path: A("crop-list-bad.png"), x: 0.75, y: 2.0, w: 4.1, h: 4.1 * (1382 / 1170), objectName: "!!phoneA", altText: "The parser heard 2 things instead of 4" });
  tag(s, "SHOULD BE 4, NOT 2", 0.75, 6.95, HEX.red, 1, 2.6);
  const list = [["Splitting long, comma-filled sentences", AMBER], ["Photo guesses on mixed plates", VIOLET], ["The first photo is slow (model download)", BLUE], ["Building my “Log It” iPhone Shortcut", TEAL]];
  list.forEach(([t, col], i) => {
    const y = 2.2 + i * 1.08;
    s.addShape(pres.shapes.OVAL, { x: 5.6, y: y + 0.22, w: 0.3, h: 0.3, fill: { color: col, transparency: 20 }, line: { color: col, width: 0 }, objectName: an(2 + i, "zoom") });
    text(s, t, { x: 6.15, y: y + 0.08, w: 6.5, h: 0.6, fontSize: 21, bold: true, fontFace: HEAD, objectName: an(2 + i) });
  });
  notes(s, `It's not perfect yet. Here's a real example I found while making this presentation.
  I said a long sentence with commas: "speech journal due Friday, bench 3x10 at 135, spent 12 on Chipotle and primary send Mike the Henderson files by 5." It only found two things, and mixed them up. Said with "and" in between, it gets all four, like you saw earlier. So splitting long sentences is still being improved, and every fix gets a new test.
  Photo guesses on mixed plates can be off, so you always check before saving. The first photo is slow because the AI model has to download once.
  And I still need to build the Log It Shortcut on my phone.`);
}

// NEXT
{
  const s = slide("CONTENT", "Lessons", "Next", "What's next", [{ c: "pink", x: 2.5, y: 4.5, size: "l", t: 60 }, { c: "blue", x: 11, y: 4.5, size: "l", t: 65 }]);
  const nx = [["trophy", "Leaderboards", "friends, groups, school-wide challenges", HEX.pink], ["mail", "Work email", "sort my PRMI email, after IT says OK", BLUE], ["sparkles", "Rewards + budgets", "coins for a wishlist, monthly budgets", AMBER]];
  nx.forEach(([ic, t, sub, col], i) => {
    const x = 0.75 + i * 4.0;
    const g = 1 + i;
    card(s, x, 2.3, 3.75, 3.6, { name: an(g), color: col, lineT: 45 });
    badge(s, ic, x + 0.35, 2.7, 0.95, col, g);
    text(s, t, { x: x + 0.35, y: 3.95, w: 3.1, h: 0.9, fontSize: 24, bold: true, fontFace: HEAD, objectName: an(g) });
    text(s, sub, { x: x + 0.35, y: 4.85, w: 3.1, h: 0.8, fontSize: 15, color: MUTED, objectName: an(g) });
  });
  notes(s, `Here's what's next.
  Phase 5 is the social part: friends, groups and school-wide challenges with live leaderboards.
  For work, I'd like the app to help sort my PRMI email, but only after the IT department says that's OK.
  And I want rewards, where I earn coins for a wishlist, plus monthly budgets.`);
}

// THANK YOU
{
  pres.addSection({ title: "End" });
  const s = slide("STAGE", "End", null, null, [{ c: "teal", x: 9.8, y: 3.7, size: "l", t: 45 }, { c: "violet", x: 1.5, y: 1, size: "l", t: 70 }]);
  text(s, "TRY IT", { x: 0.8, y: 2.25, w: 5, h: 0.4, fontSize: 14, bold: true, color: TEAL, charSpacing: 5, objectName: "!!kicker" });
  text(s, "Thank you", { x: 0.8, y: 2.65, w: 7, h: 1.3, fontSize: 72, bold: true, fontFace: HEAD, objectName: "!!bigtitle" });
  text(s, "Questions?", { x: 0.8, y: 4.0, w: 7, h: 0.6, fontSize: 26, color: MUTED, objectName: an(1) });
  card(s, 8.3, 1.55, 3.9, 4.4, { name: an(2, "zoom"), color: TEAL, lineW: 2, lineT: 20 });
  s.addImage({ path: A("qr.png"), x: 8.75, y: 1.95, w: 3.0, h: 3.0, objectName: an(2, "zoom"), altText: "QR code to the live site" });
  text(s, "ethan-s-personal-dashboard\n.vercel.app", { x: 8.45, y: 5.05, w: 3.6, h: 0.7, fontSize: 13, color: MUTED, align: "center", objectName: an(2, "zoom") });
  notes(s, `That's my dashboard: one app for school, work, the gym, food and money, that I can just talk to. It's built from scratch, it's personal to me, and it cost zero dollars.
  The QR code goes to the live site. Thank you! Any questions?`);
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
