export const ABILITY_RULES = {
  nudge: { target: 'nudge', presence: 10, cooldownMs: 6000, dread: 2.5, suspicion: 4, noise: 0.5, tier: 0, lure: true },
  flicker: { target: 'light', presence: 15, cooldownMs: 10_000, dread: 3.5, suspicion: 3, noise: 0.1, tier: 0, lure: false },
  knock: { target: 'knock', presence: 20, cooldownMs: 14_000, dread: 3.5, suspicion: 4, noise: 1, tier: 0, lure: true },
  whisper: { target: 'room', presence: 15, cooldownMs: 12_000, dread: 4, suspicion: 2, noise: 0.3, tier: 0, lure: false },
  blackout: { target: 'light', presence: 30, cooldownMs: 30_000, dread: 6, suspicion: 6, noise: 0.2, tier: 1, lure: false },
  apparition: { target: 'surface', presence: 35, cooldownMs: 35_000, dread: 9.5, suspicion: 3, noise: 0, tier: 2, lure: false },
  scream: { target: 'wren', presence: 60, cooldownMs: 0, dread: 0, suspicion: 0, noise: 0, tier: 3, lure: false },
} as const;

export const DREAD_TIERS = [
  { tier: 0, at: 0, floor: 0 },
  { tier: 1, at: 30, floor: 20 },
  { tier: 2, at: 50, floor: 40 },
  { tier: 3, at: 75, floor: 60 },
] as const;

export const INVESTIGATION_CURIOSITY = [0.5, 0.8, 0.5, 0.2] as const;
export const INVESTIGATION_LURE = { lure: 1, other: 0.6 } as const;
