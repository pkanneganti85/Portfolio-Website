// Paper grain for the Projects section: a 128px tile of ink noise. Run: node scripts/make-grain.mjs
import sharp from 'sharp';
const N = 128;
const px = Buffer.alloc(N * N);
let a = 20261229;
const rnd = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
for (let i = 0; i < px.length; i++) px[i] = Math.floor(rnd() * 8) * 36; // 8 grey levels keep the file small
await sharp(px, { raw: { width: N, height: N, channels: 1 } }).png({ palette: true, colours: 8, compressionLevel: 9 }).toFile('public/grain.png');
