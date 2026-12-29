// One-off: generates public/og.png (1200x630) and public/apple-touch-icon.png. Run: node scripts/make-og.mjs
import sharp from 'sharp';
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#000"/>
<g transform="translate(66 64) scale(1.2)"><path fill="#c6a15b" fill-rule="evenodd" d="M13 8h14a12 12 0 0 1 0 24H13a12 12 0 0 1 0-24Zm0 8a4 4 0 0 0 0 8h14a4 4 0 0 0 0-8Z"/><g fill="none" stroke="#000" stroke-width="0.9"><rect x="3.7" y="10.7" width="32.6" height="18.6" rx="9.3"/><rect x="6.35" y="13.35" width="27.3" height="13.3" rx="6.65"/><path d="M25 24v8"/></g></g>
<text x="128" y="96" font-family="Menlo, monospace" font-size="22" fill="#aaa59c" letter-spacing="4">ARTIFICIAL INTELLIGENCE · PURDUE</text>
<text x="66" y="300" font-family="Cormorant Garamond, Didot, Bodoni 72, Georgia, serif" font-size="168" letter-spacing="-2" fill="#edeae4">PRABHAV</text>
<text x="1134" y="470" text-anchor="end" font-family="Cormorant Garamond, Didot, Bodoni 72, Georgia, serif" font-size="168" letter-spacing="-2" fill="#edeae4">KANNEGANTI</text>
<line x1="72" y1="540" x2="160" y2="540" stroke="#c6a15b" stroke-width="2"/>
<text x="180" y="548" font-family="Menlo, monospace" font-size="22" fill="#edeae4" letter-spacing="3">DATASETS · EVALUATION · BACKEND</text>
<text x="1128" y="548" text-anchor="end" font-family="Menlo, monospace" font-size="22" fill="#c6a15b" letter-spacing="2">prabhavkanneganti.com</text>
</svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile('public/og.png');
const fav = (await import('node:fs')).readFileSync('public/favicon.svg');
await sharp(fav, { density: 600 }).resize(180, 180).png().toFile('public/apple-touch-icon.png');
console.log('ok');
