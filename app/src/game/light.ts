export const FLICKER_MS = 1500;

/**
 * How far a flickering lamp has dimmed, from 0 to 1.
 * Three dips over 1.5 s stays within the limit of 3 flashes a second. Reduced flashing fades once.
 */
export function flickerDip(ageMs: number, reducedFlashing: boolean): number {
  if (ageMs < 0 || ageMs >= FLICKER_MS) return 0;
  return Math.sin((ageMs / FLICKER_MS) * Math.PI * (reducedFlashing ? 1 : 3)) ** 2;
}

/** Edge darkness over the house. It closes in with Dread but never hides the rooms. */
export function vignetteAlpha(dread: number): number {
  return 0.15 + 0.5 * Math.min(1, Math.max(0, dread / 100));
}

/** Feed interference: faint at rest, rising with Dread and briefly after a scare near Wren. */
export function staticAlpha(dread: number, sinceScareMs: number): number {
  const jolt = Math.max(0, 1 - Math.max(0, sinceScareMs) / 900);
  return 0.04 + 0.12 * Math.min(1, Math.max(0, dread / 100)) + 0.2 * jolt;
}
