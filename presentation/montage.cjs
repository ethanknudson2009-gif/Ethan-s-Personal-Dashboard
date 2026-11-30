/** A contact sheet of screenshots for a quick look: node montage.cjs out.png a.png b.png … */
const sharp = require("sharp");
const path = require("path");

(async () => {
  const [out, ...files] = process.argv.slice(2);
  const W = 390;
  const H = 844;
  const tiles = await Promise.all(
    files.map((f) =>
      sharp(path.resolve(f))
        .resize(W, H, { fit: "cover", position: "top" })
        .png()
        .toBuffer(),
    ),
  );
  const cols = Math.min(tiles.length, 4);
  const rows = Math.ceil(tiles.length / cols);
  await sharp({ create: { width: cols * (W + 10), height: rows * (H + 10), channels: 3, background: "#222" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % cols) * (W + 10), top: Math.floor(i / cols) * (H + 10) })))
    .png()
    .toFile(out);
  console.log("wrote", out);
})();
