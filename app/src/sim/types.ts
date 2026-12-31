import type { ABILITY_RULES } from '../data/abilities';
import type { ANCHORS } from '../data/anchors';
import type { COMBOS } from '../data/layers';
import type { ROOMS } from '../data/rooms';

export type RoomId = keyof typeof ROOMS;
export type AbilityId = keyof typeof ABILITY_RULES;
export type AnchorId = keyof typeof ANCHORS;
export type ComboId = keyof typeof COMBOS;
export type StreamerState = 'STREAMING' | 'REACTING' | 'INVESTIGATING' | 'RESTORING' | 'ON_BREAK'
  | 'RETURNING' | 'FLEEING' | 'SCREAMING' | 'WALKING_OUT' | 'SIGNING_OFF';
export type Outcome = 'clipped' | 'walkout' | 'signed_off';
export type RejectReason = 'drifting' | 'cooldown' | 'presence' | 'locked' | 'target' | 'light_off'
  | 'dread' | 'objective' | 'room' | 'streamer' | 'ending' | 'secured';

export type Command =
  | { type: 'drift'; room: RoomId }
  | { type: 'use'; ability: AbilityId; anchor?: AnchorId };

export interface WrenMovement {
  /** Rooms from the start of the trip to its destination. */
  route: RoomId[];
  targetX: number;
  /** Set only while she is on the stairs; her room stays `from` until she finishes. */
  stairs: { from: 'landing' | 'living'; to: 'landing' | 'living'; elapsedMs: number } | null;
  purpose: 'investigate' | 'break' | 'return' | 'flee' | 'walkout';
}

export interface WrenState {
  state: StreamerState;
  room: RoomId;
  x: number;
  facing: -1 | 1;
  stateTimerMs: number;
  movement: WrenMovement | null;
  lastInvestigationMs: number | null;
  inspectRoom: RoomId | null;
  afterRestore: 'decide' | 'return';
  pendingDecision: { room: RoomId; ability: AbilityId; anchor?: AnchorId; investigate: boolean; flee: boolean; score: number; jitter: number } | null;
}

export interface Stimulus {
  ability: AbilityId;
  room: RoomId;
  anchor?: AnchorId;
  noise: number;
  dreadBase: number;
  suspicionBase: number;
  lure: boolean;
  perceivedAtMs: number;
}

export interface GameState {
  seed: number;
  aiRngState: number;
  cosmeticRngState: number;
  clockMs: number;
  presence: number;
  dread: number;
  suspicion: number;
  tier: 0 | 1 | 2 | 3;
  peakDread: number;
  peakSuspicion: number;
  peakViewers: number;
  hushRoom: RoomId;
  drift: { to: RoomId; remainingMs: number } | null;
  cooldowns: Record<AbilityId, number>;
  novelty: Partial<Record<`${RoomId}.${AbilityId}`, { uses: number; lastUsedAtMs: number }>>;
  lights: Record<RoomId, boolean>;
  blackoutMs: Record<RoomId, number>;
  lastPerceivedAtMs: number;
  lastPerceivedAbility: AbilityId | null;
  lastEventRoom: RoomId | null;
  pendingStimuli: Stimulus[];
  /** The last scare, if it can open a combo. */
  setup: { ability: AbilityId; room: RoomId; atMs: number } | null;
  combosUsed: Array<`${RoomId}.${ComboId}`>;
  anchorUses: Partial<Record<AnchorId, number>>;
  secured: AnchorId[];
  blackoutsNoticed: number;
  torch: boolean;
  wren: WrenState;
  objectives: {
    unsettled: boolean;
    investigateCount: number;
    investigatedRooms: RoomId[];
    screamLanded: boolean;
  };
  breaks: { kitchenDone: boolean; bathroomDone: boolean; kitchenPending: boolean; bathroomPending: boolean };
  warnings: { suspicion50: boolean; suspicion75: boolean; wrap: boolean };
  ending: { phase: 'windup' | 'scream'; remainingMs: number } | null;
  outcome: Outcome | null;
  chatTimerMs: number;
}

export type SimEvent =
  | { type: 'abilityUsed'; ability: AbilityId; room: RoomId; anchor?: AnchorId }
  | { type: 'commandRejected'; reason: RejectReason; ability?: AbilityId }
  | { type: 'drifted'; from: RoomId; to: RoomId }
  | { type: 'perceived'; ability: AbilityId; room: RoomId; perception: number; dreadGain: number; suspicionGain: number; dread: number; suspicion: number; novelty: number; pacing: number; darkness: number; repeat: number; fear: number; combo: ComboId | null }
  | { type: 'secured'; anchor: AnchorId }
  | { type: 'torchTaken' }
  | { type: 'streamerState'; from: StreamerState; to: StreamerState }
  | { type: 'tierReached'; tier: 1 | 2 | 3 }
  | { type: 'objectiveComplete'; objective: 1 | 2 | 3 }
  | { type: 'investigationStarted'; room: RoomId; score: number; jitter: number }
  | { type: 'investigationArrived'; room: RoomId }
  | { type: 'lightChanged'; room: RoomId; on: boolean }
  | { type: 'line'; lineId: string }
  | { type: 'chatMessage'; text: string; tier: 0 | 1 | 2 | 3 }
  | { type: 'screamStarted' }
  | { type: 'ended'; outcome: Outcome };
