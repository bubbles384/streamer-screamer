import { describe, expect, it } from 'vitest';
import { CHAT_LINES } from '../../../src/data/chat';
import { ROOMS } from '../../../src/data/rooms';
import { createInitialState } from '../../../src/sim/createState';
import { step } from '../../../src/sim/step';
import type { Command, GameState, SimEvent } from '../../../src/sim/types';

const MAX_STEP_PX = 260 * 0.05 + 0.01;

/** Runs the night and checks on every tick that Wren moves continuously and is in the room containing her. */
function runChecked(start: GameState, ticks: number, commands: Command[] = []): { state: GameState; events: SimEvent[] } {
  let state = start;
  const events: SimEvent[] = [];
  for (let tick = 0; tick < ticks; tick += 1) {
    const result = step(state, tick === 0 ? commands : []);
    expect(Math.abs(result.state.wren.x - state.wren.x)).toBeLessThanOrEqual(MAX_STEP_PX);
    const room = ROOMS[result.state.wren.room];
    if (!result.state.wren.movement?.stairs) {
      expect(result.state.wren.x).toBeGreaterThanOrEqual(room.x);
      expect(result.state.wren.x).toBeLessThanOrEqual(room.x + room.width);
    }
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

describe('Wren movement', () => {
  it('walks to the Kitchen break and back without jumping', () => {
    const start = { ...createInitialState(3), clockMs: 149_950, lastPerceivedAtMs: 149_950 };
    const { state } = runChecked(start, 1400);
    expect(state.breaks.kitchenDone).toBe(true);
    expect(state.wren).toMatchObject({ state: 'STREAMING', room: 'studio', x: 180 });
  });

  it('reaches the Kitchen in walking time plus the stairs', () => {
    let state: GameState = { ...createInitialState(3), clockMs: 149_950, lastPerceivedAtMs: 149_950 };
    state = step(state).state;
    let ticks = 0;
    while (state.wren.movement) {
      state = step(state).state;
      ticks += 1;
    }
    // 180 to 800 upstairs, 2.5 s of stairs, 720 to 1120 downstairs, at 140 px/s.
    expect((ticks * 50) / 1000).toBeCloseTo(620 / 140 + 2.5 + 400 / 140, 0);
  });

  it('stays in the Landing until the stairs are finished', () => {
    let state: GameState = { ...createInitialState(3), clockMs: 149_950, lastPerceivedAtMs: 149_950 };
    let stairTicks = 0;
    for (let tick = 0; tick < 300; tick += 1) {
      state = step(state).state;
      if (!state.wren.movement?.stairs) continue;
      stairTicks += 1;
      expect(state.wren.room).toBe('landing');
    }
    expect(stairTicks).toBeGreaterThanOrEqual(49);
    expect(stairTicks).toBeLessThanOrEqual(50);
  });

  it('walks across the Studio to inspect something there', () => {
    const { events } = runChecked(createInitialState(3), 400, [{ type: 'use', ability: 'nudge', anchor: 'studio.nudge' }]);
    expect(events).toContainEqual({ type: 'investigationArrived', room: 'studio' });
  });
});

describe('decisions', () => {
  it('draws her with a Living Room Knock about half the time across neighbouring seeds', () => {
    let drawn = 0;
    for (let seed = 1; seed <= 200; seed += 1) {
      const state = { ...createInitialState(seed), hushRoom: 'living' as const };
      if (step(state, [{ type: 'use', ability: 'knock', anchor: 'living.knock' }]).state.wren.pendingDecision?.investigate) drawn += 1;
    }
    expect(drawn).toBeGreaterThan(70);
    expect(drawn).toBeLessThan(130);
  });

  it('never investigates at tier 3, even in the Studio', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const base = createInitialState(seed);
      const state: GameState = { ...base, tier: 3, dread: 78, objectives: { ...base.objectives, investigateCount: 3 } };
      expect(step(state, [{ type: 'use', ability: 'nudge', anchor: 'studio.nudge' }]).state.wren.pendingDecision?.investigate).toBe(false);
    }
  });
});

describe('drift and chat', () => {
  it('drifts to a distant room at one second per hop', () => {
    let state = step(createInitialState(), [{ type: 'drift', room: 'kitchen' }]).state;
    expect(state.drift?.remainingMs).toBe(3000);
    for (let tick = 0; tick < 59; tick += 1) state = step(state).state;
    expect(state.hushRoom).toBe('studio');
    expect(step(state).state.hushRoom).toBe('kitchen');
  });

  it('returns to ordinary chat once an event is old', () => {
    let state = step(createInitialState(), [{ type: 'use', ability: 'whisper' }]).state;
    const texts: string[] = [];
    while (state.clockMs < 140_000) {
      const result = step(state);
      state = result.state;
      if (state.clockMs < 60_000) continue;
      for (const event of result.events) if (event.type === 'chatMessage') texts.push(event.text);
    }
    expect(texts.length).toBeGreaterThan(0);
    expect(texts.every((text) => (CHAT_LINES[0] as readonly string[]).includes(text))).toBe(true);
  });
});
