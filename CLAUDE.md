# STREAMER SCREAMER: project instructions

A single-player browser horror game. The player is The Hush, haunting an AI-controlled streamer, Wren, who must be made to scream live on camera.

## Current state

Design documents are complete. M0 Foundation and M1 Simulation are complete under `app/`. The M2 Playable greybox is implemented; its five-player go/no-go playtest is pending in `docs/ROADMAP.md`.

## Read before working

| Question | Document |
|---|---|
| Rules, numbers, AI behaviour, screens | `docs/GDD.md` |
| Architecture, types, tests, budgets | `docs/TECHNICAL_SPEC.md` |
| How something looks, sounds or moves | `docs/ASSET_BIBLE.md` |
| Asset IDs, files, sizes, status | `docs/ASSET_MANIFEST.md` |
| How to make or source art and sound | `docs/ASSET_GUIDE.md` |
| What to build next | `docs/ROADMAP.md` |

If they conflict, the GDD wins on behaviour, the spec on architecture and the Bible on style. Fix the conflict in the same change.

## Rules

- All game code goes in `app/`.
- Phaser is pinned to 3.90.0. Do not upgrade it, and avoid the APIs listed in spec section 1.
- `sim/` is pure and deterministic: no Phaser, React, DOM, `Date` or `Math.random`.
- Only the simulation changes game state. Phaser and React send commands and draw results.
- Gameplay numbers live in `app/src/data/`. When one changes, update the GDD too.
- Write rule tests before rule code. Run type-check, unit tests and build before calling work done.
- Any asset added, renamed or resized must change in the Bible, the manifest and `app/src/assets/manifest.ts` together. Use only IDs that exist in the manifest.
- Nothing may flash more than 3 times in a second. Meaningful sounds need captions.
- No gore, self-harm, sexual content, cruelty in chat, real brands or real people.
- Do not add features outside the GDD's minimum viable game without the user's agreement.

## Working alongside another agent

Claude Code (reads `CLAUDE.md`) and Codex (reads `AGENTS.md`) both work in this repository.

- Read `docs/HANDOFF.md` before starting work, and add an entry there when you finish or need the other agent.
- Keep `CLAUDE.md` and `AGENTS.md` identical. Change both together.
- Check `git status` and re-read a file before editing it; the other agent may have changed it.
- Do not overwrite, revert or delete changes you did not make without asking the user.

## Commands

- `cd app && npm start` — start the game and open it in the browser (opening `index.html` as a file does not work)
- `cd app && npm run dev` — start the development server without opening a browser
- `cd app && npm run typecheck` — run TypeScript checks
- `cd app && npm test` — run unit tests
- `cd app && npm run test:e2e` — run Playwright browser tests (requires `npx playwright install chromium` once)
- `cd app && npm run build` — type-check and build the production app
