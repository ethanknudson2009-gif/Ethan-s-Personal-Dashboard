/** Writes speaker-notes.md (printable note cards) from the notes inside dashboard.pptx. */
const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");

const unxml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const paras = (xml) =>
  [...xml.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)]
    .map((p) => unxml([...p[1].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((t) => t[1]).join("")))
    .filter((t) => t.trim() && !/^\d+$/.test(t.trim()));

(async () => {
  const zip = await JSZip.loadAsync(fs.readFileSync(path.join(__dirname, "dashboard.pptx")));
  const count = Object.keys(zip.files).filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p)).length;
  let md = "# Note cards: My Dashboard\n\n*One card per slide. Made from the speaker notes in `dashboard.pptx` (run `node notes.cjs` after a rebuild).*\n";
  for (let i = 1; i <= count; i++) {
    const slide = await zip.file(`ppt/slides/slide${i}.xml`).async("string");
    const title = paras(slide).find((t) => t.length > 2 && t !== t.toUpperCase()) ?? "";
    const rel = await zip.file(`ppt/slides/_rels/slide${i}.xml.rels`).async("string");
    const target = rel.match(/Target="\.\.\/notesSlides\/(notesSlide\d+\.xml)"/);
    const notes = target ? paras(await zip.file(`ppt/notesSlides/${target[1]}`).async("string")) : [];
    md += `\n## ${i}. ${title}\n\n${notes.join("\n\n")}\n`;
  }
  fs.writeFileSync(path.join(__dirname, "speaker-notes.md"), md);
  console.log("wrote speaker-notes.md");
})();
