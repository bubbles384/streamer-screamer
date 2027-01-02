# STREAMER SCREAMER: How to make the art and sound

For the person making or choosing the assets. `ASSET_BIBLE.md` says what each asset must be; this guide says how to get there. Tool facts were checked on 2026-12-31 from mostly third-party pages. **Read the current terms of any tool or library before you pay for it or publish with it.**

## 1. The look and sound in one paragraph

A warm, lived-in house that is slowly losing its warmth. Painted, slightly rough brushwork. One warm lamp per room, blue-black shadow everywhere else. Violet only comes from the stream. Pale cold green only ever means The Hush. The sound is a cosy room with something missing: fridge hum, rain, a clock, and then the hum stops.

**Test for every asset:** would it still feel uneasy with the sound off, or with the screen off? If it needs blood or a monster face, it is the wrong direction.

## 2. The most important rule: lock the style first

AI tools drift. If you generate 80 images one by one, you get 80 styles. Make these three pictures first and redo them until you love them:

1. `EXP_WREN_NEUTRAL`: Wren's face on camera.
2. `ENV_STUDIO`: her streaming room.
3. `CHR_HUSH_MIRROR`: The Hush.

Put them side by side. They must look like one artist made them. After that, **attach them as reference images to every other request**. Do not start anything else until these three are settled.

## 3. Choosing tools

| Need | Suggested route | Watch out for |
|---|---|---|
| Rooms, props, portraits | An image tool that accepts **reference images** and can **edit** an existing picture | Commercial rights often depend on the plan you pay for |
| Same style across many images | A tool with style training, such as Scenario | Check its licence yourself |
| Cut-out objects | Export with a transparent background, or use a plain bright magenta background and remove it later. Do not use green: it is The Hush's colour | Halos around hair |
| Everyday sounds | **Record them on your phone**, or use the Sonniss GDC bundles or Freesound filtered to **CC0** | Freesound licences differ for each sound; avoid any marked NC |
| Unusual sounds | ElevenLabs sound effects | The free plan does not allow commercial use |
| Music and ambience | GarageBand, or Stable Audio on a paid plan | Stable Audio's site says commercial use needs a subscription |
| Wren's breathing, gasps, scream | **A real person**, recorded on a phone in a quiet room | Get written permission |

### Free-only plan (current choice)

| Need | Use | Backup |
|---|---|---|
| All pictures | Google Gemini app, free plan. Attach the style pictures and ask for edits | ChatGPT free plan, for single fixes. Do not mix tools within one set |
| Everyday sounds, whispers | Phone recordings | Sonniss GDC bundles, Freesound filtered to CC0 |
| Music and room ambience | GarageBand | CC0 recordings from Freesound |

Skip the free plans of ElevenLabs and the Stable Audio website for anything that will be published: both reserve commercial use for paid plans. Running an image model on the project's Mac is not recommended, because it has 8 GB of memory.

The official terms for Gemini, ChatGPT, GarageBand loops and Sonniss could not be opened when this was written. Read them before publishing.

Avoid pixel-art tools such as PixelLab: they are good, but the style is painted. Udio was reported to have disabled downloads, and Suno's paid plan limits them. Stores such as Steam ask you to declare AI-made art and sound that players see or hear, so keep records from the start.

## 4. Picture prompts

Start every picture request with this **style block**, and attach your three style pictures:

> Hand-painted 2D game art, visible dry brush texture, soft edges, muted lived-in colours, one warm amber lamp as the only light, everything else falling into blue-black shadow. Quiet psychological horror, no gore. Palette: ink #0B0D14, slate #1E2433, bone #E8E1D3, lamp amber #E0A458, stream violet #8E6BD8. No text, no logos, no watermark.

### Rooms

Add: *"Straight-on side view of one room, like a doll's house with the front wall removed. Flat camera, no perspective. Floor line at 91% of the way down. No people."*

Leave out the objects The Hush uses, because the game draws those separately. Ask for blank wall in those places.

| ID | Shape (width:height) | Add to the prompt |
|---|---|---|
| `ENV_STUDIO` | 640:450 | Small streaming room, foam sound panels, purple LED spill on the left, posters without words. Leave the left corner clear for a desk |
| `ENV_LANDING` | 320:450 | Narrow upstairs landing, faded floral wallpaper, top of a staircase in the middle of the floor |
| `ENV_BATHROOM` | 480:450 | Old green tiles, sink against the wall, shower curtain half closed. Blank wall above the sink |
| `ENV_LIVING` | 800:450 | Sagging sofa at the back, worn rug, foot of a staircase on the far right. Blank wall at left and centre |
| `ENV_KITCHEN` | 640:450 | Long counter with a sink, fridge, tea towels. Blank wall above the counter |
| `ENV_MENU` | 16:9 | The whole house from the street at night, light rain, every window dark except one glowing violet |

### Wren

Describe her the same way every time:

> Wren, 27, brown skin, dark curls in a loose bun, round wire glasses, oversized rust-orange cardigan over a grey t-shirt, large headset.

**Face pictures (16:9).** Make `EXP_WREN_NEUTRAL` first: *"webcam view, head and chest, eyes 38% from the top, lit violet by her monitor, slight webcam noise, plain background"*. For the others, **edit the neutral picture** and do not generate a new one: *"Keep everything identical. Change only her expression to: ..."*

| ID | Expression |
|---|---|
| `EXP_WREN_ENGAGED` | bright on-air grin |
| `EXP_WREN_SCEPTICAL` | one eyebrow raised, mouth tight, not buying it |
| `EXP_WREN_UNEASY` | smile fading, eyes sliding off to one side |
| `EXP_WREN_STARTLED` | wide eyes, sharp breath in |
| `EXP_WREN_FRIGHTENED` | pale, jaw tense, trying to look calm |
| `EXP_WREN_TERRIFIED` | wet eyes, completely still |
| `EXP_WREN_SCREAM` | full scream, head back, glasses slipping |

For the talking frame, edit each one again: *"Same picture, mouth slightly open as if speaking."*

**Body pictures.** Full body from the side, facing right, feet at the bottom, plain background. AI is poor at smooth walking animation, so begin with **one good pose per action** (sitting, standing, walking, sneaking, running, leaning in, startled, reaching up, screaming). One pose is enough to test in the game. For final frames, use a sprite tool or an animator with your poses as reference.

### The Hush

> A tall, too-narrow human silhouette in unfinished charcoal, arms slightly too long, edges that never resolve. No eyes. The face is a smudge with one readable feature: a slightly open mouth. A faint pale green #A9D6C2 light only along one edge. Completely still.

| ID | Add to the prompt |
|---|---|
| `CHR_HUSH_MIRROR` | seen from the chest up in an old mirror, out of focus |
| `CHR_HUSH_WINDOW` | outside a dark window, head cut off by the top of the frame |
| `CHR_HUSH_TV` | sitting, as a dim reflection in a switched-off TV |
| `CHR_HUSH_WEBCAM` | standing in the dark at the right edge of a webcam picture |
| `CHR_HUSH_STUDIO` | full body, standing |
| `CHR_HUSH_SCREAM` | leaning in, mouth opening wider than a person's could |

### Objects

Make several in one picture so they match: *"A sheet of separate objects on a plain magenta background, evenly spaced, straight-on view:"* then list them from the "Interactive objects" table in the Bible. Cut them apart afterwards.

**You do not need to make** glows, smoke, sound rings, static, icons or the logo. Lamp glow, smoke, sound rings, dust, torch and static are already drawn in code.

## 5. Sound

### Record yourself first

A phone, a quiet room, a duvet over your head for voices. Record 5 takes of each and leave 2 seconds of silence before and after.

| Asset | How |
|---|---|
| `SFX_KNOCK_*` | Three slow knuckle knocks on a wooden door, a cupboard, a pipe, a loft hatch |
| `SFX_NUDGE_*` | Slide a mug, tip a bottle, creak a chair |
| `SFX_WHISPER_1` to `_3` | Breathe nonsense syllables very close to the phone. No real words |
| `SFX_STEP_1` to `_3` | Socks on a wooden floor |
| `VOX_WREN_*` | An adult performer who has agreed in writing. Record the scream last, once or twice only, and stop if it hurts |

### Prompts for generated sound

| Asset | Prompt |
|---|---|
| `AMB_STUDIO` | Quiet room at night, soft computer fan, faint electrical hum, no music, seamless loop |
| `AMB_KITCHEN` | Old fridge humming, distant traffic, night, seamless loop |
| `AMB_BATHROOM` | Slow dripping tap, faint pipe resonance, tiled room, seamless loop |
| `SFX_BLACKOUT` | Heavy breaker switch, electrical hum dies, then silence |
| `SFX_APPARITION` | Slow reversed breath in, close, dry, two seconds |
| `SFX_SCREAM_HUSH` | Low inhuman roar made of many breaths, no words, three seconds |

### Music

The three `MUS_NIGHT` layers play at the same time, so they must share **60 BPM, D minor and exactly 48 seconds**.

| Asset | Prompt |
|---|---|
| `MUS_NIGHT_L1` | Dark ambient drone, 60 BPM, D minor, very sparse, low synth, tape hiss, no melody, no drums |
| `MUS_NIGHT_L2` | Bowed metal and a slow muffled heartbeat, 60 BPM, D minor, no melody |
| `MUS_NIGHT_L3` | High quiet string cluster, tense, slowly swelling, 60 BPM, D minor |
| `MUS_MENU` | Detuned music box, lonely, tape wobble, long gaps between notes |

Play the three layers together before accepting them. If they clash, keep L1 and redo the others.

## 6. Handing files over

1. Save the largest version you can. Rooms and portraits only need to be close to the listed shape, because the import tool trims up to 12% at the edges. Never stretch a picture to fit.
2. Name it with its ID, for example `ENV_STUDIO.png` or `SFX_KNOCK_LANDING.wav`. Two-frame pictures are `EXP_WREN_UNEASY_1.png` and `EXP_WREN_UNEASY_2.png`; one picture named `EXP_WREN_UNEASY.png` also works as a still.
3. Put it in the `art-inbox` folder. The import tool resizes and converts it. It also removes silence from the start of single sounds and cuts them to length. Loops, such as music and room hum, must already be the exact length. You do not need to.
4. Add one line to `art-inbox/ORIGINS.csv`: file name, tool or person, plan or licence, date, and the prompt or link.

The game already has a placeholder for every room, object and face. Your file replaces its placeholder automatically, so you can swap them one at a time in any order.

## 7. Order of work

| Step | Make | Then |
|---|---|---|
| 1 | The three style pictures | Stop and compare them |
| 2 | The other 4 rooms | See them in the game |
| 3 | Wren's other 7 faces | See them in the game |
| 4 | Room sounds, knocks, whispers | Play a night with headphones |
| 5 | Wren's body poses, The Hush | See them in the game |
| 6 | Objects, music, scream | Final mix |

Check each step inside the game before the next one. A picture that looks great alone can still be unreadable at game size.
