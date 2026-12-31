import { describe, expect, it } from 'vitest';
import { calculateGains, calculatePerception, noveltyFactors, pacingFactor } from '../../../src/sim/formulas';

describe('perception', () => {
  it('uses full perception in Wren’s room and noise times hearing elsewhere', () => {
    expect(calculatePerception('landing', 'landing', 0.1)).toBe(1);
    expect(calculatePerception('studio', 'landing', 0.5)).toBe(0.4);
    expect(calculatePerception('bathroom', 'kitchen', 1)).toBe(0.45);
  });

  it('treats perception below 0.1 as unperceived', () => {
    expect(calculatePerception('bathroom', 'kitchen', 0.1)).toBeCloseTo(0.045);
  });
});

describe('novelty and pacing', () => {
  it('uses the four novelty and repeat steps', () => {
    expect(noveltyFactors(0)).toEqual({ dread: 1, suspicion: 1 });
    expect(noveltyFactors(1)).toEqual({ dread: 0.6, suspicion: 1.5 });
    expect(noveltyFactors(2)).toEqual({ dread: 0.3, suspicion: 2 });
    expect(noveltyFactors(3)).toEqual({ dread: 0.1, suspicion: 3 });
    expect(noveltyFactors(20)).toEqual({ dread: 0.1, suspicion: 3 });
  });

  it('checks crowding and build-up at the exact timing boundaries', () => {
    expect(pacingFactor(3999, 'knock', 'nudge')).toBe(0.5);
    expect(pacingFactor(4000, 'knock', 'nudge')).toBe(1.3);
    expect(pacingFactor(20_000, 'knock', 'nudge')).toBe(1.3);
    expect(pacingFactor(20_001, 'knock', 'nudge')).toBe(1);
    expect(pacingFactor(9000, 'knock', 'knock')).toBe(1);
  });
});

describe('Dread and Suspicion gain', () => {
  it('applies darkness, witnessed nudges, repeat and fear in the specified order', () => {
    expect(calculateGains({
      ability: 'nudge',
      perception: 1,
      priorUses: 0,
      sinceLastEventMs: 5000,
      lastAbility: 'knock',
      dark: true,
      witnessed: true,
      dreadBefore: 48,
    })).toEqual({ dread: 4.0625, suspicion: 3, pacing: 1.3, fear: 0.5, novelty: 1, repeat: 1, darkness: 1.25 });
  });

  it('uses max(perception, 0.5) for Suspicion while preserving reduced Dread at distance', () => {
    const gains = calculateGains({
      ability: 'nudge',
      perception: 0.04,
      priorUses: 0,
      sinceLastEventMs: null,
      lastAbility: null,
      dark: false,
      witnessed: false,
      dreadBefore: 0,
    });
    expect(gains.dread).toBe(0.1);
    expect(gains.suspicion).toBe(2);
  });
});
