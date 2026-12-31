import { CROWDING_MS, DREAD_EARLY_CAP, DREAD_MAX, SUSPICION_MAX, UNPERCEIVED_BELOW } from '../data/balance';
import { COMBOS } from '../data/layers';
import { calculateGains, calculatePerception } from './formulas';
import { readyCombo, rememberScare } from './layers';
import { latchTier, updateObjectives } from './objectives';
import type { ComboId, GameState, Stimulus, SimEvent } from './types';

export interface PerceivedStimulus extends Stimulus {
  perception: number;
  dreadGain: number;
  suspicionGain: number;
  combo: ComboId | null;
}

export function resolvePerception(state: GameState, stimulus: Stimulus, events: SimEvent[], globalView = false): PerceivedStimulus | null {
  const perception = globalView ? 1 : calculatePerception(state.wren.room, stimulus.room, stimulus.noise);
  if (perception < UNPERCEIVED_BELOW) return null;

  const pairKey = `${stimulus.room}.${stimulus.ability}` as const;
  const pair = state.novelty[pairKey] ?? { uses: 0, lastUsedAtMs: state.clockMs };
  const combo = stimulus.room === state.hushRoom ? readyCombo(state, stimulus.ability) : null;
  const elapsedMs = state.lastPerceivedAbility === null ? null : state.clockMs - state.lastPerceivedAtMs;
  // A combo's second half is meant to be quick, so it is never treated as crowding.
  const sinceLastEventMs = combo && elapsedMs !== null ? Math.max(elapsedMs, CROWDING_MS) : elapsedMs;
  const gains = calculateGains({
    ability: stimulus.ability,
    perception,
    priorUses: pair.uses,
    sinceLastEventMs,
    lastAbility: state.lastPerceivedAbility,
    dark: !state.lights[state.wren.room] && !state.torch,
    comboDread: combo ? COMBOS[combo].dread : 1,
    witnessed: stimulus.ability === 'nudge' && perception === 1 && combo !== 'trickOfTheLight',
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
    combo,
  });

  if (!state.warnings.suspicion50 && state.suspicion >= 50) {
    state.warnings.suspicion50 = true;
    events.push({ type: 'line', lineId: 'suspicion-50' });
  }
  if (!state.warnings.suspicion75 && state.suspicion >= 75) {
    state.warnings.suspicion75 = true;
    events.push({ type: 'line', lineId: 'suspicion-75' });
  }

  rememberScare(state, stimulus, combo, gains.pacing < 1, events);
  latchTier(state, events);
  updateObjectives(state, events);
  return { ...stimulus, combo, perception, dreadGain: state.dread - dreadBefore, suspicionGain: state.suspicion - suspicionBefore };
}
