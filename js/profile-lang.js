const AVATARS = ['👑', '🦁', '🦉', '⚡', '🎯', '🛡️'];
let currentLang = localStorage.getItem('ck_lang') || 'en';
let currentAvatar = localStorage.getItem('ck_avatar') || '👑';

const I18N = {
  en: {
    subtitle: 'Play Offline & Online Anywhere',
    aiEasy: '🤖 vs Computer (Easy)',
    aiMed: '🧠 vs Computer (Medium)',
    aiHard: '🔥 vs Computer (Hard)',
    local: '👥 Pass & Play (2 Players)',
    online: '🌐 Play Online with Friend',
    puzzle: '🧩 Daily Tactical Puzzles',
    namePlaceholder: 'Enter your name'
  },
  hi: {
    subtitle: 'ऑफ़लाइन और ऑनलाइन कहीं भी खेलें',
    aiEasy: '🤖 कंप्यूटर के विरुद्ध (आसान)',
    aiMed: '🧠 कंप्यूटर के विरुद्ध (मध्यम)',
    aiHard: '🔥 कंप्यूटर के विरुद्ध (कठिन)',
    local: '👥 पास एंड प्ले (2 खिलाड़ी)',
    online: '🌐 दोस्त के साथ ऑनलाइन खेलें',
    puzzle: '🧩 टैक्टिकल पज़ल्स खेलें',
    namePlaceholder: 'अपना नाम लिखें'
  }
};

function getProfileName() {
  const saved = localStorage.getItem('ck_player_name');
  return (saved && saved.trim()) ? saved.trim() : 'Player';
}

function saveProfileSettings() {
  const input = document.getElementById('player-name-input');
  if (input) {
    const val = input.value.trim() || 'Player';
    localStorage.setItem('ck_player_name', val);
  }
  localStorage.setItem('ck_avatar', currentAvatar);
  updateProfileLabels();
}

function cycleAvatar() {
  const idx = AVATARS.indexOf(currentAvatar);
  currentAvatar = AVATARS[(idx + 1) % AVATARS.length];
  localStorage.setItem('ck_avatar', currentAvatar);
  const btn = document.getElementById('btn-avatar');
  if (btn) btn.textContent = currentAvatar;
  updateProfileLabels();
}

function toggleLanguage() {
  currentLang = currentLang === 'en' ? 'hi' : 'en';
  localStorage.setItem('ck_lang', currentLang);
  applyLanguage();
}

function applyLanguage() {
  const t = I18N[currentLang] || I18N.en;
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setText('lbl-subtitle', t.subtitle);
  setText('btn-ai-easy', t.aiEasy);
  setText('btn-ai-med', t.aiMed);
  setText('btn-ai-hard', t.aiHard);
  setText('btn-local', t.local);
  setText('btn-online', t.online);
  setText('btn-puzzle', t.puzzle);
  setText('btn-lang', currentLang === 'en' ? 'EN | HI' : 'HI | EN');

  const nameInput = document.getElementById('player-name-input');
  if (nameInput) nameInput.placeholder = t.namePlaceholder;
}

function updateProfileLabels() {
  const nameInput = document.getElementById('player-name-input');
  if (nameInput && !nameInput.value) nameInput.value = getProfileName();
  const avatarBtn = document.getElementById('btn-avatar');
  if (avatarBtn) avatarBtn.textContent = currentAvatar;
}

document.addEventListener('DOMContentLoaded', () => {
  updateProfileLabels();
  applyLanguage();
  if (typeof initQuickChat === 'function') initQuickChat();
});