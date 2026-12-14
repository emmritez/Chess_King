const Modes = (() => {
  let clockInterval = null;
  let whiteSec = 0;
  let blackSec = 0;
  let spinning = false;

  const BOT_PLAYERS = [
    { name: 'Vikram_GM', avatar: '🦁', coins: 6400, trophies: 2150 },
    { name: 'AnanyaQueen', avatar: '👑', coins: 5100, trophies: 1920 },
    { name: 'RohanBlitz', avatar: '🦅', coins: 3950, trophies: 1740 },
    { name: 'AaravKnight', avatar: '🧙‍♂️', coins: 2800, trophies: 1580 },
    { name: 'MeeraRook', avatar: '🔥', coins: 1900, trophies: 1410 },
    { name: 'KabirPawn', avatar: '🤖', coins: 1350, trophies: 1290 }
  ];

  function startClock(totalSeconds, onTimeout) {
    stopClock();
    whiteSec = totalSeconds;
    blackSec = totalSeconds;
    renderClocks('w');

    if (!totalSeconds) return;

    clockInterval = setInterval(() => {
      if (App.isPaused()) return;
      const turn = App.getTurn();
      if (turn === 'w') {
        whiteSec = Math.max(0, whiteSec - 1);
        if (whiteSec <= 10 && whiteSec > 0) AudioFX.tick();
        if (whiteSec === 0) {
          stopClock();
          onTimeout('w');
          return;
        }
      } else {
        blackSec = Math.max(0, blackSec - 1);
        if (blackSec <= 10 && blackSec > 0) AudioFX.tick();
        if (blackSec === 0) {
          stopClock();
          onTimeout('b');
          return;
        }
      }
      renderClocks(turn);
    }, 1000);
  }

  function stopClock() {
    if (clockInterval) {
      clearInterval(clockInterval);
      clockInterval = null;
    }
  }

  function fmtTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderClocks(activeTurn) {
    const wEl = document.getElementById('whiteClock');
    const bEl = document.getElementById('blackClock');
    if (!wEl || !bEl) return;

    if (!whiteSec && !blackSec && App.getMatchTimeSetting() === 0) {
      wEl.textContent = '∞';
      bEl.textContent = '∞';
      wEl.className = 'clock-box ' + (activeTurn === 'w' ? 'active-turn' : '');
      bEl.className = 'clock-box ' + (activeTurn === 'b' ? 'active-turn' : '');
      return;
    }

    wEl.textContent = fmtTime(whiteSec);
    bEl.textContent = fmtTime(blackSec);

    wEl.className = 'clock-box' +
      (activeTurn === 'w' ? ' active-turn' : '') +
      (whiteSec <= 10 ? ' danger' : '');

    bEl.className = 'clock-box' +
      (activeTurn === 'b' ? ' active-turn' : '') +
      (blackSec <= 10 ? ' danger' : '');
  }

  // DAILY REWARDS
  function renderDailyModal() {
    const d = State.get();
    const grid = document.getElementById('dailyGrid');
    const btn = document.getElementById('claimDailyBtn');
    const dot = document.getElementById('dailyDot');
    const claimedToday = State.isToday(d.lastDailyClaim);

    if (dot) dot.classList.toggle('hidden', claimedToday);

    const activeDayIndex = d.dailyStreak % 7;
    grid.innerHTML = '';

    State.DAILY_REWARDS.forEach((reward, idx) => {
      const card = document.createElement('div');
      const isDone = claimedToday ? idx <= activeDayIndex : idx < activeDayIndex;
      const isToday = idx === activeDayIndex;
      card.className = 'day-card' + (isToday ? ' today' : '');
      card.innerHTML = `
        <strong>Day ${idx + 1}</strong>
        <span style="font-size:18px;">🪙 ${reward}</span>
        <small>${isDone ? 'Collected' : isToday ? '🎁 Today' : 'Upcoming'}</small>
      `;
      grid.appendChild(card);
    });

    btn.disabled = claimedToday;
    btn.textContent = claimedToday ? 'Collected' : `CLAIM +${State.DAILY_REWARDS[activeDayIndex]} COINS`;
  }

  function claimDaily() {
    const d = State.get();
    if (State.isToday(d.lastDailyClaim)) return;
    const idx = d.dailyStreak % 7;
    const reward = State.DAILY_REWARDS[idx];
    d.dailyStreak += 1;
    d.lastDailyClaim = State.todayStr();
    State.addCoins(reward);
    AudioFX.coin();
    renderDailyModal();
  }

  // LUCKY SPIN WHEEL
  const WHEEL_PRIZES = [100, 250, 500, 150, 1000, 300];

  function renderSpinModal() {
    const d = State.get();
    const btn = document.getElementById('spinBtn');
    const status = document.getElementById('spinStatus');
    const spunToday = State.isToday(d.lastSpinClaim);
    btn.disabled = spunToday || spinning;
    btn.textContent = spunToday ? 'Collected' : 'SPIN NOW (FREE)';
    status.textContent = spunToday
      ? 'Today’s reward is Collected!'
      : 'Spin to win up to 1,000 Royal Coins!';
  }

  function spinWheel() {
    const d = State.get();
    if (spinning || State.isToday(d.lastSpinClaim)) return;

    spinning = true;
    const btn = document.getElementById('spinBtn');
    const status = document.getElementById('spinStatus');
    btn.disabled = true;

    const idx = Math.floor(Math.random() * WHEEL_PRIZES.length);
    const prize = WHEEL_PRIZES[idx];
    const sliceAngle = 360 / WHEEL_PRIZES.length;
    const targetDeg = 360 * 5 + (360 - (idx * sliceAngle + sliceAngle / 2));

    const wheel = document.getElementById('spinWheel');
    wheel.style.transform = `rotate(${targetDeg}deg)`;
    AudioFX.tick();

    setTimeout(() => {
      d.lastSpinClaim = State.todayStr();
      State.addCoins(prize);
      AudioFX.coin();
      status.textContent = `🎉 Won +${prize} Royal Coins • Collected!`;
      spinning = false;
      renderSpinModal();
    }, 3300);
  }

  // LEADERBOARD & REWARDS
  function renderLeaderboardModal() {
    const d = State.get();
    const list = document.getElementById('leaderboardList');
    const claimBtn = document.getElementById('claimLbBtn');
    const descEl = document.getElementById('lbRewardDesc');

    const meEntry = {
      name: d.name + ' (You)',
      avatar: d.avatar,
      coins: d.coins,
      trophies: d.trophies,
      isMe: true
    };

    const all = [...BOT_PLAYERS.map(b => ({ ...b, isMe: false })), meEntry]
      .sort((a, b) => b.trophies - a.trophies || b.coins - a.coins);

    const myRank = all.findIndex(x => x.isMe) + 1;
    const rewardAmount = myRank === 1 ? 1500 : myRank === 2 ? 1000 : myRank === 3 ? 600 : 200;

    descEl.textContent = `Your Rank #${myRank} Reward: +${rewardAmount} Coins`;
    claimBtn.disabled = d.weeklyRewardClaimed;
    claimBtn.textContent = d.weeklyRewardClaimed ? 'Collected' : `Claim +${rewardAmount}`;

    list.innerHTML = '';
    all.forEach((p, idx) => {
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
      const row = document.createElement('div');
      row.className = 'lb-row' + (p.isMe ? ' me' : '');
      row.innerHTML = `
        <div><strong>${medal}</strong> ${p.avatar} <span>${p.name}</span></div>
        <div>🪙 ${p.coins.toLocaleString()} • 🏆 ${p.trophies}</div>
      `;
      list.appendChild(row);
    });
  }

  function claimLeaderboardReward() {
    const d = State.get();
    if (d.weeklyRewardClaimed) return;
    const meEntry = { trophies: d.trophies, coins: d.coins, isMe: true };
    const all = [...BOT_PLAYERS, meEntry].sort((a, b) => b.trophies - a.trophies || b.coins - a.coins);
    const rank = all.findIndex(x => x.isMe) + 1;
    const amt = rank === 1 ? 1500 : rank === 2 ? 1000 : rank === 3 ? 600 : 200;

    d.weeklyRewardClaimed = true;
    State.addCoins(amt);
    AudioFX.coin();
    renderLeaderboardModal();
  }

  // KNOCKOUT TOURNAMENT (QF -> SF -> FINAL)
  const STAGE_NAMES = {
    1: 'Quarter-Final (1/3)',
    2: 'Semi-Final (2/3)',
    3: 'Grand Final (3/3)'
  };

  function renderTournamentModal() {
    const d = State.get();
    const t = d.tournament;
    const view = document.getElementById('bracketView');
    const actionBtn = document.getElementById('tourneyActionBtn');
    const resetBtn = document.getElementById('tourneyResetBtn');

    const stages = [
      { r: 1, label: 'Quarter-Final', opp: t.opponents[0] },
      { r: 2, label: 'Semi-Final', opp: t.opponents[1] },
      { r: 3, label: 'Grand Final', opp: t.opponents[2] }
    ];

    view.innerHTML = stages.map(st => {
      let status = '⏳ Pending';
      if (t.round > st.r) status = '✅ Cleared';
      else if (t.active && !t.eliminated && t.round === st.r) status = '⚔️ Next Match';
      else if (t.eliminated && t.round === st.r) status = '❌ Knocked Out';

      return `
        <div class="bracket-stage">
          <div><strong>${st.label}</strong> vs ${st.opp}</div>
          <span>${status}</span>
        </div>
      `;
    }).join('');

    resetBtn.classList.toggle('hidden', !t.active && !t.eliminated && t.round < 4);

    if (!t.active && !t.eliminated && t.round === 4) {
      actionBtn.textContent = '🏆 CHAMPION! START NEW TOURNAMENT (300 🪙)';
      actionBtn.onclick = () => {
        resetTournament();
        advanceTournament();
      };
    } else if (t.eliminated) {
      actionBtn.textContent = '🔄 RE-ENTER KNOCKOUT (300 🪙)';
      actionBtn.onclick = () => {
        resetTournament();
        advanceTournament();
      };
    } else if (!t.active) {
      actionBtn.textContent = 'ENTER TOURNAMENT (300 🪙)';
      actionBtn.onclick = advanceTournament;
    } else {
      const oppName = t.opponents[t.round - 1] || 'ChampionBot';
      actionBtn.textContent = `▶ PLAY ${STAGE_NAMES[t.round]} vs ${oppName}`;
      actionBtn.onclick = () => {
        App.closeModal('tournamentModal');
        App.startTournamentMatch(t.round, oppName);
      };
    }
  }

  function advanceTournament() {
    const d = State.get();
    const t = d.tournament;
    if (!t.active) {
      if (!State.spendCoins(300)) {
        alert('Not enough coins! Need 300 🪙 to enter.');
        return;
      }
      t.active = true;
      t.round = 1;
      t.eliminated = false;
      State.save();
      AudioFX.coin();
      renderTournamentModal();
      return;
    }
    App.closeModal('tournamentModal');
    App.startTournamentMatch(t.round, t.opponents[t.round - 1]);
  }

  function resetTournament() {
    const d = State.get();
    d.tournament = {
      active: false,
      round: 0,
      eliminated: false,
      opponents: ['GrandBot Leo', 'QueenValkyrie', 'KingRaja']
    };
    State.save();
    renderTournamentModal();
  }

  function onTournamentMatchEnd(playerWon) {
    const d = State.get();
    const t = d.tournament;
    if (!t.active) return null;

    if (!playerWon) {
      t.eliminated = true;
      t.active = false;
      State.save();
      return { text: 'Eliminated from Knockout Bracket', coins: 0, trophies: -10 };
    }

    if (t.round < 3) {
      t.round += 1;
      State.addCoins(250);
      State.save();
      return { text: 'Stage Cleared! Advancing to next round', coins: 250, trophies: 30 };
    } else {
      t.round = 4;
      t.active = false;
      State.addCoins(2500);
      State.addTrophies(100);
      State.unlockAchievement('tourney_w');
      State.save();
      return { text: '👑 GRAND TOURNAMENT CHAMPION!', coins: 2500, trophies: 100 };
    }
  }

  return {
    startClock,
    stopClock,
    renderDailyModal,
    claimDaily,
    renderSpinModal,
    spinWheel,
    renderLeaderboardModal,
    claimLeaderboardReward,
    renderTournamentModal,
    advanceTournament,
    resetTournament,
    onTournamentMatchEnd,
    STAGE_NAMES
  };
})();