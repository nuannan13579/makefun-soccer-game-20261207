# Ember Strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/nuannan13579/makefun-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/nuannan13579/makefun-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Built for the [best-soccer-game-20261207-1600 bounty on make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600).

A complete, original five-a-side arcade soccer game that plays offline in a
desktop browser from static files. No build step, no network requests, no
libraries: plain HTML, CSS and ES modules under `game/`, all art drawn on
canvas and all sounds synthesized live with WebAudio.

## The game

Ember Foxes vs Azure Waves, a 2-minute match on a striped pitch with two
goals, a crowd in the stands, a scoreboard and a clock. You control the Fox
nearest the ball (white ring + arrow); the ring switches automatically as
possession changes.

- **Move** — WASD or arrow keys; **Shift** sprints and drains stamina
- **Pass** — Space (or J): the ball goes to the best-placed team-mate up the pitch
- **Shoot** — K, or click anywhere on the pitch to aim the shot there
- **Pause** — P · **Mute** — M · **Rematch** — R at full time

Depth: passing builds moves, shots from range rise and dip, the keeper rushes
loose balls in the box, defenders mark, forwards make runs, and the AI presses
the carrier. Three difficulties (Rookie / Pro / Legend) change AI speed,
reaction and finishing. Goals trigger a banner, a crowd surge and confetti;
full time shows the result, shot counts and passes, with a rematch button.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

## Screenshots

`screenshots/` holds four real renders of the game's own code in a browser:
title screen, mid-match play, a goal celebration and the full-time screen.
They are taken with the `?shot=` presets (`start`, `play`, `goal`, `end`)
that stage real game states for the camera.

## License

MIT — see `LICENSE`.
