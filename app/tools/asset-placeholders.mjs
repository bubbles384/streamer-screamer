import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import sharp from 'sharp';
import { manifestDocument, parseManifest } from './asset-manifest.mjs';
import { assetRoot, hashOf, isReplaceable, readRecord, recordFile } from './placeholder-record.mjs';
import { houseArt, iconArt } from './placeholders/house.mjs';
import { hushArt } from './placeholders/hush.mjs';
import { wrenArt } from './placeholders/wren.mjs';

const specs = new Map(parseManifest(readFileSync(manifestDocument, 'utf8')).map((asset) => [asset.id, asset]));
const record = readRecord();
const art = { ...houseArt, ...hushArt, ...wrenArt };
let kept = 0;

async function write(id, data) {
  const { path, maxKB } = specs.get(id);
  if (data.length > maxKB * 1024) throw new Error(`${id} is ${Math.ceil(data.length / 1024)} KB, over its ${maxKB} KB limit`);
  if (!isReplaceable(path, assetRoot, record)) { kept += 1; console.log(`${id}: kept your file`); return; }
  const file = resolve(assetRoot, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  record[path] = hashOf(data);
}

await Promise.all(Object.entries(art).map(async ([id, frames]) => {
  const spec = specs.get(id);
  if (!spec) throw new Error(`${id} is not in the manifest`);
  if (frames.length !== spec.frames) throw new Error(`${id} has ${frames.length} frames, expected ${spec.frames}`);
  const pieces = await Promise.all(frames.map((source) => sharp(Buffer.from(source)).resize(spec.frameWidth, spec.frameHeight, { fit: 'fill' }).png().toBuffer()));
  const sheet = sharp({ create: { width: spec.width, height: spec.height, channels: 4, background: '#00000000' } })
    .composite(pieces.map((input, index) => ({ input, left: index * spec.frameWidth, top: 0 })));
  await write(id, await sheet.webp({ quality: 84, alphaQuality: 90 }).toBuffer());
}));
for (const [id, source] of Object.entries(iconArt)) await write(id, Buffer.from(source));
writeFileSync(recordFile, `${JSON.stringify(Object.fromEntries(Object.entries(record).sort()), null, 2)}\n`);
console.log(`${Object.keys(art).length + Object.keys(iconArt).length - kept} placeholders drawn, ${kept} real files kept.`);
