import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { appRoot } from './asset-manifest.mjs';

export const assetRoot = resolve(appRoot, 'public/assets');
export const recordFile = resolve(appRoot, 'tools/placeholders/record.json');
export const hashOf = (data) => createHash('sha256').update(data).digest('hex');
export const readRecord = () => (existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, 'utf8')) : {});

/** True when a file is missing or is still exactly the placeholder the generator wrote. Real art is never replaceable. */
export function isReplaceable(path, root = assetRoot, record = readRecord()) {
  const file = resolve(root, path);
  return !existsSync(file) || (record[path] !== undefined && hashOf(readFileSync(file)) === record[path]);
}
