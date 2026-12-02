/** Create reproducible iOS icons & splash from Al Fallo's existing official SVG. */
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '../..');
const logo = fs.readFileSync(path.join(ROOT, 'public/gasolina/al-fallo-logo.svg'));
const dir = path.join(ROOT, 'assets');
fs.mkdirSync(dir, { recursive: true });

function background(size) {
  return Buffer.from(`<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <defs>
    <radialGradient id="g" cx="82%" cy="15%" r="85%"><stop offset="0" stop-color="#65304c"/><stop offset=".48" stop-color="#382038"/><stop offset="1" stop-color="#241428"/></radialGradient>
  </defs>
  <rect x="0" y="0" width="${size}" height="${size}" fill="url(#g)" />
  </svg>`);
}
async function create(size, logoWidth, filename) {
  const logoBuffer = await sharp(logo).resize({width:logoWidth}).png().toBuffer();
  const meta = await sharp(logoBuffer).metadata();
  const out = path.join(dir, filename);
  await sharp(background(size)).composite([{
    input: logoBuffer,
    left: Math.floor((size-logoWidth)/2),
    top: Math.floor((size-meta.height)/2),
  }]).png().toFile(out);
  console.log(filename, `${size}x${size}`, fs.statSync(out).size, 'bytes');
}
(async()=>{
  await create(1024, 750, 'icon.png');
  await create(2732, 1120, 'splash.png');
})().catch(err=>{console.error(err); process.exitCode=1;});
