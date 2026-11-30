import {
  applyPlayerMove,
  countOnPoint,
  isInHome,
  listMoves,
  rollForTurn,
  type BoardState,
  type GameState,
  type PipMove,
  type Player,
} from '../engine';

export type AiDifficulty = 'easy' | 'medium' | 'hard';
type Rng = () => number;

const opponentOf = (p: Player): Player => (p === 'white' ? 'black' : 'white');

/** Pips a checker of `p` on `point` still needs to bear off. */
const distance = (p: Player, point: number): number =>
  p === 'white' ? point : 25 - point;

/** Total pips a player still has to travel (checkers on the bar count 25). */
function pipCount(board: BoardState, p: Player): number {
  let pips = board.bar[p] * 25;
  for (let pt = 1; pt <= 24; pt++) {
    pips += countOnPoint(board, pt, p) * distance(p, pt);
  }
  return pips;
}

/** Steps an `opp` checker needs to reach `to` (white moves down, black moves up). */
const hitDistance = (opp: Player, from: number, to: number): number =>
  opp === 'black' ? to - from : from - to;

const barStart = (opp: Player): number => (opp === 'black' ? 0 : 25);

/** Rough chance (0..1) that a lone checker on `blot` gets hit next turn. */
function blotRisk(board: BoardState, me: Player, blot: number): number {
  const opp = opponentOf(me);
  let risk = 0;

  if (board.bar[opp] > 0) {
    const d = hitDistance(opp, barStart(opp), blot);
    if (d >= 1 && d <= 6) risk += 0.2;
    else if (d >= 7 && d <= 12) risk += 0.06;
  }

  for (let pt = 1; pt <= 24; pt++) {
    if (countOnPoint(board, pt, opp) === 0) continue;
    const d = hitDistance(opp, pt, blot);
    if (d >= 1 && d <= 6) risk += 0.17;
    else if (d >= 7 && d <= 12) risk += 0.06;
  }

  return Math.min(1, risk);
}

/** Higher is better for `me`. Works for both colours. */
function evaluate(state: GameState, me: Player): number {
  if (state.phase === 'ended') return state.winner === me ? 10000 : -10000;

  const opp = opponentOf(me);
  const b = state.board;

  let score = pipCount(b, opp) - pipCount(b, me); // race lead
  score += (b.off[me] - b.off[opp]) * 6; // checkers borne off
  score += (b.bar[opp] - b.bar[me]) * 15; // opponent on the bar is good

  for (let pt = 1; pt <= 24; pt++) {
    const mine = countOnPoint(b, pt, me);
    if (mine === 1) {
      const travelled = 25 - distance(me, pt);
      score -= blotRisk(b, me, pt) * (travelled + 15); // exposed checker
    } else if (mine >= 2) {
      score += 3; // made point
      if (isInHome(me, pt)) score += 2;
    }
  }
  return score;
}

function pickRandom<T>(items: T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length)]!;
}

/** Best single move by evaluation, with some random noise (= mistakes). */
function greedy(
  state: GameState,
  moves: PipMove[],
  me: Player,
  rng: Rng,
  noise: number,
): PipMove {
  let best = moves[0]!;
  let bestScore = -Infinity;
  for (const m of moves) {
    const score = evaluate(applyPlayerMove(state, m), me) + rng() * noise;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

/** Hard level: look at whole-turn move sequences and return the first move of the best one. */
function planFullTurn(state: GameState, me: Player, beam = 12): PipMove | null {
  type Node = { state: GameState; first: PipMove; score: number };
  const finished: Node[] = [];

  let frontier: Node[] = [];
  for (const m of listMoves(state)) {
    const s = applyPlayerMove(state, m);
    frontier.push({ state: s, first: m, score: evaluate(s, me) });
  }

  for (let depth = 0; depth < 4 && frontier.length > 0; depth++) {
    const next: Node[] = [];
    for (const node of frontier) {
      const stillMine = node.state.phase === 'moving' && node.state.turn === me;
      const moves = stillMine ? listMoves(node.state) : [];
      if (moves.length === 0) {
        finished.push(node);
        continue;
      }
      for (const m of moves) {
        const s = applyPlayerMove(node.state, m);
        next.push({ state: s, first: node.first, score: evaluate(s, me) });
      }
    }
    next.sort((a, b) => b.score - a.score);
    frontier = next.slice(0, beam);
  }
  finished.push(...frontier);

  let best: Node | null = null;
  for (const n of finished) {
    if (best === null || n.score > best.score) best = n;
  }
  return best ? best.first : null;
}

export function chooseAiMove(
  state: GameState,
  difficulty: AiDifficulty,
  rng: Rng = Math.random,
): PipMove | null {
  const moves = listMoves(state);
  if (moves.length === 0) return null;
  const me = state.turn;

  if (difficulty === 'easy') {
    if (rng() < 0.65) return pickRandom(moves, rng);
    return greedy(state, moves, me, rng, 25);
  }

  if (difficulty === 'medium') {
    return greedy(state, moves, me, rng, 4);
  }

  return planFullTurn(state, me) ?? greedy(state, moves, me, rng, 0);
}

/** Roll (if needed) and play all pip moves for the AI's turn. */
export function playAiTurn(
  state: GameState,
  difficulty: AiDifficulty,
  rng: Rng = Math.random,
): GameState {
  let s = state;
  if (s.phase === 'ended') return s;

  if (s.phase === 'rolling') {
    s = rollForTurn(s, rng);
  }

  let guard = 8;
  while (s.phase === 'moving' && guard-- > 0) {
    const move = chooseAiMove(s, difficulty, rng);
    if (!move) break;
    s = applyPlayerMove(s, move);
  }

  return s;
}
