/**
 * The deck's theme: the same colors as the app (docs/09-design-direction.md).
 * pptxgenjs can't write theme colors, so applyTheme() opens the saved .pptx
 * and rewrites the color scheme and fonts inside ppt/theme/*.xml.
 */
const fs = require("fs");
const JSZip = require("jszip");

const THEME = {
  name: "Dashboard Pro",
  headFontFace: "Segoe UI Semibold",
  bodyFontFace: "Segoe UI",
  colors: {
    dk1: "05070D", // near-black background
    lt1: "F2F5FA", // ink (text)
    dk2: "0B1020", // card surface
    lt2: "8A94A8", // muted text
    accent1: "2EE6C9", // neon teal
    accent2: "5B8CFF", // electric blue
    accent3: "FFB547", // amber (work, food)
    accent4: "FF6B4A", // coral (gym)
    accent5: "3DDC97", // green (money)
    accent6: "A78BFA", // violet
    hlink: "2EE6C9",
    folHlink: "A78BFA",
  },
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

function scheme(theme) {
  const order = ["dk1", "lt1", "dk2", "lt2", "accent1", "accent2", "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"];
  const inner = order.map((k) => `<a:${k}><a:srgbClr val="${theme.colors[k]}"/></a:${k}>`).join("");
  return `<a:clrScheme name="${esc(theme.name)}">${inner}</a:clrScheme>`;
}

async function applyTheme(file, theme = THEME) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const parts = Object.keys(zip.files).filter((p) => /^ppt\/theme\/theme\d+\.xml$/.test(p));
  for (const p of parts) {
    let xml = await zip.file(p).async("string");
    xml = xml.replace(/<a:clrScheme [\s\S]*?<\/a:clrScheme>/, scheme(theme));
    xml = xml.replace(/(<a:majorFont>\s*<a:latin typeface=")[^"]*"/, `$1${esc(theme.headFontFace)}"`);
    xml = xml.replace(/(<a:minorFont>\s*<a:latin typeface=")[^"]*"/, `$1${esc(theme.bodyFontFace)}"`);
    xml = xml.replace(/(<a:theme [^>]*name=")[^"]*"/, `$1${esc(theme.name)}"`);
    zip.file(p, xml);
  }
  fs.writeFileSync(file, await filesOnly(zip));
}

/** Re-zip without folder entries (some cloud services choke on them). */
async function filesOnly(zip) {
  const out = new JSZip();
  for (const [p, f] of Object.entries(zip.files)) if (!f.dir) out.file(p, await f.async("nodebuffer"), { createFolders: false });
  return out.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

module.exports = { THEME, applyTheme };
