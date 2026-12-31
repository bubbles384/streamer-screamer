import {
  DREAD_DECAY_DELAY_MS,
  DREAD_DECAY_PER_SECOND,
  DREAD_EARLY_CAP,
  DREAD_MAX,
  PRESENCE_DARK_REGEN_PER_SECOND,
  PRESENCE_MAX,
  PRESENCE_REGEN_PER_SECOND,
  SUSPICION_DECAY_DELAY_MS,
  SUSPICION_DECAY_PER_SECOND,
  SUSPICION_MAX,
  TICK_MS,
} from '../data/balance';
import { dreadFloor, latchTier, updateObjectives } from './objectives';
import type { GameState, RoomId, SimEvent } from './types';

const ROOMS: RoomId[] = ['studio', 'landing', 'bathroom', 'living', 'kitchen'];

export function advanceMeters(state: GameState, events: SimEvent[]): void {
  const regeneration = state.lights[state.hushRoom] ? PRESENCE_REGEN_PER_SECOND : PRESENCE_DARK_REGEN_PER_SECOND;
  state.presence = Math.min(PRESENCE_MAX, state.presence + (regeneration * TICK_MS) / 1000);

  for (const ability of Object.keys(state.cooldowns) as Array<keyof typeof state.cooldowns>) {
    state.cooldowns[ability] = Math.max(0, state.cooldowns[ability] - TICK_MS);
  }

  for (const room of ROOMS) {
    if (state.blackoutMs[room] <= 0) continue;
    state.blackoutMs[room] = Math.max(0, state.blackoutMs[room] - TICK_MS);
    if (state.blackoutMs[room] === 0 && !state.lights[room]) {
      state.lights[room] = true;
      events.push({ type: 'lightChanged', room, on: true });
    }
  }

  for (const pair of Object.values(state.novelty)) {
    if (!pair || pair.uses === 0) continue;
    const recovery = Math.floor((state.clockMs - pair.lastUsedAtMs) / 60_000);
    if (recovery > 0) {
      pair.uses = Math.max(0, pair.uses - recovery);
      pair.lastUsedAtMs += recovery * 60_000;
    }
  }

  if (state.clockMs - state.lastPerceivedAtMs >= DREAD_DECAY_DELAY_MS) {
    state.dread = Math.max(dreadFloor(state), state.dread - (DREAD_DECAY_PER_SECOND * TICK_MS) / 1000);
  }
  if (state.clockMs - state.lastPerceivedAtMs >= SUSPICION_DECAY_DELAY_MS) {
    state.suspicion = Math.max(0, state.suspicion - (SUSPICION_DECAY_PER_SECOND * TICK_MS) / 1000);
  }

  const dreadLimit = state.objectives.investigateCount < 3 ? DREAD_EARLY_CAP : DREAD_MAX;
  state.dread = Math.min(dreadLimit, Math.max(dreadFloor(state), state.dread));
  state.suspicion = Math.min(SUSPICION_MAX, Math.max(0, state.suspicion));
  latchTier(state, events);
  updateObjectives(state, events);
}
