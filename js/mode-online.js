let peer = null;
let conn = null;
let myOnlineColor = 'w';
let currentRoomCode = '';

function openOnlineLobby() {
  showScreen('screen-online');
}

function createRoom() {
  const shortCode = Math.random().toString(36).substring(2, 7).toUpperCase();
  currentRoomCode = shortCode;
  peer = new Peer(`CK-${shortCode}`);

  peer.on('open', () => {
    document.getElementById('host-info').classList.remove('hidden');
    document.getElementById('my-room-code').textContent = shortCode;
    document.getElementById('host-status').textContent = 'Waiting for friend to join...';
  });

  peer.on('connection', (connection) => {
    conn = connection;
    myOnlineColor = 'w';
    setupOnlineConnection();
    startOnlineGame();
  });
}

function shareRoomOnWhatsApp() {
  if (!currentRoomCode) return;
  const text = encodeURIComponent(`Chess King mein mera Room Code join karo: ${currentRoomCode}`);
  window.open(`https://wa.me/?text=${text}`, '_blank');
}

function joinRoom() {
  const code = document.getElementById('join-code-input').value.trim().toUpperCase();
  if (!code) return;
  currentRoomCode = code;
  document.getElementById('join-status').textContent = 'Connecting...';

  peer = new Peer();
  peer.on('open', () => {
    conn = peer.connect(`CK-${code}`);
    myOnlineColor = 'b';
    conn.on('open', () => {
      setupOnlineConnection();
      startOnlineGame();
    });
  });
}

function setupOnlineConnection() {
  conn.on('data', (data) => {
    if (!data || !data.type) return;

    if (data.type === 'move') {
      const move = game.move(data.move);
      if (move) {
        if (typeof clearHint === 'function') clearHint();
        lastMove = move;
        move.captured ? SFX.capture() : SFX.move();
        if (game.in_check()) SFX.check();
        renderBoard();
        checkGameOver();
      }
    } else if (data.type === 'restart') {
      resetGameState();
    } else if (data.type === 'chat') {
      if (typeof receiveQuickChat === 'function') receiveQuickChat(data.message);
    } else if (data.type === 'resign') {
      stopTimer();
      SFX.gameOver();
      recordGameResult('win');
      document.getElementById('gameover-title').textContent = 'Opponent Resigned! 🏆';
      document.getElementById('gameover-msg').textContent = 'Friend resigned. You win!';
      document.getElementById('modal-gameover').classList.remove('hidden');
    } else if (data.type === 'draw_offer') {
      if (confirm('Friend ne Draw offer bheja hai. Kya aap Draw accept karte hain?')) {
        conn.send({ type: 'draw_accept' });
        concludeDrawGame();
      }
    } else if (data.type === 'draw_accept') {
      concludeDrawGame();
    }
  });
}

function offerOnlineDraw() {
  if (currentMode !== 'online' || !conn || !conn.open) return;
  conn.send({ type: 'draw_offer' });
  alert('Draw offer dost ko bhej diya gaya hai.');
}

function resignOnlineGame() {
  if (currentMode !== 'online' || !conn || !conn.open) return;
  if (!confirm('Kya aap sach mein Resign karna chahte hain?')) return;
  conn.send({ type: 'resign' });
  stopTimer();
  SFX.gameOver();
  recordGameResult('loss');
  document.getElementById('gameover-title').textContent = 'Resigned';
  document.getElementById('gameover-msg').textContent = 'You resigned. Friend wins!';
  document.getElementById('modal-gameover').classList.remove('hidden');
}

function concludeDrawGame() {
  stopTimer();
  SFX.gameOver();
  recordGameResult('draw');
  document.getElementById('gameover-title').textContent = 'Game Draw 🤝';
  document.getElementById('gameover-msg').textContent = 'Both players agreed to a draw.';
  document.getElementById('modal-gameover').classList.remove('hidden');
}

function startOnlineGame() {
  currentMode = 'online';
  boardFlipped = myOnlineColor === 'b';
  const myLabel = `${currentAvatar} ${getProfileName()} (${myOnlineColor === 'w' ? 'White' : 'Black'})`;
  const oppLabel = myOnlineColor === 'w' ? 'Friend (Black)' : 'Friend (White)';
  document.getElementById('player-top').textContent = oppLabel;
  document.getElementById('player-bottom').textContent = myLabel;
  document.getElementById('btn-undo').disabled = true;
  if (typeof clearChatLog === 'function') clearChatLog();
  resetGameState();
  showScreen('screen-game');
}