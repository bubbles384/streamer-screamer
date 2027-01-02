import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { appRoot, manifestDocument, parseManifest } from './asset-manifest.mjs';
import { isReplaceable } from './placeholder-record.mjs';
import { outputPaths, probeAudio } from './asset-media.mjs';

export async function checkAssets(assets, root) {
  const issues = [];
  for (const asset of assets) {
    for (const path of outputPaths(asset)) {
      const file = resolve(root, path);
      const issue = (problem, detail) => issues.push({ id: asset.id, problem, ...(detail ? { detail } : {}) });
      if (!existsSync(file)) { issue('missing', path); continue; }
      if (statSync(file).size > asset.maxKB * 1024) issue('over budget', path);
      try {
        if (asset.kind === 'image') {
          const meta = await sharp(file).metadata();
          const expected = asset.format.toLowerCase();
          if (meta.width !== asset.width || meta.height !== asset.height || meta.format !== expected) issue('wrong image shape or format', path);
        } else if (asset.kind === 'font') {
          if (readFileSync(file).subarray(0, 4).toString() !== 'wOF2') issue('wrong font format', path);
        } else {
          const info = probeAudio(file);
          const validFormat = path.endsWith('.ogg')
            ? info.format.split(',').includes('ogg') && info.codec === 'vorbis'
            : info.format.split(',').some((format) => ['m4a', 'mp4', 'mov'].includes(format)) && info.codec === 'aac';
          if (!validFormat) issue('wrong audio format', path);
          if (info.channels !== asset.channels || info.lengthMs > asset.lengthMs + 100 || (asset.loop && Math.abs(info.lengthMs - asset.lengthMs) > 100)) issue('wrong audio shape', path);
        }
      } catch (error) { issue('unreadable', `${path}: ${error.message}`); }
    }
  }
  return issues;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const assets = parseManifest(readFileSync(manifestDocument, 'utf8'));
  const issues = await checkAssets(assets, resolve(appRoot, 'public/assets'));
  for (const item of issues) console.log(`${item.id}: ${item.problem}${item.detail ? ` (${item.detail})` : ''}`);
  const placeholders = assets.filter((asset) => outputPaths(asset).every((path) => existsSync(resolve(appRoot, 'public/assets', path)) && isReplaceable(path)));
  console.log(`${placeholders.length} still use placeholder art.`);
  console.log(`${issues.length} issue(s) across ${assets.length} file assets; code drawn VFX skipped.`);
  if (issues.length) process.exitCode = 1;
}
