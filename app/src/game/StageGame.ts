import Phaser from 'phaser';
import { ANCHORS } from '../data/anchors';
import { ABILITY_RULES } from '../data/abilities';
import { SCREAM_WINDUP_MS } from '../data/balance';
import { ROOMS, STAIRS_TRAVEL_MS, STAIRS_X } from '../data/rooms';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../data/stage';
import type { GameSession } from '../session/GameSession';
import type { StageGameHandle } from '../session/gameFactory';
import type { AbilityId, AnchorId, GameState, RoomId } from '../sim/types';

import { Atmosphere } from './Atmosphere';
import { FLICKER_MS, flickerDip } from './light';

const INK = 0x0b0d14;
const HUSH = 0xa9d6c2;
const VIOLET = 0x8e6bd8;
const LAMP = 0xe0a458;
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
  private readonly background!: Phaser.GameObjects.Graphics;
  private readonly dynamic!: Phaser.GameObjects.Graphics;
  private feedLabel!: Phaser.GameObjects.Text;
  private roomLabels: Phaser.GameObjects.Text[] = [];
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

  create(): void {
    this.cameras.main.setBackgroundColor('#0b0d14');
    const background = this.add.graphics();
    Object.defineProperty(this, 'background', { value: background });
    this.drawHouse(background);
    const dynamic = this.add.graphics();
    Object.defineProperty(this, 'dynamic', { value: dynamic });
    this.atmosphere = new Atmosphere(this);
    this.cues = this.add.graphics().setDepth(0.8);
    this.feedLabel = this.add.text(1468, 20, '', { fontFamily: 'Arial', fontSize: '20px', color: '#c8b7e4', letterSpacing: 2 }).setDepth(2);
    this.targetLabel = this.add.text(0, 0, '', { fontFamily: 'Arial', fontSize: '22px', color: '#a9d6c2', backgroundColor: '#0b0d14', padding: { x: 8, y: 4 } }).setDepth(3).setOrigin(0.5, 0).setVisible(false);
    this.stopListening = this.session.onEvents((events) => {
      for (const event of events) if (event.type === 'abilityUsed') this.effects.push({ ability: event.ability, room: event.room, anchor: event.anchor, ageMs: 0 });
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
    if (state.clockMs < before.clockMs || state.seed !== before.seed) this.effects = [];
    const running = state.clockMs !== before.clockMs || state.ending !== null;
    if (running) this.effects = this.effects.map((effect) => ({ ...effect, ageMs: effect.ageMs + delta })).filter((effect) => effect.ageMs < (effect.ability === 'apparition' ? APPARITION_MS : EFFECT_MS));
    if (state.outcome !== this.observedOutcome) {
      this.observedOutcome = state.outcome;
      this.visualEndingMs = 0;
    } else if (state.outcome) this.visualEndingMs += delta;
    const lightsChanged = this.previousState && ROOM_ORDER.some((room) => this.previousState?.lights[room] !== state.lights[room]);
    if (!this.previousState || lightsChanged || this.previousState.hushRoom !== state.hushRoom) {
      this.background.clear();
      this.drawHouse(this.background);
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

  private drawHouse(graphics: Phaser.GameObjects.Graphics): void {
    this.roomLabels.forEach((label) => label.destroy());
    this.roomLabels = [];
    graphics.fillStyle(INK, 1).fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    for (const roomId of ROOM_ORDER) {
      const room = ROOMS[roomId];
      graphics.fillStyle(0x242a37, 1).fillRect(room.x, room.y, room.width, room.height);
      graphics.fillStyle(0x333546, 1).fillRect(room.x, room.y + 340, room.width, 110);
      graphics.fillStyle(0x191e2a, 1).fillRect(room.x, room.y, room.width, 26);
      graphics.lineStyle(4, 0x667080, 0.9).strokeRect(room.x + 2, room.y + 2, room.width - 4, room.height - 4);
      graphics.lineStyle(2, 0x7d8490, 0.25).lineBetween(room.x + 16, room.floorY, room.x + room.width - 16, room.floorY);
      this.roomLabels.push(this.add.text(room.x + 18, room.y + 34, room.name.toUpperCase(), {
        fontFamily: 'Arial', fontSize: '20px', color: '#a7afbd', letterSpacing: 2,
      }).setDepth(1));
    }

    this.drawRoomDetails(graphics);
    graphics.fillStyle(INK, 1).fillRect(1440, 0, 480, STAGE_HEIGHT);
    graphics.lineStyle(3, 0x4d5360, 1).strokeRect(0, 0, 1440, 900);
    graphics.lineStyle(2, 0x697181, 0.8).lineBetween(0, 450, 1440, 450);
    graphics.lineStyle(2, 0x697181, 0.55).lineBetween(640, 0, 640, 450);
    graphics.lineBetween(960, 0, 960, 450);
    graphics.lineBetween(800, 450, 800, 900);
    for (const [doorX, top] of [[640, 130], [960, 130], [800, 580]] as const) graphics.fillStyle(0x10131b, 1).fillRect(doorX - 6, top, 12, 280);
    graphics.fillStyle(0x191e2a, 1).fillRect(0, 900, 1440, 180);
    graphics.fillStyle(0x141923, 1).fillRect(1440, 900, 480, 180);
    graphics.lineStyle(2, 0x454b58, 1).lineBetween(1440, 270, 1920, 270);
    graphics.lineBetween(1440, 330, 1920, 330);
    graphics.lineBetween(1440, 760, 1920, 760);
    graphics.lineBetween(1440, 900, 1920, 900);
  }

  private drawRoomDetails(graphics: Phaser.GameObjects.Graphics): void {
    // Studio desk, monitor and chair
    graphics.fillStyle(0x533b36, 1).fillRoundedRect(48, 322, 238, 30, 4);
    graphics.fillStyle(0x30384c, 1).fillRoundedRect(84, 260, 78, 54, 5);
    graphics.fillStyle(VIOLET, 0.55).fillRect(93, 268, 60, 39);
    graphics.fillStyle(0x59483e, 1).fillRoundedRect(178, 326, 72, 87, 12);

    // Stairs from the Living Room up to the Landing
    for (let stepIndex = 0; stepIndex < 9; stepIndex += 1) {
      const t = stepIndex / 9;
      graphics.fillStyle(0x4a4650, 1).fillRect(STAIRS_X.living + (STAIRS_X.landing - STAIRS_X.living) * t - 22, 846 - 396 * t, 44, 14);
    }
    graphics.fillStyle(0x4a4650, 1).fillRect(756, 410, 88, 10);

    // Bathroom sink and pipe
    graphics.fillStyle(0x687a76, 1).fillRoundedRect(1080, 295, 250, 34, 10);
    graphics.lineStyle(9, 0x78817e, 0.8).lineBetween(1010, 200, 1010, 380);

    // Living room TV stand and rug
    graphics.fillStyle(0x594b4b, 1).fillRoundedRect(150, 762, 220, 90, 8);
    graphics.fillStyle(0x292d38, 1).fillEllipse(267, 844, 420, 42);

    // Kitchen counter
    graphics.fillStyle(0x5b5147, 1).fillRect(860, 754, 560, 106);
  }

  private drawDynamic(state: GameState, deltaMs: number): void {
    const graphics = this.dynamic;
    graphics.clear();
    const cues = this.cues;
    cues.clear();
    const dips: Partial<Record<RoomId, number>> = {};

    for (const [id, anchor] of Object.entries(ANCHORS) as Array<[AnchorId, (typeof ANCHORS)[AnchorId]]>) {
      const effect = this.effects.find((entry) => entry.anchor === id);
      const shaking = effect && (effect.ability === 'nudge' || effect.ability === 'knock') && effect.ageMs < 500;
      const offset = shaking ? Math.sin(effect.ageMs / 25) * 5 : 0;
      this.drawAnchor(graphics, id, anchor.x + offset, anchor.y, anchor.width, anchor.height, state.lights[anchor.room] ?? true);
    }
    for (const id of state.secured) {
      const { x, y } = ANCHORS[id];
      graphics.lineStyle(12, 0x9a7a52, 1).lineBetween(x - 46, y - 24, x + 46, y + 24).lineBetween(x - 46, y + 24, x + 46, y - 24);
    }
    for (const roomId of ROOM_ORDER) {
      const room = ROOMS[roomId];
      const flicker = this.effects.find((entry) => entry.ability === 'flicker' && entry.room === roomId);
      const dip = flicker ? flickerDip(flicker.ageMs, this.reducedFlashing) : 0;
      dips[roomId] = dip;
      const darkness = state.lights[roomId] ? dip * 0.6 : 0.7;
      if (darkness > 0) graphics.fillStyle(INK, darkness).fillRect(room.x + 3, room.y + 28, room.width - 6, room.height - 31);
    }
    this.drawEffects(graphics, cues);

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
      const fromX = STAIRS_X[from];
      const toX = STAIRS_X[to];
      graphics.lineStyle(2, 0xaaa08e, 0.5).lineBetween(fromX, ROOMS[from].floorY - 100, toX, ROOMS[to].floorY - 100);
    }
    this.atmosphere.update(state, deltaMs, dips, this.reducedFlashing, { x: drawnX, y: wrenY });
    if (state.torch && !state.ending) {
      graphics.fillStyle(0xf3e3b0, 1).fillRect(drawnX + wren.facing * 40 - 12, wrenY - 136, 24, 12);
    }
    // Shapes below are drawn around a foot position of (0, 0), then scaled to Wren's 264 px height.
    graphics.save();
    graphics.translateCanvas(drawnX, wrenY);
    graphics.scaleCanvas(2.1, 2.1);
    this.drawWren(graphics, 0, 0, wren.facing, state);
    graphics.restore();
    if (state.outcome === 'signed_off') {
      graphics.fillStyle(0x11141d, 0.92).fillRoundedRect(drawnX - 48, wrenY - 300, 96, 34, 8);
      graphics.lineStyle(1, 0xc4beaf, 0.8).strokeRoundedRect(drawnX - 48, wrenY - 300, 96, 34, 8);
    }
    this.drawFeed(graphics, state);
    const onWebcam = this.effects.find((effect) => effect.anchor === 'studio.surface');
    if (onWebcam && !state.ending) this.drawHush(graphics, 1815, 258, 215, Math.min(1, onWebcam.ageMs / 800) * 0.9);
  }

  private drawEffects(graphics: Phaser.GameObjects.Graphics, cues: Phaser.GameObjects.Graphics): void {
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
      } else if (effect.ability === 'apparition' && anchor) {
        const alpha = Math.min(1, effect.ageMs / 800) * 0.9;
        if (effect.anchor !== 'studio.surface') this.drawHush(graphics, anchor.x, anchor.y + anchor.height / 2 - 4, anchor.height - 14, alpha);
      }
    }
  }

  private drawHush(graphics: Phaser.GameObjects.Graphics, x: number, footY: number, height: number, alpha: number): void {
    graphics.fillStyle(0x05070a, alpha).fillEllipse(x, footY - height * 0.35, height * 0.3, height * 0.7).fillEllipse(x, footY - height * 0.84, height * 0.22, height * 0.32);
    graphics.lineStyle(2, HUSH, alpha * 0.8).strokeEllipse(x, footY - height * 0.84, height * 0.22, height * 0.32);
    graphics.fillStyle(HUSH, alpha * 0.7).fillEllipse(x, footY - height * 0.77, height * 0.05, height * 0.09);
  }

  private drawAnchor(graphics: Phaser.GameObjects.Graphics, id: AnchorId, x: number, y: number, width: number, height: number, lightOn: boolean): void {
    const kind = ANCHORS[id].kind;
    if (kind === 'light') {
      graphics.fillStyle(lightOn ? LAMP : 0x625c55, 0.95).fillTriangle(x - 22, y + 4, x + 22, y + 4, x, y + 30);
      graphics.lineStyle(3, lightOn ? LAMP : 0x69645c, 1).lineBetween(x, y - 22, x, y - 2);
    } else if (kind === 'nudge') {
      graphics.fillStyle(0x86704e, 0.95).fillRoundedRect(x - Math.min(22, width / 3), y - Math.min(20, height / 3), Math.min(44, width - 8), Math.min(40, height - 8), 5);
      graphics.lineStyle(2, 0xc0a978, 0.9).strokeRoundedRect(x - Math.min(22, width / 3), y - Math.min(20, height / 3), Math.min(44, width - 8), Math.min(40, height - 8), 5);
    } else if (kind === 'knock') {
      graphics.fillStyle(0x423c3a, 0.92).fillRoundedRect(x - width / 2, y - height / 2, width, height, 4);
      graphics.lineStyle(3, 0x756a61, 0.9).strokeRoundedRect(x - width / 2, y - height / 2, width, height, 4);
      graphics.fillStyle(LAMP, 0.85).fillCircle(x + width * 0.24, y, 4);
    } else {
      graphics.fillStyle(0x4c6370, 0.9).fillRoundedRect(x - width / 2, y - height / 2, width, height, 8);
      graphics.lineStyle(3, 0x91a8ad, 0.9).strokeRoundedRect(x - width / 2, y - height / 2, width, height, 8);
      graphics.lineStyle(1, VIOLET, 0.65).lineBetween(x - width / 2 + 8, y, x + width / 2 - 8, y);
    }
  }

  private drawWren(graphics: Phaser.GameObjects.Graphics, x: number, footY: number, facing: -1 | 1, state: GameState): void {
    const scared = ['REACTING', 'FLEEING', 'SCREAMING'].includes(state.wren.state);
    graphics.fillStyle(0x20232d, 1).fillEllipse(x, footY - 20, 74, 20);
    if (state.wren.state !== 'STREAMING') graphics.fillStyle(0x2a3040, 1).fillRect(x - 15, footY - 30, 11, 30).fillRect(x + 4, footY - 30, 11, 30);
    graphics.fillStyle(0x343c4d, 1).fillRoundedRect(x - 20, footY - 82, 40, 58, 10);
    graphics.fillStyle(0xa76c50, 1).fillCircle(x, footY - 98, 19);
    graphics.fillStyle(0x25202a, 1).fillEllipse(x - 2, footY - 112, 36, 22);
    graphics.fillStyle(0xd3c4b1, 1).fillRoundedRect(x - 25, footY - 73, 50, 18, 6);
    graphics.lineStyle(3, 0xb8a98f, 0.9).strokeCircle(x + facing * 11, footY - 100, 6);
    graphics.lineStyle(scared ? 3 : 2, scared ? 0xe8b7aa : 0x5c4035, 0.9).lineBetween(x + facing * 8, footY - 90, x + facing * 13, footY - (scared ? 84 : 88));
    if (state.wren.state === 'STREAMING' && state.wren.room === 'studio') {
      graphics.fillStyle(0x7b5140, 1).fillRoundedRect(x - 33, footY - 37, 66, 24, 6);
    }
  }

  private drawFeed(graphics: Phaser.GameObjects.Graphics, state: GameState): void {
    graphics.fillStyle(0x11131b, 1).fillRect(1440, 0, 480, 270);
    graphics.fillStyle(0x292435, 1).fillRect(1450, 10, 460, 250);
    graphics.fillStyle(VIOLET, 0.14).fillEllipse(1680, 100, 340, 160);
    graphics.lineStyle(2, 0x9c8cc0, 0.6).strokeRect(1450, 10, 460, 250);
    if (state.ending?.phase === 'windup') {
      this.feedLabel.setPosition(1468, 20).setText('TERRIFIED').setVisible(true);
      graphics.fillStyle(0x09090d, 0.75).fillRect(1450, 10, 460, 250);
      this.drawHush(graphics, 1790, 258, 90 + 140 * (1 - state.ending.remainingMs / SCREAM_WINDUP_MS), 0.95);
      graphics.fillStyle(0x5f4338, 1).fillCircle(1680, 124, 62);
      graphics.lineStyle(4, 0x8f887f, 0.9).strokeCircle(1656, 120, 17).strokeCircle(1704, 120, 17);
      return;
    }
    if (state.ending?.phase === 'scream' || state.wren.state === 'SCREAMING') {
      this.feedLabel.setVisible(false);
      graphics.fillStyle(0x09090d, 0.9).fillRect(1450, 10, 460, 250);
      graphics.fillStyle(0xa76c50, 1).fillCircle(1680, 126, 76);
      graphics.fillStyle(0x131219, 1).fillEllipse(1680, 117, 128, 93);
      graphics.lineStyle(5, 0xc9bdd6, 1).strokeCircle(1650, 112, 24).strokeCircle(1710, 112, 24);
      graphics.fillStyle(0x0b0d14, 1).fillEllipse(1680, 160, 54, 70);
      return;
    }
    const atDesk = state.wren.room === 'studio' && state.wren.x < 260 && !state.wren.movement;
    if (atDesk) {
      const expression = state.wren.state === 'SIGNING_OFF' ? 'SIGNING OFF' : state.wren.state === 'REACTING' ? 'STARTLED' : state.suspicion >= 50 && state.tier <= 1 ? 'SCEPTICAL' : ['NEUTRAL', 'UNEASY', 'FRIGHTENED', 'TERRIFIED'][state.tier];
      this.feedLabel.setPosition(1468, 20).setText(expression).setVisible(true);
      graphics.fillStyle(0xa76c50, 1).fillCircle(1680, 124, 62);
      graphics.fillStyle(0x24202a, 1).fillEllipse(1680, 84, 126, 58);
      graphics.lineStyle(4, 0xe4d9ca, 0.95).strokeCircle(1656, 120, 17).strokeCircle(1704, 120, 17);
      graphics.lineStyle(3, 0x251f22, 0.9).lineBetween(1648, 120, 1664, 120).lineBetween(1696, 120, 1712, 120);
      graphics.lineStyle(3, expression === 'STARTLED' ? 0xf0d5c3 : 0x563d35, 1).lineBetween(1669, 148, 1691, expression === 'STARTLED' ? 160 : 150);
      graphics.fillStyle(0x7f5141, 1).fillRoundedRect(1615, 190, 130, 64, 22);
      graphics.fillStyle(0x413450, 1).fillRect(1470, 215, 54, 24);
    } else {
      this.feedLabel.setPosition(1567, 115).setText('EMPTY CHAIR').setVisible(true);
      graphics.fillStyle(0x211f2a, 1).fillRoundedRect(1600, 82, 160, 140, 32);
      graphics.fillStyle(0x12141c, 1).fillRect(1570, 212, 220, 25);
      graphics.lineStyle(2, 0x887d94, 0.6).strokeRoundedRect(1600, 82, 160, 140, 32);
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
