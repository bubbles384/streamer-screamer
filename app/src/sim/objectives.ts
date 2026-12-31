import { DREAD_TIERS } from '../data/abilities';
import { VIEWER_BASE, VIEWERS_PER_SQUARED_DREAD } from '../data/balance';
import type { GameState, RoomId, SimEvent } from './types';

export function updateObjectives(state: GameState, events: SimEvent[]): void {
  if (!state.objectives.unsettled && state.dread >= 30) {
    state.objectives.unsettled = true;
    events.push({ type: 'objectiveComplete', objective: 1 });
  }

  const viewers = VIEWER_BASE + Math.round(VIEWERS_PER_SQUARED_DREAD * state.dread ** 2);
  state.peakDread = Math.max(state.peakDread, state.dread);
  state.peakSuspicion = Math.max(state.peakSuspicion, state.suspicion);
  state.peakViewers = Math.max(state.peakViewers, viewers);
}

export function registerInvestigation(state: GameState, room: RoomId, events: SimEvent[]): void {
  if (room === 'studio' || state.objectives.investigatedRooms.includes(room)) return;
  state.objectives.investigatedRooms.push(room);
  state.objectives.investigateCount = state.objectives.investigatedRooms.length;
  if (state.objectives.investigateCount === 3) events.push({ type: 'objectiveComplete', objective: 2 });
}

export function latchTier(state: GameState, events: SimEvent[]): void {
  for (const definition of DREAD_TIERS) {
    if (definition.tier <= state.tier || state.dread < definition.at) continue;
    if (definition.tier === 3 && state.objectives.investigateCount < 3) continue;
    state.tier = definition.tier;
    if (definition.tier !== 0) events.push({ type: 'tierReached', tier: definition.tier });
  }
}

export function dreadFloor(state: GameState): number {
  return DREAD_TIERS[state.tier]!.floor;
}
