import { createNewGame } from '../src/game/engine';
import { playAiTurn, type AiDifficulty } from '../src/game/ai/simpleAi';

const GAMES = 40;

/** Returns 'a' | 'b' | 'stuck'. Level `a` plays white in even games, black in odd games. */
function playGame(a: AiDifficulty, b: AiDifficulty, aIsWhite: boolean) {
  let s = createNewGame('white');
  for (let i = 0; i < 3000; i++) {
    if (s.phase === 'ended') {
      const aColor = aIsWhite ? 'white' : 'black';
      return s.winner === aColor ? 'a' : 'b';
    }
    const level = (s.turn === 'white') === aIsWhite ? a : b;
    s = playAiTurn(s, level);
  }
  return 'stuck';
}

function duel(a: AiDifficulty, b: AiDifficulty) {
  let aWins = 0;
  let bWins = 0;
  let stuck = 0;
  for (let g = 0; g < GAMES; g++) {
    const r = playGame(a, b, g % 2 === 0);
    if (r === 'a') aWins++;
    else if (r === 'b') bWins++;
    else stuck++;
  }
  console.log(`${a} vs ${b}: ${a} won ${aWins}, ${b} won ${bWins}, stuck ${stuck}`);
}

duel('medium', 'easy');
duel('hard', 'medium');
duel('hard', 'easy');
