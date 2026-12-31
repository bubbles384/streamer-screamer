import { NIGHT_LIMIT_MS, SCREAM_DURATION_MS, SCREAM_WINDUP_MS } from '../data/balance';
import type { GameState, SimEvent, StreamerState } from './types';

function setState(state: GameState, next: StreamerState, events: SimEvent[]): void {
  if (state.wren.state === next) return;
  const from = state.wren.state;
  state.wren.state = next;
  events.push({ type: 'streamerState', from, to: next });
}

export function advanceEnding(state: GameState, events: SimEvent[]): void {
  if (!state.ending) return;
  state.ending.remainingMs -= 50;
  if (state.ending.remainingMs > 0) return;

  if (state.ending.phase === 'windup') {
    state.ending = { phase: 'scream', remainingMs: SCREAM_DURATION_MS };
    return;
  }

  state.ending = null;
  state.outcome = 'clipped';
  state.objectives.screamLanded = true;
  events.push({ type: 'objectiveComplete', objective: 3 });
  events.push({ type: 'ended', outcome: 'clipped' });
}

export function beginScream(state: GameState, events: SimEvent[]): void {
  state.ending = { phase: 'windup', remainingMs: SCREAM_WINDUP_MS };
  for (const room of Object.keys(state.lights) as Array<keyof typeof state.lights>) {
    if (state.lights[room]) events.push({ type: 'lightChanged', room, on: false });
    state.lights[room] = false;
    state.blackoutMs[room] = 0;
  }
  setState(state, 'SCREAMING', events);
  events.push({ type: 'screamStarted' });
}

export function checkEndings(state: GameState, events: SimEvent[]): void {
  if (state.outcome || state.ending) return;

  if (state.suspicion >= 100) {
    setState(state, 'WALKING_OUT', events);
    state.outcome = 'walkout';
    events.push({ type: 'ended', outcome: 'walkout' });
    return;
  }

  if (state.clockMs >= NIGHT_LIMIT_MS) {
    setState(state, 'SIGNING_OFF', events);
    state.outcome = 'signed_off';
    events.push({ type: 'ended', outcome: 'signed_off' });
  }
}

export function winRank(state: GameState): 'A' | 'B' | 'C' {
  const fast = state.clockMs <= 360_000;
  const discreet = state.peakSuspicion < 50;
  if (fast && discreet) return 'A';
  if (fast || discreet) return 'B';
  return 'C';
}
