import { describe, expect, it } from 'vitest';
import { AudioDirector } from '../../src/game/AudioDirector';
import { DEFAULT_SAVE } from '../../src/session/storage';

function fakeAudio() {
  const sounds: Array<{ key: string; volume: number; rate: number; played: number; stopped: number; destroyed: boolean }> = [];
  const manager = { add(key: string, config: { volume: number; rate?: number; loop?: boolean }) {
    const sound = { key, volume: config.volume, rate: config.rate ?? 1, played: 0, stopped: 0, destroyed: false,
      play() { this.played++; }, stop() { this.stopped++; }, destroy() { this.destroyed = true; },
      setVolume(value: number) { this.volume = value; }, setRate(value: number) { this.rate = value; } };
    sounds.push(sound);
    return sound;
  } };
  return { manager, sounds };
}

describe('AudioDirector', () => {
  it('starts available music layers together and squares both sliders', () => {
    const { manager, sounds } = fakeAudio();
    const director = new AudioDirector(manager, () => true);
    director.setSettings({ ...DEFAULT_SAVE.settings, master: 0.5, music: 0.5 });
    director.startNight();
    expect(sounds.filter((sound) => sound.key.startsWith('MUS_NIGHT')).map((sound) => sound.played)).toEqual([1, 1, 1]);
    expect(sounds.find((sound) => sound.key === 'MUS_NIGHT_L1')?.volume).toBeCloseTo(0.0625);
    director.setVoiceDucking(true);
    expect(sounds.find((sound) => sound.key === 'MUS_NIGHT_L1')!.volume).toBeLessThan(0.0625);
    director.setVoiceDucking(false);
    expect(sounds.find((sound) => sound.key === 'MUS_NIGHT_L1')!.volume).toBeCloseTo(0.0625);
  });

  it('silently skips missing files and releases sounds on stop', () => {
    const { manager, sounds } = fakeAudio();
    const director = new AudioDirector(manager, (key) => key === 'MUS_NIGHT_L1');
    expect(() => { director.startNight(); director.play('SFX_KNOCK_STUDIO'); director.stop(); }).not.toThrow();
    expect(sounds).toHaveLength(1);
    expect(sounds[0]!.destroyed).toBe(true);
  });
});
