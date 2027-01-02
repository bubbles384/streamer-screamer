# STREAMER SCREAMER: Technical Specification

Version 1.0, 2026-12-31. This document owns architecture. Gameplay numbers live in `GDD.md` and are not restated here as rules.

## 1. Stack

| Tool | Version | Role |
|---|---|---|
| Phaser | 3.90.0, pinned exactly | House and feed rendering, input on the house, audio |
| React | 19.3 | HUD, menus, captions, chat |
| TypeScript | 7.1.2, `strict` | All source |
| Vite | 8.4 | Dev server and build |
| Vitest | 5.1 | Unit and simulation tests |
| Playwright | 1.66 | Browser tests |

Versions were the npm releases on 2026-12-31. M0 confirms they install and build together, then commits the lockfile.

**Why Phaser 3 and not 4.** Phaser 4.3 is current and the 3.x line stops at 3.90, but nothing in this game needs version 4. There is no compelling reason to override the brief. To keep a later move cheap, do not use features that version 4 removed or changed: `preFX`/`postFX`, bitmap masks, geometry masks, custom pipelines, `Light2D`, `Mesh`, `setTintFill`. Darkness and glow use plain images, rectangles and blend modes.

**No state library, physics engine or backend.** One small store covers the interface, movement is one-dimensional per floor, and the game is static files.

## 2. Technical risks

| Risk | Mitigation |
|---|---|
| Two frameworks fighting over state | The simulation is the only owner of game state; both frameworks only read it |
| React StrictMode creating two games | Create in an effect, `destroy(true)` on cleanup, tested in M0 |
| Browser blocks audio before a gesture | The title's Start button unlocks audio; no sound is expected earlier |
| Decoded audio uses far more memory than its files | Loop lengths are capped; budget in section 11 |
| Music layers drifting apart | Start all three in one call at volume 0 and only change volume; verified in M3 |
| Overlay and canvas misaligned when resized | Both use one computed scale (section 5) |
| Phaser 3 receives no future fixes | Exact pin, limited feature use, rules contain no Phaser code |

## 3. Repository layout

All game code lives in `app/`; design documents live in `docs/`.

```
app/
  index.html  package.json  vite.config.ts  tsconfig.json
  public/assets/<category>/...
  src/
    data/      balance, rooms, anchors, abilities, dialogue, chat (typed constants)
    sim/       pure rules: no Phaser, React, DOM, Date or Math.random
    session/   GameSession, UI store, saved settings and records
    game/      Phaser: BootScene, NightScene, views, AudioDirector
    ui/        React components and styles
    assets/    typed asset list generated to match the manifest
  tests/
    unit/  simulation/  e2e/
docs/
```

Allowed imports: `data` imports nothing. `sim` imports `data`. `session` imports `sim` and `data`. `game` and `ui` import `session`, `data` and `assets`, and types from `sim`. `game` and `ui` never import each other. A test enforces this.

## 4. Architecture

```
 mouse/keys --> game/ or ui/ --command--> GameSession --> sim.step(state, commands)
                    ^                          |
                    |        snapshot + events |
                    +--------------------------+
```

- **Simulation:** `step(state, commands) -> { state, events }`. Fixed tick of 50 ms (20 Hz). Deterministic for a given seed and command list.
- **GameSession** holds the current state, queues commands, accumulates frame time and runs whole ticks. It exposes `start(seed)`, `dispatch(command)`, `advance(ms)`, `pause()`, `resume()`, `onEvents(listener)` and a snapshot.
- **Clock:** `NightScene.update` calls `advance(delta)`. One call processes at most 250 ms, so a stalled tab never fast-forwards the night. Hidden tab pauses the session.
- **React** creates the session and passes it to Phaser when the game is constructed.

### Core types

```ts
type RoomId = 'studio' | 'landing' | 'bathroom' | 'living' | 'kitchen';
type AnchorKind = 'light' | 'nudge' | 'knock' | 'surface';
type AnchorId = `${RoomId}.${AnchorKind}`;
type AbilityId = 'nudge' | 'flicker' | 'knock' | 'whisper' | 'blackout' | 'apparition' | 'scream';
type StreamerState = 'STREAMING' | 'REACTING' | 'INVESTIGATING' | 'RESTORING' | 'ON_BREAK'
  | 'RETURNING' | 'FLEEING' | 'SCREAMING' | 'WALKING_OUT' | 'SIGNING_OFF';
type Outcome = 'clipped' | 'walkout' | 'signed_off';

type Command =
  | { type: 'drift'; room: RoomId }
  | { type: 'use'; ability: AbilityId; anchor?: AnchorId };

type SimEvent =
  | { type: 'abilityUsed'; ability: AbilityId; room: RoomId; anchor?: AnchorId }
  | { type: 'commandRejected'; reason: RejectReason }
  | { type: 'perceived'; ability: AbilityId; room: RoomId; dread: number; suspicion: number }
  | { type: 'streamerState'; from: StreamerState; to: StreamerState }
  | { type: 'tierReached'; tier: 1 | 2 | 3 }
  | { type: 'objectiveComplete'; objective: 1 | 2 | 3 }
  | { type: 'lightChanged'; room: RoomId; on: boolean }
  | { type: 'secured'; anchor: AnchorId }
  | { type: 'torchTaken' }
  | { type: 'line'; lineId: string }
  | { type: 'ended'; outcome: Outcome };
```

`RejectReason` is a closed union (`drifting`, `cooldown`, `presence`, `locked`, `target`, `light_off`, `secured`, `ending`, and one per unmet Scream condition). The interface maps each to a message.

## 5. Rendering

- One stage of 1920x1080. `scale = min(viewportW / 1920, viewportH / 1080)`, letterboxed. A shared `useStageScale` hook sizes the Phaser parent (Scale mode `FIT`) and sets the CSS transform on the React layer above it.
- Phaser draws the House and Feed regions from GDD section 11. React draws the rest, plus captions and screens. React's layer uses `pointer-events: none` except on its own controls.
- Below 1280x720 or in portrait, React shows a "window too small" message and pauses.

House draw order, back to front: rooms, light pools, wall and surface props, apparition, chair, Wren, desk, remaining props, darkness rectangles, presence and effects, target highlights, house frame, vignette, emotes.

Feed draw order: `ENV_FEED_BG`, then `ENV_FEED_CHAIR` or the current expression, `CHR_HUSH_WEBCAM`, `CHR_HUSH_SCREAM`, static. The apparition is above the portrait so that a portrait with its own background cannot hide it. The finale hides the feed background's lighting with a dark tint.

- Dark room: Ink rectangle at 70% opacity with its light pool off. Wren stays visible.
- Views interpolate Wren's position between ticks. Views hold no rules.

## 6. State management

| State | Owner | Lifetime |
|---|---|---|
| Night state | `sim` through GameSession | One run |
| Current screen, chosen ability, focused target | UI store | Session |
| Settings, records | `session/storage`, in `localStorage` | Persistent |

The UI store is a small `subscribe`/`getSnapshot` object read through `useSyncExternalStore`. It publishes immutable snapshots after events and otherwise at 10 Hz at most, so React never renders per frame. The chosen ability lives here because both the ability bar and the house need it.

Saved data uses key `streamer-screamer:v1`, is validated on load and falls back to defaults if missing, corrupt or blocked.

## 7. Simulation systems

Order within a tick:

1. If an ending is in progress, advance only that ending.
2. Advance clock, Presence, cooldowns, drift, blackout timers and novelty recovery.
3. Apply Dread and Suspicion decay.
4. Apply commands in arrival order. Validate, spend, then create a stimulus.
5. Resolve due stimuli (including the delayed webcam Apparition): perception, Dread, Suspicion, tier, reaction.
6. Advance Wren: timers, movement, decisions.
7. Update objectives.
8. Check endings: Scream begun, then Suspicion at 100, then clock at 10:00.

Each system is a function over state in its own file: `presence`, `perception`, `meters`, `streamer`, `objectives`, `endings`, `layers` (combos and Wren's adaptation). All constants come from `data/balance.ts`.

Randomness uses one seeded generator stored in the state. Cosmetic variation (chat, sound variants) uses a separate generator so it cannot change outcomes.

## 8. Streamer AI

A finite-state machine with the priority list from GDD 8.1. Each state has `enter`, `tick` and `next` functions. A single `decide(state, stimulus)` function implements GDD 8.3 and 8.4 in this order: flee, investigate, resume; restoring is checked whenever a reaction, inspection or break ends.

Travel uses a route of waypoints over the five-room graph, computed by breadth-first search. Every route is unique because the house has no loops. Movement changes x along a floor; stairs are a timed segment.

A development-only panel shows state, last perception, score, jitter and gains, so any decision can be explained.

## 9. Input

House clicks go through Phaser hit areas; everything else is DOM. Keyboard input is handled once, in `ui/useControls`, and becomes store changes or commands. Phaser's keyboard plugin is disabled to avoid double handling. Input is ignored during endings.

## 10. Assets and audio

- `src/assets/manifest.ts` lists key, path, size, frame count and type for each runtime asset. A test compares it with `docs/ASSET_MANIFEST.md` and the files on disk.
- BootScene loads everything the night needs behind a progress bar. HTML-side SVGs and fonts load through CSS and `<img>`. `UI_FAVICON` and `UI_SHARE` are referenced only by `index.html`.
- A failed image becomes a labelled placeholder rectangle in development. In production a failed required file shows a retry screen.
- Until final art arrives, placeholder pictures ship under the final IDs and sizes, drawn by `npm run assets:placeholders`. Importing real art replaces them with no code change.

**AudioDirector** maps simulation events to sounds. Buses are Master, Music (MUS), Effects (SFX and AMB) and Voice (VOX). Final volume = asset level x (bus slider squared) x (master slider squared) x duck x comfort reduction. Ducking is a separate factor, so it never overwrites a player's slider. Music and ambience duck under Voice and drop to silence in the Scream wind-up. Repeated sounds rotate variants and vary pitch by up to one semitone.

## 11. Performance budgets

| Item | Budget |
|---|---|
| Frame rate | 60 fps on a 2020-class integrated-graphics laptop |
| Simulation tick | Under 1 ms |
| JavaScript | 600 KB compressed or less, Phaser included |
| Asset download, one audio format | 12 MB or less (sum of manifest ceilings) |
| Decoded audio | About 104 MB |
| Uncompressed textures | About 55 MB, excluding placeholders |
| Browsers | Latest two versions of Chrome, Edge, Firefox and Safari |

## 12. Testing

| Layer | Covers |
|---|---|
| Unit | Every formula at its boundaries: novelty steps, pacing at 4 s and 20 s, tiers, ranks, storage fallback |
| State machine | Each transition and interruption; no event moves Wren out of an ending |
| Properties | Random command streams: meters stay in range, Dread stays at 74 or less until objective 2 is complete, tiers never fall, every night ends by 10:00 plus its ending sequence, same seed gives the same result |
| Simulation bots | GDD section 13 bots: patient wins, spam walks out, idle signs off |
| Data | Anchors sit inside rooms without overlapping; asset list, manifest and files agree; import rules hold |
| Browser | Start a night, drift, use an ability by mouse and by keyboard, pause, reach each ending by seed, resize, no console errors |
| Manual | Audio sync and loudness, flash limit, fear pacing, screen-reader labels on menus |

Bots run in shards in parallel so the full automated suite stays short. Set `E2E_PORT` when two checkouts run browser tests at once. Browser tests use `?seed=` and a session handle exposed only in the test build. Rules are written test-first.

## 13. Security and privacy

No accounts, analytics, network calls or third-party scripts at runtime. Hosting is static. Chat is text rendered by React, never raw HTML.
