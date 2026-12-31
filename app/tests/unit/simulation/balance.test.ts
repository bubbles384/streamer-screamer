import { describe, expect, it } from 'vitest';
import { ANCHORS } from '../../../src/data/anchors';
import { ABILITY_RULES } from '../../../src/data/abilities';
import { roomDistance, shortestRoomRoute } from '../../../src/data/rooms';
import { createInitialState } from '../../../src/sim/createState';
import { calculatePerception } from '../../../src/sim/formulas';
import { step } from '../../../src/sim/step';
import type { Command, GameState, RoomId } from '../../../src/sim/types';

const ROUTE_ORDER: RoomId[] = ['landing', 'living', 'kitchen', 'bathroom'];
const TRAINING_ROOMS: RoomId[] = ['studio', 'landing', 'living', 'bathroom', 'kitchen'];
const TRAINING_ABILITIES = ['knock', 'whisper', 'nudge', 'flicker', 'blackout', 'apparition'] as const;

function nextHop(from: RoomId, to: RoomId): RoomId {
  return shortestRoomRoute(from, to)[1] ?? to;
}

function trainingChoice(state: GameState, rotationIndex: number, fixedRoom?: RoomId): { room: RoomId; ability: (typeof TRAINING_ABILITIES)[number]; anchor?: keyof typeof ANCHORS } | null {
  const startRoom = Math.floor(rotationIndex / TRAINING_ABILITIES.length) % TRAINING_ROOMS.length;
  const startAbility = rotationIndex % TRAINING_ABILITIES.length;
  const roomOrder = fixedRoom ? [fixedRoom] : TRAINING_ROOMS;
  for (let roomOffset = 0; roomOffset < roomOrder.length; roomOffset += 1) {
    const room = fixedRoom ?? roomOrder[(startRoom + roomOffset) % roomOrder.length]!;
    for (let abilityOffset = 0; abilityOffset < TRAINING_ABILITIES.length; abilityOffset += 1) {
      const ability = TRAINING_ABILITIES[(startAbility + abilityOffset) % TRAINING_ABILITIES.length]!;
      const rule = ABILITY_RULES[ability];
      const pairKey = `${room}.${ability}` as const;
      if (state.tier < rule.tier) continue;
      if (state.novelty[pairKey]?.uses) continue;
      if (state.cooldowns[ability] > 0 || state.presence < rule.presence) continue;
      if (calculatePerception(state.wren.room, room, rule.noise) < 0.1) continue;
      if ((ability === 'flicker' || ability === 'blackout') && !state.lights[room]) continue;
      if (ability === 'nudge' && room === state.wren.room) continue;
      let anchor: keyof typeof ANCHORS | undefined;
      if (ability === 'flicker' || ability === 'blackout') anchor = `${room}.light` as keyof typeof ANCHORS;
      else if (ability === 'nudge' || ability === 'knock') anchor = `${room}.${ability}` as keyof typeof ANCHORS;
      else if (ability === 'apparition') {
        if (room === 'landing' || state.wren.room !== room || state.wren.movement) continue;
        if (room === 'studio' && state.wren.state !== 'STREAMING') continue;
        anchor = `${room}.surface` as keyof typeof ANCHORS;
      }
      return anchor ? { room, ability, anchor } : { room, ability };
    }
  }
  return null;
}

function patientCommand(state: GameState, lastActionAtMs: number, rotationIndex: number): Command[] {
  if (state.drift) return [];

  if (state.objectives.investigateCount >= 3) {
    if (state.dread >= 80) {
      if (state.hushRoom !== 'studio') return [{ type: 'drift', room: nextHop(state.hushRoom, 'studio') }];
      if (state.wren.state === 'STREAMING' && state.presence >= 60) return [{ type: 'use', ability: 'scream' }];
      // Once Dread is high enough, conserve Presence and let her return to the desk.
      return [];
    }

    const targetRoom = state.wren.movement?.route.at(-1) ?? state.wren.room;
    const finish = trainingChoice(state, rotationIndex, targetRoom);
    if (!finish) return [];
    if (state.hushRoom !== targetRoom) return [{ type: 'drift', room: nextHop(state.hushRoom, targetRoom) }];
    if (state.clockMs - lastActionAtMs < 6_000) return [];
    if (finish.ability === 'whisper') return [{ type: 'use', ability: 'whisper' }];
    return [{ type: 'use', ability: finish.ability, anchor: finish.anchor }];
  }

  const goal = state.objectives.investigateCount < 3
    ? ROUTE_ORDER.find((room) => !state.objectives.investigatedRooms.includes(room)) ?? 'studio'
    : 'studio';
  const trainingAtDesk = state.objectives.investigateCount > 0
    && (state.tier === 0 || state.objectives.investigateCount >= 3);
  const training = trainingAtDesk ? trainingChoice(state, rotationIndex) : null;
  const targetRoom = training?.room ?? goal;
  if (trainingAtDesk && !training) return [];
  if (state.hushRoom !== targetRoom) return [{ type: 'drift', room: nextHop(state.hushRoom, targetRoom) }];

  if (state.clockMs - lastActionAtMs < 6_000) return [];

  if (state.hushRoom === 'studio' && state.tier >= 2 && state.wren.room === 'studio' && state.wren.state === 'STREAMING' && state.cooldowns.apparition === 0 && state.presence >= 35) {
    return [{ type: 'use', ability: 'apparition', anchor: 'studio.surface' }];
  }

  if (trainingAtDesk && training) {
    const { ability } = training;
    if (ability === 'whisper') return [{ type: 'use', ability }];
    return [{ type: 'use', ability, anchor: training.anchor }];
  }

  for (const ability of ['knock', 'whisper'] as const) {
    if (state.cooldowns[ability] > 0 || state.presence < (ability === 'knock' ? 20 : ability === 'nudge' ? 10 : 15)) continue;
    if (ability === 'whisper') return [{ type: 'use', ability }];
    return [{ type: 'use', ability, anchor: `${goal}.${ability}` as keyof typeof ANCHORS }];
  }
  return [];
}

function runPatient(seed: number): { state: GameState; actionCount: number; perceivedCount: number } {
  let state = createInitialState(seed);
  let lastActionAtMs = -5000;
  let rotationIndex = 0;
  let actionCount = 0;
  let perceivedCount = 0;
  for (let tick = 0; tick < 12_500 && !state.outcome; tick += 1) {
    const commands = patientCommand(state, lastActionAtMs, rotationIndex);
    const result = step(state, commands);
    if (commands.some((command) => command.type === 'use')) {
      lastActionAtMs = state.clockMs;
      rotationIndex += 1;
      actionCount += 1;
    }
    for (const event of result.events) {
      if (event.type === 'perceived') {
        perceivedCount += 1;
      }
    }
    state = result.state;
  }
  return { state, actionCount, perceivedCount };
}

describe('simulation balance baseline', () => {
  it('patient bot wins across the 40 deterministic baseline seeds', () => {
    const runs = Array.from({ length: 40 }, (_, index) => runPatient(index + 1));
    const failures = runs.flatMap((run, index) => run.state.outcome === 'clipped' ? [] : [{ seed: index + 1, outcome: run.state.outcome, clockMs: run.state.clockMs, dread: run.state.dread, suspicion: run.state.suspicion, count: run.state.objectives.investigateCount, presence: run.state.presence, actions: run.actionCount, perceived: run.perceivedCount }]);
    expect(failures).toEqual([]);
    expect(runs.every((run) => run.state.objectives.investigateCount >= 3)).toBe(true);
    expect(Math.max(...runs.map((run) => run.state.clockMs))).toBeLessThan(540_000);
  });

  it('idle play signs off and the impatient same-room spammer walks out', () => {
    let idle = createInitialState(1);
    for (let tick = 0; tick < 12_000 && !idle.outcome; tick += 1) idle = step(idle).state;
    expect(idle.outcome).toBe('signed_off');

    let spam = createInitialState(1);
    for (let tick = 0; tick < 3000 && !spam.outcome; tick += 1) {
      const ability = spam.cooldowns.nudge === 0 && spam.presence >= 10 ? 'nudge' : null;
      spam = step(spam, ability ? [{ type: 'use', ability, anchor: 'studio.nudge' }] : []).state;
    }
    expect(spam.outcome).toBe('walkout');
  });

  it('keeps room route distances consistent with the house tree', () => {
    expect(roomDistance('studio', 'kitchen')).toBe(3);
    expect(shortestRoomRoute('studio', 'kitchen')).toEqual(['studio', 'landing', 'living', 'kitchen']);
  });
});
