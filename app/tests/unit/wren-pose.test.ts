import { describe, expect, it } from 'vitest';
import { ASSETS } from '../../src/assets/manifest';
import { frameAt, wrenAnimation, wrenExpression } from '../../src/game/wrenPose';
import { createInitialState } from '../../src/sim/createState';
import type { GameState, StreamerState } from '../../src/sim/types';

const at = (state: StreamerState, patch: Partial<GameState> = {}, away = false): GameState => {
  const base = createInitialState(1);
  return { ...base, ...patch, wren: { ...base.wren, state, ...(away ? { room: 'kitchen' as const, x: 1100 } : {}) } };
};
const moving = (purpose: 'flee' | 'investigate' | 'break', tier: 0 | 2): GameState => {
  const base = at('INVESTIGATING', { tier }, true);
  return { ...base, wren: { ...base.wren, movement: { route: ['kitchen', 'living'], targetX: 400, stairs: null, purpose } } };
};

describe('Wren pictures', () => {
  it('shows what she is doing in the house', () => {
    expect(wrenAnimation(at('STREAMING')).sheet).toBe('CHR_WREN_SIT');
    expect(wrenAnimation(at('REACTING')).sheet).toBe('CHR_WREN_SIT_STARTLE');
    expect(wrenAnimation(at('REACTING', {}, true)).sheet).toBe('CHR_WREN_STARTLE');
    expect(wrenAnimation(at('INVESTIGATING', {}, true)).sheet).toBe('CHR_WREN_INSPECT');
    expect(wrenAnimation(at('RESTORING', {}, true)).sheet).toBe('CHR_WREN_SWITCH');
    expect(wrenAnimation(at('ON_BREAK', {}, true)).sheet).toBe('CHR_WREN_IDLE');
    expect(wrenAnimation(moving('flee', 2)).sheet).toBe('CHR_WREN_RUN');
    expect(wrenAnimation(moving('investigate', 0)).sheet).toBe('CHR_WREN_SNEAK');
    expect(wrenAnimation(moving('break', 0)).sheet).toBe('CHR_WREN_WALK');
  });

  it('shows how she feels on the feed, and the empty chair when she leaves', () => {
    expect(wrenExpression(at('STREAMING'), false)).toBe('EXP_WREN_NEUTRAL');
    expect(wrenExpression(at('STREAMING'), true)).toBe('EXP_WREN_ENGAGED');
    expect(wrenExpression(at('STREAMING', { tier: 1 }), false)).toBe('EXP_WREN_UNEASY');
    expect(wrenExpression(at('STREAMING', { tier: 1, suspicion: 60 }), false)).toBe('EXP_WREN_SCEPTICAL');
    expect(wrenExpression(at('STREAMING', { tier: 3, suspicion: 60 }), false)).toBe('EXP_WREN_TERRIFIED');
    expect(wrenExpression(at('REACTING', { tier: 3 }), false)).toBe('EXP_WREN_STARTLED');
    expect(wrenExpression(at('ON_BREAK', {}, true), false)).toBeNull();
  });

  it('loops or holds the last frame', () => {
    expect([0, 250, 1000].map((ms) => frameAt(ms, 4, 4, true))).toEqual([0, 1, 0]);
    expect(frameAt(9000, ASSETS.CHR_WREN_SCREAM.frames, 10, false)).toBe(5);
  });
});
