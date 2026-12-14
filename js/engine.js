const ChessEngine = (() => {
  const GLYPHS = {
    wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
    bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
  };

  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  function createInitialBoard() {
    return [
      ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
      ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
      ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR']
    ];
  }

  function cloneBoard(b) {
    return b.map(row => row.slice());
  }

  function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  function colorOf(piece) {
    return piece ? piece[0] : null;
  }

  function typeOf(piece) {
    return piece ? piece[1] : null;
  }

  function enemy(col) {
    return col === 'w' ? 'b' : 'w';
  }

  function findKing(board, col) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === col + 'K') return { r, c };
      }
    }
    return null;
  }

  function isSquareAttacked(board, tr, tc, byCol) {
    // Pawns
    const pawnDir = byCol === 'w' ? 1 : -1;
    for (const dc of [-1, 1]) {
      const pr = tr + pawnDir;
      const pc = tc + dc;
      if (inBounds(pr, pc) && board[pr][pc] === byCol + 'P') return true;
    }

    // Knights
    const knightJumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1]
    ];
    for (const [dr, dc] of knightJumps) {
      const nr = tr + dr, nc = tc + dc;
      if (inBounds(nr, nc) && board[nr][nc] === byCol + 'N') return true;
    }

    // King
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = tr + dr, nc = tc + dc;
        if (inBounds(nr, nc) && board[nr][nc] === byCol + 'K') return true;
      }
    }

    // Orthogonal (Rook / Queen)
    const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of ortho) {
      let nr = tr + dr, nc = tc + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (colorOf(p) === byCol && (typeOf(p) === 'R' || typeOf(p) === 'Q')) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }

    // Diagonal (Bishop / Queen)
    const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diag) {
      let nr = tr + dr, nc = tc + dc;
      while (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p) {
          if (colorOf(p) === byCol && (typeOf(p) === 'B' || typeOf(p) === 'Q')) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }

    return false;
  }

  function isInCheck(board, col) {
    const k = findKing(board, col);
    if (!k) return false;
    return isSquareAttacked(board, k.r, k.c, enemy(col));
  }

  function rawMovesForPiece(board, r, c, extra) {
    const piece = board[r][c];
    if (!piece) return [];
    const col = colorOf(piece);
    const t = typeOf(piece);
    const moves = [];

    const pushIfValid = (nr, nc, flags = {}) => {
      if (!inBounds(nr, nc)) return false;
      const target = board[nr][nc];
      if (!target) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, captured: null, ...flags });
        return true;
      }
      if (colorOf(target) !== col) {
        moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, captured: target, ...flags });
      }
      return false;
    };

    if (t === 'P') {
      const dir = col === 'w' ? -1 : 1;
      const startRow = col === 'w' ? 6 : 1;
      const promoRow = col === 'w' ? 0 : 7;

      // Forward 1
      if (inBounds(r + dir, c) && !board[r + dir][c]) {
        const isPromo = (r + dir) === promoRow;
        moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c, captured: null, promo: isPromo });
        // Forward 2
        if (r === startRow && !board[r + dir * 2][c]) {
          moves.push({
            fromR: r, fromC: c, toR: r + dir * 2, toC: c,
            captured: null, doublePush: true
          });
        }
      }

      // Captures & En Passant
      for (const dc of [-1, 1]) {
        const nr = r + dir, nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = board[nr][nc];
        if (target && colorOf(target) !== col) {
          moves.push({
            fromR: r, fromC: c, toR: nr, toC: nc,
            captured: target, promo: nr === promoRow
          });
        } else if (
          extra && extra.enPassant &&
          extra.enPassant.r === nr && extra.enPassant.c === nc
        ) {
          moves.push({
            fromR: r, fromC: c, toR: nr, toC: nc,
            captured: enemy(col) + 'P', enPassant: true
          });
        }
      }
    } else if (t === 'N') {
      const jumps = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ];
      for (const [dr, dc] of jumps) pushIfValid(r + dr, c + dc);
    } else if (t === 'B' || t === 'R' || t === 'Q') {
      const dirs = [];
      if (t === 'B' || t === 'Q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (t === 'R' || t === 'Q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (pushIfValid(nr, nc)) {
          nr += dr; nc += dc;
        }
      }
    } else if (t === 'K') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr || dc) pushIfValid(r + dr, c + dc);
        }
      }
      // Castling
      if (extra && extra.castling && !isSquareAttacked(board, r, c, enemy(col))) {
        const rights = extra.castling[col];
        // King side
        if (rights && rights.k && !board[r][c + 1] && !board[r][c + 2]) {
          if (!isSquareAttacked(board, r, c + 1, enemy(col)) &&
              !isSquareAttacked(board, r, c + 2, enemy(col))) {
            moves.push({ fromR: r, fromC: c, toR: r, toC: c + 2, captured: null, castle: 'K' });
          }
        }
        // Queen side
        if (rights && rights.q && !board[r][c - 1] && !board[r][c - 2] && !board[r][c - 3]) {
          if (!isSquareAttacked(board, r, c - 1, enemy(col)) &&
              !isSquareAttacked(board, r, c - 2, enemy(col))) {
            moves.push({ fromR: r, fromC: c, toR: r, toC: c - 2, captured: null, castle: 'Q' });
          }
        }
      }
    }

    return moves;
  }

  function applyMoveOnBoard(board, move, promoPieceType = 'Q') {
    const next = cloneBoard(board);
    const piece = next[move.fromR][move.fromC];
    const col = colorOf(piece);
    next[move.fromR][move.fromC] = null;
    next[move.toR][move.toC] = move.promo ? (col + promoPieceType) : piece;

    if (move.enPassant) {
      const capRow = col === 'w' ? move.toR + 1 : move.toR - 1;
      next[capRow][move.toC] = null;
    }

    if (move.castle === 'K') {
      next[move.toR][5] = next[move.toR][7];
      next[move.toR][7] = null;
    } else if (move.castle === 'Q') {
      next[move.toR][3] = next[move.toR][0];
      next[move.toR][0] = null;
    }

    return next;
  }

  function getLegalMovesForSquare(board, r, c, extra) {
    const piece = board[r][c];
    if (!piece) return [];
    const col = colorOf(piece);
    return rawMovesForPiece(board, r, c, extra).filter(m => {
      const simulated = applyMoveOnBoard(board, m);
      return !isInCheck(simulated, col);
    });
  }

  function getAllLegalMoves(board, col, extra) {
    const all = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (colorOf(board[r][c]) === col) {
          all.push(...getLegalMovesForSquare(board, r, c, extra));
        }
      }
    }
    return all;
  }

  function toAlgebraic(boardBefore, move, promoType = 'Q', givesCheck = false, givesMate = false) {
    if (move.castle === 'K') return 'O-O' + (givesMate ? '#' : givesCheck ? '+' : '');
    if (move.castle === 'Q') return 'O-O-O' + (givesMate ? '#' : givesCheck ? '+' : '');

    const piece = boardBefore[move.fromR][move.fromC];
    const t = typeOf(piece);
    const dest = FILES[move.toC] + (8 - move.toR);
    const isCap = Boolean(move.captured || move.enPassant);

    let notation = '';
    if (t === 'P') {
      notation = isCap ? (FILES[move.fromC] + 'x' + dest) : dest;
      if (move.promo) notation += '=' + promoType;
    } else {
      notation = t + (isCap ? 'x' : '') + dest;
    }

    if (givesMate) notation += '#';
    else if (givesCheck) notation += '+';
    return notation;
  }

  return {
    GLYPHS,
    createInitialBoard,
    cloneBoard,
    colorOf,
    typeOf,
    enemy,
    isInCheck,
    applyMoveOnBoard,
    getLegalMovesForSquare,
    getAllLegalMoves,
    toAlgebraic
  };
})();