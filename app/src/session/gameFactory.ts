export interface StageGameHandle {
  destroy(removeCanvas?: boolean): void;
}

export type StageGameFactory = (parent: HTMLElement) => StageGameHandle;
