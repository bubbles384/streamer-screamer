# STREAMER SCREAMER: Asset Manifest

Version 1.0, 2026-12-31. The production checklist for every shipped file. Descriptions and style live in `ASSET_BIBLE.md`; the two must list exactly the same IDs, dimensions, formats and purposes.

## Conventions

- **ID:** `CATEGORY_SUBJECT_DETAIL`, uppercase. It is also the runtime key.
- **Path:** relative to `app/public/assets/`, lowercase ID in a folder named after the category.
- **Categories:** `CHR` figures, `EXP` feed expressions, `ENV` environments, `OBJ` props, `VFX` effects, `UI` interface and fonts, `MUS` music, `AMB` ambience, `SFX` effects audio, `VOX` voice.
- **Anchor props** are `OBJ_<ROOM>_<KIND>` for anchor `<room>.<kind>`.
- **Batch:** A characters and rooms; B props, effects and interface; C audio; D release. A-C are roadmap milestone M3, D is M5. Every listed asset is required for release.
- **Status:** `todo`, `placeholder`, `review`, `final`.
- **Origin:** creator, tool or library plus licence. An asset cannot be `final` while this is blank.
- **Drawn in code:** rows whose origin says "no file" ship no file, and importers and checkers must skip them.
- **Max KB** is a ceiling. For audio it applies to each format; the browser downloads only one.

## Totals

| Group | Assets | Max KB |
|---|---|---|
| Visual | 82 | 5996 |
| Audio (one format) | 49 | 5300 |
| Fonts | 2 | 120 |
| **Total** | 133 | 11416 |

## Visual files

| ID | Path | Frame | Frames | File size (px) | Format | Purpose | Max KB | Batch | Status | Origin |
|---|---|---|---|---|---|---|---|---|---|---|
| `CHR_WREN_SIT` | `chr/chr_wren_sit.webp` | 192x288 | 4 | 768x288 | WebP | Loop 4 fps; STREAMING | 80 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_SIT_STARTLE` | `chr/chr_wren_sit_startle.webp` | 192x288 | 4 | 768x288 | WebP | Once 10 fps; REACTING at desk | 80 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_STAND` | `chr/chr_wren_stand.webp` | 192x288 | 4 | 768x288 | WebP | Once 8 fps; leaving the desk. Reversed to sit down | 80 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_IDLE` | `chr/chr_wren_idle.webp` | 192x288 | 4 | 768x288 | WebP | Loop 4 fps; ON_BREAK and pauses | 80 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_WALK` | `chr/chr_wren_walk.webp` | 192x288 | 8 | 1536x288 | WebP | Loop 10 fps; travel at tiers 0-1 | 160 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_SNEAK` | `chr/chr_wren_sneak.webp` | 192x288 | 8 | 1536x288 | WebP | Loop 8 fps; travel at tiers 2-3 and to investigate | 160 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_RUN` | `chr/chr_wren_run.webp` | 192x288 | 8 | 1536x288 | WebP | Loop 14 fps; FLEEING | 160 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_INSPECT` | `chr/chr_wren_inspect.webp` | 192x288 | 4 | 768x288 | WebP | Loop 4 fps; INVESTIGATING on arrival | 80 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_STARTLE` | `chr/chr_wren_startle.webp` | 192x288 | 4 | 768x288 | WebP | Once 10 fps; REACTING away from desk | 80 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_SWITCH` | `chr/chr_wren_switch.webp` | 192x288 | 4 | 768x288 | WebP | Once 8 fps; restoring a dark room | 80 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_WREN_SCREAM` | `chr/chr_wren_scream.webp` | 192x288 | 6 | 1152x288 | WebP | Once 10 fps, hold last; SCREAMING | 120 | A | placeholder | Claude Code, drawn in code; temporary |
| `EXP_WREN_NEUTRAL` | `exp/exp_wren_neutral.webp` | 480x270 | 2 | 960x270 | WebP | Tier 0 default | 90 | A | placeholder | Claude Code, drawn in code; temporary |
| `EXP_WREN_ENGAGED` | `exp/exp_wren_engaged.webp` | 480x270 | 2 | 960x270 | WebP | Tier 0 while reading chat | 90 | A | placeholder | Claude Code, drawn in code; temporary |
| `EXP_WREN_SCEPTICAL` | `exp/exp_wren_sceptical.webp` | 480x270 | 2 | 960x270 | WebP | Suspicion 50 or more, overrides tiers 0-1 | 90 | A | placeholder | Claude Code, drawn in code; temporary |
| `EXP_WREN_UNEASY` | `exp/exp_wren_uneasy.webp` | 480x270 | 2 | 960x270 | WebP | Tier 1 default | 90 | A | placeholder | Claude Code, drawn in code; temporary |
| `EXP_WREN_STARTLED` | `exp/exp_wren_startled.webp` | 480x270 | 2 | 960x270 | WebP | REACTING at desk, any tier | 90 | A | placeholder | Claude Code, drawn in code; temporary |
| `EXP_WREN_FRIGHTENED` | `exp/exp_wren_frightened.webp` | 480x270 | 2 | 960x270 | WebP | Tier 2 default | 90 | A | placeholder | Claude Code, drawn in code; temporary |
| `EXP_WREN_TERRIFIED` | `exp/exp_wren_terrified.webp` | 480x270 | 2 | 960x270 | WebP | Tier 3 default | 90 | A | placeholder | Claude Code, drawn in code; temporary |
| `EXP_WREN_SCREAM` | `exp/exp_wren_scream.webp` | 480x270 | 4 | 1920x270 | WebP | SCREAMING; plays once at 8 fps, holds last | 180 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_HUSH_MIRROR` | `chr/chr_hush_mirror.webp` | 140x180 | 1 | 140x180 | WebP | Apparition on bathroom.surface | 10 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_HUSH_WINDOW` | `chr/chr_hush_window.webp` | 200x180 | 1 | 200x180 | WebP | Apparition on kitchen.surface | 20 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_HUSH_TV` | `chr/chr_hush_tv.webp` | 240x150 | 1 | 240x150 | WebP | Apparition on living.surface | 20 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_HUSH_WEBCAM` | `chr/chr_hush_webcam.webp` | 480x270 | 1 | 480x270 | WebP | Apparition on studio.surface, layered in the feed | 50 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_HUSH_SCREAM` | `chr/chr_hush_scream.webp` | 480x270 | 4 | 1920x270 | WebP | Scream finale in the feed, 8 fps | 180 | A | placeholder | Claude Code, drawn in code; temporary |
| `CHR_HUSH_STUDIO` | `chr/chr_hush_studio.webp` | 256x400 | 1 | 256x400 | WebP | Scream finale in the house view | 40 | A | placeholder | Claude Code, drawn in code; temporary |
| `ENV_STUDIO` | `env/env_studio.webp` | 640x450 | 1 | 640x450 | WebP | Room backdrop at house position (0, 0); darkness is applied in code | 100 | A | placeholder | Claude Code, drawn in code; temporary |
| `ENV_LANDING` | `env/env_landing.webp` | 320x450 | 1 | 320x450 | WebP | Room backdrop at house position (640, 0); darkness is applied in code | 50 | A | placeholder | Claude Code, drawn in code; temporary |
| `ENV_BATHROOM` | `env/env_bathroom.webp` | 480x450 | 1 | 480x450 | WebP | Room backdrop at house position (960, 0); darkness is applied in code | 80 | A | placeholder | Claude Code, drawn in code; temporary |
| `ENV_LIVING` | `env/env_living.webp` | 800x450 | 1 | 800x450 | WebP | Room backdrop at house position (0, 450); darkness is applied in code | 130 | A | placeholder | Claude Code, drawn in code; temporary |
| `ENV_KITCHEN` | `env/env_kitchen.webp` | 640x450 | 1 | 640x450 | WebP | Room backdrop at house position (800, 450); darkness is applied in code | 100 | A | placeholder | Claude Code, drawn in code; temporary |
| `ENV_HOUSE_FRAME` | `env/env_house_frame.webp` | 1440x900 | 1 | 1440x900 | WebP | Foreground layer hiding room seams | 450 | A | placeholder | Claude Code, drawn in code; temporary |
| `ENV_FEED_BG` | `env/env_feed_bg.webp` | 480x270 | 1 | 480x270 | WebP | Back layer of the feed | 50 | A | placeholder | Claude Code, drawn in code; temporary |
| `ENV_FEED_CHAIR` | `env/env_feed_chair.webp` | 480x270 | 1 | 480x270 | WebP | Feed layer whenever Wren is away from the desk | 50 | A | placeholder | Claude Code, drawn in code; temporary |
| `ENV_MENU` | `env/env_menu.webp` | 1920x1080 | 1 | 1920x1080 | WebP | Title and results backdrop | 710 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_STUDIO_LIGHT` | `obj/obj_studio_light.webp` | 120x100 | 2 | 240x100 | WebP | Anchor studio.light; Flicker, Blackout | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_STUDIO_NUDGE` | `obj/obj_studio_nudge.webp` | 64x80 | 1 | 64x80 | WebP | Anchor studio.nudge; Nudge | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_STUDIO_KNOCK` | `obj/obj_studio_knock.webp` | 140x280 | 1 | 140x280 | WebP | Anchor studio.knock; Knock | 20 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_STUDIO_SURFACE` | `obj/obj_studio_surface.webp` | 40x40 | 1 | 40x40 | WebP | Anchor studio.surface; Apparition | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_LANDING_LIGHT` | `obj/obj_landing_light.webp` | 80x100 | 2 | 160x100 | WebP | Anchor landing.light; Flicker, Blackout | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_LANDING_NUDGE` | `obj/obj_landing_nudge.webp` | 96x120 | 1 | 96x120 | WebP | Anchor landing.nudge; Nudge | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_LANDING_KNOCK` | `obj/obj_landing_knock.webp` | 120x50 | 1 | 120x50 | WebP | Anchor landing.knock; Knock | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_BATHROOM_LIGHT` | `obj/obj_bathroom_light.webp` | 160x40 | 2 | 320x40 | WebP | Anchor bathroom.light; Flicker, Blackout | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_BATHROOM_NUDGE` | `obj/obj_bathroom_nudge.webp` | 48x80 | 1 | 48x80 | WebP | Anchor bathroom.nudge; Nudge | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_BATHROOM_KNOCK` | `obj/obj_bathroom_knock.webp` | 80x160 | 1 | 80x160 | WebP | Anchor bathroom.knock; Knock | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_BATHROOM_SURFACE` | `obj/obj_bathroom_surface.webp` | 140x180 | 1 | 140x180 | WebP | Anchor bathroom.surface; Apparition | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_LIVING_LIGHT` | `obj/obj_living_light.webp` | 100x260 | 2 | 200x260 | WebP | Anchor living.light; Flicker, Blackout | 20 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_LIVING_NUDGE` | `obj/obj_living_nudge.webp` | 160x180 | 1 | 160x180 | WebP | Anchor living.nudge; Nudge | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_LIVING_KNOCK` | `obj/obj_living_knock.webp` | 120x280 | 1 | 120x280 | WebP | Anchor living.knock; Knock | 20 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_LIVING_SURFACE` | `obj/obj_living_surface.webp` | 240x150 | 1 | 240x150 | WebP | Anchor living.surface; Apparition | 20 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_KITCHEN_LIGHT` | `obj/obj_kitchen_light.webp` | 120x120 | 2 | 240x120 | WebP | Anchor kitchen.light; Flicker, Blackout | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_KITCHEN_NUDGE` | `obj/obj_kitchen_nudge.webp` | 48x48 | 1 | 48x48 | WebP | Anchor kitchen.nudge; Nudge | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_KITCHEN_KNOCK` | `obj/obj_kitchen_knock.webp` | 160x120 | 1 | 160x120 | WebP | Anchor kitchen.knock; Knock | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_KITCHEN_SURFACE` | `obj/obj_kitchen_surface.webp` | 200x180 | 1 | 200x180 | WebP | Anchor kitchen.surface; Apparition | 20 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_STUDIO_DESK` | `obj/obj_studio_desk.webp` | 260x160 | 1 | 260x160 | WebP | Foreground occluder; Wren sits behind it | 20 | B | placeholder | Claude Code, drawn in code; temporary |
| `OBJ_STUDIO_CHAIR` | `obj/obj_studio_chair.webp` | 120x180 | 1 | 120x180 | WebP | Drawn behind Wren; visible when she leaves | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `VFX_LIGHT_POOL` | `vfx/vfx_light_pool.webp` | 512x512 | 1 | 512x512 | WebP | Additive glow under each lit lamp, tinted per room | 90 | B | review | Drawn in code by Claude Code; no file |
| `VFX_MONITOR_GLOW` | `vfx/vfx_monitor_glow.webp` | 512x512 | 1 | 512x512 | WebP | Additive glow from the desk | 90 | B | review | Drawn in code by Claude Code; no file |
| `VFX_PRESENCE` | `vfx/vfx_presence.webp` | 256x256 | 1 | 256x256 | WebP | Marks the room The Hush occupies; rotates slowly in code | 30 | B | review | Drawn in code by Claude Code; no file |
| `VFX_WISP` | `vfx/vfx_wisp.webp` | 128x128 | 6 | 768x128 | WebP | Whisper, 12 fps once | 40 | B | review | Drawn in code by Claude Code; no file |
| `VFX_RING` | `vfx/vfx_ring.webp` | 128x128 | 5 | 640x128 | WebP | Knock and Nudge noise cue, 15 fps once | 30 | B | review | Drawn in code by Claude Code; no file |
| `VFX_MOTE` | `vfx/vfx_mote.webp` | 16x16 | 1 | 16x16 | WebP | Ambient particles | 10 | B | review | Drawn in code by Claude Code; no file |
| `VFX_STATIC` | `vfx/vfx_static.webp` | 480x270 | 4 | 1920x270 | WebP | Feed distortion, 8 fps; one still frame in reduced-flash mode | 180 | B | review | Drawn in code by Claude Code; no file |
| `VFX_VIGNETTE` | `vfx/vfx_vignette.webp` | 960x540 | 1 | 960x540 | WebP | Dread vignette, scaled to the canvas; alpha follows Dread | 180 | B | review | Drawn in code by Claude Code; no file |
| `UI_EMOTE_CURIOUS` | `ui/ui_emote_curious.webp` | 48x48 | 1 | 48x48 | WebP | Investigation starts; shown over Wren in Phaser | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_EMOTE_FEAR` | `ui/ui_emote_fear.webp` | 48x48 | 1 | 48x48 | WebP | Startle; shown over Wren in Phaser | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_EMOTE_SUSPICIOUS` | `ui/ui_emote_suspicious.webp` | 48x48 | 1 | 48x48 | WebP | Suspicion passes 50 or 75; shown over Wren in Phaser | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_ABILITY_NUDGE` | `ui/ui_ability_nudge.svg` | 64x64 | 1 | 64x64 | SVG | Ability bar button, Nudge | 6 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_ABILITY_FLICKER` | `ui/ui_ability_flicker.svg` | 64x64 | 1 | 64x64 | SVG | Ability bar button, Flicker | 6 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_ABILITY_KNOCK` | `ui/ui_ability_knock.svg` | 64x64 | 1 | 64x64 | SVG | Ability bar button, Knock | 6 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_ABILITY_WHISPER` | `ui/ui_ability_whisper.svg` | 64x64 | 1 | 64x64 | SVG | Ability bar button, Whisper | 6 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_ABILITY_BLACKOUT` | `ui/ui_ability_blackout.svg` | 64x64 | 1 | 64x64 | SVG | Ability bar button, Blackout | 6 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_ABILITY_APPARITION` | `ui/ui_ability_apparition.svg` | 64x64 | 1 | 64x64 | SVG | Ability bar button, Apparition | 6 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_ABILITY_SCREAM` | `ui/ui_ability_scream.svg` | 64x64 | 1 | 64x64 | SVG | Ability bar button, Scream | 6 | B | placeholder | Claude Code, drawn in code; temporary |
| `UI_ICON_VIEWERS` | `ui/ui_icon_viewers.svg` | 32x32 | 1 | 32x32 | SVG | Viewer count | 6 | B | todo |  |
| `UI_ICON_PAUSE` | `ui/ui_icon_pause.svg` | 32x32 | 1 | 32x32 | SVG | Pause button | 6 | B | todo |  |
| `UI_ICON_LOCK` | `ui/ui_icon_lock.svg` | 32x32 | 1 | 32x32 | SVG | Locked ability | 6 | B | todo |  |
| `UI_ICON_CHECK` | `ui/ui_icon_check.svg` | 32x32 | 1 | 32x32 | SVG | Completed objective | 6 | B | todo |  |
| `UI_LOGO` | `ui/ui_logo.svg` | 960x320 | 1 | 960x320 | SVG | Title screen and results | 24 | B | todo |  |
| `UI_FAVICON` | `ui/ui_favicon.svg` | 64x64 | 1 | 64x64 | SVG | Browser tab | 6 | B | todo |  |
| `UI_SHARE` | `ui/ui_share.png` | 1200x630 | 1 | 1200x630 | PNG | Link preview image | 900 | D | todo |  |
| `VFX_SECURED` | `vfx/vfx_secured.webp` | 128x80 | 1 | 128x80 | WebP | Drawn over an anchor Wren has blocked | 10 | B | placeholder | Claude Code, drawn in code; temporary |
| `VFX_TORCH` | `vfx/vfx_torch.webp` | 320x240 | 1 | 320x240 | WebP | Additive beam from Wren once she carries the torch; mirrored in code | 30 | B | review | Drawn in code by Claude Code; no file |

## Audio files

Each ID ships as `.ogg` and `.m4a`.

| ID | Path (no extension) | Length | Channels | Loop | Format | Purpose | Max KB | Batch | Status | Origin |
|---|---|---|---|---|---|---|---|---|---|---|
| `MUS_MENU` | `mus/mus_menu` | 48 s | stereo | yes | OGG + M4A | Title and results bed | 770 | C | todo |  |
| `MUS_NIGHT_L1` | `mus/mus_night_l1` | 48 s | stereo | yes | OGG + M4A | Always on during the night | 770 | C | todo |  |
| `MUS_NIGHT_L2` | `mus/mus_night_l2` | 48 s | stereo | yes | OGG + M4A | Fades in at tier 1 | 770 | C | todo |  |
| `MUS_NIGHT_L3` | `mus/mus_night_l3` | 48 s | stereo | yes | OGG + M4A | Fades in at tier 2; full at tier 3 | 770 | C | todo |  |
| `MUS_WIN` | `mus/mus_win` | 8 s | stereo | no | OGG + M4A | Win sting | 130 | C | todo |  |
| `MUS_LOSS` | `mus/mus_loss` | 6 s | stereo | no | OGG + M4A | Loss sting | 100 | C | todo |  |
| `AMB_STUDIO` | `amb/amb_studio` | 24 s | mono | yes | OGG + M4A | Crossfades in when The Hush occupies studio | 240 | C | todo |  |
| `AMB_LANDING` | `amb/amb_landing` | 24 s | mono | yes | OGG + M4A | Crossfades in when The Hush occupies landing | 240 | C | todo |  |
| `AMB_BATHROOM` | `amb/amb_bathroom` | 24 s | mono | yes | OGG + M4A | Crossfades in when The Hush occupies bathroom | 240 | C | todo |  |
| `AMB_LIVING` | `amb/amb_living` | 24 s | mono | yes | OGG + M4A | Crossfades in when The Hush occupies living | 240 | C | todo |  |
| `AMB_KITCHEN` | `amb/amb_kitchen` | 24 s | mono | yes | OGG + M4A | Crossfades in when The Hush occupies kitchen | 240 | C | todo |  |
| `SFX_NUDGE_STUDIO` | `sfx/sfx_nudge_studio` | 1 s | mono | no | OGG + M4A | Nudge on studio.nudge | 20 | C | todo |  |
| `SFX_KNOCK_STUDIO` | `sfx/sfx_knock_studio` | 1.5 s | mono | no | OGG + M4A | Knock on studio.knock | 20 | C | todo |  |
| `SFX_NUDGE_LANDING` | `sfx/sfx_nudge_landing` | 1 s | mono | no | OGG + M4A | Nudge on landing.nudge | 20 | C | todo |  |
| `SFX_KNOCK_LANDING` | `sfx/sfx_knock_landing` | 1.5 s | mono | no | OGG + M4A | Knock on landing.knock | 20 | C | todo |  |
| `SFX_NUDGE_BATHROOM` | `sfx/sfx_nudge_bathroom` | 1 s | mono | no | OGG + M4A | Nudge on bathroom.nudge | 20 | C | todo |  |
| `SFX_KNOCK_BATHROOM` | `sfx/sfx_knock_bathroom` | 1.5 s | mono | no | OGG + M4A | Knock on bathroom.knock | 20 | C | todo |  |
| `SFX_NUDGE_LIVING` | `sfx/sfx_nudge_living` | 1 s | mono | no | OGG + M4A | Nudge on living.nudge | 20 | C | todo |  |
| `SFX_KNOCK_LIVING` | `sfx/sfx_knock_living` | 1.5 s | mono | no | OGG + M4A | Knock on living.knock | 20 | C | todo |  |
| `SFX_NUDGE_KITCHEN` | `sfx/sfx_nudge_kitchen` | 1 s | mono | no | OGG + M4A | Nudge on kitchen.nudge | 20 | C | todo |  |
| `SFX_KNOCK_KITCHEN` | `sfx/sfx_knock_kitchen` | 1.5 s | mono | no | OGG + M4A | Knock on kitchen.knock | 20 | C | todo |  |
| `SFX_FLICKER` | `sfx/sfx_flicker` | 1 s | mono | no | OGG + M4A | Flicker | 20 | C | todo |  |
| `SFX_BLACKOUT` | `sfx/sfx_blackout` | 1.5 s | mono | no | OGG + M4A | Blackout | 20 | C | todo |  |
| `SFX_SWITCH` | `sfx/sfx_switch` | 0.3 s | mono | no | OGG + M4A | Wren restores a light | 10 | C | todo |  |
| `SFX_WHISPER_1` | `sfx/sfx_whisper_1` | 2.5 s | mono | no | OGG + M4A | Whisper variant | 30 | C | todo |  |
| `SFX_WHISPER_2` | `sfx/sfx_whisper_2` | 2.5 s | mono | no | OGG + M4A | Whisper variant | 30 | C | todo |  |
| `SFX_WHISPER_3` | `sfx/sfx_whisper_3` | 2.5 s | mono | no | OGG + M4A | Whisper variant | 30 | C | todo |  |
| `SFX_APPARITION` | `sfx/sfx_apparition` | 2 s | mono | no | OGG + M4A | Apparition appears | 20 | C | todo |  |
| `SFX_SCREAM_WINDUP` | `sfx/sfx_scream_windup` | 2.5 s | mono | no | OGG + M4A | Scream wind-up | 30 | C | todo |  |
| `SFX_SCREAM_HUSH` | `sfx/sfx_scream_hush` | 3 s | mono | no | OGG + M4A | Scream finale | 40 | C | todo |  |
| `SFX_STEP_1` | `sfx/sfx_step_1` | 0.3 s | mono | no | OGG + M4A | Footstep variant | 10 | C | todo |  |
| `SFX_STEP_2` | `sfx/sfx_step_2` | 0.3 s | mono | no | OGG + M4A | Footstep variant | 10 | C | todo |  |
| `SFX_STEP_3` | `sfx/sfx_step_3` | 0.3 s | mono | no | OGG + M4A | Footstep variant | 10 | C | todo |  |
| `SFX_DRIFT` | `sfx/sfx_drift` | 0.8 s | mono | no | OGG + M4A | The Hush changes room | 10 | C | todo |  |
| `SFX_TYPING` | `sfx/sfx_typing` | 4 s | mono | yes | OGG + M4A | STREAMING | 40 | C | todo |  |
| `VOX_WREN_BREATH_CALM` | `vox/vox_wren_breath_calm` | 4 s | mono | yes | OGG + M4A | Tier 1 | 40 | C | todo |  |
| `VOX_WREN_BREATH_FEAR` | `vox/vox_wren_breath_fear` | 4 s | mono | yes | OGG + M4A | Tiers 2-3 | 40 | C | todo |  |
| `VOX_WREN_GASP_1` | `vox/vox_wren_gasp_1` | 0.8 s | mono | no | OGG + M4A | Startle variant | 10 | C | todo |  |
| `VOX_WREN_GASP_2` | `vox/vox_wren_gasp_2` | 0.8 s | mono | no | OGG + M4A | Startle variant | 10 | C | todo |  |
| `VOX_WREN_WHIMPER` | `vox/vox_wren_whimper` | 1.2 s | mono | no | OGG + M4A | Startle at tier 3 | 20 | C | todo |  |
| `VOX_WREN_SCREAM` | `vox/vox_wren_scream` | 3 s | mono | no | OGG + M4A | Scream finale | 40 | C | todo |  |
| `SFX_UI_SELECT` | `sfx/sfx_ui_select` | 0.2 s | mono | no | OGG + M4A | Button or ability chosen | 10 | C | todo |  |
| `SFX_UI_INVALID` | `sfx/sfx_ui_invalid` | 0.3 s | mono | no | OGG + M4A | Action refused | 10 | C | todo |  |
| `SFX_UI_UNLOCK` | `sfx/sfx_ui_unlock` | 1 s | mono | no | OGG + M4A | Ability unlocked | 20 | C | todo |  |
| `SFX_UI_OBJECTIVE` | `sfx/sfx_ui_objective` | 1 s | mono | no | OGG + M4A | Objective complete | 20 | C | todo |  |
| `SFX_UI_CHAT` | `sfx/sfx_ui_chat` | 0.1 s | mono | no | OGG + M4A | New chat burst | 10 | C | todo |  |
| `SFX_SECURE` | `sfx/sfx_secure` | 1.5 s | mono | no | OGG + M4A | Wren blocks an overused object | 20 | C | todo |  |
| `SFX_TORCH` | `sfx/sfx_torch` | 0.4 s | mono | no | OGG + M4A | Wren takes the torch | 10 | C | todo |  |
| `SFX_COMBO` | `sfx/sfx_combo` | 1.5 s | mono | no | OGG + M4A | A combo lands | 20 | C | todo |  |

## Font files

| ID | Path | Format | Purpose | Max KB | Batch | Status | Origin |
|---|---|---|---|---|---|---|---|
| `UI_FONT_REGULAR` | `ui/ui_font_regular.woff2` | WOFF2 | Body text and chat | 60 | B | todo |  |
| `UI_FONT_BOLD` | `ui/ui_font_bold.woff2` | WOFF2 | Headings, meters and buttons | 60 | B | todo |  |
