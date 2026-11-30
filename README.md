# Նարդ — Armenian Backgammon (Telegram Mini App)

Backgammon (Nard) that runs inside Telegram as a Mini App. Play against a robot at three levels or online against a
real opponent. Interface in Armenian, Russian and English.

**Live:** https://hoseindodangeh1996-cpu.github.io/backgammon-tma/

> بازی تخته‌نرد به‌صورت مینی‌اپ تلگرام: بازی با ربات (سه سطح) و بازی آنلاین با حریف واقعی.
> وقتی نوبت ربات است، تاس‌های ربات روی صفحه می‌ماند و حرکت‌هایش یکی‌یکی (حدود دو ثانیه) نشان داده می‌شود.
> زبان‌ها: ارمنی، روسی و انگلیسی.

## Features

- **Play vs Robot** — easy, medium and hard AI; choose your colour.
- **Watch the robot play** — the robot rolls in the open: its dice stay on screen for a moment, then it moves its
  checkers one at a time (about two seconds per turn). A *Robot's turn* panel keeps its last roll and moves
  (e.g. `13→8, 8→5 ✕`) visible while you take your own turn.
- **Play Online** — matchmaking and a live game against another player (Supabase Realtime), with a 45-second turn
  timer and three warnings.
- Sounds and haptic feedback, move hints, 3D intro scene (three.js), three languages (hy / ru / en).

## Tech

React 18 · TypeScript · Vite · Tailwind CSS · Zustand · i18next · three.js · Telegram WebApp SDK · Supabase

## Run locally

Requires Node.js 20+.

```bash
npm install
cp .env.example .env      # optional: only needed for online play
npm run dev               # http://localhost:5173/backgammon-tma/
```

Outside Telegram the app still runs in a normal browser; Telegram-only features (CloudStorage, fullscreen) are skipped
and log a notice in the console.

## Deploy (GitHub Pages)

```bash
npm run deploy            # builds and pushes dist/ to the gh-pages branch
```

GitHub Pages serves the `gh-pages` branch. Point your bot's Mini App URL (BotFather) at the live link above.

## Robot timing

The pauses are constants at the top of `src/store/matchStore.ts`:

| Constant | Default | What it controls |
|---|---|---|
| `AI_THINK_MS` | 500 | Pause before the robot rolls |
| `AI_SHOW_DICE_MS` | 1000 | How long the robot's dice are shown before its first move |
| `AI_MOVE_STEP_MS` | 500 | Pause between the robot's checker moves |

## Project layout

| Path | Contents |
|---|---|
| `src/game/engine/` | Rules: board, dice, legal moves, applying moves |
| `src/game/ai/simpleAi.ts` | Robot player (easy / medium / hard) |
| `src/store/matchStore.ts` | Match state, turn flow, robot turn, timer |
| `src/screens/` | Intro, main menu, match setup, opponent search, game board, settings |
| `src/components/` | Board, dice, layout and UI pieces |
| `src/services/` | Telegram, Supabase, matchmaking, online sync, sounds |
| `src/locales/` | Translations (hy, ru, en) |
| `src/three/` | 3D intro scene |
| `scripts/aiDuel.ts` | Pits AI levels against each other to compare strength |
