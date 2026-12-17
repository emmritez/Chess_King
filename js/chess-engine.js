const game = new Chess();
let currentMode = 'local';

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function startAI(level) {
  currentMode = 'ai';
  aiDifficulty = level;
  boardFlipped = false;
  document.getElementById('player-top').textContent = `Computer (${level.toUpperCase()})`;
  document.getElementById('player-bottom').textContent = 'You (White)';
  document.getElementById('btn-undo').disabled = false;
  resetGameState();
  showScreen('screen-game');
}

function isMyTurn() {
  if (currentMode === 'local') return true;
  if (currentMode === 'ai') return game.turn() === 'w';
  if (currentMode === 'online') return game.turn() === myOnlineColor;
  return false;
}

function onMoveMade(move) {
  if (checkGameOver()) return;

  if (currentMode === 'ai' && game.turn() === 'b') {
    setTimeout(makeAIMove, 300);
  } else if (currentMode === 'online' && conn) {
    conn.send({ type: 'move', move });
  }
}

function handleUndo() {
  if (currentMode === 'online') return;
  game.undo();
  if (currentMode === 'ai') game.undo();
  lastMove = null;
  selectedSquare = null;
  renderBoard();
}

function resetGameState() {
  game.reset();
  lastMove = null;
  selectedSquare = null;
  document.getElementById('modal-gameover').classList.add('hidden');
  initTimers();
  renderBoard();
}

function restartCurrentGame() {
  if (currentMode === 'online' && conn) conn.send({ type: 'restart' });
  resetGameState();
}

function updateStatusText() {
  const el = document.getElementById('game-status');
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
    title.textContent = 'Checkmate! 👑';
    msg.textContent = `${game.turn() === 'w' ? 'Black' : 'White'} wins the game!`;
  } else {
    title.textContent = 'Game Draw!';
    msg.textContent = 'Stalemate or draw condition reached.';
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