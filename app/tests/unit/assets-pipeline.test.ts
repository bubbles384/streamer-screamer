import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
// @ts-expect-error The command line tools are native Node modules.
import { generatedFile, parseManifest, renderManifest } from '../../tools/asset-manifest.mjs';
// @ts-expect-error The command line tools are native Node modules.
import { convert, fitImage, parseOrigins, planImport } from '../../tools/asset-import.mjs';
// @ts-expect-error The command line tools are native Node modules.
import { checkAssets } from '../../tools/asset-check.mjs';
// @ts-expect-error The command line tools are native Node modules.
import { parseAudioInfo, probeAudio, runFfmpeg } from '../../tools/asset-media.mjs';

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
    // Only the boards Wren nails up need a file; the other effects are drawn in code.
    expect(assets.filter((asset: { id: string }) => asset.id.startsWith('VFX_')).map((asset: { id: string }) => asset.id)).toEqual(['VFX_SECURED']);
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

  it('reports absent files', async () => {
    const asset = parseManifest(document).find((entry: { id: string }) => entry.id === 'ENV_STUDIO');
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

  it('trims small differences from rooms and portraits but refuses big ones', () => {
    const find = (id: string) => parseManifest(document).find((entry: { id: string }) => entry.id === id);
    expect(fitImage(find('ENV_STUDIO'), 1184, 864, 'single')).toMatchObject({ width: 640, height: 450, still: false });
    expect(fitImage(find('ENV_STUDIO'), 1184, 864, 'single').cropped).toBeGreaterThan(0);
    expect(() => fitImage(find('ENV_STUDIO'), 1024, 1024, 'single')).toThrow(/shape/i);
    expect(() => fitImage(find('CHR_HUSH_STUDIO'), 1000, 1000, 'single')).toThrow(/shape/i);
  });

  it('uses one portrait as a still for every frame, and keeps real sheets', () => {
    const neutral = parseManifest(document).find((entry: { id: string }) => entry.id === 'EXP_WREN_NEUTRAL');
    expect(fitImage(neutral, 1344, 768, 'single')).toMatchObject({ width: 480, height: 270, still: true });
    expect(fitImage(neutral, 1920, 540, 'single')).toMatchObject({ width: 960, height: 270, still: false });
    expect(fitImage(neutral, 1344, 768, 'frames')).toMatchObject({ width: 480, height: 270, still: false });
  });

  it('cuts silence and extra length from a recording, and delivers 44.1 kHz', async () => {
    const dir = mkdtempSync(join(process.cwd(), '.asset-test-'));
    try {
      const made = runFfmpeg(['-y', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=3:sample_rate=48000', '-af', 'adelay=2000', join(dir, 'K.wav')]);
      expect(made.status).toBe(0);
      const asset = { id: 'K', kind: 'audio', format: 'OGG + M4A', path: 'k', lengthMs: 1500, channels: 1, loop: false, maxKB: 100 };
      const out = [join(dir, 'k.ogg'), join(dir, 'k.m4a')];
      await convert(asset, { mode: 'single', files: ['K.wav'] }, dir, out);
      expect(await checkAssets([asset], dir)).toEqual([]);
      expect(probeAudio(out[0]).lengthMs).toBeGreaterThan(1400);
      for (const file of out) expect(runFfmpeg(['-i', file]).stderr).toContain('44100 Hz');
      // Sound starts straight away, so the knock lands with the picture.
      const level = runFfmpeg(['-i', out[0], '-t', '0.2', '-af', 'volumedetect', '-f', 'null', '-']).stderr;
      expect(Number(/mean_volume: (-?[\d.]+)/.exec(level)![1])).toBeGreaterThan(-40);
      expect(runFfmpeg(['-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '1', join(dir, 'S.wav')]).status).toBe(0);
      await expect(convert(asset, { mode: 'single', files: ['S.wav'] }, dir, out)).rejects.toThrow(/silent/i);
      await expect(convert({ ...asset, loop: true }, { mode: 'single', files: ['K.wav'] }, dir, out)).rejects.toThrow(/length/i);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('reads audio container, codec, duration and channels from probe output', () => {
    const info = parseAudioInfo('Input #0, ogg, from file:\n  Duration: 00:00:01.50, start: 0\n  Stream #0:0: Audio: vorbis, 48000 Hz, stereo, fltp');
    expect(info).toMatchObject({ format: 'ogg', codec: 'vorbis', lengthMs: 1500, channels: 2 });
  });
});
