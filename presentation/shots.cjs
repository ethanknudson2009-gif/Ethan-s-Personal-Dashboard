/** Which screens to capture for the slides (see shoot.cjs). */

// Sheets (talk, add food) normally sit over a frosted, blurred page. On a slide
// that blur just looks out of focus, so these shots keep the page behind sharp,
// only dimmed, and let the text box grow to show the whole sentence.
const SHEET = `div.fixed.inset-0.z-40 { background: rgba(5, 7, 13, 0.8) !important; backdrop-filter: none !important; }
  div.fixed.inset-0.z-40 textarea { field-sizing: content !important; height: auto !important; min-height: 0 !important; }`;

module.exports = [
  { name: "today", path: "/login/demo/today", vw: 390 }, // full width so "In class: College Algebra" fits
  { name: "today-full", path: "/login/demo/today", full: true },
  { name: "talk-list", path: "/login/demo/talk?say=list", wait: 3000 },
  { name: "talk-meal", path: "/login/demo/talk?say=meal", wait: 3500 },
  { name: "talk-workout", path: "/login/demo/talk?say=workout", wait: 3000, css: SHEET },
  { name: "talk-school", path: "/login/demo/talk?say=school", wait: 3000 },
  { name: "gym", path: "/login/demo/gym" },
  { name: "gym-full", path: "/login/demo/gym", full: true, wait: 2500 },
  { name: "gym-live", path: "/login/demo/gym?live=1", wait: 2000 },
  { name: "school", path: "/login/demo/school" },
  { name: "calendar", path: "/login/demo/calendar" },
  { name: "calendar-full", path: "/login/demo/calendar", full: true },
  { name: "plan", path: "/login/demo/plan" },
  { name: "plan-evening", path: "/login/demo/plan?evening=1" },
  { name: "inbox", path: "/login/demo/inbox" },
  { name: "grades", path: "/login/demo/grades" },
  { name: "gallery", path: "/login/demo/gallery" },
  { name: "gallery-full", path: "/login/demo/gallery", full: true },
  { name: "money", path: "/login/demo/money" },
  { name: "money-full", path: "/login/demo/money", full: true },
  { name: "life", path: "/login/demo/life" },
  { name: "food", path: "/login/demo/food" },
  { name: "food-full", path: "/login/demo/food", full: true },
  { name: "food-search", path: "/login/demo/food", wait: 2000, before: (p) => p.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Search"))?.click()) },
  { name: "food-say", path: "/login/demo/food", wait: 2000, before: (p) => p.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Say it"))?.click()) },
  { name: "food-photo", path: "/login/demo/food", wait: 2000, before: (p) => p.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Photo"))?.click()), css: SHEET },
  { name: "today-desktop", path: "/login/demo/today", desktop: true },
  { name: "talk-list2", path: "/login/demo/talk?say=" + encodeURIComponent("bench 3x10 at 135 and spent 12 on lunch and speech journal due friday and send mike the henderson files by 5"), wait: 3500, css: SHEET },
];
