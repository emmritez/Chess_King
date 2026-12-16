function renderBoard() {
    const boardEl = document.getElementById('chessBoard');
    const d = State.get();
    boardEl.className = `chess-board theme-${d.boardTheme} skin-${d.skin}`;
    boardEl.innerHTML = '';

    const wInCheck = ChessEngine.isInCheck(game.board, 'w');
    const bInCheck = ChessEngine.isInCheck(game.board, 'b');

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = 'sq ' + (isLight ? 'light' : 'dark');

        const piece = game.board[r][c];
        if (piece) {
          const pSpan = document.createElement('span');
          pSpan.className = 'piece ' + ChessEngine.colorOf(piece);
          pSpan.textContent = ChessEngine.GLYPHS[piece];
          sq.appendChild(pSpan);

          if ((piece === 'wK' && wInCheck) || (piece === 'bK' && bInCheck)) {
            sq.classList.add('in-check');
          }
        }

        if (game.selected && game.selected.r === r && game.selected.c === c) {
          sq.classList.add('selected');
        }

        if (game.lastMove &&
            ((game.lastMove.fromR === r && game.lastMove.fromC === c) ||
             (game.lastMove.toR === r && game.lastMove.toC === c))) {
          sq.classList.add('last-move');
        }

        if (game.hintMove &&
            ((game.hintMove.fromR === r && game.hintMove.fromC === c) ||
             (game.hintMove.toR === r && game.hintMove.toC === c))) {
          sq.classList.add('hint-sq');
        }

        const legalMatch = game.legalMoves.find(m => m.toR === r && m.toC === c);
        if (legalMatch) {
          const ind = document.createElement('span');
          ind.className = legalMatch.captured || legalMatch.enPassant ? 'move-capture-ring' : 'move-dot';
          sq.appendChild(ind);
        }

        sq.addEventListener('click', () => handleSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }
  }
