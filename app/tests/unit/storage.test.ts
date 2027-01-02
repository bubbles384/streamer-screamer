import { describe, expect, it } from 'vitest';
import { DEFAULT_SAVE, loadSave, recordResult, saveProgress } from '../../src/session/storage';

describe('saved settings and records', () => {
  it('falls back for blocked or malformed storage and validates values', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadSave(blocked)).toEqual(DEFAULT_SAVE);
    expect(() => saveProgress(DEFAULT_SAVE, blocked)).not.toThrow();
    const broken = { getItem: () => '{"settings":{"master":999,"textSize":999},"best":{"rank":"X"}}', setItem: () => {} };
    expect(loadSave(broken).settings.master).toBe(1);
    expect(loadSave(broken).best.rank).toBeNull();
  });

  it('round trips valid settings and records under the versioned key', () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    const save = { settings: { ...DEFAULT_SAVE.settings, music: 0.4, textSize: 125 as const }, best: { rank: 'A' as const, winMs: 320000, peakViewers: 1200 } };
    saveProgress(save, storage);
    expect(values.has('streamer-screamer:v1')).toBe(true);
    expect(loadSave(storage)).toEqual(save);
  });

  it('keeps the best rank, fastest win and highest viewer count independently', () => {
    const first = recordResult(DEFAULT_SAVE, 'clipped', 'B', 350000, 1000);
    const second = recordResult(first, 'clipped', 'A', 370000, 900);
    const loss = recordResult(second, 'walkout', null, 100000, 1500);
    expect(loss.best).toEqual({ rank: 'A', winMs: 350000, peakViewers: 1500 });
  });
});
