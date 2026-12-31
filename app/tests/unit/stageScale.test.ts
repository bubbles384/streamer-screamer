import { describe, expect, it } from 'vitest';
import { getStageLayout } from '../../src/ui/stageScale';

describe('getStageLayout', () => {
  it('fits the whole stage and centers it in a wide viewport', () => {
    expect(getStageLayout(2560, 1080)).toEqual({
      scale: 1,
      offsetX: 320,
      offsetY: 0,
      supported: true,
    });
  });

  it('fits and centers the stage in a tall viewport', () => {
    expect(getStageLayout(1280, 900)).toEqual({
      scale: 2 / 3,
      offsetX: 0,
      offsetY: 90,
      supported: true,
    });
  });

  it('marks undersized and portrait viewports unsupported', () => {
    expect(getStageLayout(1279, 720).supported).toBe(false);
    expect(getStageLayout(800, 1200).supported).toBe(false);
  });
});
