# The Lighthouse Keeper's Night · 灯塔之夜

[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/stellamakefun/best-point-and-click-game-20261206/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/stellamakefun/best-point-and-click-game-20261206/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

A point-and-click mystery for the make.fun bounty
[Make the best point and click game](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
($100, 50 paid places, free entry).

## The game

Storm night in a lighthouse lamp room. The great lens is dark, and a ship is out there
somewhere near the rocks. Milo the keeper — and Pippin the cat — need your help:

1. Find the brass key, hidden under the worn rug.
2. Open the locked sea-chest and take the oil can.
3. Take the box of matches from the desk.
4. Fill the great lens with oil, then light it with a match.
5. Look through the brass telescope, spot the ship, and flash the lens to signal her home.

A painted scene with a character, three usable hotspots and more, dialogue, an inventory
strip with three objects, a multi-step puzzle, synthesised sound (no audio files), a
duties checklist, and a saved game that continues where you left off.

## How to play

- **Mouse:** click anything in the room. Hovering outlines what can be touched.
- **Keys 1–3:** choose an object from the satchel; click where it belongs.
- **Tab / Shift+Tab:** move between hotspots. **Enter / Space:** touch the highlighted one.
- **Esc:** put an object away.
- Click the speaker button (top right) to mute.

## Play it

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts
# then open http://localhost:8080
```

Screenshots are staged by `shots.json` (`?shot=start|play|signal|end&seed=1`) and taken from
the running game. `main.ts` (Node 22, standard library only) hands the game in: it copies
`game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.
