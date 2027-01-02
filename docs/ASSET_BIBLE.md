# STREAMER SCREAMER: Asset Bible

Version 1.0, 2026-12-31. This document owns how assets look, sound and move. IDs, dimensions and purposes match `ASSET_MANIFEST.md`, which tracks files and production status. Rules come from `GDD.md`.

## 1. Art direction

**A warm house being drained.** Painted 2D with visible dry-brush texture and soft edges. Each room has one warm light; everything outside it falls into blue-black. Violet belongs to the stream. Pale cold green belongs to The Hush and appears nowhere else.

| Role | Hex | Use |
|---|---|---|
| Ink | `#0B0D14` | Darkness, page background |
| Slate | `#1E2433` | Panels, shadowed walls |
| Bone | `#E8E1D3` | Text, highlights |
| Lamp | `#E0A458` | Lamps and other practical lights |
| Stream violet | `#8E6BD8` | Monitor glow, LIVE elements |
| Hush green | `#A9D6C2` | The Hush, Presence meter, valid targets |
| Dread red | `#B5413C` | Dread meter, danger |
| Suspicion amber | `#D9B93B` | Suspicion meter |

### Style codes

| Code | Visual style |
|---|---|
| ST-ROOM | Painted interiors, straight-on, no vanishing-point drama. Muted mid-tones, lived-in clutter, detail concentrated near the light |
| ST-PROP | As ST-ROOM with a slightly crisper edge and 10% lighter values, so anchors read against the backdrop |
| ST-FIG | Painted figure, clear silhouette, minimal facial detail at this size, thin warm rim light on the lamp side |
| ST-CAM | Webcam look: closer, slightly wide lens, violet key from the monitor, soft noise, crushed blacks |
| ST-HUSH | Unfinished charcoal, edges that never resolve, no visible eyes, Hush green only at the rim |
| ST-FX | Soft greyscale or near-white shapes on transparency, tinted in code |
| ST-ICON | Hand-scratched single-weight marks in Bone, no gradients, legible at 32 px |

**Avoid:** gore, real brands or platform logos, readable real-world text, likenesses of real people, neon cyberpunk, clean vector-flat rooms.

## 2. Characters

### Wren Calloway (streamer)

27, she/her. Medium height and build, brown skin, dark curls in a loose bun, round wire glasses, oversized rust-orange cardigan over a grey tee, dark leggings, mismatched socks. Large headset at the desk, around her neck elsewhere. She is dry, quick and used to performing calm. Fear should look like someone trying to stay professional.

- **House figure:** about 264 px tall in a 192x288 frame, feet at the bottom centre (pivot 0.5, 1.0). Drawn facing right and mirrored in code. Seated frames keep the same pivot below the chair.
- **Feed portrait:** head and chest, eyes at about 38% of frame height, identical framing on every sheet so expressions swap without jumping.

### The Hush (player)

Roughly human, about 390 px tall in the house view, too narrow, arms a little too long. The face is a smudge with one readable feature: a mouth that is slightly open. It never blinks, runs or gestures. During play it shows only as cold smoke in the occupied room; its body appears in reflections and the finale.

## 3. Production rules

- Paint at 2x, deliver at the listed 1x size. Keep layered sources outside the shipped build.
- Sprite sheets are one horizontal row, equal frames, no padding or trimming. Sheet width is frame width times frame count and never exceeds 4096 px.
- Raster art ships as WebP in sRGB with straight alpha. Icons are SVG with a `viewBox` and no embedded fonts or scripts.
- Room art is painted **lit and empty of anchors**. Code adds darkness, light pools, props and motion.
- Every shipped file needs a recorded origin and licence in the manifest. Reject anything with unclear rights.

## 4. Visual assets

Dimensions are per frame. "Purpose" is how the game uses the asset.

### Wren: house animations

| ID | Dimensions | Frames | Format | Description | Style | Purpose |
|---|---|---|---|---|---|---|
| `CHR_WREN_SIT` | 192x288 | 4 | WebP | Seated at the desk, typing and breathing, seen in profile | ST-FIG | Loop 4 fps; STREAMING |
| `CHR_WREN_SIT_STARTLE` | 192x288 | 4 | WebP | Seated flinch, hands leave the keyboard | ST-FIG | Once 10 fps; REACTING at desk |
| `CHR_WREN_STAND` | 192x288 | 4 | WebP | Rises from the chair | ST-FIG | Once 8 fps; leaving the desk. Reversed to sit down |
| `CHR_WREN_IDLE` | 192x288 | 4 | WebP | Standing, weight shifting | ST-FIG | Loop 4 fps; ON_BREAK and pauses |
| `CHR_WREN_WALK` | 192x288 | 8 | WebP | Relaxed walk | ST-FIG | Loop 10 fps; travel at tiers 0-1 |
| `CHR_WREN_SNEAK` | 192x288 | 8 | WebP | Slow walk, shoulders up, one hand on the wall | ST-FIG | Loop 8 fps; travel at tiers 2-3 and to investigate |
| `CHR_WREN_RUN` | 192x288 | 8 | WebP | Panicked run looking back | ST-FIG | Loop 14 fps; FLEEING |
| `CHR_WREN_INSPECT` | 192x288 | 4 | WebP | Leans in and studies an object | ST-FIG | Loop 4 fps; INVESTIGATING on arrival |
| `CHR_WREN_STARTLE` | 192x288 | 4 | WebP | Standing jump back | ST-FIG | Once 10 fps; REACTING away from desk |
| `CHR_WREN_SWITCH` | 192x288 | 4 | WebP | Reaches up and works a light switch | ST-FIG | Once 8 fps; restoring a dark room |
| `CHR_WREN_SCREAM` | 192x288 | 6 | WebP | Seated, thrown back in the chair, screaming | ST-FIG | Once 10 fps, hold last; SCREAMING |

### Wren: feed expression sheet

| ID | Dimensions | Frames | Format | Description | Style | Purpose |
|---|---|---|---|---|---|---|
| `EXP_WREN_NEUTRAL` | 480x270 | 2 | WebP | Relaxed, eyes on the screen. Frames: mouth closed, mouth open | ST-CAM | Tier 0 default |
| `EXP_WREN_ENGAGED` | 480x270 | 2 | WebP | Bright on-air grin. Frames: mouth closed, mouth open | ST-CAM | Tier 0 while reading chat |
| `EXP_WREN_SCEPTICAL` | 480x270 | 2 | WebP | One brow raised, mouth tight. Frames: mouth closed, mouth open | ST-CAM | Suspicion 50 or more, overrides tiers 0-1 |
| `EXP_WREN_UNEASY` | 480x270 | 2 | WebP | Smile fading, eyes sliding off-camera. Frames: mouth closed, mouth open | ST-CAM | Tier 1 default |
| `EXP_WREN_STARTLED` | 480x270 | 2 | WebP | Wide eyes, sharp breath. Frames: mouth closed, mouth open | ST-CAM | REACTING at desk, any tier |
| `EXP_WREN_FRIGHTENED` | 480x270 | 2 | WebP | Pale, tense jaw, shallow breath. Frames: mouth closed, mouth open | ST-CAM | Tier 2 default |
| `EXP_WREN_TERRIFIED` | 480x270 | 2 | WebP | Wet eyes, frozen, barely speaking. Frames: mouth closed, mouth open | ST-CAM | Tier 3 default |
| `EXP_WREN_SCREAM` | 480x270 | 4 | WebP | Full scream filling the frame | ST-CAM | SCREAMING; plays once at 8 fps, holds last |

### The Hush

| ID | Dimensions | Frames | Format | Description | Style | Purpose |
|---|---|---|---|---|---|---|
| `CHR_HUSH_MIRROR` | 140x180 | 1 | WebP | The Hush behind the viewer, face out of focus | ST-HUSH | Apparition on bathroom.surface |
| `CHR_HUSH_WINDOW` | 200x180 | 1 | WebP | The Hush outside the glass, too tall for the frame | ST-HUSH | Apparition on kitchen.surface |
| `CHR_HUSH_TV` | 240x150 | 1 | WebP | The Hush seated in the reflected room | ST-HUSH | Apparition on living.surface |
| `CHR_HUSH_WEBCAM` | 480x270 | 1 | WebP | The Hush in the dark behind the chair; transparent elsewhere | ST-HUSH | Apparition on studio.surface, layered in the feed |
| `CHR_HUSH_SCREAM` | 480x270 | 4 | WebP | The Hush leaning over the chair, jaw opening past human range | ST-HUSH | Scream finale in the feed, 8 fps |
| `CHR_HUSH_STUDIO` | 256x400 | 1 | WebP | Full-height figure standing behind the chair | ST-HUSH | Scream finale in the house view |

### Environments

| ID | Dimensions | Frames | Format | Description | Style | Purpose |
|---|---|---|---|---|---|---|
| `ENV_STUDIO` | 640x450 | 1 | WebP | Desk nook on the left, foam panels, shelf, purple LED spill. Drawn lit, with no anchor props painted in | ST-ROOM | Room backdrop at house position (0, 0); darkness is applied in code |
| `ENV_LANDING` | 320x450 | 1 | WebP | Narrow landing, faded wallpaper, stairhead centre-right. Drawn lit, with no anchor props painted in | ST-ROOM | Room backdrop at house position (640, 0); darkness is applied in code |
| `ENV_BATHROOM` | 480x450 | 1 | WebP | Green tile, basin under the mirror, shower curtain half drawn. Drawn lit, with no anchor props painted in | ST-ROOM | Room backdrop at house position (960, 0); darkness is applied in code |
| `ENV_LIVING` | 800x450 | 1 | WebP | Sagging sofa, rug, stairs rising on the right. Drawn lit, with no anchor props painted in | ST-ROOM | Room backdrop at house position (0, 450); darkness is applied in code |
| `ENV_KITCHEN` | 640x450 | 1 | WebP | Counter run, sink under the window, humming fridge. Drawn lit, with no anchor props painted in | ST-ROOM | Room backdrop at house position (800, 450); darkness is applied in code |
| `ENV_HOUSE_FRAME` | 1440x900 | 1 | WebP | Cut-away walls, floors, roofline and open doorways; rooms transparent | ST-ROOM | Foreground layer hiding room seams |
| `ENV_FEED_BG` | 480x270 | 1 | WebP | Webcam view of the studio wall behind the chair, no chair or person | ST-CAM | Back layer of the feed |
| `ENV_FEED_CHAIR` | 480x270 | 1 | WebP | Empty chair, transparent elsewhere | ST-CAM | Feed layer whenever Wren is away from the desk |
| `ENV_MENU` | 1920x1080 | 1 | WebP | The house at night from the street, one window lit violet | ST-ROOM | Title and results backdrop |

### Interactive objects and furniture

| ID | Dimensions | Frames | Format | Description | Style | Purpose |
|---|---|---|---|---|---|---|
| `OBJ_STUDIO_LIGHT` | 120x100 | 2 | WebP | Paper-shade ceiling lamp. Frames: on, off | ST-PROP | Anchor studio.light; Flicker, Blackout |
| `OBJ_STUDIO_NUDGE` | 64x80 | 1 | WebP | Resin moth figurine on a wall shelf | ST-PROP | Anchor studio.nudge; Nudge |
| `OBJ_STUDIO_KNOCK` | 140x280 | 1 | WebP | Built-in closet with louvred doors | ST-PROP | Anchor studio.knock; Knock |
| `OBJ_STUDIO_SURFACE` | 40x40 | 1 | WebP | Clip-on webcam with a red live lamp | ST-PROP | Anchor studio.surface; Apparition |
| `OBJ_LANDING_LIGHT` | 80x100 | 2 | WebP | Bare bulb in a wire cage. Frames: on, off | ST-PROP | Anchor landing.light; Flicker, Blackout |
| `OBJ_LANDING_NUDGE` | 96x120 | 1 | WebP | Crooked family photo, faces lost to glare | ST-PROP | Anchor landing.nudge; Nudge |
| `OBJ_LANDING_KNOCK` | 120x50 | 1 | WebP | Attic hatch with a pull cord | ST-PROP | Anchor landing.knock; Knock |
| `OBJ_BATHROOM_LIGHT` | 160x40 | 2 | WebP | Strip light above the mirror. Frames: on, off | ST-PROP | Anchor bathroom.light; Flicker, Blackout |
| `OBJ_BATHROOM_NUDGE` | 48x80 | 1 | WebP | Glass bottle on a small shelf | ST-PROP | Anchor bathroom.nudge; Nudge |
| `OBJ_BATHROOM_KNOCK` | 80x160 | 1 | WebP | Boxed-in pipework with a loose panel | ST-PROP | Anchor bathroom.knock; Knock |
| `OBJ_BATHROOM_SURFACE` | 140x180 | 1 | WebP | Medicine-cabinet mirror | ST-PROP | Anchor bathroom.surface; Apparition |
| `OBJ_LIVING_LIGHT` | 100x260 | 2 | WebP | Tall floor lamp with a fabric shade. Frames: on, off | ST-PROP | Anchor living.light; Flicker, Blackout |
| `OBJ_LIVING_NUDGE` | 160x180 | 1 | WebP | Bentwood rocking chair | ST-PROP | Anchor living.nudge; Nudge |
| `OBJ_LIVING_KNOCK` | 120x280 | 1 | WebP | Front door with chain and spyhole | ST-PROP | Anchor living.knock; Knock |
| `OBJ_LIVING_SURFACE` | 240x150 | 1 | WebP | Old flat TV, switched off | ST-PROP | Anchor living.surface; Apparition |
| `OBJ_KITCHEN_LIGHT` | 120x120 | 2 | WebP | Enamel pendant lamp. Frames: on, off | ST-PROP | Anchor kitchen.light; Flicker, Blackout |
| `OBJ_KITCHEN_NUDGE` | 48x48 | 1 | WebP | Chipped mug on the counter | ST-PROP | Anchor kitchen.nudge; Nudge |
| `OBJ_KITCHEN_KNOCK` | 160x120 | 1 | WebP | Wall cabinet with a warped door | ST-PROP | Anchor kitchen.knock; Knock |
| `OBJ_KITCHEN_SURFACE` | 200x180 | 1 | WebP | Window over the sink, black outside | ST-PROP | Anchor kitchen.surface; Apparition |
| `OBJ_STUDIO_DESK` | 260x160 | 1 | WebP | Desk with monitor, keyboard and mic, centred at (150, 330) | ST-PROP | Foreground occluder; Wren sits behind it |
| `OBJ_STUDIO_CHAIR` | 120x180 | 1 | WebP | High-backed desk chair, centred at (190, 320) | ST-PROP | Drawn behind Wren; visible when she leaves |

### Visual effects

Every ST-FX effect except `VFX_SECURED` is drawn in code, in `app/src/game/proceduralTextures.ts` and `StageGame.ts`, and needs no artwork. Wisps and rings are drawn as lines. The sizes below apply if a painted file replaces one later.

| ID | Dimensions | Frames | Format | Description | Style | Purpose |
|---|---|---|---|---|---|---|
| `VFX_LIGHT_POOL` | 512x512 | 1 | WebP | Soft warm radial glow | ST-FX | Additive glow under each lit lamp, tinted per room |
| `VFX_MONITOR_GLOW` | 512x512 | 1 | WebP | Soft violet cone | ST-FX | Additive glow from the desk |
| `VFX_PRESENCE` | 256x256 | 1 | WebP | Cold smoke curl with a hollow centre | ST-FX | Marks the room The Hush occupies; rotates slowly in code |
| `VFX_WISP` | 128x128 | 6 | WebP | Breath-like curl that dissipates | ST-FX | Whisper, 12 fps once |
| `VFX_RING` | 128x128 | 5 | WebP | Broken sound ring | ST-FX | Knock and Nudge noise cue, 15 fps once |
| `VFX_MOTE` | 16x16 | 1 | WebP | Dust speck | ST-FX | Ambient particles |
| `VFX_STATIC` | 480x270 | 4 | WebP | Compression blocks and scan noise, low contrast | ST-FX | Feed distortion, 8 fps; one still frame in reduced-flash mode |
| `VFX_VIGNETTE` | 960x540 | 1 | WebP | Soft black edge | ST-FX | Dread vignette, scaled to the canvas; alpha follows Dread |
| `VFX_SECURED` | 128x80 | 1 | WebP | Two crossed boards, nailed at a hurried angle | ST-PROP | Drawn over an anchor Wren has blocked |
| `VFX_TORCH` | 320x240 | 1 | WebP | Soft warm torch cone, narrow at the left, dust in the beam | ST-FX | Additive beam from Wren once she carries the torch; mirrored in code |

### Interface artwork

| ID | Dimensions | Frames | Format | Description | Style | Purpose |
|---|---|---|---|---|---|---|
| `UI_EMOTE_CURIOUS` | 48x48 | 1 | WebP | Hand-drawn question mark | ST-ICON | Investigation starts; shown over Wren in Phaser |
| `UI_EMOTE_FEAR` | 48x48 | 1 | WebP | Three jagged strokes | ST-ICON | Startle; shown over Wren in Phaser |
| `UI_EMOTE_SUSPICIOUS` | 48x48 | 1 | WebP | Narrowed eye | ST-ICON | Suspicion passes 50 or 75; shown over Wren in Phaser |
| `UI_ABILITY_NUDGE` | 64x64 | 1 | SVG | Tilting object | ST-ICON | Ability bar button, Nudge |
| `UI_ABILITY_FLICKER` | 64x64 | 1 | SVG | Broken bulb | ST-ICON | Ability bar button, Flicker |
| `UI_ABILITY_KNOCK` | 64x64 | 1 | SVG | Knuckles | ST-ICON | Ability bar button, Knock |
| `UI_ABILITY_WHISPER` | 64x64 | 1 | SVG | Lips dissolving to smoke | ST-ICON | Ability bar button, Whisper |
| `UI_ABILITY_BLACKOUT` | 64x64 | 1 | SVG | Bulb filled black | ST-ICON | Ability bar button, Blackout |
| `UI_ABILITY_APPARITION` | 64x64 | 1 | SVG | Figure in a frame | ST-ICON | Ability bar button, Apparition |
| `UI_ABILITY_SCREAM` | 64x64 | 1 | SVG | Open jaw | ST-ICON | Ability bar button, Scream |
| `UI_ICON_VIEWERS` | 32x32 | 1 | SVG | Eye | ST-ICON | Viewer count |
| `UI_ICON_PAUSE` | 32x32 | 1 | SVG | Two bars | ST-ICON | Pause button |
| `UI_ICON_LOCK` | 32x32 | 1 | SVG | Padlock | ST-ICON | Locked ability |
| `UI_ICON_CHECK` | 32x32 | 1 | SVG | Scratched tick | ST-ICON | Completed objective |
| `UI_LOGO` | 960x320 | 1 | SVG | STREAMER SCREAMER wordmark; the second word splits like a clipped waveform | ST-ICON | Title screen and results |
| `UI_FAVICON` | 64x64 | 1 | SVG | Open jaw inside a record dot | ST-ICON | Browser tab |
| `UI_SHARE` | 1200x630 | 1 | PNG | Key art: the feed with The Hush behind Wren, logo at left | ST-CAM | Link preview image |

### Animation notes

- Prop motion is tweened in code. Nudge: 6 px slide and 4 degree tilt over 0.4 s, settling slightly off its start. Knock: three 3 px shakes timed to the sound.
- Flicker: 3 dips over 1.5 s. With reduced flashing: one 1.5 s fade down and back.
- Apparitions fade in over 0.8 s, hold for 1.5 s and vanish in a single frame.
- Presence smoke moves by tween. The Hush never uses a walk cycle.

## 5. Interface elements built in code

Panels, meters, buttons, chat rows and captions are HTML and CSS using the palette above, so they need no image files.

| Element | Specification |
|---|---|
| Panel | Slate at 92% opacity, 1 px Bone border at 15%, square corners |
| Ability button | 160x128, icon at top, name, key and cost below. States: ready, chosen (Hush green border), cooling (vertical wipe), too expensive (cost in Dread red), locked (padlock) |
| Presence meter | 1376x16 bar above the buttons, Hush green |
| Dread and Suspicion meters | 432x24. Dread has solid fill and tier ticks at 30, 50, 75, with a Scream mark at 80. Suspicion has diagonal hatching and ticks at 50 and 75 |
| Text | Atkinson Hyperlegible, 20 px minimum on the 1920x1080 stage |
| Focus | 3 px Bone outline with 2 px gap |

### Fonts

| ID | Dimensions | Format | Description | Visual style | Purpose |
|---|---|---|---|---|---|
| `UI_FONT_REGULAR` | n/a (scalable) | WOFF2 | Atkinson Hyperlegible Regular, SIL Open Font License | Open, highly legible sans | Body text and chat |
| `UI_FONT_BOLD` | n/a (scalable) | WOFF2 | Atkinson Hyperlegible Bold, SIL Open Font License | Open, highly legible sans | Headings, meters and buttons |

## 6. Audio direction

The house has a constant, comfortable noise floor. The Hush removes sound more often than it adds it. The loudest moment is preceded by the quietest.

- Deliver 44.1 kHz audio as Ogg Vorbis with an M4A (AAC) fallback. Masters stay as 24-bit WAV outside the build.
- Aim for about -18 LUFS integrated over a full night (plus or minus 2), true peak at or below -1 dBTP. The finale peaks no higher than -3 dBTP.
- The three `MUS_NIGHT` layers share length, tempo and key and must start together. Loops must be seamless.
- Whispers contain no intelligible words. Wren's lines are captions only in the MVP; her voice files are non-verbal.
- Vocal performers must consent to this use in writing, and the licence goes in the manifest.

## 7. Audio assets

### Music

Style for all: sparse, detuned, tape-worn. Format: OGG + M4A.

| ID | Length | Channels | Loop | Description | Purpose |
|---|---|---|---|---|---|
| `MUS_MENU` | 48 s | stereo | yes | Detuned music box under tape hiss | Title and results bed |
| `MUS_NIGHT_L1` | 48 s | stereo | yes | Low drone, slow pulse at 60 BPM | Always on during the night |
| `MUS_NIGHT_L2` | 48 s | stereo | yes | Bowed metal and heartbeat, same length and key as L1 | Fades in at tier 1 |
| `MUS_NIGHT_L3` | 48 s | stereo | yes | High string cluster, same length and key as L1 | Fades in at tier 2; full at tier 3 |
| `MUS_WIN` | 8 s | stereo | no | The drone resolves into a human-sounding exhale | Win sting |
| `MUS_LOSS` | 6 s | stereo | no | Stream disconnect tone that decays to room noise | Loss sting |

### Ambience

Style for all: natural and close, no melody. Format: OGG + M4A.

| ID | Length | Channels | Loop | Description | Purpose |
|---|---|---|---|---|---|
| `AMB_STUDIO` | 24 s | mono | yes | PC fans, faint electrical hum | Crossfades in when The Hush occupies studio |
| `AMB_LANDING` | 24 s | mono | yes | Wood settling, hollow air | Crossfades in when The Hush occupies landing |
| `AMB_BATHROOM` | 24 s | mono | yes | Slow drip, pipe resonance | Crossfades in when The Hush occupies bathroom |
| `AMB_LIVING` | 24 s | mono | yes | Clock tick, wind at the door | Crossfades in when The Hush occupies living |
| `AMB_KITCHEN` | 24 s | mono | yes | Fridge compressor, distant traffic | Crossfades in when The Hush occupies kitchen |

### Effects

Style for all: dry, tactile, close-miked. Format: OGG + M4A.

| ID | Length | Channels | Loop | Description | Purpose |
|---|---|---|---|---|---|
| `SFX_NUDGE_STUDIO` | 1 s | mono | no | Resin moth figurine on a wall shelf shifting or tipping | Nudge on studio.nudge |
| `SFX_KNOCK_STUDIO` | 1.5 s | mono | no | Built-in closet with louvred doors struck three times | Knock on studio.knock |
| `SFX_NUDGE_LANDING` | 1 s | mono | no | Crooked family photo, faces lost to glare shifting or tipping | Nudge on landing.nudge |
| `SFX_KNOCK_LANDING` | 1.5 s | mono | no | Attic hatch with a pull cord struck three times | Knock on landing.knock |
| `SFX_NUDGE_BATHROOM` | 1 s | mono | no | Glass bottle on a small shelf shifting or tipping | Nudge on bathroom.nudge |
| `SFX_KNOCK_BATHROOM` | 1.5 s | mono | no | Boxed-in pipework with a loose panel struck three times | Knock on bathroom.knock |
| `SFX_NUDGE_LIVING` | 1 s | mono | no | Bentwood rocking chair shifting or tipping | Nudge on living.nudge |
| `SFX_KNOCK_LIVING` | 1.5 s | mono | no | Front door with chain and spyhole struck three times | Knock on living.knock |
| `SFX_NUDGE_KITCHEN` | 1 s | mono | no | Chipped mug on the counter shifting or tipping | Nudge on kitchen.nudge |
| `SFX_KNOCK_KITCHEN` | 1.5 s | mono | no | Wall cabinet with a warped door struck three times | Knock on kitchen.knock |
| `SFX_FLICKER` | 1 s | mono | no | Filament buzz and tick | Flicker |
| `SFX_BLACKOUT` | 1.5 s | mono | no | Breaker thunk, hum dies | Blackout |
| `SFX_SWITCH` | 0.3 s | mono | no | Wall switch | Wren restores a light |
| `SFX_WHISPER_1` | 2.5 s | mono | no | Breathy wordless phrase A | Whisper variant |
| `SFX_WHISPER_2` | 2.5 s | mono | no | Breathy wordless phrase B | Whisper variant |
| `SFX_WHISPER_3` | 2.5 s | mono | no | Breathy wordless phrase C | Whisper variant |
| `SFX_APPARITION` | 2 s | mono | no | Reversed inhale | Apparition appears |
| `SFX_SCREAM_WINDUP` | 2.5 s | mono | no | Every hum in the house stops, pressure rises | Scream wind-up |
| `SFX_SCREAM_HUSH` | 3 s | mono | no | Inhuman layer under the scream | Scream finale |
| `SFX_STEP_1` | 0.3 s | mono | no | Sock on floorboard A | Footstep variant |
| `SFX_STEP_2` | 0.3 s | mono | no | Sock on floorboard B | Footstep variant |
| `SFX_STEP_3` | 0.3 s | mono | no | Sock on floorboard C | Footstep variant |
| `SFX_DRIFT` | 0.8 s | mono | no | Air moving through a gap | The Hush changes room |
| `SFX_TYPING` | 4 s | mono | yes | Soft keyboard taps | STREAMING |
| `SFX_UI_SELECT` | 0.2 s | mono | no | Dry click | Button or ability chosen |
| `SFX_UI_INVALID` | 0.3 s | mono | no | Dull muted thud | Action refused |
| `SFX_UI_UNLOCK` | 1 s | mono | no | Low bowed note | Ability unlocked |
| `SFX_UI_OBJECTIVE` | 1 s | mono | no | Tape-stop chirp | Objective complete |
| `SFX_UI_CHAT` | 0.1 s | mono | no | Soft tick | New chat burst |
| `SFX_SECURE` | 1.5 s | mono | no | Board dragged into place and two hammer blows | Wren blocks an overused object |
| `SFX_TORCH` | 0.4 s | mono | no | Plastic torch switch click | Wren takes the torch |
| `SFX_COMBO` | 1.5 s | mono | no | Low reversed swell ending in silence | A combo lands |

### Voice

Style for all: unpolished, restrained performance. Format: OGG + M4A.

| ID | Length | Channels | Loop | Description | Purpose |
|---|---|---|---|---|---|
| `VOX_WREN_BREATH_CALM` | 4 s | mono | yes | Slow breathing | Tier 1 |
| `VOX_WREN_BREATH_FEAR` | 4 s | mono | yes | Fast, shaking breathing | Tiers 2-3 |
| `VOX_WREN_GASP_1` | 0.8 s | mono | no | Short gasp A | Startle variant |
| `VOX_WREN_GASP_2` | 0.8 s | mono | no | Short gasp B | Startle variant |
| `VOX_WREN_WHIMPER` | 1.2 s | mono | no | Held-back whimper | Startle at tier 3 |
| `VOX_WREN_SCREAM` | 3 s | mono | no | Full human scream | Scream finale |

## 8. Acceptance checks

1. File matches its listed ID, size, frame count and format.
2. House art is readable at 1280x720; icons are readable at 32 px.
3. Wren's pose is recognisable in silhouette and her expression without sound.
4. Anchors are distinguishable from backdrops with colour removed.
5. No sequence flashes more than 3 times in a second.
