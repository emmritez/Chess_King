const ChessAI = (() => {
  const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

  const PAWN_PST = [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5,  5, 10, 25, 25, 10,  5,  5],
    [0,  0,  0, 20, 20,  0,  0,  0],
    [5, -5,-10,  0,  0,-10, -5,  5],
    [5, 10, 10,-20,-20, 10, 10,  5],
    [0,  0,  0,  0,  0,  0,  0,  0]
  ];

  function evaluateBoard(board, aiColor) {
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = board[r][c];
        if (!p) continue;
        const col = ChessEngine.colorOf(p);
        const t = ChessEngine.typeOf(p);
        let val = PIECE_VALUES[t] || 0;

        if (t === 'P') {
          val += col === 'w' ? PAWN_PST[r][c] : PAWN_PST[7 - r][c];
        } else if (t === 'N' || t === 'B') {
          const centerBonus = (3.5 - Math.abs(3.5 - r)) + (3.5 - Math.abs(3.5 - c));
          val += centerBonus * 6;
        }

        score += col === aiColor ? val : -val;
      }
    }
    return score;
  }

  function minimax(board, depth, alpha, beta, maximizing, aiColor, extra) {
    const turnCol = maximizing ? aiColor : ChessEngine.enemy(aiColor);
    const moves = ChessEngine.getAllLegalMoves(board, turnCol, extra);

    if (moves.length === 0) {
      if (ChessEngine.isInCheck(board, turnCol)) {
        return maximizing ? -99999 - depth : 99999 + depth;
      }
      return 0; // Stalemate
    }

    if (depth === 0) {
      return evaluateBoard(board, aiColor);
    }

    // Order captures first for faster pruning
    moves.sort((a, b) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0));

    if (maximizing) {
      let maxEval = -Infinity;
      for (const m of moves) {
        const nextBoard = ChessEngine.applyMoveOnBoard(board, m, 'Q');
        const ev = minimax(nextBoard, depth - 1, alpha, beta, false, aiColor, null);
        if (ev > maxEval) maxEval = ev;
        if (ev > alpha) alpha = ev;
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const m of moves) {
        const nextBoard = ChessEngine.applyMoveOnBoard(board, m, 'Q');
        const ev = minimax(nextBoard, depth - 1, alpha, beta, true, aiColor, null);
        if (ev < minEval) minEval = ev;
        if (ev < beta) beta = ev;
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  function chooseMove(board, botColor, level = 2, extra = null) {
    const moves = ChessEngine.getAllLegalMoves(board, botColor, extra);
    if (!moves.length) return null;

    if (level === 1) {
      // Easy: mostly random, slight preference for captures
      const caps = moves.filter(m => m.captured);
      if (caps.length && Math.random() < 0.45) {
        return caps[Math.floor(Math.random() * caps.length)];
      }
      return moves[Math.floor(Math.random() * moves.length)];
    }

    const depth = level === 3 ? 3 : 2;
    let bestMove = moves[0];
    let bestScore = -Infinity;

    // Shuffle slightly for variety at equal scores
    const shuffled = moves.slice().sort(() => Math.random() - 0.5);

    for (const m of shuffled) {
      const nextBoard = ChessEngine.applyMoveOnBoard(board, m, 'Q');
      const score = minimax(nextBoard, depth - 1, -Infinity, Infinity, false, botColor, null);
      if (score > bestScore) {
        bestScore = score;
        bestMove = m;
      }
    }

    return bestMove;
  }

  function getBestHint(board, playerColor, extra = null) {
    return chooseMove(board, playerColor, 3, extra);
  }

  return { chooseMove, getBestHint };
})();