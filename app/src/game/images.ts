import type Phaser from 'phaser';
import { ASSETS, type AssetId } from '../assets/manifest';

type ImageId = { [Id in AssetId]: (typeof ASSETS)[Id] extends { kind: 'image' } ? Id : never }[AssetId];

/** Pictures the night draws in Phaser. Icons and the title picture are loaded by the page instead. */
export const STAGE_IMAGES = (Object.keys(ASSETS) as AssetId[]).filter((id): id is ImageId => /^(CHR|EXP|ENV|OBJ|VFX|UI_EMOTE)_/.test(id) && id !== 'ENV_MENU' && ASSETS[id].kind === 'image');

export function loadStageImages(scene: Phaser.Scene): void {
  scene.load.setBaseURL(import.meta.env.BASE_URL);
  for (const id of STAGE_IMAGES) {
    const { path, frameWidth, frameHeight } = ASSETS[id];
    scene.load.spritesheet(id, `assets/${path}`, { frameWidth, frameHeight });
  }
}
