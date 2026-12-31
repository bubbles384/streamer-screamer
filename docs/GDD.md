# STREAMER SCREAMER: Game Design Document

Version 1.1, 2026-12-31. This document owns the rules and every gameplay number. If another document disagrees on behaviour, this one wins.

## 1. Concept

You are **The Hush**, a thing with no voice, inside the house of a streamer who is live right now. You want her voice. Frighten her slowly enough that she keeps broadcasting, then make her scream on camera.

- **Player:** one human, as The Hush. Sees the whole house, but can act in only one room at a time.
- **Opponent:** Wren Calloway, on air as *wrenafterdark*, an AI-controlled adult streamer (27, she/her).
- **Asymmetry:** you have knowledge and no body. She has a body, a camera, an audience and an explanation for everything.
- **Session:** one night, 10 minutes at most. Target length of a good first win: 6 to 8 minutes.
- **Platform:** desktop browser, mouse and keyboard, landscape, 1280x720 or larger.
- **Audience:** players aged 16 and up. Content note on first launch: sustained fear, stalking themes, sudden loud sound.

### Pillars

1. **Restraint is the skill.** Spacing and variety beat spam. Every rule rewards waiting.
2. **You are the horror.** The discomfort comes from watching someone's composure fail and knowing you did it.
3. **The stream is the stage.** The feed and chat show what the house view cannot: her face, and what the audience noticed.
4. **Readable cause and effect.** The player can always tell why Dread or Suspicion moved.

## 2. Ambiguities found and decisions taken

The brief gave a title, a genre and a list of systems. These are the gaps that mattered.

| # | Ambiguity | Decision | Reason |
|---|---|---|---|
| 1 | Who does the player control? | The haunting presence | "Streamer AI", "abilities" and "scare mechanics" only fit this side |
| 2 | Does asymmetric mean online multiplayer? | No. One player against AI | Brief specifies streamer AI. Netcode would dominate the project |
| 3 | Viewpoint | Fixed side-on cutaway of the whole house | Shows cause and effect at once, needs no camera work or complex pathfinding |
| 4 | How is an omniscient player ever scared? | Aim for dread and complicity, plus one large finale | The player triggers the scares, so jump scares on them would be arbitrary |
| 5 | Why not spam scares? | Suspicion, novelty loss, crowding penalty | Section 6 |
| 6 | What counts as winning? | A scream, live, on camera | It is the title, and it forces position and timing |
| 7 | Real streaming integration? | None. Fictional platform, scripted chat | No API dependency, moderation burden or trademark risk |
| 8 | Tone limits | No gore, self-harm, sexual content, or slurs in chat | Keeps the horror psychological |

### Design risks

| Risk | Mitigation |
|---|---|
| Hurting a lone streamer reads as harassment | Threat is supernatural, chat is never cruel, Wren is competent and wry, and the ending leaves her alive |
| Repeated play becomes solved | Seeded AI variation and novelty rules in the MVP; further nights only after playtests |
| Balance looks right on paper only | Section 13 gives simulated baselines; roadmap M2 is a go/no-go playtest |
| Scare intensity harms some players | Section 12 comfort settings, available before the first night starts |

## 3. Core loop

1. **Read** Wren's position, state, face and chat.
2. **Drift** to a room.
3. **Act** on an object there with an ability.
4. **Watch** her react: glance, startle, investigate or flee.
5. **Wait** for Presence to return, novelty to recover and Suspicion to settle.

## 4. The house

The house view is 1440x900 pixels at the top left of a 1920x1080 stage. Coordinates below use the house view's top-left as (0, 0).

| Room | ID | x | y | Width | Height | Floor line y |
|---|---|---|---|---|---|---|
| Studio | `studio` | 0 | 0 | 640 | 450 | 410 |
| Landing | `landing` | 640 | 0 | 320 | 450 | 410 |
| Bathroom | `bathroom` | 960 | 0 | 480 | 450 | 410 |
| Living Room | `living` | 0 | 450 | 800 | 450 | 860 |
| Kitchen | `kitchen` | 800 | 450 | 640 | 450 | 860 |

```
+----------- Studio ----------+-- Landing --+------ Bathroom ------+
| desk/cam  lamp closet shelf | photo hatch | pipe  mirror  bottle |
+-------------------------+---+---stairs----+----------------------+
|        Living Room         \ stairs |         Kitchen            |
| lamp  TV  rocking chair  front door | cabinet  mug  lamp  window |
+-------------------------------------+----------------------------+
```

**Connections:** Studio-Landing, Landing-Bathroom, Landing-Living Room (stairs), Living Room-Kitchen. Doorways are always open. The stairs join x=800 on the upper floor to x=720 on the lower floor and take 2.5 s to climb or descend. Wren's desk position is x=180 in the Studio, facing left. The front door is at x=640 in the Living Room.

**Distance** is counted in connections ("hops"). Studio to Kitchen is 3 hops, the longest route.

### Anchors

Abilities act on fixed objects called anchors. Position is the centre in house coordinates.

| Anchor | Object | Position | Size | Abilities |
|---|---|---|---|---|
| `studio.light` | Paper-shade ceiling lamp | (280, 70) | 120x100 | Flicker, Blackout |
| `studio.nudge` | Resin moth figurine on a wall shelf | (540, 190) | 64x80 | Nudge |
| `studio.knock` | Built-in closet with louvred doors | (400, 270) | 140x280 | Knock |
| `studio.surface` | Clip-on webcam with a red live lamp | (60, 235) | 40x40 | Apparition |
| `landing.light` | Bare bulb in a wire cage | (740, 60) | 80x100 | Flicker, Blackout |
| `landing.nudge` | Crooked family photo, faces lost to glare | (700, 200) | 96x120 | Nudge |
| `landing.knock` | Attic hatch with a pull cord | (890, 30) | 120x50 | Knock |
| `bathroom.light` | Strip light above the mirror | (1200, 90) | 160x40 | Flicker, Blackout |
| `bathroom.nudge` | Glass bottle on a small shelf | (1310, 270) | 48x80 | Nudge |
| `bathroom.knock` | Boxed-in pipework with a loose panel | (1030, 330) | 80x160 | Knock |
| `bathroom.surface` | Medicine-cabinet mirror | (1200, 200) | 140x180 | Apparition |
| `living.light` | Tall floor lamp with a fabric shade | (90, 730) | 100x260 | Flicker, Blackout |
| `living.nudge` | Bentwood rocking chair | (500, 770) | 160x180 | Nudge |
| `living.knock` | Front door with chain and spyhole | (640, 720) | 120x280 | Knock |
| `living.surface` | Old flat TV, switched off | (260, 680) | 240x150 | Apparition |
| `kitchen.light` | Enamel pendant lamp | (1110, 540) | 120x120 | Flicker, Blackout |
| `kitchen.nudge` | Chipped mug on the counter | (1060, 730) | 48x48 | Nudge |
| `kitchen.knock` | Wall cabinet with a warped door | (960, 590) | 160x120 | Knock |
| `kitchen.surface` | Window over the sink, black outside | (1280, 630) | 200x180 | Apparition |

The Landing has no reflective surface, so Apparition cannot be used there.

## 5. Resources and meters

| Name | Range | Start | Behaviour |
|---|---|---|---|
| Presence | 0-100 | 50 | Spent on abilities. Regenerates 1.5/s, or 2.5/s while The Hush occupies a dark room |
| Dread | 0-100 | 0 | Wren's fear. Falls 0.4/s once 8 s pass without a perceived event, never below the current tier's floor |
| Suspicion | 0-100 | 0 | Her belief that this has a cause she can name. Falls 0.3/s once 10 s pass without a perceived event |

### Dread tiers

Tiers latch: once reached, a tier is never lost.

**Dread is capped at 74 until objective 2 is complete.** At tier 3 Wren is too afraid to investigate, so reaching it early would make the night unwinnable.

| Tier | Name | Reached at Dread | Floor | Unlocks |
|---|---|---|---|---|
| 0 | Settled | 0 | 0 | Nudge, Flicker, Knock, Whisper |
| 1 | Uneasy | 30 | 20 | Blackout |
| 2 | Frightened | 50 | 40 | Apparition |
| 3 | Terrified | 75 | 60 | none (Scream has its own conditions) |

**Viewers** are feedback only and never affect rules: `214 + round(1.2 * Dread^2)`. The result screen shows the peak.

## 6. Scare mechanics

### 6.1 Perception

- **Same room as Wren:** perception = 1.
- **Any other room:** perception = noise x hearing. Hearing is 1.0, 0.8, 0.6, 0.45 at 0, 1, 2, 3 hops.
- Perception below 0.1 counts as **unperceived**: no Dread, Suspicion, reaction, novelty or timing effect. Presence and cooldown are still spent.
- **Apparition** must be seen. Mirror, window and TV need Wren in that room and not travelling. The webcam needs her live at the desk when it is used; chat notices first and she perceives it 3 s later, wherever she is by then. If she could not see it, the ability is refused and nothing is spent.
- While travelling, her room is the one containing her x position. On the stairs it is the room she left.

### 6.2 Dread gain

`gain = base x perception x novelty x pacing x darkness`

| Factor | Value |
|---|---|
| Novelty | 1.0, 0.6, 0.3, then 0.1 for the 1st, 2nd, 3rd and later perceived uses of the same ability in the same room. One step recovers every 60 s without that pairing |
| Pacing | 0.5 if the last perceived event was under 4 s ago (crowding). 1.3 if it was 4-20 s ago and a different ability (build-up). Otherwise 1.0 |
| Darkness | 1.25 if Wren's room is dark, otherwise 1.0 |

### 6.3 Suspicion gain

`gain = base x max(perception, 0.5) x repeat x crowding x witnessed x fear`

| Factor | Value |
|---|---|
| Repeat | 1, 1.5, 2, 3 on the same steps as novelty |
| Crowding | 1.5 if the last perceived event was under 4 s ago, otherwise 1 |
| Witnessed | 1.5 for Nudge in Wren's room, otherwise 1 |
| Fear | 0.5 if Dread is 50 or more after this event's gain, otherwise 1 |

Dread is applied before Suspicion.

## 7. Abilities

The Hush drifts between rooms at 1 s per hop and cannot act while drifting. Drifting is free. An ability needs enough Presence, its cooldown finished, its tier reached and a valid target in the occupied room.

| Key | Ability | Target | Presence | Cooldown | Dread | Suspicion | Noise | Tier | Lure |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Nudge | nudge anchor | 10 | 6 s | 2.5 | 4 | 0.5 | 0 | yes |
| 2 | Flicker | light anchor | 15 | 10 s | 3.5 | 3 | 0.1 | 0 | no |
| 3 | Knock | knock anchor | 20 | 14 s | 3.5 | 4 | 1.0 | 0 | yes |
| 4 | Whisper | whole room | 15 | 12 s | 4 | 2 | 0.3 | 0 | no |
| 5 | Blackout | light anchor | 30 | 30 s | 6 | 6 | 0.2 | 1 | no |
| 6 | Apparition | surface anchor | 35 | 35 s | 9.5 | 3 | 0 | 2 | no |
| 7 | Scream | Wren | 60 | none | finale | none | finale | 3 | no |

- **Flicker** needs the light on and leaves it on.
- **Blackout** turns the room dark for 40 s or until Wren restores it. The light must be on.
- **Lure** abilities are more likely to make her investigate (section 8.3).

### Combos

Some pairs of scares are stronger together. Both must happen in the room Wren is in, the second 1 to 10 s after the first with no other perceived scare between them. The second scare is never treated as crowding. A scare that was itself crowded cannot open a combo. Each combo works once per room each night.

| Combo | Pair | Dread of the second scare | Extra effect | Also needs |
|---|---|---|---|---|
| Lights Out | Blackout, Whisper | x2 | Wren freezes for 5 s and does not investigate | Room still dark, no torch |
| Behind You | Knock, Apparition | x1.5 | none | A surface she can see. Not possible in the Studio, because the webcam needs her in STREAMING |
| Trick of the Light | Flicker, Nudge | x1.5 | The witnessed penalty does not apply | none |

The ability button shows "COMBO READY" while a combo is available. The pause screen lists all three.

### The Scream

Available when **all** of these hold: Dread is 80 or more, objective 2 is complete, The Hush is in the Studio, Wren is in STREAMING, and Presence is 60 or more. The ability button names the first unmet condition.

Once used, input locks and the finale always succeeds: 2.5 s wind-up (every hum stops, lights fail), then the scream across feed and house, then the results screen.

## 8. Streamer AI

### 8.1 States

| State | Behaviour | Leaves when |
|---|---|---|
| STREAMING | At the desk, live, talking and reading chat | Stimulus, break due, or an ending |
| REACTING | Glance 1.5 s, or startle 2.5 s if Dread gain was 4 or more | Timer ends; then investigate, flee or resume |
| INVESTIGATING | Travels to the source, then inspects for 4 s | Inspection ends |
| RESTORING | Works the light switch, 1.5 s | Light is on |
| ON_BREAK | Scheduled trip, 15 s at the destination | Timer ends or a stimulus interrupts |
| RETURNING | Travels to the desk and sits | Reaches the desk |
| FLEEING | Runs to the desk | Reaches the desk |
| SCREAMING | Finale | Win |
| WALKING_OUT | Leaves by the front door | Loss |
| SIGNING_OFF | Says goodnight, ends the stream | Loss |

**Priority, highest first:** SCREAMING, WALKING_OUT, SIGNING_OFF, FLEEING, REACTING, RESTORING, INVESTIGATING, ON_BREAK, RETURNING, STREAMING. The first three cannot be interrupted.

### 8.2 Movement

| Pace | Speed | Used for |
|---|---|---|
| Walk | 140 px/s | Breaks, returning and walking out at tiers 0-1 |
| Sneak | 90 px/s | Investigating at any tier; all other travel at tiers 2-3 |
| Run | 260 px/s | Fleeing |

Wren cannot be blocked. She stops with her centre at least 40 px from a room's side walls and faces what she inspects.

### 8.3 Deciding to investigate

After each perceived event, unless she is fleeing, in an ending, travelling, or within 20 s of starting her last investigation:

`score = perception x curiosity x lure + jitter`

- **Curiosity** by tier 0-3: 0.5, 0.8, 0.5, 0.2.
- **Lure:** 1 for Nudge and Knock, 0.6 for the rest.
- **Jitter:** seeded random, -0.05 to +0.05.
- She investigates if score is 0.30 or more.

In practice, a Knock on the Landing always draws her at tier 0, one in the Living Room draws her about half the time, and one in the Kitchen works reliably only at tier 1. Players lead her outwards. If she investigates an event in the Studio while she is there, she walks over to it without leaving the room.

### 8.4 Other rules

- **Restoring:** if Wren finishes a reaction, inspection or break in a dark room at tiers 0-2, she restores the light first. At tier 3 she does not.
- **Fleeing:** at tiers 2-3, a same-room event outside the Studio with Dread gain of 8 or more sends her running to the desk instead of investigating.
- **Breaks:** Kitchen at 2:30 and Bathroom at 5:30. A due break waits until she is STREAMING. Breaks are skipped at tier 3.
- **Warnings:** she speaks at Suspicion 50 ("Okay, that's a pattern.") and 75 ("If someone is in my house, I'm leaving.").
- **Fairness:** she never knows The Hush's position. Decisions use only perceived events.

### 8.5 Wren adapts

- **Blocking:** when an object has been used for 2 perceived Knocks or Nudges, Wren says she is watching it. The next time she finishes investigating that room, she blocks it for the rest of the night. Using a blocked object is refused and costs nothing. Because she must investigate the room first, it already counts for objective 2 and the night stays winnable.
- **Torch:** on the third perceived Blackout she takes a torch for the rest of the night. Dark rooms then give no Dread bonus and Lights Out stops working. The Hush still regenerates faster in the dark.

### 8.6 The feed and chat

At the desk the feed shows her face; anywhere else it shows an empty chair. Losing sight of her face is the price of luring her out.

Expression priority: SCREAM in the finale, STARTLED while reacting, SCEPTICAL at Suspicion 50 or more (tiers 0-1 only), then the tier default: NEUTRAL (with ENGAGED while reading chat), UNEASY, FRIGHTENED, TERRIFIED.

Chat is drawn from written pools keyed by tier, last event and Wren's absence, at 1 message per 4 s at tier 0 rising to 2 per second at tier 3. It never affects rules except as the webcam Apparition's delay.

## 9. Objectives and outcomes

| # | Objective | Complete when |
|---|---|---|
| 1 | Unsettle her | Dread reaches 30 |
| 2 | Draw her out | She has investigated 3 different rooms other than the Studio |
| 3 | Take her voice | The Scream lands |

Objectives 1 and 2 can progress in any order. A room counts for objective 2 when she arrives there to investigate. Scheduled breaks do not count.

| Outcome | Condition |
|---|---|
| **Win: Clipped** | The Scream lands |
| **Loss: Walkout** | Suspicion reaches 100 |
| **Loss: Signed Off** | The clock reaches 10:00 |

At 9:00 Wren announces she is wrapping up. At 10:00 she signs off from wherever she is, by phone if away from the desk. If a Scream has begun before 10:00 it completes. If an event would cause a Walkout on the same tick as 10:00, the result is Walkout.

**Rank on a win:** A if won by 6:00 **and** peak Suspicion stayed under 50. B if exactly one of those is true. C otherwise.

**Epilogues** (text on the results screen): on a win, the clip spreads and viewers report hearing breathing after it ends. On a Walkout, the house is empty and quiet. On a Sign-off, she sleeps, and tomorrow's stream is already scheduled.

## 10. Progression

Progression happens inside the night through Dread tiers. Between runs the game stores only best rank, best win time, peak viewers and settings. There is no currency, upgrade tree or account.

## 11. Interface and controls

| Region | Stage rectangle (x, y, w, h) | Contents |
|---|---|---|
| House | 0, 0, 1440, 900 | Game view |
| Feed | 1440, 0, 480, 270 | Webcam |
| Stream bar | 1440, 270, 480, 60 | LIVE, clock, viewers, pause |
| Chat | 1440, 330, 480, 430 | Scripted chat |
| Objectives | 1440, 760, 480, 140 | Three objectives |
| Ability bar | 0, 900, 1440, 180 | Presence meter, seven abilities |
| Meters | 1440, 900, 480, 180 | Dread and Suspicion |

| Action | Mouse | Keyboard |
|---|---|---|
| Change room | Click a room | Arrow keys to a connected room: left, right; up or down for the stairs |
| Choose ability | Click its button | 1-7 |
| Choose target | Click a highlighted anchor | Tab cycles, Enter confirms |
| Cancel | Right-click | Esc |
| Pause | Pause button | Esc when no ability is chosen |

With an ability chosen and only one valid target in the room, using the same key again confirms it. Whisper and Scream fire without a target step.

**Screens:** content note (first launch), title, night, pause, settings, results.

**Teaching:** the first night shows three prompts, each once: "Drift to the Landing", "Knock on the hatch", "Now wait. Repeating yourself makes her suspicious."

## 12. Comfort and accessibility

- Never more than 3 flashes in any second, in any mode. **Reduced flashing** replaces flicker and static with slow fades and a still frame.
- **Soften sudden sounds** lowers the finale and stings by 12 dB.
- Volume sliders for Master, Music, Effects and Voice.
- Captions for every meaningful sound, on by default, including direction by room name.
- Meters use labels and patterns as well as colour. Text size: 100% or 125%.
- Full keyboard play. The game pauses when its tab loses visibility.

## 13. Balance baseline

Measured on the real M1 simulation, 40 seeds per bot. Bots know every rule, so this shows the shape of the balance and not whether it is fun.

| Bot | Result |
|---|---|
| Selective: best scare available, skips weak ones, 5 s apart | 40 wins, median 6:07 |
| Mostly random choices, 8 s apart | 26 wins, 14 Walkouts |
| Mostly random choices, 4-6 s apart | 0 or 1 wins, otherwise Walkout |
| Hasty: 1 s apart, skips weak scares | 3 wins, 37 Walkouts |
| Hasty: 1 s apart, takes anything | 0 wins, 40 Walkouts |
| Same scare repeated in the Studio | Walkout |
| Idle | Signed Off |

Poor timing is punished hard, so first-time players may lose to Suspicion more than intended. Tuning targets for real first-time players: 25-40% wins on the first attempt, 60% by the third. Check this in M2 before changing numbers. If Walkouts dominate, soften Suspicion first; if nights run out of time, raise Presence regeneration or Dread bases.

**After combos and adaptation** (same method, 40 seeds): selective play still wins 40 of 40, median 5:10. Mostly random play 8 s apart wins 28. Hasty selective play wins 7, up from 3. Bots use few combos, so human tests must judge their strength.

## 14. Scope

**Minimum viable game:** one night, one streamer, five rooms, seven abilities, three objectives, three outcomes, three combos, Wren's adaptation, scripted chat, captions and comfort settings.

**Later, only if playtests support it:** additional nights with altered rules, a second streamer, touch layout, localisation, voiced dialogue, gamepad, online leaderboards.

**Not planned:** multiplayer, live platform integration, generated chat, inventory, crafting, monetisation.
