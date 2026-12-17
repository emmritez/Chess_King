let hintedSquares = null;

function clearHint() {
  hintedSquares = null;
}

function showBestMoveHint() {
  if (game.game_over()) return;
  const moves = game.moves({ verbose: true });
  if (!moves.length) return;

  const isWhiteTurn = game.turn() === 'w';
  let bestMove = moves[0];
  let bestScore = isWhiteTurn ? -99999 : 99999;

  for (const m of moves) {
    game.move(m);
    const score = typeof evaluateBoard === 'function' ? evaluateBoard() : 0;
    game.undo();

    if (isWhiteTurn && score > bestScore) {
      bestScore = score;
      bestMove = m;
    } else if (!isWhiteTurn && score < bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  hintedSquares = { from: bestMove.from, to: bestMove.to };
  renderBoard();
}