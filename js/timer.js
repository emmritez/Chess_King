let timerEnabled = true;
let whiteTime = 600;
let blackTime = 600;
let timerInterval = null;
let selectedMinutes = 10;

function setTimerOption(minutes, btnEl) {
  selectedMinutes = minutes;
  timerEnabled = minutes > 0;
  document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
}

function initTimers() {
  stopTimer();
  whiteTime = selectedMinutes * 60;
  blackTime = selectedMinutes * 60;
  updateTimerUI();
  if (timerEnabled) {
    startTimer();
  }
}

function startTimer() {
  stopTimer();
  if (!timerEnabled || game.game_over()) return;

  timerInterval = setInterval(() => {
    if (game.turn() === 'w') {
      whiteTime--;
      if (whiteTime <= 0) handleTimeout('White');
    } else {
      blackTime--;
      if (blackTime <= 0) handleTimeout('Black');
    }
    updateTimerUI();
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function formatTime(sec) {
  if (!timerEnabled) return '∞';
  const safeSec = Math.max(0, sec);
  const m = Math.floor(safeSec / 60);
  const s = safeSec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function updateTimerUI() {
  const topEl = document.getElementById('timer-top');
  const bottomEl = document.getElementById('timer-bottom');
  if (!topEl || !bottomEl) return;

  const isTopWhite = boardFlipped;
  topEl.textContent = formatTime(isTopWhite ? whiteTime : blackTime);
  bottomEl.textContent = formatTime(isTopWhite ? blackTime : whiteTime);

  topEl.classList.toggle('active-clock', timerEnabled && ((isTopWhite && game.turn() === 'w') || (!isTopWhite && game.turn() === 'b')));
  bottomEl.classList.toggle('active-clock', timerEnabled && ((!isTopWhite && game.turn() === 'w') || (isTopWhite && game.turn() === 'b')));
}

function handleTimeout(loserColor) {
  stopTimer();
  SFX.gameOver();
  const winner = loserColor === 'White' ? 'Black' : 'White';
  document.getElementById('gameover-title').textContent = 'Time Out! ⏱';
  document.getElementById('gameover-msg').textContent = `${loserColor} ran out of time. ${winner} wins!`;
  document.getElementById('modal-gameover').classList.remove('hidden');
}