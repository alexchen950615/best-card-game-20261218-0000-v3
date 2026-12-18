# Lanternfall — Guardians of the Ninth Tide

![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/alexchen950615/best-card-game-20261218-0000-v3/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/alexchen950615/best-card-game-20261218-0000-v3/reward.svg)

An original roguelike card duel built for the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

The sky-whales have stopped singing and the harbour lanterns are going dark, one by one.
Command Ember, Tide, Verdant and Void guardians across three lanes, read your rival's
intent omen before it strikes, draft a deck that bends the tide, claim relics, rest at
shrines, spend gold at harbours — and relight the ninth lantern before the Hollow Admiral
takes the harbour.

## Features

- **48 original cards** across 4 factions and 4 rarities, each with procedural SVG art,
  cost, attack/health, keywords (Guard, Swift, Shield, Drain, Pierce, Thorns) and effects
- **Three-lane duels** against an AI keeper whose next-turn intent is always shown
- **Ten-node campaign voyage**: battles, elites with relics, shrines, a harbour shop, a boss
- **Deck drafting** after every victory, 12 relics, gold economy, score tracking
- **Synthesized music and sound** (WebAudio, no audio files), animated strikes, damage
  floaters, ambient ember particles
- Card codex, deck viewer with cost curve, rules page, keyboard controls, 3 difficulties
- Fully offline: static files under `game/`, no network requests, no build step

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static file server.

## Hand-in

`main.ts` copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`)
and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Every card, name, artwork and note of music was made for this harbour.
