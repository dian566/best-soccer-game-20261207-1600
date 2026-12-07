[![COMET KICK](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=badge&utm_campaign=best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/dian566/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=badge&utm_campaign=best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/dian566/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=badge&utm_campaign=best-soccer-game-20261207-1600)

# COMET KICK — Golden Hour Soccer

A complete 5v5 soccer game that plays offline in a desktop browser from
static files. One rule bends the genre: **every kick feeds the comet ball**.
Pass and shoot and the ball gets faster and hotter — and a goal scored while
the ball blazes counts **DOUBLE**. A match lasts 90 seconds; tied at full
time, sudden-death golden goal decides it, the ball turns to gold and doubles
in speed.

## How to play

- **Move:** WASD or arrow keys. **Sprint:** Shift (drains stamina, shown
  bottom right).
- **Shoot:** hold Space to charge, release to shoot at the far corner.
  A charged shot feeds the comet more.
- **Pass:** click (or X) to pass toward the click — the best teammate in
  that direction takes it.
- **Win:** outscore Crimson when the 90:00 whistle blows. Tied? Next goal
  wins — golden goal.
- **Restart:** R, or click on the full-time screen.

## The match

Azure (you, blue) against Crimson (red, CPU), 5 a side with keepers who
smother loose balls and punt them upfield. Teammates hold their shape and
support the carrier; opponents press in pairs and shoot from range. The
comet meter (bottom left) shows the ball's heat: at 55% the ball blazes,
the scoreboard badge lights up **COMET ×2**, and the next goal is worth 2.
The crowd jumps when a goal goes in. Sounds are synthesised with WebAudio —
no audio files, no network requests.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/`
  to `/output` and writes `/output/dossier.json`.
- `game/` — the playable game: `index.html` plus ES modules under `src/`
  (`config`, `world`, `physics`, `ai`, `render`, `input`, `audio`, `shots`,
  `main`), one clear job each.
- `screenshots/` — four real renders of the game's own code (see `shots.json`
  for the `?shot=` scene behind each one).
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

Built for the [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)
bounty on make.fun. MIT licensed.
