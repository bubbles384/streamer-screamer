import type Phaser from 'phaser';
import { ANCHORS } from '../data/anchors';
import { ROOMS } from '../data/rooms';
import type { RoomId } from '../sim/types';

/** Repeatable noise, so every visit draws the same textures. */
function noise(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

function bake(textures: Phaser.Textures.TextureManager, key: string, width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): void {
  if (textures.exists(key)) return;
  const texture = textures.createCanvas(key, width, height);
  if (!texture) return;
  draw(texture.context);
  texture.refresh();
}

function radial(context: CanvasRenderingContext2D, x: number, y: number, radius: number, stops: Array<[number, string]>): void {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, colour] of stops) gradient.addColorStop(at, colour);
  context.fillStyle = gradient;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
}

/** Draws the soft ST-FX effects from the Asset Bible in code, under their manifest IDs. */
export function bakeAtmosphereTextures(textures: Phaser.Textures.TextureManager): void {
  bake(textures, 'VFX_LIGHT_POOL', 512, 512, (context) => radial(context, 256, 256, 256, [
    [0, 'rgba(255,176,96,.5)'], [0.1, 'rgba(240,150,70,.5)'], [0.45, 'rgba(224,138,62,.24)'], [1, 'rgba(224,138,62,0)'],
  ]));
  bake(textures, 'VFX_MONITOR_GLOW', 512, 512, (context) => radial(context, 256, 256, 256, [
    [0, 'rgba(168,134,240,.6)'], [0.35, 'rgba(142,107,216,.25)'], [1, 'rgba(142,107,216,0)'],
  ]));
  bake(textures, 'VFX_MOTE', 16, 16, (context) => radial(context, 8, 8, 5, [[0, 'rgba(240,214,170,.9)'], [1, 'rgba(240,214,170,0)']]));
  bake(textures, 'VFX_VIGNETTE', 960, 540, (context) => {
    context.setTransform(1, 0, 0, 540 / 960, 0, 0);
    const gradient = context.createRadialGradient(480, 480, 300, 480, 480, 680);
    gradient.addColorStop(0, 'rgba(5,6,10,0)');
    gradient.addColorStop(1, 'rgba(5,6,10,1)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 960, 960);
  });
  bake(textures, 'VFX_TORCH', 320, 240, (context) => {
    context.filter = 'blur(7px)';
    const gradient = context.createLinearGradient(0, 0, 310, 0);
    gradient.addColorStop(0, 'rgba(255,236,190,.75)');
    gradient.addColorStop(1, 'rgba(255,226,170,0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(8, 112);
    context.lineTo(312, 20);
    context.lineTo(312, 220);
    context.lineTo(8, 128);
    context.fill();
  });
  bake(textures, 'VFX_PRESENCE', 256, 256, (context) => {
    const random = noise(41);
    context.filter = 'blur(5px)';
    context.lineCap = 'round';
    // Broken curls around an empty middle.
    for (let curl = 0; curl < 26; curl += 1) {
      const start = random() * Math.PI * 2;
      context.strokeStyle = `rgba(169,214,194,${0.1 + random() * 0.22})`;
      context.lineWidth = 4 + random() * 13;
      context.beginPath();
      for (let point = 0; point <= 14; point += 1) {
        const angle = start + point * 0.11;
        const radius = 48 + curl * 1.7 + point * (1 + random() * 0.8);
        const x = 128 + Math.cos(angle) * radius;
        const y = 128 + Math.sin(angle) * radius * 0.92;
        if (point === 0) context.moveTo(x, y); else context.lineTo(x, y);
      }
      context.stroke();
    }
  });
  for (let frame = 0; frame < 4; frame += 1) bake(textures, `VFX_STATIC_${frame}`, 480, 270, (context) => {
    const random = noise(97 + frame * 31);
    for (let y = 0; y < 270; y += 3) {
      context.fillStyle = `rgba(200,190,225,${random() * 0.35})`;
      context.fillRect(0, y, 480, 1);
    }
    for (let block = 0; block < 130; block += 1) {
      const shade = 90 + Math.floor(random() * 110);
      context.fillStyle = `rgba(${shade},${shade - 15},${shade + 25},${0.2 + random() * 0.4})`;
      context.fillRect(Math.floor(random() * 30) * 16, Math.floor(random() * 34) * 8, 16 * (1 + Math.floor(random() * 4)), 8);
    }
  });
  for (const id of Object.keys(ROOMS) as RoomId[]) {
    const room = ROOMS[id];
    const lamp = ANCHORS[`${id}.light`];
    // Shadow that gathers away from the lamp, so each room has one warm side.
    bake(textures, `SHADE_${id}`, room.width / 2, room.height / 2, (context) => radial(context, (lamp.x - room.x) / 2, (lamp.y - room.y) / 2 + 40, room.width * 0.48 + 60, [
      [0, 'rgba(8,10,18,0)'], [0.4, 'rgba(8,10,18,.16)'], [1, 'rgba(8,10,18,.72)'],
    ]));
  }
}
