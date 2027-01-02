import Phaser from 'phaser';
import { ANCHORS } from '../data/anchors';
import { ABILITY_RULES } from '../data/abilities';
import { ROOMS, STAIRS_TRAVEL_MS, STAIRS_X } from '../data/rooms';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../data/stage';
import type { GameSession } from '../session/GameSession';
import type { StageGameHandle } from '../session/gameFactory';
import type { AbilityId, AnchorId, GameState, RoomId } from '../sim/types';

import { Atmosphere } from './Atmosphere';
import { loadStageImages } from './images';
import { StageArt } from './StageArt';
import { FLICKER_MS, flickerDip } from './light';

const INK = 0x0b0d14;
const HUSH = 0xa9d6c2;
const ANCHOR_NAMES: Record<AnchorId, string> = {
  'studio.light': 'Ceiling lamp', 'studio.nudge': 'Figurine', 'studio.knock': 'Closet', 'studio.surface': 'Webcam',
  'landing.light': 'Bare bulb', 'landing.nudge': 'Photo', 'landing.knock': 'Attic hatch',
  'bathroom.light': 'Strip light', 'bathroom.nudge': 'Bottle', 'bathroom.knock': 'Pipes', 'bathroom.surface': 'Mirror',
  'living.light': 'Floor lamp', 'living.nudge': 'Rocking chair', 'living.knock': 'Front door', 'living.surface': 'TV',
  'kitchen.light': 'Pendant lamp', 'kitchen.nudge': 'Mug', 'kitchen.knock': 'Cabinet', 'kitchen.surface': 'Window',
};
const EFFECT_MS = FLICKER_MS;
const APPARITION_MS = 3000;
interface Effect { ability: AbilityId; room: RoomId; anchor?: AnchorId; ageMs: number }
const ROOM_ORDER = Object.keys(ROOMS) as RoomId[];

function candidates(state: GameState, ability: AbilityId): AnchorId[] {
  const target = ABILITY_RULES[ability].target;
  return (Object.keys(ANCHORS) as AnchorId[]).filter((id) => {
    const anchor = ANCHORS[id];
    return anchor.room === state.hushRoom && anchor.kind === target;
  });
}

class NightScene extends Phaser.Scene {
  private readonly session: GameSession;
  private art!: StageArt;
  private selectedAbility: AbilityId | null = null;
  private targetIndex = 0;
  private previousState: GameState | null = null;
  private observedOutcome: GameState['outcome'] = null;
  private visualEndingMs = 0;
  private effects: Effect[] = [];
  private reducedFlashing = false;
  private atmosphere!: Atmosphere;
  /** Outlines and scare cues, drawn above the room shadows so they stay readable. */
  private cues!: Phaser.GameObjects.Graphics;
  private targetLabel!: Phaser.GameObjects.Text;
  private stopListening: () => void = () => undefined;

  constructor(session: GameSession, private readonly onSelectionCleared: () => void) {
    super('night');
    this.session = session;
  }

  preload(): void {
    loadStageImages(this);
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0b0d14');
    this.drawPanels(this.add.graphics());
    this.art = new StageArt(this);
    this.atmosphere = new Atmosphere(this);
    this.cues = this.add.graphics().setDepth(0.8);
    this.targetLabel = this.add.text(0, 0, '', { fontFamily: 'Arial', fontSize: '22px', color: '#a9d6c2', backgroundColor: '#0b0d14', padding: { x: 8, y: 4 } }).setDepth(3).setOrigin(0.5, 0).setVisible(false);
    this.stopListening = this.session.onEvents((events) => {
      for (const event of events) if (event.type === 'line') this.art.speak(); else if (event.type === 'abilityUsed') this.effects.push({ ability: event.ability, room: event.room, anchor: event.anchor, ageMs: 0 });
    });
    this.events.once('destroy', () => this.stopListening());
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.rightButtonDown()) this.handlePointer(pointer.x, pointer.y);
    });
  }

  update(_time: number, delta: number): void {
    const before = this.session.snapshot();
    this.session.advance(delta);
    const state = this.session.snapshot();
    if (state.clockMs < before.clockMs || state.seed !== before.seed) {
      this.effects = [];
      this.art.reset();
    }
    const running = state.clockMs !== before.clockMs || state.ending !== null;
    if (running) this.effects = this.effects.map((effect) => ({ ...effect, ageMs: effect.ageMs + delta })).filter((effect) => effect.ageMs < (effect.ability === 'apparition' ? APPARITION_MS : EFFECT_MS));
    if (state.outcome !== this.observedOutcome) {
      this.observedOutcome = state.outcome;
      this.visualEndingMs = 0;
    } else if (state.outcome) this.visualEndingMs += delta;
    if (this.previousState && state.clockMs >= this.previousState.clockMs) {
      if (this.previousState.wren.state !== state.wren.state) {
        if (state.wren.state === 'REACTING') this.art.showEmote('FEAR');
        else if (state.wren.state === 'INVESTIGATING') this.art.showEmote('CURIOUS');
      } else if ([50, 75].some((mark) => this.previousState!.suspicion < mark && state.suspicion >= mark)) this.art.showEmote('SUSPICIOUS');
    }
    this.previousState = state;
    this.drawDynamic(state, running ? delta : 0);
  }

  setSelection(ability: AbilityId | null): void {
    this.selectedAbility = ability;
    this.targetIndex = 0;
  }

  setReducedFlashing(reduced: boolean): void {
    this.reducedFlashing = reduced;
  }

  cycleTarget(): void {
    const state = this.session.snapshot();
    if (!this.selectedAbility) return;
    const options = candidates(state, this.selectedAbility);
    if (options.length > 0) this.targetIndex = (this.targetIndex + 1) % options.length;
  }

  confirmTarget(): void {
    const state = this.session.snapshot();
    if (!this.selectedAbility) return;
    const target = candidates(state, this.selectedAbility)[this.targetIndex];
    if (target) this.session.dispatch({ type: 'use', ability: this.selectedAbility, anchor: target });
  }

  private clearSelection(): void {
    this.selectedAbility = null;
    this.onSelectionCleared();
  }

  private handlePointer(x: number, y: number): void {
    const state = this.session.snapshot();
    if (state.outcome || state.ending) return;
    if (y >= 900 || x >= 1440) return;

    if (this.selectedAbility) {
      const options = candidates(state, this.selectedAbility);
      const target = options.find((id) => {
        const anchor = ANCHORS[id];
        return x >= anchor.x - anchor.width / 2 && x <= anchor.x + anchor.width / 2
          && y >= anchor.y - anchor.height / 2 && y <= anchor.y + anchor.height / 2;
      });
      if (target) {
        this.session.dispatch({ type: 'use', ability: this.selectedAbility, anchor: target });
        this.clearSelection();
        return;
      }
      this.clearSelection();
    }

    const room = ROOM_ORDER.find((id) => {
      const bounds = ROOMS[id];
      return x >= bounds.x && x < bounds.x + bounds.width && y >= bounds.y && y < bounds.y + bounds.height;
    });
    if (room && room !== state.hushRoom) this.session.dispatch({ type: 'drift', room });
  }

  private drawPanels(graphics: Phaser.GameObjects.Graphics): void {
    graphics.fillStyle(INK, 1).fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    graphics.fillStyle(0x191e2a, 1).fillRect(0, 900, 1440, 180);
    graphics.fillStyle(0x141923, 1).fillRect(1440, 900, 480, 180);
    graphics.lineStyle(2, 0x454b58, 1);
    for (const y of [270, 330, 760, 900]) graphics.lineBetween(1440, y, 1920, y);
    for (const roomId of ROOM_ORDER) {
      const room = ROOMS[roomId];
      this.add.text(room.x + 18, room.y + 22, room.name.toUpperCase(), {
        fontFamily: 'Arial', fontSize: '20px', color: '#d3cec2', letterSpacing: 2, stroke: '#0b0d14', strokeThickness: 5,
      }).setDepth(1);
    }
  }

  private drawDynamic(state: GameState, deltaMs: number): void {
    const cues = this.cues;
    cues.clear();
    const dips: Partial<Record<RoomId, number>> = {};

    for (const roomId of ROOM_ORDER) {
      const flicker = this.effects.find((entry) => entry.ability === 'flicker' && entry.room === roomId);
      const dip = flicker ? flickerDip(flicker.ageMs, this.reducedFlashing) : 0;
      dips[roomId] = dip;
    }
    this.drawEffects(cues);

    const target = this.selectedAbility ? candidates(state, this.selectedAbility)[this.targetIndex] : undefined;
    if (target) {
      const anchor = ANCHORS[target];
      cues.lineStyle(5, HUSH, 1).strokeRoundedRect(anchor.x - anchor.width / 2 - 6, anchor.y - anchor.height / 2 - 6, anchor.width + 12, anchor.height + 12, 8);
      const labelX = Phaser.Math.Clamp(anchor.x, ROOMS[anchor.room].x + 90, ROOMS[anchor.room].x + ROOMS[anchor.room].width - 90);
      this.targetLabel.setText(ANCHOR_NAMES[target]).setPosition(labelX, Math.min(anchor.y + anchor.height / 2 + 12, ROOMS[anchor.room].floorY - 30)).setVisible(true);
    } else this.targetLabel.setVisible(false);

    const hushRoom = ROOMS[state.hushRoom];
    cues.lineStyle(4, HUSH, 0.6).strokeRect(hushRoom.x + 6, hushRoom.y + 6, hushRoom.width - 12, hushRoom.height - 12);

    const wren = state.wren;
    let drawnRoom = wren.room;
    let drawnX = wren.x;
    if (state.outcome === 'walkout' && this.visualEndingMs > 350) {
      drawnRoom = 'living';
      drawnX = Math.min(720, 500 + (this.visualEndingMs - 350) * 0.22);
    }
    let wrenY = ROOMS[drawnRoom].floorY - 6;
    if (wren.movement?.stairs) {
      const { from, to, elapsedMs } = wren.movement.stairs;
      const t = Math.min(1, elapsedMs / STAIRS_TRAVEL_MS);
      wrenY = ROOMS[from].floorY + (ROOMS[to].floorY - ROOMS[from].floorY) * t - 6;
      drawnX = STAIRS_X[from] + (STAIRS_X[to] - STAIRS_X[from]) * t;
    }
    this.atmosphere.update(state, deltaMs, dips, this.reducedFlashing, { x: drawnX, y: wrenY });
    this.art.update(state, deltaMs, this.effects, dips, { x: drawnX, y: wrenY, room: drawnRoom });
  }

  private drawEffects(cues: Phaser.GameObjects.Graphics): void {
    for (const effect of this.effects) {
      const anchor = effect.anchor ? ANCHORS[effect.anchor] : null;
      const room = ROOMS[effect.room];
      const t = Math.min(1, effect.ageMs / EFFECT_MS);
      if (effect.ability === 'knock' || effect.ability === 'nudge') {
        const x = anchor?.x ?? room.centerX;
        const y = anchor?.y ?? room.floorY;
        // Broken sound rings that spread from the object.
        for (let ring = 0; ring < (effect.ability === 'knock' ? 3 : 2); ring += 1) {
          const spread = t * 1.3 - ring * 0.15;
          if (spread <= 0 || spread >= 1) continue;
          const radius = 34 + spread * (effect.ability === 'knock' ? 130 : 60);
          cues.lineStyle(4, HUSH, 0.9 * (1 - spread));
          for (let arc = 0; arc < 5; arc += 1) cues.beginPath().arc(x, y, radius, arc * 1.257 + ring * 0.5, arc * 1.257 + ring * 0.5 + 0.85).strokePath();
        }
      } else if (effect.ability === 'whisper') {
        for (let wisp = 0; wisp < 3; wisp += 1) {
          const points = Array.from({ length: 14 }, (_, i) => new Phaser.Math.Vector2(
            room.centerX - 130 + i * 20 + t * 50,
            room.floorY - 130 - wisp * 34 - t * 50 + Math.sin(i * 0.65 + wisp * 1.4 + t * 5) * (7 + i * t),
          ));
          cues.lineStyle(7 - wisp * 2, HUSH, 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1))).strokePoints(points);
        }
      }
    }
  }
}

export function createStageGame(parent: HTMLElement, session: GameSession, onSelectionCleared: () => void): StageGameHandle {
  const scene = new NightScene(session, onSelectionCleared);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    backgroundColor: '#0B0D14',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [scene],
    banner: false,
    audio: { noAudio: true },
  });
  return {
    destroy: (removeCanvas) => game.destroy(removeCanvas ?? true),
    setSelectedAbility: (ability) => scene.setSelection(ability),
    cycleTarget: () => scene.cycleTarget(),
    confirmTarget: () => scene.confirmTarget(),
    setReducedFlashing: (reduced) => scene.setReducedFlashing(reduced),
  };
}
