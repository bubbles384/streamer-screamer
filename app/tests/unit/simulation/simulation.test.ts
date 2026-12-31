import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../../src/sim/createState';
import { winRank } from '../../../src/sim/endings';
import { registerInvestigation } from '../../../src/sim/objectives';
import { screamFailure, step } from '../../../src/sim/step';
import type { GameState, RoomId } from '../../../src/sim/types';

function advance(state: GameState, milliseconds: number, commands: Parameters<typeof step>[1] = []) {
  let current = state;
  const events = [] as ReturnType<typeof step>['events'];
  const ticks = Math.ceil(milliseconds / 50);
  for (let i = 0; i < ticks; i += 1) {
    const result = step(current, i === 0 ? commands : []);
    current = result.state;
    events.push(...result.events);
  }
  return { state: current, events };
}

function placeWren(state: GameState, room: RoomId, x?: number): GameState {
  return {
    ...state,
    wren: { ...state.wren, room, x: x ?? (room === 'studio' ? 180 : 300), movement: null, state: 'STREAMING', stateTimerMs: 0 },
  };
}

describe('night state and abilities', () => {
  it('starts with the GDD values and is deterministic for a seed', () => {
    const first = createInitialState(42);
    expect(first.presence).toBe(50);
    expect(first.dread).toBe(0);
    expect(first.suspicion).toBe(0);
    expect(first.wren.state).toBe('STREAMING');
    expect(step(first).state).toEqual(step(createInitialState(42)).state);
  });

  it('spends Presence and starts cooldown even when an event is not perceived', () => {
    const state = placeWren(createInitialState(2), 'bathroom');
    const result = step(state, [{ type: 'use', ability: 'flicker', anchor: 'studio.light' }]);
    expect(result.state.presence).toBeCloseTo(35.075);
    expect(result.state.cooldowns.flicker).toBe(10_000);
    expect(result.events.some((event) => event.type === 'perceived')).toBe(false);
  });

  it('rejects actions while drifting and on cooldown without spending Presence', () => {
    const driftStart = step(createInitialState(), [{ type: 'drift', room: 'landing' }]).state;
    const rejected = step(driftStart, [{ type: 'use', ability: 'knock', anchor: 'studio.knock' }]);
    expect(rejected.events).toContainEqual({ type: 'commandRejected', reason: 'drifting', ability: 'knock' });
    expect(rejected.state.presence).toBeCloseTo(driftStart.presence + 0.075);
  });

  it('drifts exactly one connected room per second and lets Presence regenerate during travel', () => {
    const start = createInitialState();
    const began = step(start, [{ type: 'drift', room: 'landing' }]).state;
    expect(began.hushRoom).toBe('studio');
    expect(began.drift?.remainingMs).toBe(1000);
    const arrived = advance(began, 1000).state;
    expect(arrived.hushRoom).toBe('landing');
    expect(arrived.drift).toBeNull();
    expect(arrived.presence).toBeGreaterThan(50);
  });

  it('applies first-use Dread and Suspicion, and the Dread cap before objective 2', () => {
    const initial = { ...placeWren(createInitialState(3), 'landing', 700), hushRoom: 'landing' as const };
    const gain = step(initial, [{ type: 'use', ability: 'knock', anchor: 'landing.knock' }]);
    const perceived = gain.events.find((event) => event.type === 'perceived');
    expect(perceived?.dread).toBeCloseTo(3.5);
    expect(perceived?.suspicion).toBeCloseTo(4);

    const capped = { ...initial, dread: 73, tier: 2 as const };
    const capResult = step(capped, [{ type: 'use', ability: 'knock', anchor: 'landing.knock' }]);
    expect(capResult.state.dread).toBeLessThanOrEqual(74);
    expect(capResult.state.tier).toBe(2);
  });

  it('only allows Blackout after tier 1 and restores light after 40 seconds', () => {
    const locked = step(createInitialState(), [{ type: 'use', ability: 'blackout', anchor: 'studio.light' }]);
    expect(locked.events).toContainEqual({ type: 'commandRejected', reason: 'locked', ability: 'blackout' });

    let state = { ...createInitialState(), dread: 50, tier: 2 as const, presence: 100 };
    const blackout = step(state, [{ type: 'use', ability: 'blackout', anchor: 'studio.light' }]);
    state = blackout.state;
    expect(state.lights.studio).toBe(false);
    expect(state.blackoutMs.studio).toBe(40_000);
    state = advance(state, 40_000).state;
    expect(state.lights.studio).toBe(true);
  });

  it('rejects Flicker and Blackout while their room light is off', () => {
    const darkStudio = { ...createInitialState(), lights: { ...createInitialState().lights, studio: false }, presence: 100 };
    expect(step(darkStudio, [{ type: 'use', ability: 'flicker', anchor: 'studio.light' }]).events)
      .toContainEqual({ type: 'commandRejected', reason: 'light_off', ability: 'flicker' });
    const tierOne = { ...darkStudio, dread: 40, tier: 1 as const };
    expect(step(tierOne, [{ type: 'use', ability: 'blackout', anchor: 'studio.light' }]).events)
      .toContainEqual({ type: 'commandRejected', reason: 'light_off', ability: 'blackout' });
  });

  it('delays the webcam apparition by three seconds and perceives it wherever Wren is then', () => {
    let state = { ...placeWren(createInitialState(), 'studio', 180), dread: 55, tier: 2 as const, presence: 100 };
    const used = step(state, [{ type: 'use', ability: 'apparition', anchor: 'studio.surface' }]);
    expect(used.events.some((event) => event.type === 'perceived')).toBe(false);
    state = placeWren(advance(used.state, 2950).state, 'kitchen', 1050);
    const resolved = step(state);
    expect(resolved.events.some((event) => event.type === 'perceived' && event.ability === 'apparition')).toBe(true);
  });

  it('does not allow a mirror apparition unless Wren is in that room', () => {
    const state = { ...createInitialState(), hushRoom: 'bathroom' as const, dread: 55, tier: 2 as const, presence: 100 };
    expect(step(state, [{ type: 'use', ability: 'apparition', anchor: 'bathroom.surface' }]).events)
      .toContainEqual({ type: 'commandRejected', reason: 'target', ability: 'apparition' });
  });

  it('decays meters after their separate quiet delays and respects the latched tier floor', () => {
    const start = {
      ...createInitialState(),
      clockMs: 8000,
      dread: 30,
      suspicion: 10,
      tier: 1 as const,
      lastPerceivedAtMs: 0,
    };
    const atEight = step(start).state;
    expect(atEight.dread).toBeCloseTo(29.98);
    expect(atEight.suspicion).toBe(10);
    const atTen = advance(atEight, 2000).state;
    expect(atTen.dread).toBeGreaterThanOrEqual(20);
    expect(atTen.suspicion).toBeLessThan(10);
    expect(atTen.tier).toBe(1);
  });
});

describe('Wren, objectives and endings', () => {
  it('investigates the Landing after a perceived Landing Knock at tier 0', () => {
    const state = { ...placeWren(createInitialState(4), 'landing', 700), hushRoom: 'landing' as const };
    const knock = step(state, [{ type: 'use', ability: 'knock', anchor: 'landing.knock' }]);
    const arrived = advance(knock.state, 30_000);
    expect(arrived.state.objectives.investigatedRooms).toContain('landing');
  });

  it('starts the finale only when all five Scream conditions hold', () => {
    const base = placeWren(createInitialState(), 'studio', 180);
    const locked = step(base, [{ type: 'use', ability: 'scream' }]);
    expect(locked.events).toContainEqual({ type: 'commandRejected', reason: 'dread', ability: 'scream' });

    const ready = {
      ...base,
      dread: 82,
      tier: 3 as const,
      presence: 80,
      objectives: { ...base.objectives, investigateCount: 3, investigatedRooms: ['landing', 'bathroom', 'living'] as RoomId[] },
    };
    const started = step(ready, [{ type: 'use', ability: 'scream' }]);
    expect(started.state.ending?.phase).toBe('windup');
    expect(Object.values(started.state.lights).every((on) => !on)).toBe(true);
    expect(step(started.state, [{ type: 'use', ability: 'nudge', anchor: 'studio.nudge' }]).events).toEqual([]);
    expect(advance(started.state, 5500).state.outcome).toBe('clipped');
  });

  it('reports the first unmet Scream condition in GDD order', () => {
    const ready = {
      ...placeWren(createInitialState(), 'studio', 180),
      dread: 82,
      tier: 3 as const,
      presence: 80,
      objectives: { unsettled: true, investigateCount: 3, investigatedRooms: ['landing', 'bathroom', 'living'] as RoomId[], screamLanded: false },
    };
    const cases: Array<{ patch: Partial<GameState>; reason: string }> = [
      { patch: { dread: 79 }, reason: 'dread' },
      { patch: { objectives: { ...ready.objectives, investigateCount: 2 } }, reason: 'objective' },
      { patch: { hushRoom: 'landing' }, reason: 'room' },
      { patch: { wren: { ...ready.wren, state: 'REACTING' } }, reason: 'streamer' },
      { patch: { presence: 59 }, reason: 'presence' },
    ];
    for (const entry of cases) {
      expect(screamFailure({ ...ready, ...entry.patch } as GameState)).toBe(entry.reason);
    }
  });

  it('walks out at 100 Suspicion before the 10 minute sign-off check', () => {
    const state = {
      ...placeWren(createInitialState(), 'studio', 180),
      clockMs: 599_950,
      suspicion: 99.9,
      lastPerceivedAtMs: 599_950,
      presence: 100,
    };
    const result = step(state, [{ type: 'use', ability: 'whisper' }]);
    expect(result.state.outcome).toBe('walkout');
  });

  it('signs off at ten minutes when no Scream is in progress', () => {
    const state = { ...createInitialState(), clockMs: 599_950 };
    expect(step(state).state.outcome).toBe('signed_off');
  });

  it('clamps meters, latches tiers, and gives identical runs for equal seeds', () => {
    const initial = { ...createInitialState(99), dread: 77, tier: 3 as const, suspicion: 99.9, presence: 100 };
    const first = advance(initial, 120_000);
    const second = advance(initial, 120_000);
    expect(first.state).toEqual(second.state);
    expect(first.state.dread).toBeGreaterThanOrEqual(60);
    expect(first.state.suspicion).toBeLessThanOrEqual(100);
    expect(first.state.presence).toBeLessThanOrEqual(100);
    expect(first.state.tier).toBe(3);
  });

  it('tracks three distinct non-Studio investigation rooms, ignoring repeats and the Studio', () => {
    const state = createInitialState();
    const events = [] as ReturnType<typeof step>['events'];
    registerInvestigation(state, 'studio', events);
    registerInvestigation(state, 'landing', events);
    registerInvestigation(state, 'landing', events);
    registerInvestigation(state, 'bathroom', events);
    expect(state.objectives.investigateCount).toBe(2);
    registerInvestigation(state, 'kitchen', events);
    expect(state.objectives.investigateCount).toBe(3);
    expect(events).toContainEqual({ type: 'objectiveComplete', objective: 2 });
    expect(events.filter((event) => event.type === 'objectiveComplete' && event.objective === 2)).toHaveLength(1);
  });

  it('latches tiers, warns once at 50 and 75 Suspicion, and calculates the win rank', () => {
    const base = { ...placeWren(createInitialState(), 'studio', 180), suspicion: 49.5, presence: 100 };
    const first = step(base, [{ type: 'use', ability: 'knock', anchor: 'studio.knock' }]);
    expect(first.state.suspicion).toBeGreaterThanOrEqual(50);
    expect(first.events).toContainEqual({ type: 'line', lineId: 'suspicion-50' });
    const second = step({ ...first.state, suspicion: 74.9, wren: { ...first.state.wren, state: 'STREAMING', movement: null } }, [{ type: 'use', ability: 'whisper' }]);
    expect(second.events).toContainEqual({ type: 'line', lineId: 'suspicion-75' });
    expect(winRank({ ...createInitialState(), clockMs: 359_999, peakSuspicion: 49 })).toBe('A');
    expect(winRank({ ...createInitialState(), clockMs: 360_001, peakSuspicion: 49 })).toBe('B');
    expect(winRank({ ...createInitialState(), clockMs: 360_001, peakSuspicion: 50 })).toBe('C');
  });

  it('skips scheduled breaks at tier 3', () => {
    const state = { ...createInitialState(), clockMs: 149_950, dread: 75, tier: 3 as const, objectives: { ...createInitialState().objectives, investigateCount: 3 } };
    const result = step(state);
    expect(result.state.wren.state).toBe('STREAMING');
    expect(result.state.breaks.kitchenDone).toBe(true);
    expect(result.state.breaks.kitchenPending).toBe(false);
  });
});
