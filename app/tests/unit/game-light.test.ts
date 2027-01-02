import { describe, expect, it } from 'vitest';
import { FLICKER_MS, flickerDip, staticAlpha, vignetteAlpha } from '../../src/game/light';

function dips(reduced: boolean): number[] {
  const peaks: number[] = [];
  for (let at = 1; at < FLICKER_MS; at += 1) {
    const here = flickerDip(at, reduced);
    if (here > 0.5 && here >= flickerDip(at - 1, reduced) && here > flickerDip(at + 1, reduced)) peaks.push(at);
  }
  return peaks;
}

describe('visual comfort', () => {
  it('flickers 3 times in 1.5 s, never more than 3 in any second', () => {
    const peaks = dips(false);
    expect(peaks).toHaveLength(3);
    for (const start of peaks) expect(peaks.filter((at) => at >= start && at < start + 1000).length).toBeLessThanOrEqual(3);
  });

  it('fades only once with reduced flashing', () => {
    expect(dips(true)).toHaveLength(1);
  });

  it('leaves the lamp steady before and after', () => {
    expect([flickerDip(-1, false), flickerDip(FLICKER_MS, false)]).toEqual([0, 0]);
  });

  it('keeps the house and the feed readable at full Dread', () => {
    expect(vignetteAlpha(100)).toBeLessThanOrEqual(0.65);
    expect(vignetteAlpha(100)).toBeGreaterThan(vignetteAlpha(0));
    expect(staticAlpha(100, 0)).toBeLessThanOrEqual(0.36);
    expect(staticAlpha(0, 5000)).toBeCloseTo(0.04);
  });
});
