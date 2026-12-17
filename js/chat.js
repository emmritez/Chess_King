const QUICK_MESSAGES = [
  'Good luck! 🍀',
  'Nice move! 👏',
  'Oops! 😅',
  'Thinking... 🤔',
  'Check coming! ⚔️',
  'Well played! 🤝'
];

function initQuickChat() {
  const box = document.getElementById('quick-chat-bar');
  if (!box) return;
  box.innerHTML = '';
  QUICK_MESSAGES.forEach(msg => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-chip';
    btn.textContent = msg;
    btn.onclick = () => sendQuickChat(msg);
    box.appendChild(btn);
  });
}

function sendQuickChat(msg) {
  appendChatLog('You', msg);
  if (currentMode === 'online' && conn && conn.open) {
    conn.send({ type: 'chat', message: msg });
  }
}

function receiveQuickChat(msg) {
  const sender = getProfileName() !== 'Friend' ? 'Friend' : 'Opponent';
  appendChatLog(sender, msg);
  triggerHaptic(35);
}

function appendChatLog(who, msg) {
  const logEl = document.getElementById('chat-feed');
  if (!logEl) return;
  const row = document.createElement('div');
  row.className = 'chat-line';
  row.textContent = `${who}: ${msg}`;
  logEl.appendChild(row);
  logEl.scrollTop = logEl.scrollHeight;
}

function clearChatLog() {
  const logEl = document.getElementById('chat-feed');
  if (logEl) logEl.innerHTML = '';
}