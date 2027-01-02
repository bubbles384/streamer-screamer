import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { appRoot, manifestDocument, parseManifest } from './asset-manifest.mjs';
import { outputPaths, probeAudio, runFfmpeg } from './asset-media.mjs';

export function parseOrigins(csv) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (ch === '"') {
      if (quoted && csv[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === ',' && !quoted) { row.push(cell); cell = ''; }
    else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && csv[i + 1] === '\n') i++;
      row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (quoted) throw new Error('Unclosed quote in ORIGINS.csv');
  row.push(cell); if (row.some(Boolean)) rows.push(row);
  const header = rows.shift()?.map((part) => part.trim().replace(/^\uFEFF/, ''));
  const expected = ['file', 'made_with_or_by', 'plan_or_licence', 'date', 'prompt_or_link'];
  if (!header || expected.some((key) => !header.includes(key))) throw new Error('ORIGINS.csv is missing required columns');
  const result = new Map();
  for (const values of rows) {
    const entry = Object.fromEntries(header.map((key, index) => [key, (values[index] ?? '').trim()]));
    if (!entry.file || basename(entry.file) !== entry.file || result.has(entry.file)) throw new Error(`Invalid or duplicate origin: ${entry.file}`);
    result.set(entry.file, entry);
  }
  return result;
}

export function assertAspect(width, height, targetWidth, targetHeight) {
  if (!width || !height || width * targetHeight !== height * targetWidth) {
    throw new Error(`Aspect ratio ${width}x${height} would stretch to ${targetWidth}x${targetHeight}`);
  }
}

export function planImport(asset, files, origins) {
  if (!asset) throw new Error('Unknown asset ID');
  if (!files.length) throw new Error(`No files for ${asset.id}`);
  const names = files.map((file) => {
    if (basename(file) !== file) throw new Error('Source must be a file name');
    return file;
  });
  const single = names.filter((file) => basename(file, extname(file)) === asset.id);
  const numbered = names.filter((file) => new RegExp(`^${asset.id}_[1-9]\\d*$`).test(basename(file, extname(file))));
  if (single.length + numbered.length !== names.length || (single.length && numbered.length) || single.length > 1) throw new Error(`Mixed or invalid files for ${asset.id}`);
  let ordered = single;
  if (numbered.length) {
    if (asset.kind !== 'image' || asset.frames < 2 || numbered.length !== asset.frames) throw new Error(`Incomplete frames for ${asset.id}`);
    ordered = [...numbered].sort((a, b) => Number(basename(a, extname(a)).split('_').at(-1)) - Number(basename(b, extname(b)).split('_').at(-1)));
    if (ordered.some((file, index) => Number(basename(file, extname(file)).split('_').at(-1)) !== index + 1)) throw new Error(`Invalid frame numbers for ${asset.id}`);
  }
  for (const file of ordered) {
    const origin = origins.get(file);
    if (!origin || ['made_with_or_by', 'plan_or_licence', 'date', 'prompt_or_link'].some((key) => !origin[key])) throw new Error(`Missing origin details for ${file}`);
  }
  return { files: ordered, mode: numbered.length ? 'frames' : 'single' };
}

export async function convert(asset, plan, inbox, stage) {
  const inputs = plan.files.map((file) => join(inbox, file));
  if (asset.kind === 'image' && ['WebP', 'PNG'].includes(asset.format)) {
    const pieces = [];
    for (const input of inputs) {
      const image = sharp(input).rotate();
      const meta = await sharp(input).metadata();
      const rotated = [5, 6, 7, 8].includes(meta.orientation);
      const width = rotated ? meta.height : meta.width, height = rotated ? meta.width : meta.height;
      const targetW = plan.mode === 'frames' ? asset.frameWidth : asset.width;
      const targetH = plan.mode === 'frames' ? asset.frameHeight : asset.height;
      assertAspect(width, height, targetW, targetH);
      pieces.push(await image.resize(targetW, targetH, { fit: 'inside' }).png().toBuffer());
    }
    const sheet = plan.mode === 'frames'
      ? sharp({ create: { width: asset.width, height: asset.height, channels: 4, background: '#00000000' } })
        .composite(pieces.map((input, index) => ({ input, left: index * asset.frameWidth, top: 0 })))
      : sharp(pieces[0]);
    if (asset.format === 'WebP') await sheet.webp({ quality: 82, alphaQuality: 90 }).toFile(stage[0]);
    else await sheet.png().toFile(stage[0]);
  } else if (asset.kind === 'audio') {
    const info = probeAudio(inputs[0]);
    if (info.lengthMs > asset.lengthMs + 100 || (asset.loop && Math.abs(info.lengthMs - asset.lengthMs) > 100)) {
      throw new Error(`Audio length ${info.lengthMs}ms does not match ${asset.lengthMs}ms; edit the source first`);
    }
    for (let i = 0; i < stage.length; i++) {
      const codec = i === 0 ? ['-c:a', 'libvorbis', '-q:a', '3'] : ['-c:a', 'aac', '-b:a', asset.channels === 2 ? '96k' : '48k'];
      const result = runFfmpeg(['-y', '-i', inputs[0], '-vn', '-ac', String(asset.channels), ...codec, stage[i]]);
      if (result.status !== 0) throw new Error(`Audio conversion failed: ${result.stderr.slice(-500)}`);
    }
  } else {
    if (asset.kind === 'image') {
      if (extname(inputs[0]).toLowerCase() !== '.svg') throw new Error('SVG output requires an SVG source');
      const meta = await sharp(inputs[0]).metadata();
      if (meta.width !== asset.width || meta.height !== asset.height) throw new Error('SVG dimensions must match the manifest');
    } else if (readFileSync(inputs[0]).subarray(0, 4).toString() !== 'wOF2') throw new Error('Expected a WOFF2 font');
    copyFileSync(inputs[0], stage[0]);
  }
  const oversized = stage.filter((file) => statSync(file).size > asset.maxKB * 1024);
  if (oversized.length) throw new Error(`Output exceeds ${asset.maxKB} KB per file; reduce the source or encoding size`);
}

function defaultInbox() {
  const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: appRoot, encoding: 'utf8' }).trim();
  return join(dirname(common), 'art-inbox');
}

async function main() {
  const args = process.argv.slice(2);
  const value = (flag) => { const index = args.indexOf(flag); if (index < 0) return undefined; if (!args[index + 1] || args[index + 1].startsWith('--')) throw new Error(`${flag} needs a value`); return args[index + 1]; };
  const inbox = resolve(value('--inbox') ?? process.env.ASSET_INBOX ?? defaultInbox());
  const only = value('--id');
  const assets = parseManifest(readFileSync(manifestDocument, 'utf8'));
  if (only && !assets.some((asset) => asset.id === only)) throw new Error(`Unknown file asset ID: ${only}`);
  const origins = parseOrigins(readFileSync(join(inbox, 'ORIGINS.csv'), 'utf8'));
  const groups = new Map();
  let failures = 0;
  for (const entry of readdirSync(inbox, { withFileTypes: true })) {
    if (!entry.isFile() || entry.name === 'ORIGINS.csv' || entry.name.startsWith('.')) continue;
    const stem = basename(entry.name, extname(entry.name));
    const asset = assets.find((item) => item.id === stem) ?? assets.find((item) => stem.startsWith(`${item.id}_`) && /^\d+$/.test(stem.slice(item.id.length + 1)));
    if (!asset) { console.error(`${entry.name}: unknown or code drawn asset`); failures++; continue; }
    if (only && asset.id !== only) continue;
    groups.set(asset.id, [...(groups.get(asset.id) ?? []), entry.name]);
  }
  for (const [id, files] of groups) {
    const asset = assets.find((item) => item.id === id);
    const temp = mkdtempSync(join(appRoot, '.asset-import-'));
    try {
      const plan = planImport(asset, files, origins);
      const paths = outputPaths(asset);
      const outputs = paths.map((path) => join(appRoot, 'public/assets', path));
      if (!args.includes('--replace') && outputs.some(existsSync)) throw new Error('Output exists; use --replace to replace it');
      const staged = paths.map((path) => join(temp, basename(path)));
      await convert(asset, plan, inbox, staged);
      outputs.forEach((output, index) => { mkdirSync(dirname(output), { recursive: true }); copyFileSync(staged[index], output); });
      console.log(`${id}: imported ${paths.join(', ')}`);
    } catch (error) { console.error(`${id}: ${error.message}`); failures++; }
    finally { rmSync(temp, { recursive: true, force: true }); }
  }
  if (!groups.size) console.log(`No matching source files in ${inbox}.`);
  if (failures) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { await main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
