// One-off asset prep for the Dec 2026 redesign. Run: node scripts/prep-images.mjs <uploads-dir> <scratch-dir>
import sharp from 'sharp';
import fs from 'node:fs';
const [, , U, S] = process.argv;
const out = 'src/assets/img';
const f = (n) => fs.readdirSync(U).find((x) => x.includes(n));

await sharp(`${U}/${f('astheticboz')}`).rotate().resize({ width: 2400 }).jpeg({ quality: 84, mozjpeg: true }).toFile(`${out}/beach.jpg`);
await sharp(`${U}/${f('ME.jpg')}`).rotate().resize({ width: 1200 }).jpeg({ quality: 84, mozjpeg: true }).toFile(`${out}/me.jpg`);
await sharp(`${U}/${f('PKJETSKI')}`).rotate().resize({ width: 2000 }).jpeg({ quality: 84, mozjpeg: true }).toFile(`${out}/jetski.jpg`);

// AI/ML art: recolour navy -> off-white, light green -> charcoal, bright green -> gold, white -> transparent.
{
  const { data, info } = await sharp(`${U}/${f('AIMLtypeboss')}`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const src = [
    { c: [255, 255, 255], t: [0, 0, 0, 0] },        // paper -> transparent
    { c: [222, 233, 178], t: [30, 29, 27, 255] },   // pale blob -> charcoal
    { c: [200, 221, 120], t: [42, 40, 36, 255] },   // mid pale green -> warm charcoal
    { c: [150, 198, 55], t: [198, 161, 91, 255] },  // bright green -> gold
    { c: [15, 42, 51], t: [237, 234, 228, 255] },   // navy ink -> off-white
  ];
  const o = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    const p = [data[i], data[i + 1], data[i + 2]];
    let ws = 0; const acc = [0, 0, 0, 0];
    for (const s of src) {
      const d = Math.hypot(p[0] - s.c[0], p[1] - s.c[1], p[2] - s.c[2]);
      const w = 1 / Math.pow(d + 1, 4);
      ws += w; for (let k = 0; k < 4; k++) acc[k] += s.t[k] * w;
    }
    const a = acc[3] / ws;
    for (let k = 0; k < 3; k++) o[j + k] = a > 0 ? Math.round(acc[k] / ws / (a / 255)) : 0;
    o[j + 3] = Math.round(a);
  }
  await sharp(o, { raw: { width: info.width, height: info.height, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`${out}/ai-ml.png`);
}

await sharp(`${S}/rep-p3.png`).extract({ left: 330, top: 320, width: 1020, height: 880 }).flatten({ background: '#fff' }).png().toFile(`${out}/vg-critic-boxplot.png`);
await sharp(`${S}/cert.png`).flatten({ background: '#fff' }).jpeg({ quality: 88 }).toFile(`${out}/inspirit-certificate.jpg`);
fs.mkdirSync('public/files', { recursive: true });
fs.copyFileSync(`${U}/${f('CS_17600')}`, 'public/files/cs17600-video-game-sales-report.pdf');
console.log('done');
