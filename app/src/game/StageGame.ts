import Phaser from 'phaser';
import { STAGE_HEIGHT, STAGE_WIDTH } from '../data/stage';

class FoundationScene extends Phaser.Scene {
  constructor() {
    super('foundation');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0B0D14');
    this.add.rectangle(960, 540, 1920, 1080, 0x0b0d14).setDepth(-1);
    this.add.text(960, 492, 'STREAMER SCREAMER', {
      fontFamily: 'sans-serif',
      fontSize: '42px',
      color: '#E8E1D3',
      letterSpacing: 5,
    }).setOrigin(0.5);
    this.add.text(960, 552, 'M0 FOUNDATION', {
      fontFamily: 'sans-serif',
      fontSize: '20px',
      color: '#A9D6C2',
      letterSpacing: 3,
    }).setOrigin(0.5);
  }
}

export function createStageGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    backgroundColor: '#0B0D14',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [FoundationScene],
    banner: false,
    audio: { noAudio: true },
  });
}
