import type { Outcome } from '../sim/types';

export const SAVE_KEY = 'streamer-screamer:v1';
export type Rank = 'A' | 'B' | 'C';
export interface Settings {
  master: number;
  music: number;
  effects: number;
  voice: number;
  reducedFlashing: boolean;
  softenSounds: boolean;
  captions: boolean;
  textSize: 100 | 125;
}
export interface SaveData {
  settings: Settings;
  best: { rank: Rank | null; winMs: number | null; peakViewers: number };
}
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const DEFAULT_SAVE: SaveData = {
  settings: { master: 1, music: 1, effects: 1, voice: 1, reducedFlashing: false, softenSounds: false, captions: true, textSize: 100 },
  best: { rank: null, winMs: null, peakViewers: 0 },
};

function defaults(): SaveData {
  return { settings: { ...DEFAULT_SAVE.settings }, best: { ...DEFAULT_SAVE.best } };
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function volume(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1 ? value : 1;
}

export function validateSave(value: unknown): SaveData {
  const data = record(value);
  const settings = record(data.settings);
  const best = record(data.best);
  const rank = best.rank === 'A' || best.rank === 'B' || best.rank === 'C' ? best.rank : null;
  return {
    settings: {
      master: volume(settings.master), music: volume(settings.music), effects: volume(settings.effects), voice: volume(settings.voice),
      reducedFlashing: typeof settings.reducedFlashing === 'boolean' ? settings.reducedFlashing : false,
      softenSounds: typeof settings.softenSounds === 'boolean' ? settings.softenSounds : false,
      captions: typeof settings.captions === 'boolean' ? settings.captions : true,
      textSize: settings.textSize === 125 ? 125 : 100,
    },
    best: {
      rank,
      winMs: rank && typeof best.winMs === 'number' && Number.isFinite(best.winMs) && best.winMs > 0 && best.winMs <= 605500 ? best.winMs : null,
      peakViewers: typeof best.peakViewers === 'number' && Number.isSafeInteger(best.peakViewers) && best.peakViewers >= 0 ? best.peakViewers : 0,
    },
  };
}

export function loadSave(storage?: StorageLike): SaveData {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(SAVE_KEY);
    return raw ? validateSave(JSON.parse(raw)) : defaults();
  } catch { return defaults(); }
}

export function saveProgress(data: SaveData, storage?: StorageLike): boolean {
  try {
    (storage ?? globalThis.localStorage).setItem(SAVE_KEY, JSON.stringify(validateSave(data)));
    return true;
  } catch { return false; }
}

export function recordResult(data: SaveData, outcome: Outcome, rank: Rank | null, clockMs: number, peakViewers: number): SaveData {
  const order: Record<Rank, number> = { A: 3, B: 2, C: 1 };
  const won = outcome === 'clipped' && rank !== null;
  const bestRank = won && (!data.best.rank || order[rank] > order[data.best.rank]) ? rank : data.best.rank;
  const winMs = won && clockMs > 0 ? Math.min(data.best.winMs ?? Infinity, clockMs) : data.best.winMs;
  return validateSave({ settings: data.settings, best: { rank: bestRank, winMs, peakViewers: Math.max(data.best.peakViewers, peakViewers) } });
}
