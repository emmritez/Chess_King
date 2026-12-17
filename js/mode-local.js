function startLocal() {
  currentMode = 'local';
  boardFlipped = false;
  document.getElementById('player-top').textContent = 'Player 2 (Black)';
  document.getElementById('player-bottom').textContent = 'Player 1 (White)';
  document.getElementById('btn-undo').disabled = false;
  resetGameState();
  showScreen('screen-game');
}