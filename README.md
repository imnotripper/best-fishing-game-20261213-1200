# best-fishing-game-20261213-1200

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/imnotripper/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/imnotripper/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Stillwater Dawn** — one quiet lake, fourteen casts, twelve fish worth meeting.
A complete dawn fishing game that plays offline in a desktop browser from its
own static files: layered parallax mountains and mist over reflective water,
a wooden dock, and one patient angler silhouetted against first light.

![Stillwater Dawn — mid-fight with an Ember Salmon](screenshots/1-cover.jpg)

## The morning loop

1. **Cast** — hold mouse or SPACE to charge the power meter, release to throw.
   The meter is banded into three waters: the reed shallows (safe, small fish),
   open water (a fair mix), and the golden **deep ring** (rare fish, harder
   fights). Full power overshoots the ring — the sweet spot is a band, not an edge.
2. **Wait** — the bobber settles, ripples spread, and a fish's shadow slides in
   under the surface. Nibbles dip the bobber; striking at one spooks the fish.
3. **Strike** — when the bobber plunges and the **!** flashes, press instantly.
4. **Reel** — hold to pull the fish in, but watch the line-tension needle:
   keep it in the green. Fish burst and leap, spiking tension; pin it in the
   red and the line snaps, let it go slack and the fish shakes the hook.
5. **Count & sell** — every catch is counted in the side panel with a species
   card (name, rarity stars, weight, coin value), entered in the catch log,
   and added to what the day was worth.
6. **Shop** — spend the morning's coins at the dock shop (keys 1–4 or click):
   Glow Bait (rarer fish), Willow Rod (wider safe tension), Silk Line (harder
   to snap, faster reel), Dock Lantern (quicker bites). Gear and purse carry
   into the next morning; the journal tracks all 12 species.

Twelve original residents, from the Dawn Minnow to the legendary Stillwater
Leviathan, each with its own colours, pattern, temperament and blurb. Every
sound — lapping water, birdsong, reel clicks, the catch fanfare — is
synthesised live with WebAudio. No images, no audio files, no network.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# or simply open game/index.html in a desktop browser
```

Controls: hold/release mouse or SPACE · 1–4 shop · M mute · P pause.

## How it is built

| File | What it does |
| --- | --- |
| `game/index.html` | Page shell; loads the game as ES modules |
| `game/src/main.js` | State machine (title → cast → wait → strike → reel → catch → day summary), input, HUD, dock shop, screenshot staging |
| `game/src/render.js` | All art: dawn sky, ridges, mist, glittering water, dock & angler, twelve patterned fish |
| `game/src/species.js` | The 12 species, rarities, zones and shop catalogue |
| `game/src/logic.js` | Pure rules: species table, cast zones, bite timing, reel-fight physics, morning simulator |
| `game/src/audio.js` | WebAudio synthesis: water, birds, splashes, reel, fanfares |
| `tools/sim-test.mjs` | Balance proof: 2,000 simulated mornings against the shipped logic |
| `main.ts` | Hands `game/` + `screenshots/` to `/output` with the dossier |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |

Balance, proven by `node tools/sim-test.mjs` (2,000 mornings, 28,000 casts):
81% of casts land, every morning catches fish, mean day worth ≈ 488 coins for
a deep-ring specialist, and all 12 species are reachable.

Screenshots are real renders of the game's own code (`?shot=cover|cast|catch|log`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
