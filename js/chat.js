const QUICK_MESSAGES = [
  'Good luck! 🍀',
  'Nice move! 👏',
  'Oops! 😅',
  'Thinking... 🤔',
  'Check coming! ⚔️',
  'Well played! 🤝'
];

let currentChatTheme = localStorage.getItem('ck_chat_theme') || 'glass';

function setChatTheme(themeName) {
  currentChatTheme = ['glass', 'emerald', 'amber'].includes(themeName) ? themeName : 'glass';
  localStorage.setItem('ck_chat_theme', currentChatTheme);
  const feed = document.getElementById('chat-feed');
  if (feed) {
    feed.classList.remove('chat-theme-glass', 'chat-theme-emerald', 'chat-theme-amber');
    feed.classList.add(`chat-theme-${currentChatTheme}`);
  }
  const sel = document.getElementById('chat-theme-select');
  if (sel) sel.value = currentChatTheme;
}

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
  setChatTheme(currentChatTheme);
}

function sendCustomChat() {
  const input = document.getElementById('custom-chat-input');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  sendQuickChat(text);
}

function handleChatKeyDown(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    sendCustomChat();
  }
}

function sendQuickChat(msg) {
  appendChatLog('You', msg, 'self');
  if (currentMode === 'online' && conn && conn.open) {
    conn.send({ type: 'chat', message: msg });
  }
}

function receiveQuickChat(msg) {
  appendChatLog('Friend', msg, 'peer');
  if (typeof triggerHaptic === 'function') triggerHaptic(35);
}

function appendChatLog(who, msg, side = 'self') {
  const logEl = document.getElementById('chat-feed');
  if (!logEl) return;
  const row = document.createElement('div');
  row.className = `chat-bubble chat-${side}`;
  row.textContent = `${who}: ${msg}`;
  logEl.appendChild(row);
  logEl.scrollTop = logEl.scrollHeight;
}

function clearChatLog() {
  const logEl = document.getElementById('chat-feed');
  if (logEl) logEl.innerHTML = '';
}