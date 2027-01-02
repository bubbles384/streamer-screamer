import type { AssetId } from '../assets/manifest';
import type { GameState } from '../sim/types';

type WrenSheet = Extract<AssetId, `CHR_WREN_${string}`>;
type Expression = Extract<AssetId, `EXP_WREN_${string}`>;
export interface Animation { sheet: WrenSheet; fps: number; loop: boolean }

export function isAtDesk(state: GameState): boolean {
  return state.wren.room === 'studio' && state.wren.x < 260 && !state.wren.movement;
}

/** Chooses Wren's house animation from what the simulation says she is doing. */
export function wrenAnimation(state: GameState): Animation {
  const { wren, tier } = state;
  const desk = isAtDesk(state);
  if (state.outcome === 'walkout') return { sheet: 'CHR_WREN_WALK', fps: 10, loop: true };
  if (state.ending?.phase === 'scream' || wren.state === 'SCREAMING' || state.outcome === 'clipped') return { sheet: 'CHR_WREN_SCREAM', fps: 10, loop: false };
  if (wren.movement) {
    if (wren.movement.purpose === 'flee') return { sheet: 'CHR_WREN_RUN', fps: 14, loop: true };
    if (wren.movement.purpose === 'investigate' || tier >= 2) return { sheet: 'CHR_WREN_SNEAK', fps: 8, loop: true };
    return { sheet: 'CHR_WREN_WALK', fps: 10, loop: true };
  }
  if (wren.state === 'REACTING') return { sheet: desk ? 'CHR_WREN_SIT_STARTLE' : 'CHR_WREN_STARTLE', fps: 10, loop: false };
  if (wren.state === 'INVESTIGATING') return { sheet: 'CHR_WREN_INSPECT', fps: 4, loop: true };
  if (wren.state === 'RESTORING') return { sheet: 'CHR_WREN_SWITCH', fps: 8, loop: false };
  return { sheet: desk ? 'CHR_WREN_SIT' : 'CHR_WREN_IDLE', fps: 4, loop: true };
}

/** Chooses the face on the feed, or null for the empty chair. */
export function wrenExpression(state: GameState, speaking: boolean): Expression | null {
  if (state.ending?.phase === 'windup') return 'EXP_WREN_TERRIFIED';
  if (state.ending?.phase === 'scream' || state.wren.state === 'SCREAMING' || state.outcome === 'clipped') return 'EXP_WREN_SCREAM';
  if (!isAtDesk(state) || state.outcome === 'walkout') return null;
  if (state.wren.state === 'REACTING') return 'EXP_WREN_STARTLED';
  if (state.suspicion >= 50 && state.tier <= 1) return 'EXP_WREN_SCEPTICAL';
  if (state.tier === 0) return speaking ? 'EXP_WREN_ENGAGED' : 'EXP_WREN_NEUTRAL';
  return (['EXP_WREN_UNEASY', 'EXP_WREN_FRIGHTENED', 'EXP_WREN_TERRIFIED'] as const)[state.tier - 1]!;
}

export function frameAt(ageMs: number, frames: number, fps: number, loop: boolean): number {
  const frame = Math.max(0, Math.floor((ageMs / 1000) * fps));
  return loop ? frame % frames : Math.min(frames - 1, frame);
}
