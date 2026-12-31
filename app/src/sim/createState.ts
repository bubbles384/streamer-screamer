import { ABILITY_RULES } from '../data/abilities';
import { START_PRESENCE, VIEWER_BASE } from '../data/balance';
import { normalizeSeed } from './random';
import type { GameState, RoomId } from './types';

export function createInitialState(seed = 1): GameState {
  const normalized = normalizeSeed(seed);
  const rooms: RoomId[] = ['studio', 'landing', 'bathroom', 'living', 'kitchen'];
  const cooldowns = Object.fromEntries(Object.keys(ABILITY_RULES).map((id) => [id, 0])) as GameState['cooldowns'];
  const lights = Object.fromEntries(rooms.map((room) => [room, true])) as GameState['lights'];
  const blackoutMs = Object.fromEntries(rooms.map((room) => [room, 0])) as GameState['blackoutMs'];

  return {
    seed: normalized,
    aiRngState: normalized,
    cosmeticRngState: normalizeSeed(normalized ^ 0xa5a5a5a5),
    clockMs: 0,
    presence: START_PRESENCE,
    dread: 0,
    suspicion: 0,
    tier: 0,
    peakDread: 0,
    peakSuspicion: 0,
    peakViewers: VIEWER_BASE,
    hushRoom: 'studio',
    drift: null,
    cooldowns,
    novelty: {},
    lights,
    blackoutMs,
    lastPerceivedAtMs: 0,
    lastPerceivedAbility: null,
    lastEventRoom: null,
    pendingStimuli: [],
    setup: null,
    combosUsed: [],
    anchorUses: {},
    secured: [],
    blackoutsNoticed: 0,
    torch: false,
    wren: {
      state: 'STREAMING',
      room: 'studio',
      x: 180,
      facing: -1,
      stateTimerMs: 0,
      movement: null,
      lastInvestigationMs: null,
      inspectRoom: null,
      afterRestore: 'decide',
      pendingDecision: null,
    },
    objectives: { unsettled: false, investigateCount: 0, investigatedRooms: [], screamLanded: false },
    breaks: { kitchenDone: false, bathroomDone: false, kitchenPending: false, bathroomPending: false },
    warnings: { suspicion50: false, suspicion75: false, wrap: false },
    ending: null,
    outcome: null,
    chatTimerMs: 4000,
  };
}

export function cloneGameState(state: GameState): GameState {
  return {
    ...state,
    cooldowns: { ...state.cooldowns },
    novelty: Object.fromEntries(Object.entries(state.novelty).map(([key, value]) => [key, value ? { ...value } : value])),
    lights: { ...state.lights },
    blackoutMs: { ...state.blackoutMs },
    drift: state.drift ? { ...state.drift } : null,
    pendingStimuli: state.pendingStimuli.map((stimulus) => ({ ...stimulus })),
    setup: state.setup ? { ...state.setup } : null,
    combosUsed: [...state.combosUsed],
    anchorUses: { ...state.anchorUses },
    secured: [...state.secured],
    wren: { ...state.wren, movement: state.wren.movement ? {
      ...state.wren.movement,
      route: [...state.wren.movement.route],
      stairs: state.wren.movement.stairs ? { ...state.wren.movement.stairs } : null,
    } : null },
    objectives: { ...state.objectives, investigatedRooms: [...state.objectives.investigatedRooms] },
    breaks: { ...state.breaks },
    warnings: { ...state.warnings },
    ending: state.ending ? { ...state.ending } : null,
  };
}
