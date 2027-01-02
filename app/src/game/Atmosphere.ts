import type Phaser from 'phaser';
import { ANCHORS } from '../data/anchors';
import { ROOMS } from '../data/rooms';
import type { GameState, RoomId } from '../sim/types';
import { staticAlpha, vignetteAlpha } from './light';
import { bakeAtmosphereTextures } from './proceduralTextures';

const ROOM_ORDER = Object.keys(ROOMS) as RoomId[];
const ADD = 1; // Phaser.BlendModes.ADD
const STATIC_FRAMES = 4;
const STATIC_FRAME_MS = 125;
const DEPTH = { light: 0.3, shade: 0.4, motes: 0.5, presence: 0.6, effects: 0.7, vignette: 0.95, feed: 1.5 };

interface Mote { image: Phaser.GameObjects.Image; room: RoomId; x: number; y: number; phase: number }

/** Light, smoke, dust and interference drawn over the house. It only reads state. */
export class Atmosphere {
  private readonly lamps: Record<RoomId, Phaser.GameObjects.Image>;
  private readonly shades: Record<RoomId, Phaser.GameObjects.Image>;
  private readonly monitor: Phaser.GameObjects.Image;
  private readonly smoke: Phaser.GameObjects.Image[];
  private readonly motes: Mote[];
  private readonly torch: Phaser.GameObjects.Image;
  private readonly torchRoom: Phaser.GameObjects.Graphics;
  private readonly vignette: Phaser.GameObjects.Image;
  private readonly feedStatic: Phaser.GameObjects.Image;
  private ageMs = 0;

  constructor(scene: Phaser.Scene) {
    bakeAtmosphereTextures(scene.textures);
    const lamps = {} as Record<RoomId, Phaser.GameObjects.Image>;
    const shades = {} as Record<RoomId, Phaser.GameObjects.Image>;
    for (const id of ROOM_ORDER) {
      const room = ROOMS[id];
      const lamp = ANCHORS[`${id}.light`];
      const glow = scene.add.image(lamp.x, lamp.y + 20, 'VFX_LIGHT_POOL').setBlendMode(ADD).setDepth(DEPTH.light);
      const size = Math.max(620, room.width * 1.1);
      glow.setDisplaySize(size, size);
      // Keep each lamp's light inside its own room.
      const mask = scene.make.graphics({}, false).fillStyle(0xffffff).fillRect(room.x + 4, room.y + 4, room.width - 8, room.height - 8);
      glow.setMask(mask.createGeometryMask());
      lamps[id] = glow;
      shades[id] = scene.add.image(room.x, room.y, `SHADE_${id}`).setOrigin(0).setDisplaySize(room.width, room.height).setDepth(DEPTH.shade);
    }
    this.lamps = lamps;
    this.shades = shades;
    this.monitor = scene.add.image(150, 285, 'VFX_MONITOR_GLOW').setBlendMode(ADD).setDepth(DEPTH.light).setDisplaySize(300, 300);
    this.smoke = [0, 1].map((index) => scene.add.image(0, 0, 'VFX_PRESENCE').setDepth(DEPTH.presence).setDisplaySize(250 - index * 70, 250 - index * 70));
    this.motes = ROOM_ORDER.flatMap((room, r) => Array.from({ length: Math.round(ROOMS[room].width / 90) }, (_, i) => ({
      image: scene.add.image(0, 0, 'VFX_MOTE').setBlendMode(ADD).setDepth(DEPTH.motes),
      room, x: ((i * 0.618 + r * 0.27) % 1), y: ((i * 0.382 + r * 0.41) % 1), phase: i * 1.7 + r,
    })));
    this.torch = scene.add.image(0, 0, 'VFX_TORCH').setBlendMode(ADD).setDepth(DEPTH.presence).setVisible(false);
    this.torchRoom = scene.make.graphics({}, false);
    this.torch.setMask(this.torchRoom.createGeometryMask());
    this.vignette = scene.add.image(0, 0, 'VFX_VIGNETTE').setOrigin(0).setDisplaySize(1440, 900).setDepth(DEPTH.vignette);
    this.feedStatic = scene.add.image(1440, 0, 'VFX_STATIC_0').setOrigin(0).setDisplaySize(480, 270).setDepth(DEPTH.feed);
    const start = ROOMS.studio;
    this.smoke.forEach((image) => image.setPosition(start.centerX, start.floorY - 150));
  }

  /** `dips` is how far each room's lamp has dimmed, from a flicker. `deltaMs` is 0 while paused. */
  update(state: GameState, deltaMs: number, dips: Partial<Record<RoomId, number>>, reducedFlashing: boolean, wren: { x: number; y: number }): void {
    this.ageMs += deltaMs;
    const age = this.ageMs;
    for (const id of ROOM_ORDER) {
      const lit = state.lights[id] ? 1 - (dips[id] ?? 0) : 0;
      this.lamps[id].setAlpha(0.95 * lit);
      this.shades[id].setAlpha(0.35 + 0.5 * lit);
    }
    this.monitor.setAlpha(state.outcome === 'signed_off' ? 0 : 0.6);

    const room = ROOMS[state.hushRoom];
    const glide = 1 - Math.exp(-deltaMs / 220);
    this.smoke.forEach((image, index) => {
      const targetX = room.centerX + Math.sin(age / 2600 + index * 2) * 26;
      const targetY = room.floorY - 165 + Math.sin(age / 1900 + index) * 12;
      image.setPosition(image.x + (targetX - image.x) * glide, image.y + (targetY - image.y) * glide);
      image.setRotation((index ? -1 : 1) * age / 5200).setAlpha(state.ending ? 0 : 0.6 + 0.35 * (state.presence / 100));
    });

    for (const mote of this.motes) {
      const bounds = ROOMS[mote.room];
      const drift = (mote.y + age / 60_000) % 1;
      mote.image.setPosition(bounds.x + 20 + mote.x * (bounds.width - 40) + Math.sin(age / 2400 + mote.phase) * 16, bounds.y + 50 + drift * 340);
      const fade = Math.sin(drift * Math.PI);
      mote.image.setAlpha(state.lights[mote.room] ? fade * 0.55 * (1 - (dips[mote.room] ?? 0)) : 0);
    }

    this.torch.setVisible(state.torch && !state.ending);
    if (this.torch.visible) {
      const walls = ROOMS[state.wren.room];
      this.torchRoom.clear().fillStyle(0xffffff).fillRect(walls.x + 4, walls.y + 4, walls.width - 8, walls.height - 8);
      const facing = state.wren.facing;
      this.torch.setOrigin(facing === 1 ? 0 : 1, 0.5).setFlipX(facing === -1).setPosition(wren.x + facing * 42, wren.y - 130).setAlpha(0.75);
    }

    this.vignette.setAlpha(vignetteAlpha(state.dread));
    const sinceScare = state.lastPerceivedAbility === null ? Infinity : state.clockMs - state.lastPerceivedAtMs;
    const frame = reducedFlashing ? 0 : Math.floor(age / STATIC_FRAME_MS) % STATIC_FRAMES;
    this.feedStatic.setTexture(`VFX_STATIC_${frame}`).setDisplaySize(480, 270).setAlpha(staticAlpha(state.dread, reducedFlashing ? Infinity : sinceScare));
  }
}
