import { ABILITY_RULES } from '../data/abilities';
import { ANCHORS } from '../data/anchors';
import {
  CHAT_EVENT_WINDOW_MS,
  CHAT_INTERVAL_MS_BY_TIER,
  SCREAM_DREAD_REQUIRED,
  SCREAM_PRESENCE_REQUIRED,
  TICK_MS,
  WRAP_WARNING_MS,
} from '../data/balance';
import { CHAT_ABSENCE_LINES, CHAT_EVENT_LINES, CHAT_LINES } from '../data/chat';
import { advanceEnding, beginScream, checkEndings } from './endings';
import { cloneGameState } from './createState';
import { advanceMeters } from './meters';
import { updateObjectives } from './objectives';
import { resolvePerception } from './perception';
import { advanceDrift, beginDrift } from './presence';
import { nextRandom } from './random';
import { advanceStreamer, reactToStimulus } from './streamer';
import type { AbilityId, AnchorId, Command, GameState, RejectReason, SimEvent, Stimulus } from './types';

function reject(events: SimEvent[], reason: RejectReason, ability?: AbilityId): void {
  events.push(ability ? { type: 'commandRejected', reason, ability } : { type: 'commandRejected', reason });
}

export function screamFailure(state: GameState): RejectReason | null {
  if (state.dread < SCREAM_DREAD_REQUIRED) return 'dread';
  if (state.objectives.investigateCount < 3) return 'objective';
  if (state.hushRoom !== 'studio') return 'room';
  if (state.wren.state !== 'STREAMING') return 'streamer';
  if (state.presence < SCREAM_PRESENCE_REQUIRED) return 'presence';
  return null;
}

function isAnchorId(value: string): value is AnchorId {
  return Object.hasOwn(ANCHORS, value);
}

function applyUse(state: GameState, command: Extract<Command, { type: 'use' }>, events: SimEvent[]): boolean {
  const { ability, anchor } = command;
  const rule = ABILITY_RULES[ability];
  if (state.drift) {
    reject(events, 'drifting', ability);
    return false;
  }

  if (ability === 'scream') {
    const reason = screamFailure(state);
    if (reason) {
      reject(events, reason, ability);
      return false;
    }
    state.presence -= rule.presence;
    events.push({ type: 'abilityUsed', ability, room: state.hushRoom });
    beginScream(state, events);
    return true;
  }

  if (state.cooldowns[ability] > 0) {
    reject(events, 'cooldown', ability);
    return false;
  }
  if (state.tier < rule.tier) {
    reject(events, 'locked', ability);
    return false;
  }
  if (state.presence < rule.presence) {
    reject(events, 'presence', ability);
    return false;
  }

  const usesRoomTarget = rule.target === 'room' || rule.target === 'wren';
  if (usesRoomTarget) {
    if (anchor) {
      reject(events, 'target', ability);
      return false;
    }
  } else {
    if (!anchor || !isAnchorId(anchor)) {
      reject(events, 'target', ability);
      return false;
    }
    const target = ANCHORS[anchor];
    if (target.room !== state.hushRoom || target.kind !== rule.target) {
      reject(events, 'target', ability);
      return false;
    }
    if (state.secured.includes(anchor)) {
      reject(events, 'secured', ability);
      return false;
    }
    if ((ability === 'flicker' || ability === 'blackout') && !state.lights[target.room]) {
      reject(events, 'light_off', ability);
      return false;
    }
    if (ability === 'apparition') {
      const webcam = anchor === 'studio.surface';
      const atDesk = state.wren.state === 'STREAMING' && state.wren.room === 'studio' && !state.wren.movement;
      if (webcam ? !atDesk : state.wren.room !== target.room || Boolean(state.wren.movement)) {
        reject(events, 'target', ability);
        return false;
      }
    }
  }

  state.presence -= rule.presence;
  state.cooldowns[ability] = rule.cooldownMs;
  events.push(anchor
    ? { type: 'abilityUsed', ability, room: state.hushRoom, anchor }
    : { type: 'abilityUsed', ability, room: state.hushRoom });

  if (ability === 'blackout' && anchor) {
    const room = ANCHORS[anchor].room;
    state.lights[room] = false;
    state.blackoutMs[room] = 40_000;
    events.push({ type: 'lightChanged', room, on: false });
  }

  const stimulus: Stimulus = {
    ability,
    room: state.hushRoom,
    anchor,
    noise: rule.noise,
    dreadBase: rule.dread,
    suspicionBase: rule.suspicion,
    lure: rule.lure,
    perceivedAtMs: state.clockMs,
  };

  if (ability === 'apparition' && anchor === 'studio.surface') {
    state.pendingStimuli.push({ ...stimulus, perceivedAtMs: state.clockMs + 3000 });
  } else {
    const perceived = resolvePerception(state, stimulus, events);
    if (perceived) reactToStimulus(state, perceived, events);
  }
  return true;
}

function resolvePendingStimuli(state: GameState, events: SimEvent[]): void {
  const waiting: Stimulus[] = [];
  for (const stimulus of state.pendingStimuli) {
    if (stimulus.perceivedAtMs > state.clockMs) {
      waiting.push(stimulus);
      continue;
    }
    const perceived = resolvePerception(state, stimulus, events, stimulus.ability === 'apparition' && stimulus.anchor === 'studio.surface');
    if (perceived) reactToStimulus(state, perceived, events);
  }
  state.pendingStimuli = waiting;
}

function advanceChat(state: GameState, events: SimEvent[]): void {
  state.chatTimerMs -= TICK_MS;
  if (state.chatTimerMs > 0 || state.outcome) return;

  const random = nextRandom(state.cosmeticRngState);
  state.cosmeticRngState = random.state;
  const away = state.wren.room !== 'studio' || state.wren.x !== 180;
  const recentEvent = state.clockMs - state.lastPerceivedAtMs <= CHAT_EVENT_WINDOW_MS;
  const eventPool = recentEvent && state.lastPerceivedAbility ? CHAT_EVENT_LINES[state.lastPerceivedAbility] : null;
  const pool = away ? CHAT_ABSENCE_LINES : eventPool ?? CHAT_LINES[state.tier];
  const text = pool[Math.floor(random.value * pool.length)]!;
  events.push({ type: 'chatMessage', text, tier: state.tier });
  state.chatTimerMs = CHAT_INTERVAL_MS_BY_TIER[state.tier]!;
}

function advanceClockNotices(state: GameState, events: SimEvent[]): void {
  if (state.clockMs >= WRAP_WARNING_MS && !state.warnings.wrap) {
    state.warnings.wrap = true;
    events.push({ type: 'line', lineId: 'wrap-9-minutes' });
  }
}

function applyCommand(state: GameState, command: Command, events: SimEvent[]): void {
  if (state.outcome || state.ending) {
    reject(events, 'ending', command.type === 'use' ? command.ability : undefined);
    return;
  }
  if (command.type === 'drift') beginDrift(state, command.room, events);
  else applyUse(state, command, events);
}

export function step(state: GameState, commands: Command[] = []): { state: GameState; events: SimEvent[] } {
  const next = cloneGameState(state);
  const events: SimEvent[] = [];

  if (next.outcome) return { state: next, events };
  if (next.ending) {
    advanceEnding(next, events);
    return { state: next, events };
  }

  next.clockMs += TICK_MS;
  advanceDrift(next, events);
  advanceMeters(next, events);

  for (const command of commands) {
    applyCommand(next, command, events);
    if (next.ending) break;
  }

  if (next.ending) return { state: next, events };

  resolvePendingStimuli(next, events);
  if (!next.ending) advanceStreamer(next, events);
  updateObjectives(next, events);
  advanceClockNotices(next, events);
  checkEndings(next, events);
  advanceChat(next, events);
  return { state: next, events };
}
