import { roomDistance } from '../data/rooms';
import { DRIFT_MS_PER_HOP, TICK_MS } from '../data/balance';
import type { GameState, RoomId, SimEvent } from './types';

export function advanceDrift(state: GameState, events: SimEvent[]): void {
  if (!state.drift) return;
  state.drift.remainingMs = Math.max(0, state.drift.remainingMs - TICK_MS);
  if (state.drift.remainingMs > 0) return;
  const from = state.hushRoom;
  state.hushRoom = state.drift.to;
  state.drift = null;
  events.push({ type: 'drifted', from, to: state.hushRoom });
}

export function beginDrift(state: GameState, room: RoomId, events: SimEvent[]): boolean {
  if (state.drift) {
    events.push({ type: 'commandRejected', reason: 'drifting' });
    return false;
  }
  if (room === state.hushRoom) {
    events.push({ type: 'commandRejected', reason: 'target' });
    return false;
  }
  state.drift = { to: room, remainingMs: DRIFT_MS_PER_HOP * roomDistance(state.hushRoom, room) };
  return true;
}
