import { MIN_VIEWPORT_HEIGHT, MIN_VIEWPORT_WIDTH, STAGE_HEIGHT, STAGE_WIDTH } from '../data/stage';

export { MIN_VIEWPORT_HEIGHT, MIN_VIEWPORT_WIDTH, STAGE_HEIGHT, STAGE_WIDTH } from '../data/stage';

export interface StageLayout {
  scale: number;
  offsetX: number;
  offsetY: number;
  supported: boolean;
}

export function getStageLayout(viewportWidth: number, viewportHeight: number): StageLayout {
  const scale = Math.min(viewportWidth / STAGE_WIDTH, viewportHeight / STAGE_HEIGHT);

  return {
    scale,
    offsetX: (viewportWidth - STAGE_WIDTH * scale) / 2,
    offsetY: (viewportHeight - STAGE_HEIGHT * scale) / 2,
    supported: viewportWidth >= MIN_VIEWPORT_WIDTH && viewportHeight >= MIN_VIEWPORT_HEIGHT,
  };
}
