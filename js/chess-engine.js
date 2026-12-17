const game = new Chess();
let currentMode = 'local'; // 'ai' | 'local' | 'online' | 'puzzle'

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function startAI(level) {
  currentMode = 'ai';
  aiDifficulty = level;
  boardFlipped = false;
  if (typeof clearHint === 'function') clearHint();
  document.getElementById('player-top').textContent = `Computer (${level.toUpperCase()})`;
  document.getElementById('player-bottom').textContent = `${currentAvatar} ${getProfileName()} (White)`;
  document.getElementById('btn-undo').disabled = false;
  const playAgainBtn = document.querySelector('#modal-gameover .btn-primary');
  if (playAgainBtn) {
    playAgainBtn.textContent = 'Play Again';
    playAgainBtn.onclick = restartCurrentGame;
  }
  resetGameState();
  showScreen('screen-game');
}

function isMyTurn() {
  if (currentMode === 'local' || currentMode === 'puzzle') return true;
  if (currentMode === 'ai') return game.turn() === 'w';
  if (currentMode === 'online') return game.turn() === myOnlineColor;
  return false;
}

function onMoveMade(move) {
  if (currentMode === 'puzzle') {
    if (typeof handlePuzzleMove === 'function') handlePuzzleMove(move);
    return;
  }

  if (checkGameOver()) return;

  if (currentMode === 'ai' && game.turn() === 'b') {
    setTimeout(makeAIMove, 300);
  } else if (currentMode === 'online' && conn && conn.open) {
    conn.send({ type: 'move', move });
  }
}

function handleUndo() {
  if (currentMode === 'online' || currentMode === 'puzzle') return;
  game.undo();
  if (currentMode === 'ai') game.undo();
  if (typeof clearHint === 'function') clearHint();
  lastMove = null;
  selectedSquare = null;
  renderBoard();
}

function resetGameState() {
  game.reset();
  if (typeof clearHint === 'function') clearHint();
  lastMove = null;
  selectedSquare = null;
  document.getElementById('modal-gameover').classList.add('hidden');
  initTimers();
  renderBoard();
}

function restartCurrentGame() {
  if (currentMode === 'puzzle') {
    startPuzzleMode(currentPuzzleIndex);
    return;
  }
  if (currentMode === 'online' && conn && conn.open) {
    conn.send({ type: 'restart' });
  }
  resetGameState();
}

function updateStatusText() {
  const el = document.getElementById('game-status');
  if (!el) return;
  if (game.in_checkmate()) {
    el.textContent = 'Checkmate!';
  } else if (game.in_draw()) {
    el.textContent = 'Draw!';
  } else {
    el.textContent = `${game.turn() === 'w' ? 'White' : 'Black'}'s Turn${game.in_check() ? ' (Check!)' : ''}`;
  }
}

function checkGameOver() {
  if (!game.game_over()) return false;
  stopTimer();
  SFX.gameOver();

  const title = document.getElementById('gameover-title');
  const msg = document.getElementById('gameover-msg');

  if (game.in_checkmate()) {
    const loserColor = game.turn(); // 'w' or 'b'
    const winnerName = loserColor === 'w' ? 'Black' : 'White';
    title.textContent = 'Checkmate! 👑';
    msg.textContent = `${winnerName} wins the game!`;

    if (currentMode === 'ai') {
      recordGameResult(loserColor === 'b' ? 'win' : 'loss');
    } else if (currentMode === 'online') {
      const iWon = (loserColor === 'w' && myOnlineColor === 'b') || (loserColor === 'b' && myOnlineColor === 'w');
      recordGameResult(iWon ? 'win' : 'loss');
    }
  } else {
    title.textContent = 'Game Draw!';
    msg.textContent = 'Stalemate or draw condition reached.';
    if (currentMode === 'ai' || currentMode === 'online') {
      recordGameResult('draw');
    }
  }

  document.getElementById('modal-gameover').classList.remove('hidden');
  return true;
}

function confirmExit() {
  if (confirm('Game chhod kar Main Menu par jana hai?')) goHome();
}

function goHome() {
  stopTimer();
  document.getElementById('modal-gameover').classList.add('hidden');
  showScreen('screen-menu');
}