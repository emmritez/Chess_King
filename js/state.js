const State = (() => {
  const STORAGE_KEY = 'chess_king_royal_v1';

  const SKINS = [
    { id: 'classic', name: 'Classic Ivory', price: 0, preview: '♔ ♕ ♚' },
    { id: 'royal',   name: 'Royal Ruby',    price: 500, preview: '♔ ♕ ♚' },
    { id: 'neon',    name: 'Neon Cyber',    price: 1200, preview: '♔ ♕ ♚' },
    { id: 'diamond', name: 'Diamond King',  price: 2500, preview: '♔ ♕ ♚' }
  ];

  const DAILY_REWARDS = [100, 200, 350, 500, 750, 1000, 1500];

  const ACHIEVEMENTS = [
    { id: 'first_win',  title: 'First Victory',     desc: 'Win your first match',          reward: 150 },
    { id: 'coin_rich',  title: 'Royal Treasury',    desc: 'Reach 2,500+ Royal Coins',      reward: 300 },
    { id: 'skin_fan',   title: 'Style Collector',   desc: 'Unlock any custom piece skin',  reward: 250 },
    { id: 'tourney_w',  title: 'Chess King Champ',  desc: 'Win a Knockout Tournament',     reward: 1000 }
  ];

  const AVATARS = ['👑', '🦁', '🦅', '🧙‍♂️', '🤖', '🔥'];

  const defaultData = () => ({
    name: 'Royal Player',
    gender: '',
    age: '',
    place: '',
    avatar: '👑',
    coins: 1000,
    trophies: 1200,
    wins: 0,
    losses: 0,
    draws: 0,
    soundEnabled: true,
    boardTheme: 'wood',
    skin: 'classic',
    unlockedSkins: ['classic'],
    dailyStreak: 0,
    lastDailyClaim: null,
    lastSpinClaim: null,
    weeklyRewardClaimed: false,
    unlockedAchievements: [],
    tournament: {
      active: false,
      round: 0,
      eliminated: false,
      opponents: ['GrandBot Leo', 'QueenValkyrie', 'KingRaja']
    }
  });

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      return { ...defaultData(), ...JSON.parse(raw) };
    } catch (_) {
      return defaultData();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  function addCoins(amount) {
    data.coins = Math.max(0, data.coins + amount);
    if (data.coins >= 2500) unlockAchievement('coin_rich');
    save();
    if (typeof App !== 'undefined') App.syncHeader();
  }

  function spendCoins(amount) {
    if (data.coins < amount) return false;
    data.coins -= amount;
    save();
    if (typeof App !== 'undefined') App.syncHeader();
    return true;
  }

  function addTrophies(delta) {
    data.trophies = Math.max(0, data.trophies + delta);
    save();
    if (typeof App !== 'undefined') App.syncHeader();
  }

  function unlockAchievement(id) {
    if (data.unlockedAchievements.includes(id)) return null;
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (!ach) return null;
    data.unlockedAchievements.push(id);
    data.coins += ach.reward;
    save();
    return ach;
  }

  function isToday(dateStr) {
    if (!dateStr) return false;
    return dateStr === new Date().toISOString().slice(0, 10);
  }

  function todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  return {
    get: () => data,
    save,
    addCoins,
    spendCoins,
    addTrophies,
    unlockAchievement,
    isToday,
    todayStr,
    SKINS,
    DAILY_REWARDS,
    ACHIEVEMENTS,
    AVATARS
  };
})();