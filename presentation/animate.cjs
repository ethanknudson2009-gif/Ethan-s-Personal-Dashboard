/**
 * Adds slide transitions and entrance animations to the saved deck.
 * pptxgenjs can't write animations, so this edits each slide's XML:
 *
 *  - Every slide gets a Morph transition (older PowerPoint falls back to Fade).
 *    Objects named "!!something" on two slides in a row glide from one spot
 *    to the other: the glowing background blobs, the phones and the big titles.
 *  - Objects named "anim-<group>-<effect>-<n>" fade/float/zoom/wipe/rise in by
 *    themselves after the slide appears. Lower groups go first; everything in
 *    one group moves together. No clicking needed.
 *  - pace = { slideNumber: ms } slows one slide down, so a step-by-step
 *    diagram plays out in order instead of all at once.
 */
const fs = require("fs");
const JSZip = require("jszip");

const STEP_MS = 140; // gap between groups
const START_MS = 150; // wait after the slide transition

let id = 0;
const tgt = (spid) => `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`;
const show = (spid) =>
  `<p:set><p:cBhvr><p:cTn id="${++id}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>${tgt(spid)}<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>`;
const fx = (spid, filter, dur) => `<p:animEffect transition="in" filter="${filter}"><p:cBhvr><p:cTn id="${++id}" dur="${dur}"/>${tgt(spid)}</p:cBhvr></p:animEffect>`;
const move = (spid, attr, from, to, dur) =>
  `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${++id}" dur="${dur}" fill="hold"/>${tgt(spid)}<p:attrNameLst><p:attrName>${attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="${from}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="${to}"/></p:val></p:tav></p:tavLst></p:anim>`;

/** PowerPoint's own preset numbers, so the Animation pane shows real names. */
const EFFECTS = {
  fade: { preset: 10, sub: 0, body: (s) => fx(s, "fade", 700) },
  float: { preset: 42, sub: 0, body: (s) => fx(s, "fade", 800) + move(s, "ppt_x", "#ppt_x", "#ppt_x", 800) + move(s, "ppt_y", "#ppt_y+0.03", "#ppt_y", 800) },
  zoom: { preset: 53, sub: 16, body: (s) => move(s, "ppt_w", "0", "#ppt_w", 550) + move(s, "ppt_h", "0", "#ppt_h", 550) + fx(s, "fade", 550) },
  wipe: { preset: 22, sub: 8, body: (s) => fx(s, "wipe(left)", 700) },
  rise: { preset: 22, sub: 4, body: (s) => fx(s, "wipe(up)", 600) },
  drop: { preset: 22, sub: 1, body: (s) => fx(s, "wipe(down)", 450) },
};

function effect(spid, kind, delay) {
  const e = EFFECTS[kind] ?? EFFECTS.float;
  const cid = ++id;
  return `<p:par><p:cTn id="${cid}" presetID="${e.preset}" presetClass="entr" presetSubtype="${e.sub}" fill="hold" nodeType="withEffect"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst><p:childTnLst>${show(spid)}${e.body(spid)}</p:childTnLst></p:cTn></p:par>`;
}

function timing(items, step = STEP_MS) {
  id = 2;
  const groups = [...new Set(items.map((i) => i.group))].sort((a, b) => a - b);
  const effects = items.map((i) => effect(i.spid, i.kind, START_MS + groups.indexOf(i.group) * step)).join("");
  return (
    `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>` +
    `<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>` +
    `<p:par><p:cTn id="${++id}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>` +
    `<p:par><p:cTn id="${++id}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>${effects}</p:childTnLst></p:cTn></p:par>` +
    `</p:childTnLst></p:cTn></p:par>` +
    `</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>` +
    `</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`
  );
}

const MORPH =
  `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">` +
  `<mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159">` +
  `<p:transition xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" spd="slow" p14:dur="1000"><p159:morph option="byObject"/></p:transition>` +
  `</mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>`;

async function animate(file, pace = {}) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const slides = Object.keys(zip.files).filter((p) => /^ppt\/slides\/slide\d+\.xml$/.test(p));
  for (const p of slides) {
    let xml = await zip.file(p).async("string");
    const items = [];
    for (const m of xml.matchAll(/<p:cNvPr id="(\d+)" name="anim-(\d+)-([a-z]+)-\d+"/g)) {
      items.push({ spid: m[1], group: Number(m[2]), kind: m[3] });
    }
    const num = Number(p.match(/slide(\d+)\.xml/)[1]);
    const extra = MORPH + (items.length ? timing(items, pace[num]) : "");
    // The timing points at shape ids, so the build names can become readable ones.
    xml = xml.replace(/(<p:cNvPr id="\d+" name=")anim-\d+-[a-z]+-(\d+)"/g, '$1Item $2"');
    xml = xml.includes("</p:clrMapOvr>") ? xml.replace("</p:clrMapOvr>", `</p:clrMapOvr>${extra}`) : xml.replace("</p:sld>", `${extra}</p:sld>`);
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

module.exports = { animate };
