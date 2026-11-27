# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/ehsanef/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ehsanef/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Gobble Run — a turkey escape game: run 1500 m to the woods, jumping fences, hay bales, ovens and spinning carving knives, sliding under low branches, and grabbing corn, pumpkins and golden feathers while the farmer chases you with his knife. Three hits and you are Thanksgiving dinner; reach the woods and you escape.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Play with keyboard and mouse: Space / Up / W / click to jump (press again in the air to flap), Down / S to slide, P to pause, R to restart, M to mute. The game is plain static files under `game/` — no network requests, no build step — with WebAudio synth sounds and a seeded, deterministic world. `main.ts` (Node 22) hands the game and its screenshots in as the entry.

---

<sub>Entered on [make.fun](https://make.fun/?ref=qzcjfqr9&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
