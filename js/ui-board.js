let selectedSquare = null;
let boardFlipped = false;
let lastMove = null;

function flipBoard() {
  boardFlipped = !boardFlipped;
  renderBoard();
}

function renderBoard() {
  const boardEl = document.getElementById('chessboard');
  boardEl.innerHTML = '';

  const files = boardFlipped ? ['h','g','f','e','d','c','b','a'] : ['a','b','c','d','e','f','g','h'];
  const ranks = boardFlipped ? [1,2,3,4,5,6,7,8] : [8,7,6,5,4,3,2,1];

  const legalMoves = selectedSquare ? game.moves({ square: selectedSquare, verbose: true }).map(m => m.to) : [];

  ranks.forEach((rank, rIdx) => {
    files.forEach((file, fIdx) => {
      const sqName = `${file}${rank}`;
      const sq = document.createElement('div');
      sq.className = `square ${(rIdx + fIdx) % 2 === 0 ? 'light' : 'dark'}`;
      sq.dataset.square = sqName;

      if (selectedSquare === sqName) sq.classList.add('selected');
      if (legalMoves.includes(sqName)) sq.classList.add('possible-move');
      if (lastMove && (lastMove.from === sqName || lastMove.to === sqName)) {
        sq.classList.add('last-move');
      }

      const piece = game.get(sqName);
      if (piece) {
        const span = document.createElement('span');
        span.className = 'piece';
        const key = piece.color === 'w' ? piece.type.toUpperCase() : piece.type;
        span.innerHTML = SVG_PIECES[key] || '';
        sq.appendChild(span);

        if (piece.type === 'k' && piece.color === game.turn() && game.in_check()) {
          sq.classList.add('in-check');
        }
      }

      sq.addEventListener('click', () => onSquareClick(sqName));
      boardEl.appendChild(sq);
    });
  });

  updateStatusText();
  updateTimerUI();
}

function onSquareClick(sqName) {
  if (game.game_over()) return;
  if (!isMyTurn()) return;

  if (selectedSquare) {
    const move = game.move({ from: selectedSquare, to: sqName, promotion: 'q' });
    if (move) {
      lastMove = move;
      selectedSquare = null;
      move.captured ? SFX.capture() : SFX.move();
      if (game.in_check()) SFX.check();

      renderBoard();
      onMoveMade(move);
      return;
    }
  }

  const piece = game.get(sqName);
  if (piece && piece.color === game.turn()) {
    selectedSquare = sqName;
  } else {
    selectedSquare = null;
  }
  renderBoard();
}