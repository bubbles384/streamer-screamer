import { ANCHORS } from '../data/anchors';
import { COMBOS, COMBO_MIN_GAP_MS, COMBO_WINDOW_MS, HABIT_USES, TORCH_AFTER_BLACKOUTS } from '../data/layers';
import type { AbilityId, AnchorId, ComboId, GameState, SimEvent, Stimulus } from './types';

const COMBO_IDS = Object.keys(COMBOS) as ComboId[];

/** The combo that using this ability now, in The Hush's room, would complete. */
export function readyCombo(state: GameState, ability: AbilityId): ComboId | null {
  const { setup } = state;
  if (!setup || setup.room !== state.hushRoom || setup.room !== state.wren.room) return null;
  const age = state.clockMs - setup.atMs;
  if (age < COMBO_MIN_GAP_MS || age > COMBO_WINDOW_MS) return null;
  const id = COMBO_IDS.find((combo) => COMBOS[combo].first === setup.ability && COMBOS[combo].then === ability);
  if (!id || state.combosUsed.includes(`${setup.room}.${id}`)) return null;
  if (id === 'lightsOut' && (state.lights[setup.room] || state.torch)) return null;
  return id;
}

/** Remembers a perceived scare as a possible combo opener and as a habit Wren may respond to. */
export function rememberScare(state: GameState, stimulus: Stimulus, combo: ComboId | null, rushed: boolean, events: SimEvent[]): void {
  if (combo) state.combosUsed.push(`${stimulus.room}.${combo}`);
  const opens = COMBO_IDS.some((id) => COMBOS[id].first === stimulus.ability);
  state.setup = opens && !rushed && stimulus.room === state.wren.room
    ? { ability: stimulus.ability, room: stimulus.room, atMs: state.clockMs }
    : null;

  if (stimulus.anchor && (stimulus.ability === 'knock' || stimulus.ability === 'nudge')) {
    const uses = (state.anchorUses[stimulus.anchor] ?? 0) + 1;
    state.anchorUses[stimulus.anchor] = uses;
    if (uses === HABIT_USES) events.push({ type: 'line', lineId: 'habit-notice' });
  }
  if (stimulus.ability === 'blackout') {
    state.blackoutsNoticed += 1;
    if (state.blackoutsNoticed >= TORCH_AFTER_BLACKOUTS && !state.torch) {
      state.torch = true;
      events.push({ type: 'torchTaken' }, { type: 'line', lineId: 'torch' });
    }
  }
}

/**
 * Called when an inspection ends. Objects are only secured in a room she has just investigated,
 * so that room already counts for objective 2 and the night stays winnable.
 */
export function secureHabits(state: GameState, events: SimEvent[]): void {
  const overused = (Object.keys(state.anchorUses) as AnchorId[]).filter((anchor) => ANCHORS[anchor].room === state.wren.room
    && state.anchorUses[anchor]! >= HABIT_USES && !state.secured.includes(anchor));
  if (overused.length === 0) return;
  for (const anchor of overused) {
    state.secured.push(anchor);
    events.push({ type: 'secured', anchor });
  }
  events.push({ type: 'line', lineId: 'secured' });
}
