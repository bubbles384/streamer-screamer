import { DREAD_EARLY_CAP, DREAD_MAX, SUSPICION_MAX, UNPERCEIVED_BELOW } from '../data/balance';
import { calculateGains, calculatePerception } from './formulas';
import { latchTier, updateObjectives } from './objectives';
import type { GameState, Stimulus, SimEvent } from './types';

export interface PerceivedStimulus extends Stimulus {
  perception: number;
  dreadGain: number;
  suspicionGain: number;
}

export function resolvePerception(state: GameState, stimulus: Stimulus, events: SimEvent[], globalView = false): PerceivedStimulus | null {
  const perception = globalView ? 1 : calculatePerception(state.wren.room, stimulus.room, stimulus.noise);
  if (perception < UNPERCEIVED_BELOW) return null;

  const pairKey = `${stimulus.room}.${stimulus.ability}` as const;
  const pair = state.novelty[pairKey] ?? { uses: 0, lastUsedAtMs: state.clockMs };
  const sinceLastEventMs = state.lastPerceivedAbility === null ? null : state.clockMs - state.lastPerceivedAtMs;
  const gains = calculateGains({
    ability: stimulus.ability,
    perception,
    priorUses: pair.uses,
    sinceLastEventMs,
    lastAbility: state.lastPerceivedAbility,
    dark: !state.lights[state.wren.room],
    witnessed: stimulus.ability === 'nudge' && perception === 1,
    dreadBefore: state.dread,
  });

  const dreadBefore = state.dread;
  const suspicionBefore = state.suspicion;
  const dreadLimit = state.objectives.investigateCount < 3 ? DREAD_EARLY_CAP : DREAD_MAX;
  state.dread = Math.min(dreadLimit, state.dread + gains.dread);
  state.suspicion = Math.min(SUSPICION_MAX, state.suspicion + gains.suspicion);
  state.novelty[pairKey] = { uses: pair.uses + 1, lastUsedAtMs: state.clockMs };
  state.lastPerceivedAtMs = state.clockMs;
  state.lastPerceivedAbility = stimulus.ability;
  state.lastEventRoom = stimulus.room;

  events.push({
    type: 'perceived',
    ability: stimulus.ability,
    room: stimulus.room,
    perception,
    dreadGain: state.dread - dreadBefore,
    suspicionGain: state.suspicion - suspicionBefore,
    dread: state.dread,
    suspicion: state.suspicion,
    novelty: gains.novelty,
    pacing: gains.pacing,
    darkness: gains.darkness,
    repeat: gains.repeat,
    fear: gains.fear,
  });

  if (!state.warnings.suspicion50 && state.suspicion >= 50) {
    state.warnings.suspicion50 = true;
    events.push({ type: 'line', lineId: 'suspicion-50' });
  }
  if (!state.warnings.suspicion75 && state.suspicion >= 75) {
    state.warnings.suspicion75 = true;
    events.push({ type: 'line', lineId: 'suspicion-75' });
  }

  latchTier(state, events);
  updateObjectives(state, events);
  return { ...stimulus, perception, dreadGain: state.dread - dreadBefore, suspicionGain: state.suspicion - suspicionBefore };
}
