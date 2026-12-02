# GAME_DESIGN.md: Silambam Parry

> **Instructions for the AI coding assistant (read first, every session)**
> 1. This file is the single source of truth. If a request conflicts with it, ask before changing anything.
> 2. Build ONE small thing per request. Never build the whole game at once.
> 3. Keep every tunable number in `src/config/gameConfig.ts`. Never hard-code timings in scene files.
> 3b. Use **TypeScript** for all code. Shared types live in `src/types.ts`. Run `npx tsc --noEmit` after each change and fix type errors before telling me it is done.
> 4. Keep files small (under 200 lines each) and well commented in simple English.
> 5. After each change, tell me: (a) what you changed, (b) how to test it, (c) what to build next.
> 6. Never add libraries, art, ads or purchases unless the current milestone says so.
> 7. Check the "Current Milestone" section at the bottom before starting.

---

## 1. Vision

**One line:** A one-finger, minimalist silhouette duel where perfectly timed parries beat Tamil martial arts masters (Silambam / Kalaripayattu style).

**Tagline:** *Oru Viral. Oru Vetri.* (One finger. One victory.)

**Feeling we want:** calm focus, then a rush. Like playing a drum, but the drum hits back.

**Target player:** Indian mobile players (especially Tamil), age 13-35, on budget Android phones (₹8,000 range, 3 GB RAM or less).

**Platform:** Android first (via Capacitor). **Landscape** orientation, locked (decision made, see 5.1). 100% offline gameplay.

### Design pillars (when in doubt, these decide)
1. **Timing is everything.** The parry must feel fair, crisp and satisfying. Nothing else matters if this is bad.
2. **Fail fast, retry instantly.** Restart in one tap, under 1 second.
3. **Style over complexity.** Silhouettes, gold, sunset. Few elements, all polished.
4. **Proudly Tamil.** Language, music, places, ranks. Never generic.
5. **Fair play.** Cosmetic purchases only. Never pay-to-win.

### Non-goals (do NOT build)
- No joystick, no walking, no jumping, no physics.
- No online multiplayer, accounts or servers.
- No 3D models.
- No pay-to-win items.

---

## 2. Core Mechanic: The Parry

### 2.1 Attack types

| ID | Name | Visual telegraph | Player input |
|---|---|---|---|
| `HIGH` | High strike | Staff raised overhead | Swipe **Up** |
| `LOW` | Low sweep | Staff drawn back low | Swipe **Down** |
| `SPIN_L` | Spinning staff (from left) | Staff spins, arrow/glow on left | Tap **left half** of screen |
| `SPIN_R` | Spinning staff (from right) | Staff spins, arrow/glow on right | Tap **right half** of screen |

### 2.2 Attack timeline (all times in milliseconds, relative to attack start)

```
0 ms          windupMs            windupMs+impactDelay      + recoveryMs
|--- WIND-UP ---|---- (spark at impactTime - 100) ----|-- IMPACT --|--- RECOVERY ---|
```

Default values for the first enemy (Level 1):

| Phase | Duration | What happens |
|---|---|---|
| Wind-up | 600 ms | Enemy telegraphs the attack pose. Player reads the type. |
| Spark | at `impactTime - 100 ms` | Gold flash + clang cue. This is the "now!" signal. |
| Impact | at `impactTime` (= wind-up end) | The strike lands. The parry judgment centers on this moment. |
| Recovery | 400 ms | Enemy resets. Next attack in a combo starts after the gap. |

### 2.3 Judgment (timing windows)

`delta = adjustedInputTime - impactTime` (negative = early, positive = late)

`adjustedInputTime = rawInputTime - calibrationOffsetMs` (see section 7)

| Result | Window | Points | Feedback text (Tamil) |
|---|---|---|---|
| **PERFECT** | abs(delta) <= 50 ms | 100 | THADU! |
| **GREAT** | abs(delta) <= 90 ms | 70 | SEMMA! |
| **GOOD** | abs(delta) <= 120 ms | 40 | (small gold flash, no big text) |
| **EARLY** | delta < -120 ms | 0, combo resets | AYYO! |
| **LATE / MISS** | delta > 120 ms or no input | 0, combo resets, player takes damage | AYYO! |
| **WRONG DIRECTION** | correct timing but wrong input | combo resets, player takes damage | AYYO! |

Rules:
- Only ONE input is judged per attack. Extra taps during the same attack are ignored (prevents button mashing).
- Input is accepted from `impactTime - 200 ms` to `impactTime + 120 ms`. Anything earlier is ignored silently (no penalty), except a clearly wrong direction inside the window.
- Windows widen on Easy difficulty (x1.3) and narrow on Hard (x0.85). Configurable.

### 2.4 Combo and posture

- Each PERFECT/GREAT/GOOD parry: combo +1.
- Any miss: combo resets to 0.
- The enemy's **posture** is shown as **5 glowing gold orbs** in a row at the top of the screen (connected by a thin line, inside a small ornate frame labelled "POSTURE").
- Each successful parry lights the next orb. A PERFECT parry lights it with an extra bright glow (cosmetic only).
- A miss (or wrong direction, or getting hit) puts all orbs out and resets to 0.
- **5 orbs lit = posture break** and triggers the Finisher.
- The 5th orb is drawn as a dashed ring while it is the next one to fill, so the player always sees how close the Finisher is.
- Orb animations: see 5.2.
- After the Finisher, the enemy loses 1 HP segment and the posture bar resets.

### 2.5 Health

- Player: 3 hearts (shown as 3 diya lamps). A hit removes one. At 0, the fight is lost.
- Enemy: 3 HP segments (regular fighters) or 3 phases (boss).
- A Finisher removes one enemy HP segment. Enemy at 0 means the player wins.

---

## 3. The Finisher (the "wow" moment)

Sequence (total about 1.6 s real time):
1. **Hit-stop:** freeze everything for 80 ms.
2. **Slow motion:** timeScale 0.3 for 1000 ms.
3. **Zoom + dark vignette** toward the enemy.
4. **Gold flash** across the screen (150 ms).
5. **Screen shake:** strong, 250 ms.
6. **Strike animation:** player silhouette lunges, staff sweeps.
7. **Text:** "VETRI ADI!" in large gold Tamil + English text.
8. **Sound:** deep drum hit + wooden crack + short silence, then crowd/drum accent.
9. **Haptic:** one strong vibration pulse (if enabled).
10. Return to normal speed. Enemy staggers, then recovers or falls.

---

## 4. Game Feel ("Juice") Specification

All values live in `gameConfig.ts` under `JUICE`.

| Effect | Trigger | Value |
|---|---|---|
| Hit-stop | Every parry | 60 ms (PERFECT 80 ms) |
| Screen shake (small) | GOOD/GREAT parry | intensity 0.004, 120 ms |
| Screen shake (medium) | PERFECT parry | intensity 0.007, 160 ms |
| Screen shake (large) | Finisher | intensity 0.015, 250 ms |
| Gold spark particles | Every parry | 10-16 particles, 300 ms, at staff contact point |
| Spark warning flash | 100 ms before impact | small gold flash at enemy staff tip |
| Red flash + shake | Player hit | red vignette 200 ms |
| Slow motion | Finisher | timeScale 0.3, 1000 ms |
| Combo text pop | Combo 3 and 5 | scale-up tween 150 ms |
| Haptics | Parry (light), hit (medium), finisher (strong) | via Capacitor Haptics, toggle in settings |

Rules: never stack more than 2 big effects at once. Keep particle counts low for budget phones.

---

## 5. Visual Style

- **Look:** flat black silhouettes against rich gradient backgrounds. No outlines, no gradients on characters.
- **Gold accent** (`#F5B301`) is reserved for parry feedback, sparks and UI highlights. Do not use gold for anything else.
- **Landscape resolution:** design at **1280 x 720** (16:9), scale to fit with Phaser `Scale.FIT` and center. Wider phones (20:9) get extra background on the sides; keep all gameplay and UI inside the central **safe area** (see 5.3).

### Palette

| Name | Hex | Use |
|---|---|---|
| Silhouette Black | `#0A0A0F` | Characters |
| Sunset Orange | `#FF6B35` | Sky (bottom) |
| Sunset Purple | `#3D1E6D` | Sky (top) |
| Temple Rain Blue | `#1B2A41` | Rain arena sky |
| Parry Gold | `#F5B301` | Sparks, perfect text |
| Hit Red | `#D62828` | Damage |
| Bone White | `#F4EDE4` | UI text |

### Arenas (build order)
1. **Sunset Courtyard** (default; CSS/canvas gradient, no image needed)
2. **Rain Temple** (add simple rain lines, blue palette)
3. **Madurai Night** (lamps, dark sky)
4. Later (paid or event): Thanjavur, Kanyakumari, Pongal, Karthigai Deepam.

### Character poses (silhouettes)
- Player: `idle`, `parry_high`, `parry_low`, `parry_side`, `hit`, `finisher`
- Enemy: `idle`, `windup_high`, `windup_low`, `windup_spin`, `strike`, `recover`, `staggered`, `defeated`

Gray-box stage: use rectangles. Art comes only in Milestone 6.

### 5.1 Art direction (reference image: `reference/concept_arena.png`)

Mood: a rain-soaked Tamil temple courtyard at sunset. Gopuram on the horizon, carved stone pillars framing both sides, banyan vines, wet stone floor reflecting orange sky.

- **Orientation decision: LANDSCAPE (locked).** Reasons: it is a face-to-face duel, left/right spin taps are naturally spaced, the concept art is already landscape, and players expect it from action games. The concept image is used as the direct composition reference: gopuram centred behind the fighters, carved pillars as left/right frames, fighters on the wet floor in the lower-middle.
- **Background:** ONE baked static image (temple, sky, pillars, floor). It contains no characters, text, sparks or UI.
- **Characters:** flat black silhouettes, transparent PNGs, separate from the background. No rim light, no texture.
- **Telegraph clarity beats beauty:** HIGH, LOW and SPIN wind-up poses must have clearly different silhouette shapes, readable in under 0.3 s.
- **UI is built in code**, not baked into art: posture orbs, feedback text, edge arrows, hearts.
- **Feedback text style:** brush-stroke lettering (like "TINK!" and "CLANG" in the concept). Show ONE word at a time, centred, 400 ms.
- **Concept image is also used** as the Play Store banner and social media key art.

### 5.2 Ambient life (small animations that make it feel alive)

Goal: the arena should never feel frozen, but nothing may distract from the attack telegraph.

**Background (cheap, always on):**

| Effect | How | Budget |
|---|---|---|
| Rain | 40-60 pooled streak sprites falling diagonally, recycled | 1 pool |
| Floor ripples | Small ring tween where rain hits the floor, max 4 at once | 4 sprites |
| Drifting clouds | 2 cloud layers moving slowly at different speeds (parallax) | 2 sprites |
| Sunset glow pulse | Slow alpha tween on a glow sprite behind the gopuram, 4 s loop | 1 sprite |
| Foliage and vine sway | Tree/vine overlay sprites rotating about 1.5 degrees, slow ease loop | 2 sprites |
| Temple lamp flicker | Tiny warm lights on pillars, random alpha 0.8-1.0 | 2-4 sprites |
| Floating embers | Few slow-rising orange specks | max 8 |
| Birds | A small flock crosses the sunset every 20-30 s | 1 sprite, rare |
| Lightning (Rain Temple only) | One soft, short sky brighten every 12-20 s | 1 overlay |

**Characters:**

| Effect | How |
|---|---|
| Idle breathing | Silhouette scaleY 1.0 to 1.015 and back, 1.2 s loop; slight staff sway |
| Stance shift | Tiny weight shift (2-3 px) between attacks |
| Floor reflection | Cheap fake: a flipped, darkened copy of each silhouette at 25% alpha below the feet (no real reflection) |
| Water splash | 6 droplets at the feet on every strike, parry and hit |
| Staff swish trail | Short fading arc on the enemy staff during wind-up and spin |
| Spin motion blur | Faint curved streak behind the staff on SPIN attacks |

**UI:**

| Effect | How |
|---|---|
| Posture orb light-up | Orb scale pop 1.0 to 1.3 to 1.0 plus gold glow, 150 ms |
| Next orb | Dashed ring slowly rotating while it waits to be filled |
| 4 orbs lit (one away) | Orbs pulse gently in sync with the drum beat to build tension |
| Posture break | All 5 orbs burst into gold sparks, then the Finisher plays |
| Orbs reset on a miss | Orbs dim one after another, left to right, 200 ms |
| Diya hearts | Flame flicker; on losing one, the flame goes out with a small smoke puff |
| Combo text | Scale-pop on combo 3 and 5 |
| Menu | Logo pulses with the drum beat; slow parallax background |
| Result screen | Stars pop in one by one with a tiny spark each |

**Rules for ambient effects:**
1. **Gold is reserved.** No ambient effect uses the parry gold (`#F5B301`).
2. **Never compete with the spark.** Nothing ambient may be brighter or move faster than the spark warning flash. Lightning must NOT fire during wind-up, spark or impact; it waits for recovery or a gap.
3. **Reduce motion during an attack:** from wind-up start until impact, ambient speed drops to about 50% (rain and clouds) so the player's eyes stay on the staff.
4. **Photosensitivity:** no flashing faster than 3 times per second, and lightning is a soft single brighten, never a strobe.
5. **Low-end mode:** if FPS stays below 40 for 3 seconds, automatically turn off ripples, birds, embers, reflections and lightning, and halve the rain. Also available as a Settings toggle ("Smooth mode").
6. **Pool everything.** Create objects once and reuse them; never create or destroy sprites during a fight.

### 5.3 Landscape safe area and screen handling

- Design canvas: **1280 x 720**. Scale mode: FIT, centered, background extends beyond the canvas on wider phones.
- **Safe area:** keep the posture orbs, hearts, enemy HP, combo text and edge arrows at least **60 px** from the left and right edges and **30 px** from the top and bottom, so notches, punch-holes and rounded corners never cover them.
- Pillars and background art may run to the very edge.
- Android: lock orientation to **landscape** (sensor landscape, so both left and right landscape work). Enable immersive full-screen (hide status and navigation bars).
- Do not use the screen's far-left and far-right 40 px for gameplay input (accidental palm touches and gesture-navigation edges).
- Test on: a 16:9 phone, a 20:9 phone, and one phone with a notch.

---

## 6. Audio

| Sound | Purpose | Notes |
|---|---|---|
| Wind-up whoosh | Telegraph | Short, rising pitch |
| **Spark clang** | "Now!" cue | Metallic wood-on-wood, very clear, 100 ms before impact |
| Parry clang (3 variants) | Success | PERFECT is brightest |
| Hit thud | Player damaged | Low, dull |
| Drum loop (parai/thavil style) | Background rhythm | Steady tempo, around 90-110 BPM, attacks land on beats |
| Finisher boom | Finisher | Deep drum + crack |
| UI tap | Menus | Soft click |
| Aasaan voice lines | After fights | Short Tamil clips, see section 10 |

Technical rules:
- Preload and decode all sounds before the first fight.
- Use short `.ogg`/`.mp3` files, under 100 KB each where possible.
- Attack timing is driven by the **game clock**, not by audio playback end events.
- Sound licences must be recorded in `CREDITS.md`.

---

## 7. Calibration (critical for fairness)

Budget phones add audio and touch delay. We measure and correct it.

**Screen:** "Tap with the drum." A steady drum beat plays, with a visual pulse. The player taps 10 times.
- Calculate the average difference between tap time and beat time, after dropping the 2 worst taps.
- Store as `calibrationOffsetMs` in localStorage. Clamp between -150 and +250.
- Show: "Calibrated. Sari!" (OK).
- Available again in Settings ("Re-calibrate").
- Auto-prompt on first launch (skippable).

Judgment uses `adjustedInputTime = rawInputTime - calibrationOffsetMs`.

---

## 8. Controls

| Gesture | Action |
|---|---|
| Swipe Up (min 30 px, mostly vertical) | Parry HIGH |
| Swipe Down (min 30 px, mostly vertical) | Parry LOW |
| Tap left half | Parry SPIN_L |
| Tap right half | Parry SPIN_R |

Rules:
- Swipe is recognised on **pointer move past threshold** (do not wait for finger release; that adds delay).
- Record the timestamp at the moment the swipe threshold is crossed.
- Tap is recognised on **pointer down**.
- A swipe must not also register as a tap.
- Landscape screens are short, so the swipe threshold is **30 px (scaled to screen DPI)**, not 40. Make it a value in `gameConfig.ts` and test on a real phone.
- Swipes may start anywhere on the screen. Only the vertical direction matters.
- The player holds the phone with both hands and uses one thumb (usually the right). Keep all tap and swipe zones the full screen so no thumb position is wrong.
- Menus use normal taps.
- **Edge arrows:** the left and right edge arrows are hidden normally. They appear and glow gold ONLY during a SPIN attack, on the side that must be tapped. Never show them otherwise (they become visual noise).

---

## 9. Enemies, Combos and Difficulty

### 9.1 Combo patterns
A **combo** is a list of attacks with gaps. Defined as data in `src/data/combos.json`:

```json
{
  "id": "basic_01",
  "attacks": [
    { "type": "HIGH", "gapAfterMs": 500 },
    { "type": "LOW",  "gapAfterMs": 500 },
    { "type": "HIGH", "gapAfterMs": 700 }
  ]
}
```

Each enemy picks combos from its list. Do not hard-code combos in scene code.

### 9.2 Enemy roster (MVP)

| # | Name | Windup | Combo length | Special |
|---|---|---|---|---|
| 1 | Maanavan (Student) | 600 ms | 2-3 | HIGH and LOW only |
| 2 | Veeran (Warrior) | 520 ms | 3-4 | Adds SPIN |
| 3 | Thirudan (Bandit) | 480 ms | 4 | Faster gaps, one fake pause |
| 4 | Vaathiyaar (Teacher) | 440 ms | 4-5 | Rhythm changes mid-combo |
| 5 | **Boss: Aasaan** | 400-520 ms | 5-6 | 3 phases, see below |

Never go below 350 ms wind-up. Anything faster is unreadable on a phone.

### 9.3 Boss phases
1. **Phase 1:** standard combos at moderate speed.
2. **Phase 2:** adds delayed strikes (extra pause before impact). Teaches patience.
3. **Phase 3:** fastest rhythm, spins mixed in, short fake-outs.

On losing at the boss: offer **Rewarded Ad revive** (restart at the current phase with 1 heart) or **Retry**.

### 9.4 Difficulty scaling
Each level changes only: wind-up time, gap length, combo length, attack variety. Parry windows stay constant (fairness).

---

## 10. Language, Tamil Text and Personality

Always keep Tamil and English together (for example "THADU!" with the Tamil script below it). A native Tamil speaker must review every string before release.

| Moment | Text |
|---|---|
| PERFECT | THADU! (தடு) |
| GREAT | SEMMA! |
| Combo 3 | MASS! |
| Combo 5 / Finisher | VERA LEVEL! |
| Finisher strike | VETRI ADI! (வெற்றி அடி) |
| Miss / late | AYYO! |
| After miss | "Poru, Thambi." |
| Calibration done | "Sari!" |

**Ranks:** Maanavan (student), Veeran (warrior), Vaathiyaar (teacher), Aasaan (master).

**Aasaan voice lines (short):** "Nalla irukku!", "Innum payirchi vendum.", "Semma adi!" Recorded by a real Tamil voice. Max 2 seconds each.

All strings live in `src/data/strings.json` with `en` and `ta` keys so the language can be switched.

---

## 11. Screens and User Flow

```
Splash (drum hit + logo)
  -> First launch? -> Calibration -> Quick tutorial (1 fight, Aasaan teaches)
  -> Main Menu
       |- Start Journey (story fights)
       |- Daily Challenge
       |- Dojo (staffs, arenas, shop)
       |- Settings (calibration, sound, haptics, language)
  -> Fight Screen
       wind-up -> spark -> parry -> combo -> posture break -> Finisher
  -> Result Screen (stars, rank, Share)
       |- Next fight
       |- Retry (one tap)
       |- Menu
  -> Boss loss -> Rewarded ad revive OR Retry
```

### Scene list (Phaser scenes)
`BootScene`, `PreloadScene`, `CalibrationScene`, `TutorialScene`, `MenuScene`, `FightScene`, `ResultScene`, `DojoScene`, `SettingsScene`, `DailyScene`.

### Fight screen layout (landscape, 1280 x 720)
- **Top centre:** 5-orb posture bar in its ornate frame (as in the concept image).
- **Top left:** player's 3 diya hearts.
- **Top right:** enemy name and enemy HP segments.
- **Centre:** both silhouettes facing each other on the lower-middle floor. Player on the left, enemy on the right, about 35-40% of screen width apart.
- **Upper right (below enemy HP):** combo counter ("4x PERFECT PARRIES!" style text).
- **Left and right edges:** spin-attack arrows (only during SPIN attacks).
- **Feedback text** (THADU!, SEMMA!, AYYO!) appears centre, slightly above the clash point, large, for 400 ms.
- **Spark and clang** happen at the staff contact point between the fighters.
- All UI sits inside the safe area (5.3).

### First-session rule
The player must reach their **first parry within 10 seconds** of the first fight starting. The tutorial enemy is slow (800 ms wind-up) and shows a glowing arrow for the correct input.

---

## 12. Progression and Rewards

- **Stars (1-3) per fight:** based on hearts left and PERFECT ratio.
- **XP and Rank:** XP from parries and fight wins. Rank names in section 10.
- **Journey map:** Madurai, Thanjavur, Kanyakumari and more, each a fight set with its own arena.
- **Daily Challenge:** one fixed combo seed per day (same for everyone). A streak counter rewards daily play.
- **Ghost duel (post-MVP):** fight a recorded run. Stored as a small JSON of input timestamps.
- **Eyes-closed mode (post-MVP):** audio cues only, no visuals.
- **Share clip (post-MVP):** record the last 5 seconds around the Finisher, one-tap share. The game is landscape, so the clip is **cropped to 9:16 vertical** around the two fighters for Reels/Shorts, with an option to share the original 16:9.

---

## 13. Monetization (add LAST, never before the game is fun)

| Item | Type | Price | Notes |
|---|---|---|---|
| Revive at boss | Rewarded ad | Free | Optional, never forced |
| Fire Staff, Lightning Bamboo, Golden Vel | IAP, cosmetic | ₹49-₹99 | Changes look and spark colour only |
| Dojo arenas | IAP, cosmetic | ₹49-₹99 | Visual only |
| Remove ads bundle | IAP | optional | Later |

Rules:
- No interstitial ads in the middle of a fight. Ever.
- Cosmetic items must not change timing windows or difficulty.
- Gameplay works offline. Only ads and purchases need internet.
- Tools: Google AdMob + RevenueCat (or Play Billing plugin).

---

## 14. Technical Specification

**Stack:** Phaser 3 + Vite + **TypeScript**, Web Audio (via Phaser sound), Capacitor for Android.

### TypeScript rules
- Start from the official Phaser + Vite + TypeScript setup (or an equivalent clean Vite `vanilla-ts` project with Phaser installed).
- `tsconfig.json`: **`"strict": false` for now** (beginner-friendly). Plan to turn strict mode on after Milestone 7 once the code is stable.
- No `any` unless there is a short comment explaining why.
- Put shared types in `src/types.ts`: `AttackType`, `AttackPhase`, `JudgmentResult`, `ComboDefinition`, `EnemyDefinition`, `SaveData`.
- Use string-union types or `enum` for fixed sets, so a typo is a red error and not a silent bug:
  ```ts
  export type AttackType = 'HIGH' | 'LOW' | 'SPIN_L' | 'SPIN_R';
  export type AttackPhase = 'IDLE' | 'WINDUP' | 'SPARK' | 'IMPACT' | 'RECOVERY';
  export type JudgmentResult = 'PERFECT' | 'GREAT' | 'GOOD' | 'EARLY' | 'LATE' | 'WRONG';
  ```
- JSON data files (`combos.json`, `enemies.json`, `strings.json`) are loaded and checked against their types.
- Every milestone ends with a clean `npx tsc --noEmit` (no type errors) and a working browser build.

### Folder structure
```
silambam-parry/
  GAME_DESIGN.md
  CREDITS.md
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  src/
    main.ts
    types.ts                  <- shared types (AttackType, JudgmentResult, SaveData...)
    config/gameConfig.ts      <- ALL tunable numbers
    scenes/                   <- one file per scene
    systems/
      AttackSystem.ts         <- runs attack timeline
      JudgmentSystem.ts       <- timing windows
      InputSystem.ts          <- tap and swipe detection
      ComboSystem.ts          <- combo and posture
      JuiceSystem.ts          <- hit-stop, shake, slow-mo, particles
      AudioSystem.ts
      SaveSystem.ts           <- localStorage wrapper
    entities/                 <- Player.ts, Enemy.ts
    data/
      combos.json
      enemies.json
      strings.json
  public/assets/              <- images, audio
  reference/concept_arena.png <- art reference only (not shipped in the app)
```

### Core architecture rules
- **Attack state machine:** `IDLE -> WINDUP -> SPARK -> IMPACT -> RECOVERY -> IDLE`. States change only inside `AttackSystem`.
- **Timing uses the game clock** (`scene.time.now` or `performance.now()`), never `setTimeout`.
- **Input timestamps** are captured in the pointer event, not in the next frame update.
- **Slow-motion** uses Phaser time scale; the judgment system must use the same scaled clock so windows stay fair in slow-mo (but input is disabled during the Finisher anyway).
- Fixed logic rate is fine; rendering at 60 fps target, 30 fps minimum on low-end phones.

### Performance budget (₹8,000 phones)
- Total app size under 30 MB.
- Max about 40 draw objects on screen.
- Max 16 particles per burst.
- Ambient effects total (section 5.2): under 25 extra sprites, under 60 rain streaks, and they must cost less than 15% of frame time on the test phone.
- Textures under 1024 x 1024; use sprite atlases.
- Test on the cheapest phone available at every milestone from Milestone 2 onward.

### Save data (localStorage key `silambamParry_save`)
```json
{
  "calibrationOffsetMs": 0,
  "language": "en",
  "soundOn": true,
  "hapticsOn": true,
  "xp": 0,
  "rank": "Maanavan",
  "levelStars": {},
  "dailyStreak": 0,
  "lastDailyDate": "",
  "unlocked": ["staff_default", "arena_sunset"]
}
```

---

## 15. Milestones (build in this order)

| # | Milestone | Done when |
|---|---|---|
| 1 | **Gray-box parry** | Rectangles; HIGH attack; swipe up parries within window (landscape 1280x720); "PARRY!"/"HIT!" text; runs in browser |
| 2 | **All 4 attacks + combo + posture** | LOW, SPIN_L, SPIN_R work; combo counter; 5-parry posture break triggers a placeholder finisher |
| 3 | **Calibration + judgment tiers** | Calibration scene; PERFECT/GREAT/GOOD windows; offset saved |
| 4 | **Juice** | Hit-stop, shake, sparks, slow-mo finisher, haptics |
| 5 | **Audio** | Clang cue, whoosh, drum loop; timing sounds right on a real phone |
| 6 | **Art** | Silhouettes, baked sunset temple background, 3 poses each |
| 6b | **Ambient life** | Rain, clouds, breathing, orb animations (section 5.2) added one at a time; still 30+ fps on the cheap phone; Low-end mode works |
| 7 | **Game structure** | Menu, enemy roster, boss phases, results, save system, tutorial |
| 8 | **Tamil layer** | Strings, ranks, Aasaan voice lines, native-speaker review |
| 9 | **Android build** | Capacitor APK runs on a cheap phone at 30+ fps |
| 10 | **Monetization** | Rewarded ad revive, cosmetic IAP |
| 11 | **Polish + publish** | Icon, screenshots, privacy policy, closed test, Play Store |

**Gate rule:** Do not start Milestone 4 until Milestone 3 feels fun with rectangles.

---

## 16. Testing Checklist (run before each milestone is "done")

- [ ] A parry at the spark moment succeeds every time.
- [ ] Tapping 200 ms early or late fails.
- [ ] Wrong direction fails even with perfect timing.
- [ ] Mashing does not win fights.
- [ ] Combo resets on any miss.
- [ ] 5 parries triggers the Finisher exactly once.
- [ ] Retry takes under 1 second.
- [ ] No crash if the player taps during menus, transitions or the Finisher.
- [ ] Tested on a real low-end Android phone (from Milestone 2).
- [ ] Ambient effects never hide or distract from the wind-up pose and spark.
- [ ] Low-end mode switches on automatically when FPS drops, and the game stays playable.
- [ ] Edge arrows appear only during SPIN attacks.
- [ ] `npx tsc --noEmit` passes with no type errors.
- [ ] No console errors.

---

## 17. Launch Marketing Hooks (for later)

- 10-second Finisher clips for Instagram Reels and YouTube Shorts.
- Hashtags: #SilambamParry #OruViralOruVetri #TamilGame #VeraLevel
- Festival events: Pongal, Karthigai Deepam, Aadi.
- Ask Tamil creators to try "Eyes-closed mode".

---

## 18. Current Milestone

**Current: Milestone 1, Gray-box parry.**

Task for the AI: create a Phaser 3 + Vite + **TypeScript** project (landscape 1280x720, Scale.FIT, centered). Two rectangles (player left, enemy right, about 400 px apart) on a dark background. The enemy runs one HIGH attack: 600 ms wind-up, impact at 600 ms, 400 ms recovery. Player swipes up within +/-120 ms of impact to parry. Show "PARRY!" (gold) or "HIT!" (red). Show combo counter. Put all numbers in `gameConfig.ts` (including the 30 px swipe threshold). Explain how to run it, and how to test landscape on my phone.

*(Update this section manually as each milestone is finished.)*
