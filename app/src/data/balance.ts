export const TICK_MS = 50;
export const DRIFT_MS_PER_HOP = 1000;
export const CROWDING_MS = 4000;
export const CHAT_EVENT_WINDOW_MS = 8000;
export const NIGHT_LIMIT_MS = 600_000;
export const WRAP_WARNING_MS = 540_000;
export const START_PRESENCE = 50;
export const PRESENCE_MAX = 100;
export const PRESENCE_REGEN_PER_SECOND = 1.5;
export const PRESENCE_DARK_REGEN_PER_SECOND = 2.5;
export const DREAD_MAX = 100;
export const DREAD_EARLY_CAP = 74;
export const DREAD_DECAY_PER_SECOND = 0.4;
export const DREAD_DECAY_DELAY_MS = 8000;
export const SUSPICION_MAX = 100;
export const SUSPICION_DECAY_PER_SECOND = 0.3;
export const SUSPICION_DECAY_DELAY_MS = 10_000;
export const HEARING_BY_HOPS = [1, 0.8, 0.6, 0.45] as const;
export const UNPERCEIVED_BELOW = 0.1;
export const BLACKOUT_DURATION_MS = 40_000;
export const INVESTIGATION_DURATION_MS = 4000;
export const INVESTIGATION_COOLDOWN_MS = 20_000;
export const REACTION_GLANCE_MS = 1500;
export const REACTION_STARTLE_MS = 2500;
export const RESTORE_DURATION_MS = 1500;
export const BREAK_DURATION_MS = 15_000;
export const BREAK_SCHEDULE = [
  { atMs: 150_000, room: 'kitchen' },
  { atMs: 330_000, room: 'bathroom' },
] as const;
export const SCREAM_WINDUP_MS = 2500;
export const SCREAM_DURATION_MS = 3000;
export const SCREAM_DREAD_REQUIRED = 80;
export const SCREAM_PRESENCE_REQUIRED = 60;
export const VIEWER_BASE = 214;
export const VIEWERS_PER_SQUARED_DREAD = 1.2;
export const CHAT_INTERVAL_MS_BY_TIER = [4000, 2000, 1000, 500] as const;
