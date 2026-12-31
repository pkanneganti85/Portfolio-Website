// One-off: generates public/apple-touch-icon.png. The link preview, public/og.png, is a screenshot of scripts/og.html. Run: node scripts/make-og.mjs
import sharp from 'sharp';
const fav = (await import('node:fs')).readFileSync('public/favicon.svg');
await sharp(fav, { density: 600 }).resize(180, 180).png().toFile('public/apple-touch-icon.png');
console.log('ok');
