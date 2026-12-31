import { describe, expect, it } from 'vitest';
import { ABILITY_RULES } from '../../../src/data/abilities';
import { ROOMS } from '../../../src/data/rooms';
import { createInitialState } from '../../../src/sim/createState';
import { nextRandom } from '../../../src/sim/random';
import { step } from '../../../src/sim/step';
import type { AbilityId, AnchorId, Command, GameState, RoomId } from '../../../src/sim/types';

const ROOM_IDS = Object.keys(ROOMS) as RoomId[];
const ABILITY_IDS = Object.keys(ABILITY_RULES) as AbilityId[];

function randomNight(seed: number): GameState {
  let random = seed + 1000;
  const roll = () => {
    const next = nextRandom(random);
    random = next.state;
    return next.value;
  };
  const rate = 0.002 + 0.05 * roll();
  let state = createInitialState(seed);
  let ticks = 0;
  while (!state.outcome) {
    ticks += 1;
    if (ticks > 12_120) throw new Error(`seed ${seed} did not end`);
    const commands: Command[] = [];
    if (roll() < rate) {
      const ability = ABILITY_IDS[Math.floor(roll() * ABILITY_IDS.length)]!;
      const target = ABILITY_RULES[ability].target;
      if (roll() < 0.4) commands.push({ type: 'drift', room: ROOM_IDS[Math.floor(roll() * ROOM_IDS.length)]! });
      else if (target === 'room' || target === 'wren') commands.push({ type: 'use', ability });
      else commands.push({ type: 'use', ability, anchor: `${state.hushRoom}.${target}` as AnchorId });
    }
    const next = step(state, commands).state;
    const inRange = [next.presence, next.dread, next.suspicion].every((value) => value >= 0 && value <= 100);
    if (!inRange) throw new Error(`seed ${seed}: meter out of range`);
    if (next.tier < state.tier) throw new Error(`seed ${seed}: tier fell`);
    if (next.objectives.investigateCount < 3 && next.dread > 74) throw new Error(`seed ${seed}: Dread passed its cap`);
    if (Math.abs(next.wren.x - state.wren.x) > 13.01) throw new Error(`seed ${seed}: Wren jumped`);
    state = next;
  }
  return state;
}

describe('random play', () => {
  it('keeps every invariant and always ends', () => {
    for (let seed = 1; seed <= 40; seed += 1) expect(randomNight(seed).outcome).not.toBeNull();
  });

  it('repeats exactly for the same seed', () => {
    expect(randomNight(7)).toEqual(randomNight(7));
  });
});
