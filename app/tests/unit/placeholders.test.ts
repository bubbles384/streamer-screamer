import { describe, expect, it } from 'vitest';
import { copyFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { ASSETS } from '../../src/assets/manifest';
import { STAGE_IMAGES } from '../../src/game/images';
// @ts-expect-error The command line tools are native Node modules.
import { checkAssets } from '../../tools/asset-check.mjs';
// @ts-expect-error The command line tools are native Node modules.
import { isReplaceable, readRecord } from '../../tools/placeholder-record.mjs';

describe('pictures in the build', () => {
  it('has a correct file for everything the night draws', async () => {
    const specs = STAGE_IMAGES.map((id) => ({ id, ...ASSETS[id] }));
    expect(specs.length).toBeGreaterThan(50);
    expect(await checkAssets(specs, resolve('public/assets'))).toEqual([]);
    expect(existsSync(resolve('public/assets', ASSETS.ENV_MENU.path))).toBe(true);
  });

  it('lets a placeholder be replaced but protects real art', () => {
    const dir = mkdtempSync(join(process.cwd(), '.asset-test-'));
    try {
      const path = ASSETS.EXP_WREN_NEUTRAL.path;
      const name = basename(path);
      const hash = readRecord()[path];
      expect(hash).toBeTypeOf('string');
      writeFileSync(join(dir, name), 'real art');
      expect(isReplaceable(name, dir, { [name]: hash })).toBe(false);
      expect(isReplaceable(name, dir, {})).toBe(false);
      expect(isReplaceable('missing.webp', dir, {})).toBe(true);
      const shipped = resolve('public/assets', path);
      copyFileSync(shipped, join(dir, name));
      expect(isReplaceable(name, dir, { [name]: hash })).toBe(isReplaceable(path));
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
