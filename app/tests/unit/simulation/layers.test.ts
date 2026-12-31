import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../../src/sim/createState';
import { readyCombo } from '../../../src/sim/layers';
import { step } from '../../../src/sim/step';
import type { AbilityId, AnchorId, Command, GameState, RoomId, SimEvent } from '../../../src/sim/types';

function scene(room: RoomId, patch: Partial<GameState> = {}): GameState {
  const base = createInitialState(5);
  return { ...base, hushRoom: room, presence: 100, tier: 2, dread: 50, wren: { ...base.wren, room, x: room === 'studio' ? 180 : 1200 }, ...patch };
}

function run(state: GameState, milliseconds: number, commands: Command[] = []): { state: GameState; events: SimEvent[] } {
  const events: SimEvent[] = [];
  let current = state;
  for (let tick = 0; tick < milliseconds / 50; tick += 1) {
    const result = step(current, tick === 0 ? commands : []);
    current = result.state;
    events.push(...result.events);
  }
  return { state: current, events };
}

const use = (ability: AbilityId, anchor?: AnchorId): Command[] => [{ type: 'use', ability, ...(anchor ? { anchor } : {}) }];
const perceived = (events: SimEvent[]) => events.filter((event) => event.type === 'perceived');

describe('combos', () => {
  it('Lights Out: Whisper in the dark doubles Dread, ignores crowding and freezes her', () => {
    const dark = run(scene('studio'), 2000, use('blackout', 'studio.light')).state;
    expect(readyCombo(dark, 'whisper')).toBe('lightsOut');
    const result = run(dark, 50, use('whisper'));
    const hit = perceived(result.events)[0]!;
    expect(hit).toMatchObject({ combo: 'lightsOut', pacing: 1.3 });
    expect(hit.dreadGain).toBeCloseTo(4 * 1.3 * 1.25 * 2);
    expect(result.state.wren.state).toBe('REACTING');
    expect(result.state.wren.stateTimerMs).toBeGreaterThan(4800);
    expect(result.state.wren.pendingDecision).toMatchObject({ investigate: false, flee: false });
  });

  it('Lights Out fails once the light is back', () => {
    const dark = run(scene('studio'), 2000, use('blackout', 'studio.light')).state;
    expect(readyCombo({ ...dark, lights: { ...dark.lights, studio: true } }, 'whisper')).toBeNull();
  });

  it('Behind You: Apparition after a Knock in her room gives 1.5 times the Dread', () => {
    const knocked = run(scene('bathroom'), 1200, use('knock', 'bathroom.knock')).state;
    const hit = perceived(run(knocked, 50, use('apparition', 'bathroom.surface')).events)[0]!;
    expect(hit.combo).toBe('behindYou');
    expect(hit.dreadGain).toBeCloseTo(9.5 * 1.3 * 1.5);
  });

  it('Trick of the Light: a Nudge after a Flicker is not blamed on anyone', () => {
    const flickered = run(scene('studio'), 1200, use('flicker', 'studio.light')).state;
    const hit = perceived(run(flickered, 50, use('nudge', 'studio.nudge')).events)[0]!;
    expect(hit.combo).toBe('trickOfTheLight');
    expect(hit.dreadGain).toBeCloseTo(2.5 * 1.3 * 1.5);
    expect(hit.suspicionGain).toBeCloseTo(4 * 0.5);
  });

  it('needs 1 to 10 seconds, the same room, and no other scare in between', () => {
    const flickered = step(scene('studio'), use('flicker', 'studio.light')).state;
    expect(readyCombo(flickered, 'nudge')).toBeNull();
    const ready = { ...flickered, clockMs: flickered.clockMs + 1000 };
    expect(readyCombo(ready, 'nudge')).toBe('trickOfTheLight');
    expect(readyCombo({ ...ready, hushRoom: 'landing' }, 'nudge')).toBeNull();
    expect(readyCombo({ ...flickered, clockMs: flickered.clockMs + 10_050 }, 'nudge')).toBeNull();
    const interrupted = step(ready, use('whisper')).state;
    expect(readyCombo({ ...interrupted, clockMs: interrupted.clockMs + 1000 }, 'nudge')).toBeNull();
  });

  it('cannot be opened by a rushed scare', () => {
    const whispered = run(scene('studio'), 1000, use('whisper')).state;
    const rushed = run(whispered, 1200, use('flicker', 'studio.light')).state;
    expect(readyCombo(rushed, 'nudge')).toBeNull();
  });

  it('works once per room each night', () => {
    const flickered = run(scene('studio'), 1200, use('flicker', 'studio.light')).state;
    const after = run(flickered, 50, use('nudge', 'studio.nudge')).state;
    expect(after.combosUsed).toEqual(['studio.trickOfTheLight']);
    const again = { ...after, setup: { ability: 'flicker' as const, room: 'studio' as const, atMs: after.clockMs - 2000 } };
    expect(readyCombo(again, 'nudge')).toBeNull();
  });
});

describe('Wren fights back', () => {
  it('secures an overused object after inspecting its room, and only then', () => {
    let state = scene('bathroom', { tier: 1, dread: 40, anchorUses: { 'bathroom.knock': 1 } });
    const second = run(state, 50, use('knock', 'bathroom.knock'));
    expect(second.events).toContainEqual({ type: 'line', lineId: 'habit-notice' });
    expect(second.state.secured).toEqual([]);
    const inspected = run(second.state, 12_000);
    expect(inspected.events).toContainEqual({ type: 'secured', anchor: 'bathroom.knock' });
    state = { ...inspected.state, hushRoom: 'bathroom', cooldowns: { ...inspected.state.cooldowns, knock: 0 } };
    const presence = state.presence;
    const refused = step(state, use('knock', 'bathroom.knock'));
    expect(refused.events).toContainEqual({ type: 'commandRejected', reason: 'secured', ability: 'knock' });
    expect(refused.state.presence).toBeGreaterThanOrEqual(presence);
  });

  it('does not secure an object used once', () => {
    const inspected = run(scene('bathroom', { tier: 1, dread: 40 }), 12_000, use('knock', 'bathroom.knock'));
    expect(inspected.state.objectives.investigatedRooms).toContain('bathroom');
    expect(inspected.state.secured).toEqual([]);
  });

  it('takes a torch after the third Blackout, which ends the darkness bonus and Lights Out', () => {
    const third = run(scene('studio', { blackoutsNoticed: 2 }), 1500, use('blackout', 'studio.light'));
    expect(third.events).toContainEqual({ type: 'torchTaken' });
    expect(third.state.torch).toBe(true);
    expect(readyCombo(third.state, 'whisper')).toBeNull();
    const later = { ...third.state, clockMs: third.state.clockMs + 5000 };
    expect(perceived(run(later, 50, use('whisper')).events)[0]).toMatchObject({ darkness: 1, combo: null });
  });
});
