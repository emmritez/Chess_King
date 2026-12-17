const STATS_KEY = 'ck_player_stats_v1';

function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return { played: 0, wins: 0, losses: 0, draws: 0, streak: 0, bestStreak: 0 };
}

function saveStats(stats) {
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}

function recordGameResult(outcome) {
  const s = loadStats();
  s.played += 1;
  if (outcome === 'win') {
    s.wins += 1;
    s.streak += 1;
    if (s.streak > s.bestStreak) s.bestStreak = s.streak;
  } else if (outcome === 'loss') {
    s.losses += 1;
    s.streak = 0;
  } else {
    s.draws += 1;
    s.streak = 0;
  }
  saveStats(s);
  renderStatsUI();
}

function renderStatsUI() {
  const el = document.getElementById('stats-summary');
  if (!el) return;
  const s = loadStats();
  el.textContent = `Played: ${s.played} | W: ${s.wins} | L: ${s.losses} | D: ${s.draws} | Streak: ${s.streak} (Best: ${s.bestStreak})`;
}

function triggerHaptic(ms = 25) {
  if (navigator.vibrate) {
    try { navigator.vibrate(ms); } catch (e) {}
  }
}

document.addEventListener('DOMContentLoaded', renderStatsUI);