export const COMBO_MIN_GAP_MS = 1000;
export const COMBO_WINDOW_MS = 10_000;
export const FREEZE_MS = 5000;
export const HABIT_USES = 2;
export const TORCH_AFTER_BLACKOUTS = 3;

export const COMBOS = {
  lightsOut: { name: 'Lights Out', first: 'blackout', then: 'whisper', dread: 2, hint: 'Whisper before she gets the light back on. She freezes.' },
  behindYou: { name: 'Behind You', first: 'knock', then: 'apparition', dread: 1.5, hint: 'Knock, then appear in a mirror, window or TV in the same room.' },
  trickOfTheLight: { name: 'Trick of the Light', first: 'flicker', then: 'nudge', dread: 1.5, hint: 'She doubts her eyes, so seeing it move raises no extra Suspicion.' },
} as const;
