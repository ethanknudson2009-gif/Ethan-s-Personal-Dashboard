/**
 * Screenshots of the app for the slides, 1170 px wide like an iPhone 13, laid
 * out 350 points wide (a bit bigger on screen) from the dev server demo pages (sample data).
 * Drives the Edge that's already installed (puppeteer-core, no extra browser).
 *
 *   npm run dev            (in the app folder, port 3000)
 *   msedge --headless=new --remote-debugging-port=9333 --user-data-dir=<temp>
 *   node shoot.cjs [name]  (here; one shot by name, or all)
 */
const puppeteer = require("puppeteer-core");
const path = require("path");

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const BASE = "http://localhost:3000";

/** Hide the Next.js dev badge so it doesn't end up on a slide. */
const CLEAN = `nextjs-portal, [data-nextjs-toast], [data-next-badge-root] { display: none !important; }`;

const SHOTS = require("./shots.cjs");

// Shoot on a slightly narrower phone (350 pt instead of 390) but at the same
// 1170 px: the real layout, with text and buttons ~11% bigger on the slide.
const VW = 350;

async function run() {
  const only = process.argv[2];
  // Edge started by hand with --remote-debugging-port=9333 (puppeteer can't launch it here).
  const browser = await puppeteer.connect({ browserURL: "http://127.0.0.1:9333", defaultViewport: null });
  try {
    for (const s of SHOTS) {
      if (only && s.name !== only) continue;
      const page = await browser.newPage();
      page.on("console", (m) => m.type() === "error" && console.log("  console:", m.text().slice(0, 300)));
      await page.setViewport(s.desktop ? { width: 1440, height: 900, deviceScaleFactor: 2 } : { width: s.vw ?? VW, height: s.height ?? Math.round(((s.vw ?? VW) * 844) / 390), deviceScaleFactor: 1170 / (s.vw ?? VW), isMobile: true, hasTouch: true });
      await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
      await page.goto(BASE + s.path, { waitUntil: "networkidle0", timeout: 90000 });
      // Full-page shots: the floating bottom bar would land mid-page, so hide it.
      const NOBAR = s.full ? "nav.fixed { display: none !important; }" : "";
      await page.addStyleTag({ content: CLEAN + NOBAR + (s.css ?? "") });
      if (s.before) await s.before(page);
      await new Promise((r) => setTimeout(r, s.wait ?? 1500));
      await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((e) => e.remove()));
      const file = path.join(__dirname, "shots", `${s.name}.png`);
      await page.screenshot({ path: file, fullPage: Boolean(s.full) });
      console.log("saved", s.name);
      await page.close();
    }
  } finally {
    await browser.disconnect();
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
