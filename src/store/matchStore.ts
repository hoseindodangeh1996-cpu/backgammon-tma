import i18n from '../locales';
import { chooseAiMove } from '../game/ai/simpleAi';
import { create } from 'zustand';
import {
    createNewGame,
    rollForTurn,
    rollDie,
    setRoll,
    listMoves,
    applyPlayerMove,
} from '../game/engine';
import type { GameState } from '../game/engine';
import type { DieValue, PipMove as Move } from '../game/engine/types';

// زمان‌بندی نوبت ربات (میلی‌ثانیه) — بازیکن تاس و حرکت‌های ربات را می‌بیند
/** Pause before the robot rolls. */
export const AI_THINK_MS = 500;
/** How long the robot's dice stay on screen before its first move. */
export const AI_SHOW_DICE_MS = 1000;
/** Pause between the robot's single checker moves. */
export const AI_MOVE_STEP_MS = 500;

/** What the robot rolled and played in its latest turn (shown to the player). */
export interface AiTurnInfo {
  dice: [DieValue, DieValue];
  moves: Move[];
  /** True when the roll left the robot without any legal move. */
  noMoves: boolean;
}

// Every new match / reset bumps this, so timers of an old robot turn stop.
let aiRunId = 0;

export type MatchMode = 'ai' | 'local' | 'online';
export type AiDifficulty = 'easy' | 'medium' | 'hard';
export type Difficulty = AiDifficulty;
export type PlayerColor = 'white' | 'black';

type Point = Move['from'];

const DRAFT_DEFAULTS = {
  mode: 'ai' as MatchMode,
  difficulty: 'medium' as AiDifficulty,
  playerColor: 'white' as PlayerColor,
};


interface MatchStore {
  mode: MatchMode;
  difficulty: AiDifficulty;
  playerColor: PlayerColor;

  draftDifficulty: AiDifficulty;
  draftPlayerColor: PlayerColor;

  gameState: GameState | null;
  selectedPoint: Point | null;
  legalMoves: Move[];
  targetMoves: Move[];
  history: GameState[];
  aiThinking: boolean;
  lastAiTurn: AiTurnInfo | null;

  // تایمر و اخطارها
  turnTimeLeft: number;
  warnings: { white: number; black: number };
  timeoutMessage: string | null;

  setMode: (m: MatchMode) => void;
  setDifficulty: (d: AiDifficulty) => void;
  setPlayerColor: (c: PlayerColor) => void;
  setDraftDifficulty: (d: AiDifficulty) => void;
  setDraftPlayerColor: (c: PlayerColor) => void;

  resetDraft: () => void;
  startLocalMatch: () => void;
  startAiMatch: () => void;

  startMatch: () => void;
  rollDice: () => void;
  selectPoint: (p: Point) => void;
  makeMove: (move: Move) => void;
  undo: () => void;
  aiTurn: () => void;
  resetMatch: () => void;
  tickTimer: () => void;
}

export const useMatchStore = create<MatchStore>((set, get) => ({
  mode: 'ai',
  difficulty: 'medium',
  playerColor: 'white',
  draftDifficulty: 'medium',
  draftPlayerColor: 'white',

  gameState: null,
  selectedPoint: null,
  legalMoves: [],
  targetMoves: [],
  history: [],
  aiThinking: false,
  lastAiTurn: null,

  turnTimeLeft: 45,
  warnings: { white: 0, black: 0 },
  timeoutMessage: null,

  setMode: (mode) => set({ mode }),
  setDifficulty: (difficulty) => set({ difficulty, draftDifficulty: difficulty }),
  setPlayerColor: (playerColor) => set({ playerColor, draftPlayerColor: playerColor }),
  setDraftDifficulty: (draftDifficulty) => set({ draftDifficulty, difficulty: draftDifficulty }),
  setDraftPlayerColor: (draftPlayerColor) => set({ draftPlayerColor, playerColor: draftPlayerColor }),

  resetDraft: () => set({ ...DRAFT_DEFAULTS, draftDifficulty: DRAFT_DEFAULTS.difficulty, draftPlayerColor: DRAFT_DEFAULTS.playerColor }),

  startLocalMatch: () => {
    aiRunId++;
    set({
      mode: 'local',
      gameState: createNewGame(),
      selectedPoint: null,
      legalMoves: [],
      targetMoves: [],
      history: [],
      aiThinking: false,
      lastAiTurn: null,
      turnTimeLeft: 45,
      warnings: { white: 0, black: 0 },
      timeoutMessage: null,
    });
  },

  startAiMatch: () => {
    aiRunId++;
    const { draftDifficulty, draftPlayerColor } = get();
    set({
      mode: 'ai',
      difficulty: draftDifficulty,
      playerColor: draftPlayerColor,
      gameState: createNewGame(draftPlayerColor === 'white' ? 'white' : 'black'),
      selectedPoint: null,
      legalMoves: [],
      targetMoves: [],
      history: [],
      aiThinking: false,
      lastAiTurn: null,
      turnTimeLeft: 45,
      warnings: { white: 0, black: 0 },
      timeoutMessage: null,
    });
  },

  startMatch: () => {
    aiRunId++;
    const gameState = createNewGame();
    set({
      gameState,
      selectedPoint: null,
      legalMoves: [],
      targetMoves: [],
      history: [],
      aiThinking: false,
      lastAiTurn: null,
      turnTimeLeft: 45,
      warnings: { white: 0, black: 0 },
      timeoutMessage: null,
    });
  },

  rollDice: () => {
    const { gameState } = get();
    if (!gameState) return;
    const next = rollForTurn(gameState);
    set({
      gameState: next,
      legalMoves: listMoves(next),
      selectedPoint: null,
      targetMoves: [],
      history: [],
      turnTimeLeft: 45, // ریست تایمر با تاس ریختن
    });
  },

  selectPoint: (point) => {
    const { selectedPoint, targetMoves, legalMoves } = get();

    if (selectedPoint !== null) {
      const move = targetMoves.find((m) => m.to === point);
      if (move) {
        get().makeMove(move);
        return;
      }
    }

    if (selectedPoint === point) {
      set({ selectedPoint: null, targetMoves: [] });
      return;
    }

    const moves = legalMoves.filter((m) => m.from === point);
    if (moves.length > 0) {
      set({ selectedPoint: point, targetMoves: moves });
    } else {
      set({ selectedPoint: null, targetMoves: [] });
    }
  },

  makeMove: (move) => {
    const { gameState, history } = get();
    if (!gameState) return;

    const next = applyPlayerMove(gameState, move);
    const turnChanged = next.turn !== gameState.turn;

    set({
      gameState: next,
      legalMoves: turnChanged ? [] : listMoves(next),
      selectedPoint: null,
      targetMoves: [],
      history: turnChanged ? [] : [...history, gameState],
      turnTimeLeft: turnChanged ? 45 : get().turnTimeLeft, // اگر نوبت عوض شد تایمر ریست شود
    });
  },

  undo: () => {}, // قانون دست به مهره بدون بازگشت

  aiTurn: () => {
    const { gameState, difficulty, aiThinking } = get();
    if (!gameState || aiThinking) return;
    if (gameState.phase === 'ended') return;

    const runId = aiRunId;
    const me = gameState.turn;
    // A newer match or reset replaced this one: stop quietly.
    const stale = () => runId !== aiRunId;

    const finish = (state: GameState, lastAiTurn = get().lastAiTurn) => {
      set({
        gameState: state,
        lastAiTurn,
        legalMoves: [],
        selectedPoint: null,
        targetMoves: [],
        history: [],
        aiThinking: false,
        turnTimeLeft: 45,
      });
    };

    // Play one checker at a time, so the player can watch every move.
    const step = () => {
      if (stale()) return;
      const current = get().gameState;
      if (!current || current.phase !== 'moving' || current.turn !== me) {
        set({ aiThinking: false });
        return;
      }

      const move = chooseAiMove(current, difficulty);
      if (!move) {
        set({ aiThinking: false });
        return;
      }

      const next = applyPlayerMove(current, move);
      const info = get().lastAiTurn;
      const lastAiTurn = info ? { ...info, moves: [...info.moves, move] } : info;

      if (next.phase === 'moving' && next.turn === me) {
        set({ gameState: next, lastAiTurn });
        setTimeout(step, AI_MOVE_STEP_MS);
      } else {
        finish(next, lastAiTurn); // turn over (or game won)
      }
    };

    set({ aiThinking: true });

    setTimeout(() => {
      if (stale()) return;
      const current = get().gameState;
      if (current?.phase === 'moving' && current.turn === me) {
        step(); // already rolled (should not happen): just keep playing
        return;
      }
      if (!current || current.phase !== 'rolling' || current.turn !== me) {
        set({ aiThinking: false });
        return;
      }

      // Roll in the open: the dice stay visible before the robot moves.
      const d1 = rollDie();
      const d2 = rollDie();
      const rolled = setRoll(current, d1, d2);
      const noMoves = rolled.turn !== me; // engine passed the turn at once

      const lastAiTurn: AiTurnInfo = { dice: [d1, d2], moves: [], noMoves };

      if (noMoves) {
        finish(rolled, lastAiTurn);
        return;
      }

      set({ gameState: rolled, lastAiTurn });
      setTimeout(step, AI_SHOW_DICE_MS);
    }, AI_THINK_MS);
  },

  tickTimer: () => {
    const { gameState, turnTimeLeft, warnings, aiThinking, mode, playerColor } = get();
    if (!gameState || gameState.phase === 'ended' || aiThinking) return;
    if (mode === 'ai' && gameState.turn !== playerColor) return;

    // تا زمانی که فاز بازی rolling یا moving است، تایمر باید کم شود
    if (gameState.phase !== 'rolling' && gameState.phase !== 'moving') return;

    if (turnTimeLeft > 1) {
      set({ turnTimeLeft: turnTimeLeft - 1 });
    } else {
      const currentTurn = gameState.turn;
      const currentWarnings = { ...warnings, [currentTurn]: warnings[currentTurn] + 1 };

      if (currentWarnings[currentTurn] >= 3) {
        set({
          warnings: currentWarnings,
          turnTimeLeft: 0,
          gameState: {
            ...gameState,
            phase: 'ended',
            winner: currentTurn === 'white' ? 'black' : 'white',
          },
          timeoutMessage: i18n.t('game.timeoutLoss'),
        });
      } else {
        set({
          warnings: currentWarnings,
          turnTimeLeft: 45,
          timeoutMessage: i18n.t('game.timeoutWarning', { n: currentWarnings[currentTurn] }),
        });
        setTimeout(() => set({ timeoutMessage: null }), 3000);
      }
    }
  },

  resetMatch: () => {
    aiRunId++;
    set({
      gameState: null,
      selectedPoint: null,
      legalMoves: [],
      targetMoves: [],
      history: [],
      aiThinking: false,
      lastAiTurn: null,
      turnTimeLeft: 45,
      warnings: { white: 0, black: 0 },
      timeoutMessage: null,
    });
  },
}));
