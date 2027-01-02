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

  it('fades layers, silences the windup and plays the finale once', () => {
    const { manager, sounds } = fakeAudio();
    const director = new AudioDirector(manager, () => true);
    director.startNight();
    director.update(2, 'kitchen', 'windup', 600);
    expect(sounds.find((sound) => sound.key === 'MUS_NIGHT_L1')?.volume).toBe(0);
    director.update(3, 'kitchen', 'scream', 600);
    director.update(3, 'kitchen', 'scream', 600);
    expect(sounds.filter((sound) => sound.key === 'SFX_SCREAM_HUSH')).toHaveLength(1);
    expect(sounds.find((sound) => sound.key === 'AMB_KITCHEN')?.volume).toBe(1);
    expect(sounds.find((sound) => sound.key === 'MUS_NIGHT_L2')?.volume).toBe(1);
  });

  it('uses an available variant when the first file is missing', () => {
    const { manager, sounds } = fakeAudio();
    const director = new AudioDirector(manager, (key) => key === 'SFX_WHISPER_2');
    director.handle({ type: 'abilityUsed', ability: 'whisper', room: 'studio' });
    expect(sounds.map((sound) => sound.key)).toEqual(['SFX_WHISPER_2']);
  });

  it('never repeats a whisper straight away, whatever plays in between', () => {
    const { manager, sounds } = fakeAudio();
    const director = new AudioDirector(manager, () => true);
    for (let use = 0; use < 4; use += 1) {
      director.handle({ type: 'abilityUsed', ability: 'whisper', room: 'studio' });
      director.play('SFX_DRIFT');
      director.play('SFX_SWITCH');
    }
    const whispers = sounds.map((sound) => sound.key).filter((key) => key.startsWith('SFX_WHISPER'));
    for (let index = 1; index < whispers.length; index += 1) expect(whispers[index]).not.toBe(whispers[index - 1]);
  });

  it('whimpers instead of gasping once Wren is terrified', () => {
    const { manager, sounds } = fakeAudio();
    const director = new AudioDirector(manager, () => true);
    director.startNight();
    director.update(3, 'studio');
    director.handle({ type: 'streamerState', from: 'STREAMING', to: 'REACTING' });
    expect(sounds.at(-1)!.key).toBe('VOX_WREN_WHIMPER');
  });

  it('softens the ending stings as well as the scream', () => {
    const { manager, sounds } = fakeAudio();
    const director = new AudioDirector(manager, () => true);
    director.setSettings({ ...DEFAULT_SAVE.settings, softenSounds: true });
    director.playOutcome(false);
    expect(sounds.at(-1)!.volume).toBeCloseTo(0.251, 2);
  });

  it('fades typing out while Wren is away and back in when she streams', () => {
    const { manager, sounds } = fakeAudio();
    const director = new AudioDirector(manager, () => true);
    director.startNight();
    director.handle({ type: 'streamerState', from: 'STREAMING', to: 'INVESTIGATING' });
    director.update(1, 'landing', null, 600);
    expect(sounds.find((sound) => sound.key === 'SFX_TYPING')?.volume).toBe(0);
    director.handle({ type: 'streamerState', from: 'RETURNING', to: 'STREAMING' });
    director.update(1, 'studio', null, 600);
    expect(sounds.find((sound) => sound.key === 'SFX_TYPING')?.volume).toBe(1);
  });
});
