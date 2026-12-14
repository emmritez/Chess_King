const App = (() => {
  const BOARD_THEMES = [
    { id: 'wood',     name: 'Classic Wood',     bg: 'linear-gradient(135deg,#f3d9b1,#9c6234)' },
    { id: 'emerald',  name: 'Emerald Felt',     bg: 'linear-gradient(135deg,#e8f5e9,#2e7d32)' },
    { id: 'sapphire', name: 'Sapphire Court',   bg: 'linear-gradient(135deg,#e3f2fd,#1565c0)' },
    {
      id: 'castle',
      name: 'Castle Battleground',
      bg: 'url("https://img.magnific.com/free-photo/breathtaking-shot-medieval-castle-province-badajoz-extremadura-spain_181624-43217.jpg?semt=ais_hybrid&w=740&q=80")'
    },
    {
      id: 'forest',
      name: 'Enchanted Ruins',
      bg: 'url("https://cdnb.artstation.com/p/assets/images/images/098/682/557/4k/heather-geiger-ls-shot1-0000.webp?1777767482")'
    },
    {
      id: 'volcano',
      name: 'Volcanic Arena',
      bg: 'url("https://www.romecabs.com/upload/CONF99/20210906/Rome_Tour_to_Pompeii_Naples_Amalfi_Coast_Tours-tSa-550X280.jpg")'
    },
    {
      id: 'palace',
      name: 'Royal Palace',
      bg: 'url("https://cdn.ticketdoor.com/marble%20courtyard%20versailles%20palace.webp")'
    }
  ];

  const QUICK_CHATS = ['👑 King Move!', '🔥 Nice one!', '😅 Oops!', '⚡ Hurry up!', 'GG! 🤝', '😎 Too easy'];

  const STD_RULES = [
    {
      title: '♔ Objective & Turns',
      text: 'White moves first. Trap the opponent’s King so it cannot escape capture (Checkmate) to win. Equal position with no legal moves is Stalemate (Draw).'
    },
    {
      title: '♙ Pawns & Promotion',
      text: 'Pawns move 1 square forward (2 squares on their first move) and capture diagonally. Reaching the last rank promotes the pawn to Queen, Rook, Bishop, or Knight.'
    },
    {
      title: '♜ Rooks, Bishops, Knights & Queen',
      text: 'Rooks move straight; Bishops move diagonally; Knights jump in an L-shape and can leap over pieces; Queens combine straight and diagonal movement.'
    },
    {
      title: '🏰 Castling & En Passant',
      text: 'Kings can castle with an unmoved Rook if no pieces block between them and the King is not in or passing through check. En Passant lets a pawn capture an enemy pawn that just moved 2 squares beside it.'
    }
  ];

  const KING_RULES = [
    {
      title: '🪙 Stakes, Coins & Rewards',
      text: 'Choose an Entry Stake before starting a standard match—winning doubles your stake (or awards +50 bonus coins on Free matches). Claim 7-Day Daily Gifts and spin the Lucky Wheel for extra coins.'
    },
    {
      title: '⏱️ Chess Clock & 💡 Hints',
      text: 'Pick Classic or timed controls (3, 5, or 10 minutes). If a player’s clock hits 00:00, they lose on time. Your first hint each match is free; extra hints cost 50 coins.'
    },
    {
      title: '👑 Knockout Tournament',
      text: 'Enter for 300 coins and win 3 straight rounds—Quarter-Final, Semi-Final, and Grand Final—to win 2,500 coins, +100 trophies, and the Chess King badge.'
    },
    {
      title: '📊 Leaderboard & Piece Shop',
      text: 'Rankings sort by Trophies and Coins. Claim your rank-based weekly reward on the Leaderboard, and spend coins in Piece Shop to unlock new piece skins.'
    }
  ];

  let matchConfig = {
    mode: 'ai',
    difficulty: 2,
    timeSec: 0,
    stake: 0,
    isTourney: false,
    tourneyRound: 0,
    oppName: 'Royal Bot'
  };

  let game = {
    board: null,
    turn: 'w',
    selected: null,
    legalMoves: [],
    lastMove: null,
    history: [],
    algebraicList: [],
    capturedByWhite: [],
    capturedByBlack: [],
    castling: { w: { k: true, q: true }, b: { k: true, q: true } },
    enPassant: null,
    pendingPromo: null,
    hintMove: null,
    hintsUsed: 0,
    gameOver: false,
    botThinking: false
  };

  function init() {
    syncHeader();
    bindSelectorGroup('modeSelector', val => {
      matchConfig.mode = val;
      document.getElementById('difficultyRow').classList.toggle('hidden', val !== 'ai');
      updatePrizePreview();
    });
    bindSelectorGroup('diffSelector', val => {
      matchConfig.difficulty = Number(val);
      updatePrizePreview();
    });
    bindSelectorGroup('timeSelector', val => {
      matchConfig.timeSec = Number(val);
    });
    bindSelectorGroup('stakeSelector', val => {
      matchConfig.stake = Number(val);
      updatePrizePreview();
    });

    Modes.renderDailyModal();
    updatePrizePreview();
  }

  function bindSelectorGroup(id, onSelect) {
    const wrap = document.getElementById(id);
    if (!wrap) return;
    wrap.querySelectorAll('.sel-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        wrap.querySelectorAll('.sel-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        onSelect(btn.dataset.val);
      });
    });
  }

  function updatePrizePreview() {
    const el = document.getElementById('prizePreview');
    if (!el) return;
    const winCoins = matchConfig.stake > 0 ? matchConfig.stake * 2 : 50;
    el.textContent = `Win +${winCoins} Coins & +25 Trophies`;
  }

  function syncHeader() {
    const d = State.get();
    document.getElementById('hdrAvatar').textContent = d.avatar;
    document.getElementById('hdrName').textContent = d.name;
    document.getElementById('hdrRank').textContent = `🏆 ${d.trophies} Trophies`;
    document.getElementById('hdrCoins').textContent = d.coins.toLocaleString();
    document.getElementById('soundToggleBtn').textContent = d.soundEnabled ? '🔊' : '🔇';
    Modes.renderDailyModal();
  }

  function toggleSound() {
    const d = State.get();
    d.soundEnabled = !d.soundEnabled;
    State.save();
    syncHeader();
  }

  function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
  }

  function openModal(id) {
    if (id === 'shopModal') renderShop();
    if (id === 'themeModal') renderThemeModal();
    if (id === 'dailyModal') Modes.renderDailyModal();
    if (id === 'spinModal') Modes.renderSpinModal();
    if (id === 'profileModal') renderProfile();
    if (id === 'leaderboardModal') Modes.renderLeaderboardModal();
    if (id === 'tournamentModal') Modes.renderTournamentModal();
    if (id === 'chatModal') renderQuickChat();
    if (id === 'rulesModal') switchRulesTab('std');
    document.getElementById(id).classList.add('open');
  }

  function closeModal(id) {
    document.getElementById(id).classList.remove('open');
  }

  function switchRulesTab(tab) {
    const stdBtn = document.getElementById('tabStdRules');
    const kingBtn = document.getElementById('tabKingRules');
    const body = document.getElementById('rulesContent');
    if (!body) return;

    const isKing = tab === 'king';
    if (stdBtn) stdBtn.classList.toggle('active', !isKing);
    if (kingBtn) kingBtn.classList.toggle('active', isKing);

    const items = isKing ? KING_RULES : STD_RULES;
    body.innerHTML = items.map(item => `
      <div class="rule-card">
        <strong>${item.title}</strong>
        <span>${item.text}</span>
      </div>
    `).join('');
  }

  function setupNewGameState() {
    game = {
      board: ChessEngine.createInitialBoard(),
      turn: 'w',
      selected: null,
      legalMoves: [],
      lastMove: null,
      history: [],
      algebraicList: [],
      capturedByWhite: [],
      capturedByBlack: [],
      castling: { w: { k: true, q: true }, b: { k: true, q: true } },
      enPassant: null,
      pendingPromo: null,
      hintMove: null,
      hintsUsed: 0,
      gameOver: false,
      botThinking: false
    };
    updateHintLabel();
  }

  function startStandardMatch() {
    if (matchConfig.stake > 0 && !State.spendCoins(matchConfig.stake)) {
      alert('Not enough coins for this entry stake! Try Lucky Spin or Daily Gift.');
      return;
    }

    matchConfig.isTourney = false;
    matchConfig.tourneyRound = 0;
    matchConfig.oppName = matchConfig.mode === 'pvp'
      ? 'Player 2 (Black)'
      : `Royal Bot (Lv.${matchConfig.difficulty})`;

    launchGameUI();
  }

  function startTournamentMatch(round, oppName) {
    matchConfig.isTourney = true;
    matchConfig.tourneyRound = round;
    matchConfig.mode = 'ai';
    matchConfig.difficulty = Math.min(3, round + 1);
    matchConfig.stake = 0;
    matchConfig.oppName = oppName;

    launchGameUI();
  }

  function launchGameUI() {
    setupNewGameState();
    const d = State.get();

    document.getElementById('myGameAvatar').textContent = d.avatar;
    document.getElementById('myGameName').textContent = `${d.name} (White)`;
    document.getElementById('oppName').textContent = matchConfig.oppName;
    document.getElementById('oppAvatar').textContent = matchConfig.mode === 'pvp' ? '♞' : '🤖';

    const tBanner = document.getElementById('tourneyMatchBanner');
    tBanner.classList.toggle('hidden', !matchConfig.isTourney);
    if (matchConfig.isTourney) {
      document.getElementById('tourneyStageLabel').textContent = Modes.STAGE_NAMES[matchConfig.tourneyRound];
    }

    showScreen('gameScreen');
    renderBoard();
    renderHistory();
    renderCaptured();

    Modes.startClock(matchConfig.timeSec, loserCol => {
      const winnerCol = ChessEngine.enemy(loserCol);
      finishMatch(winnerCol, 'Time Out!');
    });
  }

  function renderBoard() {
    const boardEl = document.getElementById('chessBoard');
    const d = State.get();
    boardEl.className = `chess-board theme-${d.boardTheme} skin-${d.skin}`;
    boardEl.innerHTML = '';

    const wInCheck = ChessEngine.isInCheck(game.board, 'w');
    const bInCheck = ChessEngine.isInCheck(game.board, 'b');

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = 'sq ' + (isLight ? 'light' : 'dark');

        const piece = game.board[r][c];
        if (piece) {
          const pSpan = document.createElement('span');
          pSpan.className = 'piece ' + ChessEngine.colorOf(piece);
          pSpan.textContent = ChessEngine.GLYPHS[piece];
          sq.appendChild(pSpan);

          if ((piece === 'wK' && wInCheck) || (piece === 'bK' && bInCheck)) {
            sq.classList.add('in-check');
          }
        }

        if (game.selected && game.selected.r === r && game.selected.c === c) {
          sq.classList.add('selected');
        }

        if (game.lastMove &&
            ((game.lastMove.fromR === r && game.lastMove.fromC === c) ||
             (game.lastMove.toR === r && game.lastMove.toC === c))) {
          sq.classList.add('last-move');
        }

        if (game.hintMove &&
            ((game.hintMove.fromR === r && game.hintMove.fromC === c) ||
             (game.hintMove.toR === r && game.hintMove.toC === c))) {
          sq.classList.add('hint-sq');
        }

        const legalMatch = game.legalMoves.find(m => m.toR === r && m.toC === c);
        if (legalMatch) {
          sq.classList.add(legalMatch.captured || legalMatch.enPassant ? 'legal-capture' : 'legal-dot');
        }

        sq.addEventListener('click', () => handleSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }
  }

  function handleSquareClick(r, c) {
    if (game.gameOver || game.botThinking || game.pendingPromo) return;
    if (matchConfig.mode === 'ai' && game.turn !== 'w') return;

    const clickedLegal = game.legalMoves.find(m => m.toR === r && m.toC === c);
    if (clickedLegal) {
      if ((clickedLegal.promo && matchConfig.mode === 'pvp') || (clickedLegal.promo && game.turn === 'w')) {
        game.pendingPromo = clickedLegal;
        openPromotionModal(game.turn);
        return;
      }
      executeMove(clickedLegal, 'Q');
      return;
    }

    const piece = game.board[r][c];
    if (piece && ChessEngine.colorOf(piece) === game.turn) {
      game.selected = { r, c };
      game.legalMoves = ChessEngine.getLegalMovesForSquare(game.board, r, c, {
        castling: game.castling,
        enPassant: game.enPassant
      });
      renderBoard();
    } else {
      game.selected = null;
      game.legalMoves = [];
      renderBoard();
    }
  }

  function openPromotionModal(col) {
    const box = document.getElementById('promoChoices');
    const types = ['Q', 'R', 'B', 'N'];
    box.innerHTML = '';
    types.forEach(t => {
      const btn = document.createElement('button');
      btn.className = 'promo-btn';
      btn.textContent = ChessEngine.GLYPHS[col + t];
      btn.onclick = () => {
        closeModal('promoModal');
        const move = game.pendingPromo;
        game.pendingPromo = null;
        if (move) executeMove(move, t);
      };
      box.appendChild(btn);
    });
    openModal('promoModal');
  }

  function executeMove(move, promoType = 'Q') {
    const boardBefore = ChessEngine.cloneBoard(game.board);
    const movingPiece = boardBefore[move.fromR][move.fromC];
    const movingCol = ChessEngine.colorOf(movingPiece);

    game.history.push({
      board: boardBefore,
      turn: game.turn,
      lastMove: game.lastMove,
      algebraicList: game.algebraicList.slice(),
      capturedByWhite: game.capturedByWhite.slice(),
      capturedByBlack: game.capturedByBlack.slice(),
      castling: JSON.parse(JSON.stringify(game.castling)),
      enPassant: game.enPassant
    });

    if (move.captured) {
      if (movingCol === 'w') game.capturedByWhite.push(move.captured);
      else game.capturedByBlack.push(move.captured);
    }

    if (movingPiece === 'wK') game.castling.w = { k: false, q: false };
    if (movingPiece === 'bK') game.castling.b = { k: false, q: false };
    if (movingPiece === 'wR' && move.fromR === 7 && move.fromC === 7) game.castling.w.k = false;
    if (movingPiece === 'wR' && move.fromR === 7 && move.fromC === 0) game.castling.w.q = false;
    if (movingPiece === 'bR' && move.fromR === 0 && move.fromC === 7) game.castling.b.k = false;
    if (movingPiece === 'bR' && move.fromR === 0 && move.fromC === 0) game.castling.b.q = false;

    if (move.doublePush) {
      game.enPassant = { r: (move.fromR + move.toR) / 2, c: move.fromC };
    } else {
      game.enPassant = null;
    }

    game.board = ChessEngine.applyMoveOnBoard(game.board, move, promoType);
    game.lastMove = move;
    game.selected = null;
    game.legalMoves = [];
    game.hintMove = null;

    const nextTurn = ChessEngine.enemy(game.turn);
    const nextMoves = ChessEngine.getAllLegalMoves(game.board, nextTurn, {
      castling: game.castling,
      enPassant: game.enPassant
    });
    const inCheck = ChessEngine.isInCheck(game.board, nextTurn);
    const isMate = nextMoves.length === 0 && inCheck;
    const isStalemate = nextMoves.length === 0 && !inCheck;

    const notation = ChessEngine.toAlgebraic(boardBefore, move, promoType, inCheck, isMate);
    if (movingCol === 'w') {
      const moveNum = Math.floor(game.algebraicList.length / 2) + 1;
      game.algebraicList.push(`${moveNum}. ${notation}`);
    } else {
      game.algebraicList.push(notation);
    }

    if (isMate) AudioFX.win();
    else if (inCheck) AudioFX.check();
    else if (move.captured || move.enPassant) AudioFX.capture();
    else AudioFX.move();

    game.turn = nextTurn;
    renderBoard();
    renderHistory();
    renderCaptured();

    if (isMate) {
      finishMatch(movingCol, 'CHECKMATE!');
      return;
    }
    if (isStalemate) {
      finishMatch(null, 'STALEMATE (Draw)');
      return;
    }

    if (matchConfig.mode === 'ai' && game.turn === 'b' && !game.gameOver) {
      game.botThinking = true;
      setTimeout(() => {
        if (game.gameOver) return;
        const aiMove = ChessAI.chooseMove(game.board, 'b', matchConfig.difficulty, {
          castling: game.castling,
          enPassant: game.enPassant
        });
        game.botThinking = false;
        if (aiMove) executeMove(aiMove, 'Q');
      }, 360);
    }
  }

  function renderHistory() {
    const el = document.getElementById('moveHistoryList');
    if (!el) return;
    if (!game.algebraicList.length) {
      el.textContent = 'Game started...';
      return;
    }
    el.innerHTML = game.algebraicList.map(m => `<span>${m}</span>`).join('');
    el.scrollLeft = el.scrollWidth;
  }

  function renderCaptured() {
    document.getElementById('capturedByWhite').textContent =
      game.capturedByWhite.map(p => ChessEngine.GLYPHS[p]).join('');
    document.getElementById('capturedByBlack').textContent =
      game.capturedByBlack.map(p => ChessEngine.GLYPHS[p]).join('');
  }

  function undoMove() {
    if (game.gameOver || game.botThinking) return;
    const steps = matchConfig.mode === 'ai' ? 2 : 1;
    if (game.history.length < steps) return;

    let snap = null;
    for (let i = 0; i < steps; i++) snap = game.history.pop();
    if (!snap) return;

    game.board = snap.board;
    game.turn = snap.turn;
    game.lastMove = snap.lastMove;
    game.algebraicList = snap.algebraicList;
    game.capturedByWhite = snap.capturedByWhite;
    game.capturedByBlack = snap.capturedByBlack;
    game.castling = snap.castling;
    game.enPassant = snap.enPassant;
    game.selected = null;
    game.legalMoves = [];
    game.hintMove = null;

    renderBoard();
    renderHistory();
    renderCaptured();
  }

  function updateHintLabel() {
    const tag = document.getElementById('hintCostTag');
    if (tag) tag.textContent = game.hintsUsed === 0 ? '(Free)' : '(50 🪙)';
  }

  function useHint() {
    if (game.gameOver || game.turn !== 'w') return;
    if (game.hintsUsed > 0 && !State.spendCoins(50)) {
      alert('Need 50 Royal Coins for extra hint!');
      return;
    }
    const best = ChessAI.getBestHint(game.board, 'w', {
      castling: game.castling,
      enPassant: game.enPassant
    });
    if (best) {
      game.hintsUsed += 1;
      game.hintMove = best;
      updateHintLabel();
      renderBoard();
    }
  }

  function renderThemeModal() {
    const d = State.get();
    const grid = document.getElementById('boardThemeGrid');
    grid.innerHTML = '';

    BOARD_THEMES.forEach(th => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'theme-card' + (d.boardTheme === th.id ? ' active' : '');
      card.innerHTML = `
        <div class="theme-thumb" style="background-image:${th.bg};background:${th.bg};">${d.boardTheme === th.id ? '✅ Active' : 'Select'}</div>
        <div class="theme-card-title">${th.name}</div>
      `;
      card.onclick = () => {
        d.boardTheme = th.id;
        State.save();
        AudioFX.move();
        renderThemeModal();
        renderBoard();
      };
      grid.appendChild(card);
    });
  }

  function postChatMessage(msg) {
    const clean = msg.trim();
    if (!clean) return;
    closeModal('chatModal');
    document.getElementById('myBubble').textContent = clean;
    AudioFX.move();
    if (matchConfig.mode === 'ai') {
      setTimeout(() => {
        document.getElementById('oppBubble').textContent = '👀 Got it!';
      }, 600);
    }
  }

  function sendCustomChat(e) {
    e.preventDefault();
    const inp = document.getElementById('customChatInput');
    if (!inp) return;
    postChatMessage(inp.value);
    inp.value = '';
  }

  function renderQuickChat() {
    const grid = document.getElementById('quickChatGrid');
    grid.innerHTML = '';
    QUICK_CHATS.forEach(msg => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ctrl-btn';
      btn.style.padding = '10px';
      btn.textContent = msg;
      btn.onclick = () => postChatMessage(msg);
      grid.appendChild(btn);
    });
  }

  function finishMatch(winnerCol, reasonText) {
    game.gameOver = true;
    Modes.stopClock();

    const d = State.get();
    const resTitle = document.getElementById('resultTitle');
    const resSub = document.getElementById('resultSub');
    const resRewards = document.getElementById('resultRewards');
    const resCrown = document.getElementById('resultCrown');

    resTitle.textContent = reasonText;

    if (matchConfig.isTourney) {
      const won = winnerCol === 'w';
      const outcome = Modes.onTournamentMatchEnd(won);
      resCrown.textContent = won ? '👑' : '💔';
      resSub.textContent = outcome.text;
      resRewards.textContent = `${outcome.coins >= 0 ? '+' : ''}${outcome.coins} Coins • ${outcome.trophies >= 0 ? '+' : ''}${outcome.trophies} Trophies`;
      if (won) AudioFX.win(); else AudioFX.lose();
    } else if (!winnerCol) {
      d.draws += 1;
      const refund = matchConfig.stake;
      if (refund > 0) State.addCoins(refund);
      resCrown.textContent = '🤝';
      resSub.textContent = 'Match ended in a draw';
      resRewards.textContent = refund > 0 ? `Stake Refunded: +${refund} Coins` : 'No Coins Lost';
    } else if (winnerCol === 'w') {
      d.wins += 1;
      const prize = matchConfig.stake > 0 ? matchConfig.stake * 2 : 50;
      State.addCoins(prize);
      State.addTrophies(25);
      State.unlockAchievement('first_win');
      resCrown.textContent = '🏆';
      resSub.textContent = `${d.name} wins the match!`;
      resRewards.textContent = `+${prize} Coins • +25 Trophies`;
      AudioFX.win();
    } else {
      d.losses += 1;
      State.addTrophies(-15);
      resCrown.textContent = '💀';
      resSub.textContent = `${matchConfig.oppName} wins`;
      resRewards.textContent = matchConfig.stake > 0 ? `-${matchConfig.stake} Coins • -15 Trophies` : '-15 Trophies';
      AudioFX.lose();
    }

    State.save();
    syncHeader();
    openModal('resultModal');
  }

  function handleResultContinue() {
    closeModal('resultModal');
    showScreen('lobbyScreen');
    if (matchConfig.isTourney) {
      openModal('tournamentModal');
    }
  }

  function confirmQuit() {
    Modes.stopClock();
    game.gameOver = true;
    showScreen('lobbyScreen');
  }

  // SHOP RENDER
  function renderShop() {
    const d = State.get();
    const grid = document.getElementById('skinsGrid');
    grid.innerHTML = '';

    State.SKINS.forEach(sk => {
      const unlocked = d.unlockedSkins.includes(sk.id);
      const equipped = d.skin === sk.id;
      const card = document.createElement('div');
      card.className = 'skin-card' + (equipped ? ' equipped' : '');

      let btnHtml = '';
      if (equipped) {
        btnHtml = `<button class="btn-small gold-btn" disabled>Equipped ✅</button>`;
      } else if (unlocked) {
        btnHtml = `<button class="btn-small" onclick="App.equipSkin('${sk.id}')">Equip</button>`;
      } else {
        btnHtml = `<button class="btn-small" onclick="App.buySkin('${sk.id}')">Buy 🪙 ${sk.price}</button>`;
      }

      card.innerHTML = `
        <strong>${sk.name}</strong>
        <div class="skin-preview skin-${sk.id}">
          <span class="piece w">${sk.preview.split(' ')[0]}</span>
          <span class="piece b">${sk.preview.split(' ')[2]}</span>
        </div>
        ${btnHtml}
      `;
      grid.appendChild(card);
    });
  }

  function buySkin(id) {
    const sk = State.SKINS.find(s => s.id === id);
    if (!sk || !State.spendCoins(sk.price)) {
      alert('Not enough Royal Coins!');
      return;
    }
    const d = State.get();
    d.unlockedSkins.push(id);
    d.skin = id;
    State.unlockAchievement('skin_fan');
    State.save();
    AudioFX.coin();
    renderShop();
    renderBoard();
  }

  function equipSkin(id) {
    const d = State.get();
    if (!d.unlockedSkins.includes(id)) return;
    d.skin = id;
    State.save();
    AudioFX.move();
    renderShop();
    renderBoard();
  }

  // PROFILE & ACHIEVEMENTS
  function renderProfile() {
    const d = State.get();
    document.getElementById('playerNameInput').value = d.name || '';
    document.getElementById('playerGenderInput').value = d.gender || '';
    document.getElementById('playerAgeInput').value = d.age || '';
    document.getElementById('playerPlaceInput').value = d.place || '';

    const parts = [];
    if (d.gender) parts.push(`⚧ ${d.gender}`);
    if (d.age) parts.push(`🎂 ${d.age} yrs`);
    if (d.place) parts.push(`📍 ${d.place}`);
    document.getElementById('profileBioLine').textContent =
      parts.length ? parts.join(' • ') : 'Set your gender, age & place below';

    const picker = document.getElementById('avatarPicker');
    picker.innerHTML = '';
    State.AVATARS.forEach(av => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'av-opt' + (d.avatar === av ? ' active' : '');
      btn.textContent = av;
      btn.onclick = () => {
        d.avatar = av;
        State.save();
        syncHeader();
        renderProfile();
      };
      picker.appendChild(btn);
    });

    const total = d.wins + d.losses + d.draws;
    const rate = total ? Math.round((d.wins / total) * 100) : 0;

    document.getElementById('profileStats').innerHTML = `
      <div class="stat-box"><strong>${d.wins}</strong><span>Wins</span></div>
      <div class="stat-box"><strong>${d.losses}</strong><span>Losses</span></div>
      <div class="stat-box"><strong>${rate}%</strong><span>Win Rate</span></div>
    `;

    const achBox = document.getElementById('achievementsList');
    achBox.innerHTML = State.ACHIEVEMENTS.map(a => {
      const done = d.unlockedAchievements.includes(a.id);
      return `
        <div class="ach-item">
          <div>
            <strong>${done ? '🏅' : '🔒'} ${a.title}</strong>
            <div style="color:var(--text-muted);font-size:11px;">${a.desc}</div>
          </div>
          <span>${done ? 'Collected' : `+${a.reward} 🪙`}</span>
        </div>
      `;
    }).join('');
  }

  function saveProfileDetails() {
    const d = State.get();
    const cleanName = document.getElementById('playerNameInput').value.trim();
    const gender = document.getElementById('playerGenderInput').value.trim();
    const ageVal = document.getElementById('playerAgeInput').value.trim();
    const place = document.getElementById('playerPlaceInput').value.trim();

    if (cleanName) d.name = cleanName;
    d.gender = gender;
    d.age = ageVal ? String(Math.max(5, Math.min(110, Number(ageVal)))) : '';
    d.place = place;

    State.save();
    syncHeader();
    renderProfile();
    AudioFX.coin();
  }

  window.addEventListener('DOMContentLoaded', init);

  return {
    openModal,
    closeModal,
    switchRulesTab,
    toggleSound,
    startStandardMatch,
    startTournamentMatch,
    undoMove,
    useHint,
    sendCustomChat,
    finishMatch,
    handleResultContinue,
    confirmQuit,
    buySkin,
    equipSkin,
    saveProfileDetails,
    syncHeader,
    isPaused: () => Boolean(game.pendingPromo || document.querySelector('.modal-backdrop.open')),
    getTurn: () => game.turn,
    getMatchTimeSetting: () => matchConfig.timeSec
  };
})();