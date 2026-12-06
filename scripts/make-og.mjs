// One-off: generates public/og.png (1200x630) and public/apple-touch-icon.png. Run: node scripts/make-og.mjs
import sharp from 'sharp';
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<defs>
  <radialGradient id="a" cx="78%" cy="40%" r="45%"><stop offset="0" stop-color="#ff7a2f" stop-opacity=".55"/><stop offset="1" stop-color="#ff7a2f" stop-opacity="0"/></radialGradient>
  <radialGradient id="b" cx="88%" cy="70%" r="35%"><stop offset="0" stop-color="#ff5a5f" stop-opacity=".45"/><stop offset="1" stop-color="#ff5a5f" stop-opacity="0"/></radialGradient>
  <linearGradient id="t" x1="0" x2="1"><stop offset="0" stop-color="#ffb547"/><stop offset=".5" stop-color="#ff7a2f"/><stop offset="1" stop-color="#ff5a5f"/></linearGradient>
</defs>
<rect width="1200" height="630" fill="#0a0908"/><rect width="1200" height="630" fill="url(#a)"/><rect width="1200" height="630" fill="url(#b)"/>
<text x="72" y="110" font-family="Menlo, monospace" font-size="24" fill="#b0a79b" letter-spacing="3">AI @ PURDUE · CLASS OF 2029</text>
<text x="66" y="300" font-family="Helvetica Neue, Arial, sans-serif" font-weight="700" font-size="150" letter-spacing="-7" fill="#f3ede4">Prabhav</text>
<text x="66" y="440" font-family="Helvetica Neue, Arial, sans-serif" font-weight="700" font-size="150" letter-spacing="-7" fill="url(#t)">Kanneganti</text>
<text x="72" y="540" font-family="Helvetica Neue, Arial, sans-serif" font-size="34" fill="#f3ede4">ML data · evaluation · backend</text>
<text x="1128" y="540" text-anchor="end" font-family="Menlo, monospace" font-size="24" fill="#9bf2c8">prabhavkanneganti.com</text>
</svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile('public/og.png');
const fav = (await import('node:fs')).readFileSync('public/favicon.svg');
await sharp(fav, { density: 600 }).resize(180, 180).png().toFile('public/apple-touch-icon.png');
console.log('ok');
