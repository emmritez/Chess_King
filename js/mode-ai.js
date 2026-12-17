let aiDifficulty = 'easy';

const PIECE_VALUES = { p: 10, n: 30, b: 30, r: 50, q: 90, k: 900 };

function evaluateBoard() {
  let total = 0;
  game.board().forEach(row => {
    row.forEach(p => {
      if (p) {
        const val = PIECE_VALUES[p.type];
        total += p.color === 'w' ? val : -val;
      }
    });
  });
  return total;
}

function minimax(depth, isMaximizing) {
  if (depth === 0 || game.game_over()) return evaluateBoard();

  const moves = game.moves();
  if (isMaximizing) {
    let best = -9999;
    for (const m of moves) {
      game.move(m);
      best = Math.max(best, minimax(depth - 1, false));
      game.undo();
    }
    return best;
  } else {
    let best = 9999;
    for (const m of moves) {
      game.move(m);
      best = Math.min(best, minimax(depth - 1, true));
      game.undo();
    }
    return best;
  }
}

function makeAIMove() {
  if (game.game_over()) return;
  const moves = game.moves({ verbose: true });
  if (!moves.length) return;

  let chosen = moves[0];

  if (aiDifficulty === 'easy') {
    chosen = moves[Math.floor(Math.random() * moves.length)];
  } else {
    const depth = aiDifficulty === 'medium' ? 1 : 2;
    let bestVal = 9999;
    for (const m of moves) {
      game.move(m);
      const val = minimax(depth, true);
      game.undo();
      if (val < bestVal) {
        bestVal = val;
        chosen = m;
      }
    }
  }

  const move = game.move(chosen);
  lastMove = move;
  move.captured ? SFX.capture() : SFX.move();
  if (game.in_check()) SFX.check();
  renderBoard();
  checkGameOver();
}