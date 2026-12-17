let peer = null;
let conn = null;
let myOnlineColor = 'w';

function openOnlineLobby() {
  showScreen('screen-online');
}

function createRoom() {
  const shortCode = Math.random().toString(36).substring(2, 7).toUpperCase();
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

function joinRoom() {
  const code = document.getElementById('join-code-input').value.trim().toUpperCase();
  if (!code) return;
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
    if (data.type === 'move') {
      const move = game.move(data.move);
      if (move) {
        lastMove = move;
        move.captured ? SFX.capture() : SFX.move();
        if (game.in_check()) SFX.check();
        renderBoard();
        checkGameOver();
      }
    } else if (data.type === 'restart') {
      resetGameState();
    }
  });
}

function startOnlineGame() {
  currentMode = 'online';
  boardFlipped = myOnlineColor === 'b';
  document.getElementById('player-top').textContent = myOnlineColor === 'w' ? 'Friend (Black)' : 'Friend (White)';
  document.getElementById('player-bottom').textContent = myOnlineColor === 'w' ? 'You (White)' : 'You (Black)';
  document.getElementById('btn-undo').disabled = true;
  resetGameState();
  showScreen('screen-game');
}