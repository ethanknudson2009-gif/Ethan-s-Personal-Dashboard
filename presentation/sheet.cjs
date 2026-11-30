/** Contact sheet of rendered slides: node sheet.cjs out.png from to */
const sharp = require("sharp");
const path = require("path");
(async () => {
  const [out, from, to] = process.argv.slice(2);
  const W = 800, H = 450, cols = 2;
  const files = [];
  for (let i = Number(from); i <= Number(to); i++) files.push(path.join(__dirname, "render", `slide${String(i).padStart(2, "0")}.png`));
  const tiles = await Promise.all(files.map((f) => sharp(f).resize(W, H).toBuffer()));
  const rows = Math.ceil(tiles.length / cols);
  await sharp({ create: { width: cols * (W + 8), height: rows * (H + 8), channels: 3, background: "#888" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % cols) * (W + 8), top: Math.floor(i / cols) * (H + 8) })))
    .png().toFile(out);
})();
