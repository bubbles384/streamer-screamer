import { TICK_MS } from '../data/balance';
import { cloneGameState, createInitialState } from '../sim/createState';
import { screamFailure, step } from '../sim/step';
import { winRank } from '../sim/endings';
import { readyCombo } from '../sim/layers';
import type { AbilityId, Command, GameState, SimEvent } from '../sim/types';

type EventListener = (events: readonly SimEvent[], snapshot: GameState) => void;

export class GameSession {
  private current: GameState;
  private frameRemainderMs = 0;
  private queuedCommands: Command[] = [];
  private paused = false;
  private listeners = new Set<EventListener>();

  constructor(seed = 1) {
    this.current = createInitialState(seed);
  }

  start(seed = 1): void {
    this.current = createInitialState(seed);
    this.frameRemainderMs = 0;
    this.queuedCommands = [];
    this.paused = false;
    this.publish([]);
  }

  dispatch(command: Command): void {
    if (!this.paused && !this.current.outcome) this.queuedCommands.push(command);
  }

  advance(milliseconds: number): void {
    if (this.paused || this.current.outcome || milliseconds <= 0) return;
    this.frameRemainderMs += Math.min(milliseconds, 250);

    while (this.frameRemainderMs >= TICK_MS && !this.current.outcome) {
      const result = step(this.current, this.queuedCommands);
      this.current = result.state;
      this.queuedCommands = [];
      this.frameRemainderMs -= TICK_MS;
      this.publish(result.events);
    }
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  onEvents(listener: EventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  snapshot(): GameState {
    return cloneGameState(this.current);
  }

  screamFailure() {
    return screamFailure(this.current);
  }

  readyCombo(ability: AbilityId) {
    return readyCombo(this.current, ability);
  }

  winRank(): 'A' | 'B' | 'C' {
    return winRank(this.current);
  }

  private publish(events: readonly SimEvent[]): void {
    const snapshot = this.snapshot();
    for (const listener of this.listeners) listener(events, snapshot);
  }
}
