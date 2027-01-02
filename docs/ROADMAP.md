# STREAMER SCREAMER: Roadmap

Version 1.0, 2026-12-31. Milestones are ordered by risk and each ends with something checkable. No calendar dates are set.

| Milestone | Delivers | Done when |
|---|---|---|
| **M0 Foundation** | `app/` scaffold, pinned versions, shared stage scaling, one Phaser instance under React, test setup | **Complete:** build, type-check, unit and browser tests pass; React StrictMode effect remount leaves one canvas |
| **M1 Simulation** | All rules in `sim/` and `data/`, no graphics | **Complete:** deterministic simulation systems, GDD formula and state tests, import and anchor geometry checks; 40-seed patient baseline wins, spam walks out, idle signs off |
| **M2 Playable greybox** | Full night with shapes, HUD, captions, all endings | **Greybox implemented; playtest gate pending:** at least 5 new players finish a night; most can explain why Suspicion rose and want another try |
| **M2.5 Layers** | Scare combos, Wren's adaptation. Next candidate: three nights with a story | **Complete:** the user played it on 2027-01-02 and kept it |
| **M3 Art and audio** | **In progress.** Done: lighting, smoke, dust, torch and feed static, drawn in code; import tools; placeholder art for the whole night. Left: real art for batches A and B, sound (batch C), connecting AudioDirector | Every batch A-C asset is `final` with an origin; budgets hold |
| **M4 Polish** | Finale, motion, comfort settings, teaching prompts, tuning | First-time win rate is 25-40%; flash, keyboard and caption checks pass |
| **M5 Release** | Batch D, browser matrix, static hosting | No known blocking bugs; name and rights checks complete |

## Order of work

- M1 comes before graphics because the AI and balance are the main design risk.
- M2 decides whether to spend on art. If restraint is not fun in greybox, change the rules and repeat M2.
- The feed, Wren's expressions and the Studio are the first M3 assets, because they carry most of the mood.
- Test comfort settings during M2 as well as M4: caption and flash rules shape the effects.

## Essential and later

**Essential:** everything in the GDD's minimum viable game.

**Later, each needing a playtest reason:** more nights, a second streamer, touch layout, localisation, voiced lines, gamepad, leaderboards.

## Open items

| Item | Needed by |
|---|---|
| Choose how art and vocal recordings are sourced, with licences | Start of M3 |
| Check that the title, "Wren Calloway" and "wrenafterdark" are free to use | M5; before any public page |
| Choose a host | M5 |
