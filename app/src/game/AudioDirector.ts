import type { AssetId } from '../assets/manifest';
import type { Settings } from '../session/storage';
import type { RoomId, SimEvent, StreamerState } from '../sim/types';

type Bus = 'music' | 'effects' | 'voice';
type AudioId = Extract<AssetId, `MUS_${string}` | `AMB_${string}` | `SFX_${string}` | `VOX_${string}`>;
type EndingPhase = 'windup' | 'scream' | null;

/** Small adapter surface for Phaser sound objects; no audio is created until requested. */
export interface SoundHandle {
  play(): unknown;
  stop(): unknown;
  destroy(): unknown;
  setVolume(volume: number): unknown;
  setRate(rate: number): unknown;
  once?(event: 'complete', callback: () => void): unknown;
}
export interface SoundManager {
  add(key: string, config: { volume: number; rate?: number; loop?: boolean }): SoundHandle;
}

const MUSIC = ['MUS_NIGHT_L1', 'MUS_NIGHT_L2', 'MUS_NIGHT_L3'] as const;
const AMBIENCE: Record<RoomId, AudioId> = {
  studio: 'AMB_STUDIO', landing: 'AMB_LANDING', bathroom: 'AMB_BATHROOM', living: 'AMB_LIVING', kitchen: 'AMB_KITCHEN',
};
const DEFAULT_LEVEL = 1;
const DUCK = 0.35;
const SOFTEN = 10 ** (-12 / 20);
const FADE_MS = 600;

interface Playing { sound: SoundHandle; bus: Bus; level: number; key: AudioId; loop: boolean }

function busFor(key: AudioId): Bus {
  return key.startsWith('MUS_') ? 'music' : key.startsWith('VOX_') ? 'voice' : 'effects';
}

function approach(value: number, target: number, amount: number): number {
  return value < target ? Math.min(target, value + amount) : Math.max(target, value - amount);
}

export class AudioDirector {
  private settings: Settings = { master: 1, music: 1, effects: 1, voice: 1, reducedFlashing: false, softenSounds: false, captions: true, textSize: 100 };
  private readonly playing = new Set<Playing>();
  private readonly loops = new Map<AudioId, Playing>();
  private readonly gains = new Map<AudioId, number>();
  private voiceDuck = false;
  private voices = 0;
  private variation = 0;
  private readonly lastVariant = new Map<AudioId, number>();
  private tier: 0 | 1 | 2 | 3 = 0;
  private ending: EndingPhase = null;
  private night = false;
  private streamerState: StreamerState = 'STREAMING';

  constructor(private readonly manager: SoundManager, private readonly available: (key: AudioId) => boolean) {}

  setSettings(settings: Settings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  setVoiceDucking(duck: boolean): void {
    this.voiceDuck = duck;
    this.applyVolumes();
  }

  startNight(): void {
    this.stop();
    this.night = true;
    this.ending = null;
    this.streamerState = 'STREAMING';
    this.tier = 0;
    const loops: AudioId[] = [...MUSIC, ...Object.values(AMBIENCE), 'SFX_TYPING', 'VOX_WREN_BREATH_CALM', 'VOX_WREN_BREATH_FEAR'];
    // Create every layer first, then start them in the same event loop turn.
    for (const key of loops) {
      const item = this.create(key, DEFAULT_LEVEL, true);
      if (item) { this.loops.set(key, item); this.gains.set(key, 0); }
    }
    for (const item of this.loops.values()) {
      try { item.sound.play(); } catch { this.release(item); }
    }
    this.gains.set('MUS_NIGHT_L1', 1);
    this.gains.set('AMB_STUDIO', 1);
    this.gains.set('SFX_TYPING', 1);
    this.applyVolumes();
  }

  startMenu(): void {
    this.stop();
    this.night = false;
    const item = this.create('MUS_MENU', 1, true);
    if (item) {
      this.loops.set(item.key, item);
      this.gains.set(item.key, 1);
      try { item.sound.play(); } catch { this.release(item); }
      this.applyVolumes();
    }
  }

  update(tier: 0 | 1 | 2 | 3, room: RoomId, ending: EndingPhase = null, deltaMs = 50): void {
    const previousEnding = this.ending;
    this.ending = ending;
    this.tier = tier;
    if (this.night) {
      const targets = new Map<AudioId, number>([
        ['MUS_NIGHT_L1', 1], ['MUS_NIGHT_L2', tier >= 1 ? 1 : 0], ['MUS_NIGHT_L3', tier >= 2 ? 1 : 0],
        ...Object.entries(AMBIENCE).map(([id, key]) => [key, id === room ? 1 : 0] as [AudioId, number]),
        ['SFX_TYPING', this.streamerState === 'STREAMING' ? 1 : 0],
        ['VOX_WREN_BREATH_CALM', this.streamerState === 'STREAMING' && tier === 1 ? 1 : 0],
        ['VOX_WREN_BREATH_FEAR', this.streamerState === 'STREAMING' && tier >= 2 ? 1 : 0],
      ]);
      for (const [key, target] of targets) this.gains.set(key, approach(this.gains.get(key) ?? 0, target, Math.max(0, deltaMs) / FADE_MS));
    }
    this.applyVolumes();
    if (ending === 'scream' && previousEnding !== 'scream') {
      this.play('SFX_SCREAM_HUSH');
      this.play('VOX_WREN_SCREAM');
    }
  }

  play(key: AudioId, level = DEFAULT_LEVEL): void {
    const item = this.create(key, level, false);
    if (!item) return;
    const rates = [1, 2 ** (1 / 12), 2 ** (-1 / 12)];
    let countedVoice = false;
    try {
      item.sound.setRate(item.bus === 'music' ? 1 : rates[this.variation++ % rates.length]!);
      if (item.bus === 'voice' && item.sound.once) {
        this.voices++;
        countedVoice = true;
        item.sound.once('complete', () => { this.voices = Math.max(0, this.voices - 1); this.release(item); this.applyVolumes(); });
      } else item.sound.once?.('complete', () => this.release(item));
      item.sound.setVolume(this.volume(item));
      item.sound.play();
      this.applyVolumes();
    } catch {
      if (countedVoice) this.voices = Math.max(0, this.voices - 1);
      this.release(item);
      this.applyVolumes();
    }
  }

  handle(event: SimEvent): void {
    if (event.type === 'abilityUsed') {
      const room = event.room.toUpperCase();
      switch (event.ability) {
        case 'nudge': this.play(`SFX_NUDGE_${room}` as AudioId); break;
        case 'knock': this.play(`SFX_KNOCK_${room}` as AudioId); break;
        case 'flicker': this.play('SFX_FLICKER'); break;
        case 'blackout': this.play('SFX_BLACKOUT'); break;
        case 'whisper': this.playVariant(['SFX_WHISPER_1', 'SFX_WHISPER_2', 'SFX_WHISPER_3']); break;
        case 'apparition': this.play('SFX_APPARITION'); break;
        case 'scream': this.play('SFX_SCREAM_WINDUP'); break;
      }
    } else if (event.type === 'perceived' && event.combo) this.play('SFX_COMBO');
    else if (event.type === 'drifted') this.play('SFX_DRIFT');
    else if (event.type === 'secured') this.play('SFX_SECURE');
    else if (event.type === 'torchTaken') this.play('SFX_TORCH');
    else if (event.type === 'lightChanged' && event.on) this.play('SFX_SWITCH');
    else if (event.type === 'commandRejected') this.play('SFX_UI_INVALID');
    else if (event.type === 'tierReached') this.play('SFX_UI_UNLOCK');
    else if (event.type === 'objectiveComplete') this.play('SFX_UI_OBJECTIVE');
    else if (event.type === 'chatMessage') this.play('SFX_UI_CHAT', 0.5);
    else if (event.type === 'streamerState') {
      this.streamerState = event.to;
      if (event.to === 'REACTING') this.playVariant(this.tier === 3 && this.available('VOX_WREN_WHIMPER') ? ['VOX_WREN_WHIMPER'] : ['VOX_WREN_GASP_1', 'VOX_WREN_GASP_2']);
    }
    else if (event.type === 'ended') this.playOutcome(event.outcome === 'clipped');
  }

  playOutcome(won: boolean): void {
    this.stop();
    this.play(won ? 'MUS_WIN' : 'MUS_LOSS');
  }

  stop(): void {
    for (const item of [...this.playing]) this.release(item);
    this.loops.clear();
    this.gains.clear();
    this.voices = 0;
    this.voiceDuck = false;
    this.night = false;
    this.ending = null;
  }

  private playVariant(keys: readonly AudioId[]): void {
    // Each group keeps its own place, so other sounds cannot cause an immediate repeat.
    const last = this.lastVariant.get(keys[0]!) ?? -1;
    for (let offset = 1; offset <= keys.length; offset++) {
      const index = (last + offset) % keys.length;
      const key = keys[index]!;
      if (this.available(key)) { this.lastVariant.set(keys[0]!, index); this.play(key); return; }
    }
  }

  private create(key: AudioId, level: number, loop: boolean): Playing | null {
    if (!this.available(key)) return null;
    try {
      const item = { sound: this.manager.add(key, { volume: 0, rate: 1, loop }), bus: busFor(key), level, key, loop };
      this.playing.add(item);
      return item;
    } catch { return null; }
  }

  private release(item: Playing): void {
    if (!this.playing.delete(item)) return;
    try { item.sound.stop(); } catch { /* A missing sound is silent. */ }
    try { item.sound.destroy(); } catch { /* An already released sound is silent. */ }
    if (item.loop) this.loops.delete(item.key);
  }

  private volume(item: Playing): number {
    const bus = this.settings[item.bus];
    const duck = (item.bus === 'music' || item.key.startsWith('AMB_')) && (this.voiceDuck || this.voices > 0) ? DUCK : 1;
    const windup = item.loop && this.ending === 'windup' ? 0 : 1;
    const soften = this.settings.softenSounds && /^(SFX_SCREAM_|VOX_WREN_(SCREAM|GASP|WHIMPER)|MUS_(WIN|LOSS))/.test(item.key) ? SOFTEN : 1;
    const gain = item.loop ? this.gains.get(item.key) ?? 0 : 1;
    return Math.max(0, Math.min(1, item.level * gain * this.settings.master ** 2 * bus ** 2 * duck * windup * soften));
  }

  private applyVolumes(): void {
    for (const item of this.playing) {
      try { item.sound.setVolume(this.volume(item)); } catch { /* Unavailable sounds remain silent. */ }
    }
  }
}
