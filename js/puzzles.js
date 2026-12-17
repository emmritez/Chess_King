const CHESS_PUZZLES = [
  {
    title: 'Puzzle 1: Back Rank Mate',
    fen: '6k1/5ppp/8/8/8/8/8/4R2K w - - 0 1',
    solution: { from: 'e1', to: 'e8' },
    hint: 'Rook ko 8th rank par le jao!'
  },
  {
    title: 'Puzzle 2: Queen + Rook Finish',
    fen: '6k1/5ppp/8/8/8/8/5Q2/7K w - - 0 1',
    solution: { from: 'f2', to: 'f7' },
    hint: 'f7 pawn capture karke checkmate do!'
  },
  {
    title: 'Puzzle 3: Knight Fork',
    fen: '4k3/8/8/3N4/8/8/4q3/4K3 w - - 0 1',
    solution: { from: 'd5', to: 'f6' },
    hint: 'King aur Queen dono ko ek saath check do!'
  }
];

let currentPuzzleIndex = 0;
let puzzleActive = false;

function startPuzzleMode(index = 0) {
  currentPuzzleIndex = index % CHESS_PUZZLES.length;
  const p = CHESS_PUZZLES[currentPuzzleIndex];
  currentMode = 'puzzle';
  puzzleActive = true;
  boardFlipped = false;
  clearHint();
  game.load(p.fen);
  lastMove = null;
  selectedSquare = null;

  document.getElementById('player-top').textContent = p.title;
  document.getElementById('player-bottom').textContent = getProfileName();
  document.getElementById('btn-undo').disabled = true;
  document.getElementById('modal-gameover').classList.add('hidden');
  stopTimer();
  showScreen('screen-game');
  renderBoard();
}

function handlePuzzleMove(move) {
  if (!puzzleActive) return;
  const p = CHESS_PUZZLES[currentPuzzleIndex];
  const isCorrect = move.from === p.solution.from && move.to === p.solution.to;

  if (isCorrect) {
    puzzleActive = false;
    SFX.gameOver();
    recordGameResult('win');
    const nextIdx = (currentPuzzleIndex + 1) % CHESS_PUZZLES.length;
    document.getElementById('gameover-title').textContent = 'Puzzle Solved! 🧩';
    document.getElementById('gameover-msg').textContent = `${p.title} complete!`;
    const playAgainBtn = document.querySelector('#modal-gameover .btn-primary');
    if (playAgainBtn) {
      playAgainBtn.textContent = 'Next Puzzle';
      playAgainBtn.onclick = () => startPuzzleMode(nextIdx);
    }
    document.getElementById('modal-gameover').classList.remove('hidden');
  } else {
    alert(p.hint || 'Try another move!');
    game.undo();
    lastMove = null;
    renderBoard();
  }
}