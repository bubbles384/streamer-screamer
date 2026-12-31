import { ABILITY_RULES } from '../data/abilities';
import { CROWDING_MS, HEARING_BY_HOPS } from '../data/balance';
import { roomDistance } from '../data/rooms';
import type { AbilityId, RoomId } from './types';

export function calculatePerception(wrenRoom: RoomId, sourceRoom: RoomId, noise: number): number {
  if (wrenRoom === sourceRoom) return 1;
  const hops = Math.min(roomDistance(wrenRoom, sourceRoom), HEARING_BY_HOPS.length - 1);
  return noise * HEARING_BY_HOPS[hops]!;
}

export function noveltyFactors(priorUses: number): { dread: number; suspicion: number } {
  const step = Math.min(Math.max(0, Math.floor(priorUses)), 3);
  return {
    dread: [1, 0.6, 0.3, 0.1][step]!,
    suspicion: [1, 1.5, 2, 3][step]!,
  };
}

export function pacingFactor(sinceLastEventMs: number | null, ability: AbilityId, lastAbility: AbilityId | null): number {
  if (sinceLastEventMs === null) return 1;
  if (sinceLastEventMs < CROWDING_MS) return 0.5;
  if (sinceLastEventMs <= 20_000 && ability !== lastAbility) return 1.3;
  return 1;
}

export function crowdingFactor(sinceLastEventMs: number | null): number {
  return sinceLastEventMs !== null && sinceLastEventMs < CROWDING_MS ? 1.5 : 1;
}

export interface GainInput {
  ability: AbilityId;
  perception: number;
  priorUses: number;
  sinceLastEventMs: number | null;
  lastAbility: AbilityId | null;
  dark: boolean;
  witnessed: boolean;
  dreadBefore: number;
  comboDread?: number;
}

export interface GainResult {
  dread: number;
  suspicion: number;
  novelty: number;
  repeat: number;
  pacing: number;
  darkness: number;
  fear: number;
}

export function calculateGains(input: GainInput): GainResult {
  const ability = ABILITY_RULES[input.ability];
  const novelty = noveltyFactors(input.priorUses);
  const pacing = pacingFactor(input.sinceLastEventMs, input.ability, input.lastAbility);
  const darkness = input.dark ? 1.25 : 1;
  const crowding = crowdingFactor(input.sinceLastEventMs);
  const witnessed = input.witnessed ? 1.5 : 1;
  const dread = ability.dread * input.perception * novelty.dread * pacing * darkness * (input.comboDread ?? 1);
  const fear = input.dreadBefore + dread >= 50 ? 0.5 : 1;
  const suspicion = ability.suspicion * Math.max(input.perception, 0.5) * novelty.suspicion * crowding * witnessed * fear;
  return { dread, suspicion, novelty: novelty.dread, repeat: novelty.suspicion, pacing, darkness, fear };
}
