# Super Cobra (Browser Remake)

## Background

Super Cobra is a classic horizontal-scrolling shoot-'em-up arcade game originally released by Konami in 1981. The player pilots a helicopter through increasingly hostile territory, dodging terrain, destroying ground targets, and fighting off waves of enemies — all while managing a limited fuel supply. The game is remembered for its tight controls, punishing difficulty, and the tension of balancing offense with fuel economy.

This project is a faithful browser-based recreation built entirely in vanilla JavaScript, using the HTML5 Canvas API for rendering and the Web Audio API for sound and music. There are no external runtime dependencies — everything runs in the browser from a single bundled file. The codebase is structured as CommonJS modules bundled with Browserify, and is covered by a Jest 27 test suite of over 680 tests.

The remake follows the original's design closely: 11 areas (including a final Base), 10 enemy types, three terrain biomes, fuel drain, mystery scoring, respawn-with-immunity, and an endless loop that increases difficulty each cycle.

---

## How It Works

### Project Structure

```
src/
  main.js          — Entry point; sets up the canvas, game loop, and input listeners
  game.js          — Core game loop (requestAnimationFrame); delegates to scenes
  state.js         — Canonical game state; createState / resetRound / resetGame
  input.js         — Keyboard tracking; GAME_KEYS set; preventDefault on all game keys
  world.js         — Tracks worldX (absolute horizontal scroll position)
  terrain.js       — Biome system, height sampling, ceiling sampling, blending, rendering
  areas.js         — AREA_CONFIG (11 areas); area lengths, terrain types, enemy spawns
  areaManager.js   — Area lifecycle; enemy spawning; booty; loop reset on Base clear
  collision.js     — Chopper vs terrain/enemies/projectiles; projectile vs targets/enemies
  hud.js           — Score, lives, fuel bar, area name, milestone message overlay
  milestone.js     — Milestone messages every 3000px scrolled
  highScore.js     — localStorage persistence for high score
  particles.js     — Crash explosion particle system
  renderer.js      — Top-level render dispatch
  audio.js         — AudioBus singleton (AudioContext, master gain, pause/resume)
  sound.js         — SoundManager: one-shot SFX and rotor loop; mute control
  music.js         — MusicManager: 132BPM A-minor step sequencer; lookahead scheduling
  entities/        — Chopper, laser, bomb, fuel tank, targets, booty
  entities/enemies/ — 10 enemy types (see below)
  scenes/          — title.js, gameplay.js, gameover.js
```

### Scenes

The game has three scenes managed via `state.scene`:

- **Title** — Shows the high score, plays a title SFX, and starts background music. Press Enter to begin.
- **Gameplay** — The main game loop. Handles all updates and rendering each frame.
- **Game Over** — Fires a one-shot SFX, saves the high score, and returns to the title after a delay.

### Terrain

Terrain is procedurally generated using octave sine noise. There are three biomes:

| Biome    | Color      | Character                                      |
|----------|------------|------------------------------------------------|
| Mountain | Dark green | Rolling hills with a jagged 2px sampled profile |
| Cavern   | Dark brown | Enclosed tunnel with floor and ceiling         |
| City     | Dark teal  | Flat-topped buildings with window detail       |

Terrain heights are sampled at 2px column steps for a jagged profile. At area boundaries, biomes blend smoothly over a 600px transition zone — both floor and ceiling heights are lerped, and fill colours are interpolated via RGB mixing. Stars are drawn before the terrain polygon so they are hidden inside any solid terrain.

### Areas

There are 11 areas defined in `AREA_CONFIG`. The player scrolls through them left to right:

| Area | Terrain  | Notable Enemies                   |
|------|----------|-----------------------------------|
| 1    | Mountain | Ground rockets                    |
| 2    | Mountain | Ground rockets, sidewinders       |
| 3    | Mountain | Smart bombs                       |
| 4    | Mountain | Fast rockets, smart bombs         |
| 5    | Cavern   | Falling mines                     |
| 6    | Mountain | Roving tanks, ground rockets      |
| 7    | Mountain | Meteors, green meteor              |
| 8    | Mountain | UFOs, roving tanks                |
| 9    | City     | Sidewinders                       |
| 10   | City     | Fast rockets                      |
| Base | City     | Smart bombs, roving tanks; loop reset on clear |

Clearing the Base awards a bonus life, increments the level counter, and restarts from Area 1 with all enemies and the world reset — but the score and high score are preserved.

### Enemies

Ten enemy types are implemented, each with its own sprite, movement behaviour, and threat profile:

| Enemy         | Type     | Behaviour                                         |
|---------------|----------|---------------------------------------------------|
| Gun Battery   | Ground   | Stationary bunker; fires arcing shots; mystery score |
| Roving Tank   | Ground   | Moves horizontally; optional cannon fire          |
| Ground Rocket | Ground   | Launches upward; slow or fast variant             |
| Meteor        | Airborne | Drops diagonally from top of screen               |
| Green Meteor  | Airborne | One-per-area; faster and more dangerous           |
| UFO           | Airborne | Hovers and tracks the player horizontally         |
| Smart Bomb    | Airborne | Homing plasma; spawns in groups                   |
| Sidewinder    | Airborne | Homing missile; locks on and pursues              |
| Falling Mine  | Airborne | Drops from ceiling in cavern sections             |
| Fuel Tank     | Pickup   | Restores fuel on laser hit                        |

### Player Mechanics

- **Movement** — Arrow keys or WASD. Gravity pulls the chopper down; thrust (Up/W/Space) fights it.
- **Laser** — Z key or hold; 250ms cooldown; horizontal beam that destroys enemies and hits targets.
- **Bomb** — X key (just-pressed); max 2 on screen; drops vertically; destroys ground targets.
- **Fuel** — Drains at 100 units/second from a pool of 10,000. Runs out → instant death.
- **Death** — Collision with terrain, enemy, or projectile kills the chopper. A crash explosion plays, immunity frames are granted on respawn (chopper blinks), and 2,500 fuel units are added (capped at max). Enemies persist across lives.
- **Scoring** — Targets and enemies award fixed points. Gun batteries award a random mystery score (250, 500, 750, or 1000). A bonus life is awarded at 10,000 points.
- **Pause** — Enter key toggles pause. The AudioContext is suspended entirely while paused.
- **Mute** — M key toggles all audio (SFX + music together).

### Audio

- **SFX** — Synthesised via the Web Audio API: rotor loop, laser fire, explosion, fuel collect, game over, and more. Enemy fire SFX are grouped by threat: ground turrets → `groundFire`, airborne → `airborneFire`, arc-launch → `arcFire`.
- **Music** — A 132BPM A-minor step sequencer with lookahead scheduling to prevent timing drift. The music stops abruptly (no fade) on game over. Pausing suspends the AudioContext and a drift guard snaps the sequencer forward on resume to prevent a flood of past-scheduled notes.

---

## Next Steps and Possible Tweaks

### Difficulty Tuning
- Adjust `FUEL_DRAIN_RATE` (currently 100 units/sec) or `INITIAL_FUEL` (10,000) to make fuel management easier or harder.
- Tune enemy spawn intervals in `AREA_CONFIG` — lower values produce more aggressive waves.
- Add a difficulty multiplier per level that scales enemy speed and spawn rate as the loop counter increases.

### New Enemy Types
- **Heli-enemy** — A mirror of the player's own chopper that fires lasers back.
- **Shield drone** — An airborne enemy that requires multiple hits to destroy.
- **Kamikaze** — A ground rocket that homes in on the chopper rather than flying straight.

### Terrain Variations
- Add a fourth biome (e.g. desert or ice) with its own colour palette and noise parameters.
- Introduce narrow canyon passages that force the player to fly slowly and precisely.
- Vary building density and height more aggressively in city sections.

### Gameplay Additions
- **Power-ups** — Speed boost, temporary shield, double laser, or rapid-fire drops.
- **Boss encounters** — A large multi-hit enemy at the end of each loop cycle.
- **Booty bonus stage** — A timed sub-section where collecting the booty and returning to base awards a large score bonus.
- **Co-op mode** — A second player controlling a wingman (requires rethinking the single-viewport design).

### Visual Polish
- Parallax background layers (distant mountains, clouds) behind the star layer.
- Animated rotor blur on the chopper sprite.
- Screen shake on nearby explosions.
- A more elaborate game over / high score entry screen.

### Technical
- Replace Browserify with a modern bundler (esbuild or Vite) for faster builds.
- Add a mobile touch control overlay (virtual joystick + fire buttons) for phone play.
- Persist the full high score table (top 10 entries with initials) rather than a single value.
- Add a replay system by recording all inputs and seeding the RNG deterministically.
