import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
// @ts-expect-error The command line tools are native Node modules.
import { generatedFile, parseManifest, renderManifest } from '../../tools/asset-manifest.mjs';
// @ts-expect-error The command line tools are native Node modules.
import { convert, parseOrigins, planImport } from '../../tools/asset-import.mjs';
// @ts-expect-error The command line tools are native Node modules.
import { checkAssets } from '../../tools/asset-check.mjs';
// @ts-expect-error The command line tools are native Node modules.
import { parseAudioInfo } from '../../tools/asset-media.mjs';

const document = readFileSync(resolve('../docs/ASSET_MANIFEST.md'), 'utf8');

describe('asset pipeline', () => {
  it('reads file specifications and skips code drawn VFX', () => {
    const assets = parseManifest(document);
    expect(assets.find((asset: { id: string }) => asset.id === 'EXP_WREN_NEUTRAL')).toMatchObject({
      path: 'exp/exp_wren_neutral.webp', frameWidth: 480, frameHeight: 270, frames: 2, width: 960, height: 270, maxKB: 90,
    });
    expect(assets.find((asset: { id: string }) => asset.id === 'MUS_NIGHT_L1')).toMatchObject({
      path: 'mus/mus_night_l1', kind: 'audio', lengthMs: 48000, channels: 2, loop: true,
    });
    expect(assets.some((asset: { id: string }) => asset.id.startsWith('VFX_'))).toBe(false);
    expect(renderManifest(assets)).toContain('EXP_WREN_NEUTRAL');
    expect(readFileSync(generatedFile, 'utf8')).toBe(renderManifest(assets));
  });

  it('reads quoted origins and requires an origin and complete unmixed frames', () => {
    const origins = parseOrigins('file,made_with_or_by,plan_or_licence,date,prompt_or_link\nEXP_WREN_NEUTRAL_1.png,Artist,CC0,2027-01-02,"portrait, quiet"\nEXP_WREN_NEUTRAL_2.png,Artist,CC0,2027-01-02,portrait\n');
    const asset = parseManifest(document).find((entry: { id: string }) => entry.id === 'EXP_WREN_NEUTRAL');
    expect(origins.get('EXP_WREN_NEUTRAL_1.png').prompt_or_link).toBe('portrait, quiet');
    expect(planImport(asset, ['EXP_WREN_NEUTRAL_2.png', 'EXP_WREN_NEUTRAL_1.png'], origins).files).toEqual(['EXP_WREN_NEUTRAL_1.png', 'EXP_WREN_NEUTRAL_2.png']);
    expect(() => planImport(asset, ['EXP_WREN_NEUTRAL_1.png'], origins)).toThrow(/frame/i);
    expect(() => planImport(asset, ['EXP_WREN_NEUTRAL.png'], origins)).toThrow(/origin/i);
    expect(() => planImport(asset, ['EXP_WREN_NEUTRAL.png', 'EXP_WREN_NEUTRAL_1.png'], origins)).toThrow();
  });

  it('rejects stretching and reports absent files', async () => {
    const asset = parseManifest(document).find((entry: { id: string }) => entry.id === 'ENV_STUDIO');
    // @ts-expect-error The command line tools are native Node modules.
    const { assertAspect } = await import('../../tools/asset-import.mjs');
    expect(() => assertAspect(640, 450, 640, 450)).not.toThrow();
    expect(() => assertAspect(640, 400, 640, 450)).toThrow(/stretch|aspect/i);
    const issues = await checkAssets([asset], '/path/that/does/not/exist');
    expect(issues).toEqual([expect.objectContaining({ id: 'ENV_STUDIO', problem: 'missing' })]);
  });

  it('joins synthetic frame fixtures and checks the resulting file', async () => {
    const dir = mkdtempSync(join(process.cwd(), '.asset-test-'));
    try {
      for (const [index, color] of ['red', 'blue'].entries()) {
        await sharp({ create: { width: 2, height: 2, channels: 4, background: color } }).png().toFile(join(dir, `TEST_${index + 1}.png`));
      }
      const asset = { id: 'TEST', kind: 'image', format: 'WebP', path: 'sheet.webp', frameWidth: 2, frameHeight: 2, frames: 2, width: 4, height: 2, maxKB: 100 };
      await convert(asset, { mode: 'frames', files: ['TEST_1.png', 'TEST_2.png'] }, dir, [join(dir, 'sheet.webp')]);
      expect(await checkAssets([asset], dir)).toEqual([]);
      expect(await sharp(join(dir, 'sheet.webp')).metadata()).toMatchObject({ width: 4, height: 2, format: 'webp' });
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('reads audio container, codec, duration and channels from probe output', () => {
    const info = parseAudioInfo('Input #0, ogg, from file:\n  Duration: 00:00:01.50, start: 0\n  Stream #0:0: Audio: vorbis, 48000 Hz, stereo, fltp');
    expect(info).toMatchObject({ format: 'ogg', codec: 'vorbis', lengthMs: 1500, channels: 2 });
  });
});
