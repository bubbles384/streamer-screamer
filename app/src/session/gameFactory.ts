export interface StageGameHandle {
  destroy(removeCanvas?: boolean): void;
  setSelectedAbility(ability: import('../sim/types').AbilityId | null): void;
  cycleTarget(): void;
  confirmTarget(): void;
  setReducedFlashing(reduced: boolean): void;
}

export type StageGameFactory = (parent: HTMLElement, session: import('./GameSession').GameSession, onSelectionCleared: () => void) => StageGameHandle;
