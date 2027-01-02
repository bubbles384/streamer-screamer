import type Phaser from 'phaser';
import { ASSETS, type AssetId } from '../assets/manifest';
import { ANCHORS } from '../data/anchors';
import { SCREAM_WINDUP_MS } from '../data/balance';
import { ROOMS } from '../data/rooms';
import type { AbilityId, AnchorId, GameState, RoomId } from '../sim/types';
import { frameAt, isAtDesk, wrenAnimation, wrenExpression } from './wrenPose';

const ROOM_ORDER = Object.keys(ROOMS) as RoomId[];
const ANCHOR_IDS = Object.keys(ANCHORS) as AnchorId[];
const DEPTH = { room: 0.01, prop: 0.05, secured: 0.07, apparition: 0.09, hush: 0.1, chair: 0.11, wren: 0.12, desk: 0.13, darkness: 0.2, litWren: 0.22, litDesk: 0.23, frame: 0.75, feed: 1.1, emote: 1.05 };
const FEED = { x: 1440, y: 0 };
const APPARITIONS: Partial<Record<AnchorId, AssetId>> = {
  'bathroom.surface': 'CHR_HUSH_MIRROR', 'kitchen.surface': 'CHR_HUSH_WINDOW', 'living.surface': 'CHR_HUSH_TV', 'studio.surface': 'CHR_HUSH_WEBCAM',
};
const SPEAK_MS = 1800;
const EMOTE_MS = 1100;

export interface ArtEffect { ability: AbilityId; room: RoomId; anchor?: AnchorId; ageMs: number }

const prop = (id: AnchorId) => `OBJ_${id.replace('.', '_').toUpperCase()}` as AssetId;

/** Every picture in the house and the feed. It only reads state. */
export class StageArt {
  private readonly props = {} as Record<AnchorId, Phaser.GameObjects.Image>;
  private readonly boards = {} as Record<AnchorId, Phaser.GameObjects.Image>;
  private readonly darkness = {} as Record<RoomId, Phaser.GameObjects.Rectangle>;
  private readonly apparition: Phaser.GameObjects.Image;
  private readonly hushStudio: Phaser.GameObjects.Image;
  private readonly desk: Phaser.GameObjects.Image;
  private readonly wren: Phaser.GameObjects.Image;
  private readonly emote: Phaser.GameObjects.Image;
  private readonly feedBack: Phaser.GameObjects.Image;
  private readonly feedChair: Phaser.GameObjects.Image;
  private readonly face: Phaser.GameObjects.Image;
  private readonly feedHush: Phaser.GameObjects.Image;
  private readonly feedScream: Phaser.GameObjects.Image;
  private sheet = '';
  private sheetAgeMs = 0;
  private endingAgeMs = 0;
  private speakingMs = 0;
  private emoteMs = 0;

  constructor(scene: Phaser.Scene) {
    const add = (id: AssetId, x: number, y: number, depth: number) => scene.add.image(x, y, id, 0).setDepth(depth);
    for (const id of ROOM_ORDER) {
      const room = ROOMS[id];
      add(`ENV_${id.toUpperCase()}` as AssetId, room.x, room.y, DEPTH.room).setOrigin(0);
      this.darkness[id] = scene.add.rectangle(room.x, room.y, room.width, room.height, 0x0b0d14).setOrigin(0).setDepth(DEPTH.darkness);
    }
    for (const id of ANCHOR_IDS) {
      const { x, y } = ANCHORS[id];
      this.props[id] = add(prop(id), x, y, DEPTH.prop);
      this.boards[id] = add('VFX_SECURED', x, y, DEPTH.secured).setVisible(false);
    }
    add('ENV_HOUSE_FRAME', 0, 0, DEPTH.frame).setOrigin(0);
    add('OBJ_STUDIO_CHAIR', 190, 320, DEPTH.chair);
    this.desk = add('OBJ_STUDIO_DESK', 150, 330, DEPTH.desk);
    this.apparition = add('CHR_HUSH_MIRROR', 0, 0, DEPTH.apparition).setVisible(false);
    this.hushStudio = add('CHR_HUSH_STUDIO', 268, 414, DEPTH.hush).setOrigin(0.5, 1).setVisible(false);
    this.wren = add('CHR_WREN_SIT', 0, 0, DEPTH.wren).setOrigin(0.5, 1);
    this.emote = add('UI_EMOTE_FEAR', 0, 0, DEPTH.emote).setVisible(false);
    const feed = (id: AssetId, order: number) => add(id, FEED.x, FEED.y, DEPTH.feed + order / 100).setOrigin(0);
    this.feedBack = feed('ENV_FEED_BG', 0);
    this.feedChair = feed('ENV_FEED_CHAIR', 1);
    this.face = feed('EXP_WREN_NEUTRAL', 2);
    // Above the face, so the apparition still shows if a portrait has its own background.
    this.feedHush = feed('CHR_HUSH_WEBCAM', 3);
    this.feedScream = feed('CHR_HUSH_SCREAM', 4);
  }

  reset(): void {
    this.speakingMs = 0;
    this.emoteMs = 0;
    this.sheet = '';
  }

  speak(): void {
    this.speakingMs = SPEAK_MS;
  }

  showEmote(kind: 'CURIOUS' | 'FEAR' | 'SUSPICIOUS'): void {
    this.emote.setTexture(`UI_EMOTE_${kind}`);
    this.emoteMs = EMOTE_MS;
  }

  /** `deltaMs` is 0 while paused. `wren` is her drawn foot position. */
  update(state: GameState, deltaMs: number, effects: ArtEffect[], dips: Partial<Record<RoomId, number>>, wren: { x: number; y: number; room: RoomId }): void {
    this.speakingMs = Math.max(0, this.speakingMs - deltaMs);
    this.emoteMs = Math.max(0, this.emoteMs - deltaMs);
    for (const id of ROOM_ORDER) this.darkness[id].setAlpha(state.lights[id] ? (dips[id] ?? 0) * 0.6 : 0.7);
    for (const id of ANCHOR_IDS) this.drawProp(id, state, effects, dips);
    this.drawApparition(state, effects);
    this.drawWren(state, deltaMs, wren);
    this.drawFeed(state, deltaMs);
  }

  private drawProp(id: AnchorId, state: GameState, effects: ArtEffect[], dips: Partial<Record<RoomId, number>>): void {
    const { x, y, kind, room } = ANCHORS[id];
    const image = this.props[id];
    const age = effects.find((effect) => effect.anchor === id)?.ageMs;
    let shift = 0;
    let tilt = 0;
    if (kind === 'light') image.setFrame(state.lights[room] && (dips[room] ?? 0) < 0.5 ? 0 : 1);
    else if (kind === 'nudge') {
      // A slide and a tilt that settles slightly off its starting point.
      const moved = (state.anchorUses[id] ?? 0) % 2 === 1 ? 1 : 0;
      const t = age === undefined ? 1 : Math.min(1, age / 400);
      shift = moved * 3 + Math.sin(t * Math.PI) * 6;
      tilt = moved * 1.5 + Math.sin(t * Math.PI * 2) * 4;
    } else if (kind === 'knock' && age !== undefined && age < 900) shift = Math.sin((age / 300) * Math.PI * 2) * 3 * (1 - (age % 300) / 300);
    image.setPosition(x + shift, y).setAngle(tilt);
    this.boards[id].setVisible(state.secured.includes(id));
  }

  private drawApparition(state: GameState, effects: ArtEffect[]): void {
    const effect = effects.find((entry) => entry.ability === 'apparition' && entry.anchor);
    const alpha = effect ? Math.min(1, effect.ageMs / 800) : 0;
    const inHouse = effect?.anchor && effect.anchor !== 'studio.surface';
    this.apparition.setVisible(Boolean(inHouse));
    if (inHouse && effect?.anchor) this.apparition.setTexture(APPARITIONS[effect.anchor]!).setPosition(ANCHORS[effect.anchor].x, ANCHORS[effect.anchor].y).setAlpha(alpha);
    this.feedHush.setVisible(Boolean(effect && !inHouse && !state.ending)).setAlpha(alpha);
  }

  private drawWren(state: GameState, deltaMs: number, place: { x: number; y: number; room: RoomId }): void {
    const animation = wrenAnimation(state);
    if (animation.sheet !== this.sheet) { this.sheet = animation.sheet; this.sheetAgeMs = 0; } else this.sheetAgeMs += deltaMs;
    // Wren stays visible in a dark room: she and the desk in front of her are drawn above the darkness, dimmed.
    const dark = !state.lights[place.room];
    const facing = isAtDesk(state) ? -1 : state.wren.facing;
    this.wren.setTexture(animation.sheet, frameAt(this.sheetAgeMs, ASSETS[animation.sheet].frames, animation.fps, animation.loop))
      .setPosition(place.x, place.y + 6).setFlipX(facing === -1).setDepth(dark ? DEPTH.litWren : DEPTH.wren).setTint(dark ? 0x7d86a6 : 0xffffff)
      .setVisible(!(state.outcome === 'walkout' && place.x >= 715));
    this.desk.setDepth(state.lights.studio ? DEPTH.desk : DEPTH.litDesk).setTint(state.lights.studio ? 0xffffff : 0x4d5268);
    this.emote.setVisible(this.emoteMs > 0).setPosition(place.x, place.y - (isAtDesk(state) ? 232 : 292)).setAlpha(Math.min(1, this.emoteMs / 300));
    this.hushStudio.setVisible(state.ending !== null);
    if (state.ending) this.hushStudio.setAlpha(state.ending.phase === 'windup' ? 0.85 * (1 - state.ending.remainingMs / SCREAM_WINDUP_MS) : 0.95);
  }

  private drawFeed(state: GameState, deltaMs: number): void {
    this.endingAgeMs = state.ending?.phase === 'scream' ? this.endingAgeMs + deltaMs : state.outcome === 'clipped' ? 9999 : 0;
    const expression = wrenExpression(state, this.speakingMs > 0);
    const finale = state.ending !== null || state.outcome === 'clipped';
    this.feedBack.setTint(finale ? 0x4a4658 : 0xffffff);
    this.feedChair.setVisible(expression === null);
    this.face.setVisible(expression !== null);
    if (expression === 'EXP_WREN_SCREAM') this.face.setTexture(expression, frameAt(this.endingAgeMs, ASSETS[expression].frames, 8, false));
    else if (expression) this.face.setTexture(expression, this.speakingMs > 0 && Math.floor(this.speakingMs / 160) % 2 ? 1 : 0);
    this.feedScream.setVisible(finale);
    if (state.ending?.phase === 'windup') this.feedScream.setFrame(0).setAlpha(0.8 * (1 - state.ending.remainingMs / SCREAM_WINDUP_MS));
    else if (finale) this.feedScream.setFrame(frameAt(this.endingAgeMs, ASSETS.CHR_HUSH_SCREAM.frames, 8, false)).setAlpha(1);
  }
}
