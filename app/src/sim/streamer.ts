import { INVESTIGATION_CURIOSITY, INVESTIGATION_LURE } from '../data/abilities';
import { ANCHORS } from '../data/anchors';
import {
  BREAK_DURATION_MS,
  BREAK_SCHEDULE,
  INVESTIGATION_COOLDOWN_MS,
  INVESTIGATION_DURATION_MS,
  REACTION_GLANCE_MS,
  REACTION_STARTLE_MS,
  RESTORE_DURATION_MS,
  TICK_MS,
} from '../data/balance';
import { ROOMS, shortestRoomRoute, STAIRS_TRAVEL_MS, STAIRS_X } from '../data/rooms';
import { FREEZE_MS } from '../data/layers';
import { secureHabits } from './layers';
import type { PerceivedStimulus } from './perception';
import { nextRandom } from './random';
import { registerInvestigation } from './objectives';
import type { GameState, RoomId, SimEvent, StreamerState, WrenMovement } from './types';

const WALK_SPEED = 140;
const SNEAK_SPEED = 90;
const RUN_SPEED = 260;
const WALL_MARGIN = 40;

function setState(state: GameState, next: StreamerState, events: SimEvent[]): void {
  if (state.wren.state === next) return;
  const from = state.wren.state;
  state.wren.state = next;
  events.push({ type: 'streamerState', from, to: next });
}

function roomAt(floorY: number, x: number): RoomId {
  if (floorY === ROOMS.landing.floorY) return x < ROOMS.landing.x ? 'studio' : x < ROOMS.bathroom.x ? 'landing' : 'bathroom';
  return x < ROOMS.kitchen.x ? 'living' : 'kitchen';
}

function arrive(state: GameState, movement: WrenMovement, events: SimEvent[]): void {
  const destination = movement.route[movement.route.length - 1]!;
  state.wren.movement = null;
  if (movement.purpose === 'investigate') {
    state.wren.inspectRoom = destination;
    state.wren.stateTimerMs = INVESTIGATION_DURATION_MS;
    registerInvestigation(state, destination, events);
    events.push({ type: 'investigationArrived', room: destination });
    return;
  }
  if (movement.purpose === 'break') {
    state.wren.stateTimerMs = BREAK_DURATION_MS;
    return;
  }
  if (movement.purpose === 'walkout') {
    setState(state, 'WALKING_OUT', events);
    return;
  }
  state.wren.inspectRoom = null;
  state.wren.facing = -1;
  state.wren.stateTimerMs = 0;
  state.wren.pendingDecision = null;
  setState(state, 'STREAMING', events);
}

function startTravel(state: GameState, room: RoomId, targetX: number, purpose: WrenMovement['purpose']): void {
  const from = state.wren.room;
  const bounds = ROOMS[room];
  state.wren.movement = {
    route: shortestRoomRoute(from, room),
    targetX: Math.min(bounds.x + bounds.width - WALL_MARGIN, Math.max(bounds.x + WALL_MARGIN, targetX)),
    stairs: null,
    purpose,
  };
  state.wren.stateTimerMs = 0;
}

function routeSpeed(state: GameState, purpose: WrenMovement['purpose']): number {
  if (purpose === 'investigate') return SNEAK_SPEED;
  if (purpose === 'flee') return RUN_SPEED;
  return state.tier >= 2 ? SNEAK_SPEED : WALK_SPEED;
}

function startReturn(state: GameState, events: SimEvent[]): void {
  setState(state, 'RETURNING', events);
  startTravel(state, 'studio', 180, 'return');
}

function restoreThen(state: GameState, after: 'decide' | 'return', events: SimEvent[]): void {
  if (state.tier > 2 || state.lights[state.wren.room]) {
    if (after === 'decide') applyPendingDecision(state, events);
    else startReturn(state, events);
    return;
  }
  state.wren.afterRestore = after;
  state.wren.stateTimerMs = RESTORE_DURATION_MS;
  setState(state, 'RESTORING', events);
}

function applyPendingDecision(state: GameState, events: SimEvent[]): void {
  const decision = state.wren.pendingDecision;
  state.wren.pendingDecision = null;
  if (decision?.flee) {
    setState(state, 'FLEEING', events);
    startTravel(state, 'studio', 180, 'flee');
  } else if (decision?.investigate) {
    state.wren.lastInvestigationMs = state.clockMs;
    state.wren.inspectRoom = decision.room;
    setState(state, 'INVESTIGATING', events);
    events.push({ type: 'investigationStarted', room: decision.room, score: decision.score, jitter: decision.jitter });
    const target = decision.anchor ? ANCHORS[decision.anchor].x : ROOMS[decision.room].centerX;
    startTravel(state, decision.room, target, 'investigate');
  } else if (state.wren.room === 'studio' && state.wren.x === 180) {
    setState(state, 'STREAMING', events);
  } else {
    startReturn(state, events);
  }
}

function beginReaction(state: GameState, stimulus: PerceivedStimulus, events: SimEvent[]): void {
  if (state.wren.movement || ['SCREAMING', 'WALKING_OUT', 'SIGNING_OFF', 'FLEEING'].includes(state.wren.state)) return;

  const random = nextRandom(state.aiRngState);
  state.aiRngState = random.state;
  const jitter = random.value * 0.1 - 0.05;
  const lure = stimulus.lure ? INVESTIGATION_LURE.lure : INVESTIGATION_LURE.other;
  const score = stimulus.perception * INVESTIGATION_CURIOSITY[state.tier]! * lure + jitter;
  const sameRoom = stimulus.perception === 1 && stimulus.room === state.wren.room;
  const recentInvestigation = state.wren.lastInvestigationMs !== null
    && state.clockMs - state.wren.lastInvestigationMs < INVESTIGATION_COOLDOWN_MS;
  const frozen = stimulus.combo === 'lightsOut';
  const flee = !frozen && state.tier >= 2 && sameRoom && state.wren.room !== 'studio' && stimulus.dreadGain >= 8;
  const investigate = !frozen && (flee || (!recentInvestigation && score >= 0.3));

  state.wren.pendingDecision = { room: stimulus.room, ability: stimulus.ability, anchor: stimulus.anchor, investigate, flee, score, jitter };
  state.wren.stateTimerMs = frozen ? FREEZE_MS : stimulus.dreadGain >= 4 ? REACTION_STARTLE_MS : REACTION_GLANCE_MS;
  setState(state, 'REACTING', events);
}

export function reactToStimulus(state: GameState, stimulus: PerceivedStimulus, events: SimEvent[]): void {
  beginReaction(state, stimulus, events);
}

function startBreak(state: GameState, room: RoomId, events: SimEvent[]): void {
  setState(state, 'ON_BREAK', events);
  startTravel(state, room, ROOMS[room].centerX, 'break');
  if (room === 'kitchen') {
    state.breaks.kitchenDone = true;
    state.breaks.kitchenPending = false;
  } else {
    state.breaks.bathroomDone = true;
    state.breaks.bathroomPending = false;
  }
}

function advanceBreaks(state: GameState, events: SimEvent[]): void {
  for (const schedule of BREAK_SCHEDULE) {
    const key = schedule.room === 'kitchen' ? 'kitchen' : 'bathroom';
    const doneKey = `${key}Done` as const;
    const pendingKey = `${key}Pending` as const;
    if (!state.breaks[doneKey] && state.clockMs >= schedule.atMs) {
      if (state.tier >= 3) state.breaks[doneKey] = true;
      else state.breaks[pendingKey] = true;
    }
    if (state.breaks[pendingKey] && state.tier >= 3) {
      state.breaks[pendingKey] = false;
      state.breaks[doneKey] = true;
    }
    if (state.breaks[pendingKey] && state.wren.state === 'STREAMING') {
      startBreak(state, schedule.room, events);
      return;
    }
  }
}

function advanceMovement(state: GameState, events: SimEvent[]): void {
  const { wren } = state;
  const movement = wren.movement;
  if (!movement) return;

  if (movement.stairs) {
    const { stairs } = movement;
    stairs.elapsedMs += TICK_MS;
    const fromX = STAIRS_X[stairs.from];
    const toX = STAIRS_X[stairs.to];
    wren.x = fromX + (toX - fromX) * Math.min(1, stairs.elapsedMs / STAIRS_TRAVEL_MS);
    if (stairs.elapsedMs >= STAIRS_TRAVEL_MS) {
      wren.room = stairs.to;
      movement.stairs = null;
    }
    return;
  }

  const floorY = ROOMS[wren.room].floorY;
  const sameFloor = floorY === ROOMS[movement.route[movement.route.length - 1]!].floorY;
  const stairsFrom = floorY === ROOMS.landing.floorY ? 'landing' : 'living';
  const goalX = sameFloor ? movement.targetX : STAIRS_X[stairsFrom];
  const distance = goalX - wren.x;
  const stepPx = (routeSpeed(state, movement.purpose) * TICK_MS) / 1000;

  if (Math.abs(distance) > stepPx) {
    wren.facing = distance > 0 ? 1 : -1;
    wren.x += Math.sign(distance) * stepPx;
    wren.room = roomAt(floorY, wren.x);
    return;
  }

  wren.x = goalX;
  wren.room = roomAt(floorY, wren.x);
  if (sameFloor) arrive(state, movement, events);
  else movement.stairs = { from: stairsFrom, to: stairsFrom === 'landing' ? 'living' : 'landing', elapsedMs: 0 };
}

function restoreLight(state: GameState, events: SimEvent[]): void {
  state.lights[state.wren.room] = true;
  state.blackoutMs[state.wren.room] = 0;
  events.push({ type: 'lightChanged', room: state.wren.room, on: true });
  if (state.wren.afterRestore === 'decide') applyPendingDecision(state, events);
  else startReturn(state, events);
}

export function advanceStreamer(state: GameState, events: SimEvent[]): void {
  if (state.wren.movement) {
    advanceMovement(state, events);
    return;
  }

  if (state.wren.state === 'STREAMING') {
    advanceBreaks(state, events);
    return;
  }

  if (state.wren.state === 'REACTING') {
    state.wren.stateTimerMs -= TICK_MS;
    if (state.wren.stateTimerMs <= 0) restoreThen(state, 'decide', events);
    return;
  }

  if (state.wren.state === 'INVESTIGATING' || state.wren.state === 'ON_BREAK') {
    state.wren.stateTimerMs -= TICK_MS;
    if (state.wren.stateTimerMs > 0) return;
    if (state.wren.state === 'INVESTIGATING') secureHabits(state, events);
    restoreThen(state, 'return', events);
    return;
  }

  if (state.wren.state === 'RESTORING') {
    state.wren.stateTimerMs -= TICK_MS;
    if (state.wren.stateTimerMs <= 0) restoreLight(state, events);
  }
}

export function queueInvestigationDecision(state: GameState, stimulus: PerceivedStimulus, events: SimEvent[]): void {
  beginReaction(state, stimulus, events);
}

