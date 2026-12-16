const App = (() => {
  const QUICK_CHATS = [
    'Good luck! 👑',
    'Nice move! 👏',
    'Check coming! ⚔️',
    'Whoa, tricky! 😅',
    'Well played! 🤝',
    'Rematch? 🔥'
  ];

  const PROMO_PIECES = ['Q', 'R', 'B', 'N'];

  let game = null;
  let clocks = { w: 180, b: 180 };
  let clockInterval = null;
  let aiTimer = null;
  let pendingPromoMove = null;
  let currentMode = 'ai'; // 'ai' | 'pvp'
  let matchConfig = { mode: 'ai', diff: 2, time: 0, stake: 0 };

  function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(sc => {
      sc.classList.toggle('active', sc.id === screenId);
    });
  }

  function createFreshGame(cfg = matchConfig) {
    matchConfig = { ...matchConfig, ...cfg };
    currentMode = matchConfig.mode || 'ai';

    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }

    const startSec = Number(matchConfig.time) > 0 ? Number(matchConfig.time) : 180;
    clocks = { w: startSec, b: startSec };

    game = {
      board: typeof ChessEngine !== 'undefined' && typeof ChessEngine.createInitialBoard === 'function'
        ? ChessEngine.createInitialBoard()
        : createFallbackBoard(),
      turn: 'w',
      selected: null,
      legalMoves: [],
      lastMove: null,
      hintMove: null,
      history: [],
      snapshots: [],
      captured: { w: [], b: [] },
      gameOver: false,
      winner: null,
      reason: ''
    };

    pendingPromoMove = null;
    updateMatchLabels();
    renderAll();
    startClock();
    maybeTriggerBotMove();
  }

  function startStandardMatch() {
    closeAllModals();
    showScreen('gameScreen');
    createFreshGame(matchConfig);
  }

  function confirmQuit() {
    stopClock();
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }
    showScreen('lobbyScreen');
    syncHeader();
  }

  function createFallbackBoard() {
    const emptyRow = () => Array(8).fill(null);
    const b = Array.from({ length: 8 }, emptyRow);
    const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    for (let c = 0; c < 8; c++) {
      b[0][c] = 'b' + back[c];
      b[1][c] = 'bP';
      b[6][c] = 'wP';
      b[7][c] = 'w' + back[c];
    }
    return b;
  }

  function updateMatchLabels() {
    const oppNameEl = document.getElementById('oppName');
    const oppAvEl = document.getElementById('oppAvatar');
    const myNameEl = document.getElementById('myGameName');
    const myAvEl = document.getElementById('myGameAvatar');
    const st = (typeof State !== 'undefined' && typeof State.get === 'function') ? State.get() : null;

    if (myNameEl) myNameEl.textContent = (st && st.name) ? `${st.name} (White)` : 'You (White)';
    if (myAvEl && st && st.avatar) myAvEl.textContent = st.avatar;

    if (currentMode === 'pvp') {
      if (oppNameEl) oppNameEl.textContent = 'Player 2 (Black)';
      if (oppAvEl) oppAvEl.textContent = '♟️';
    } else {
      const diffLabels = { 1: 'Easy', 2: 'Medium', 3: 'Master' };
      if (oppNameEl) oppNameEl.textContent = `Royal Bot (${diffLabels[matchConfig.diff] || 'Medium'})`;
      if (oppAvEl) oppAvEl.textContent = '🤖';
    }
  }

  function startClock() {
    stopClock();
    if (Number(matchConfig.time) <= 0) {
      renderClocks(true);
      return;
    }
    clockInterval = setInterval(() => {
      if (!game || game.gameOver || isAnyModalOpen()) return;
      const activeColor = game.turn;
      clocks[activeColor] = Math.max(0, clocks[activeColor] - 1);
      renderClocks(false);
      if (clocks[activeColor] <= 0) {
        finishGame(activeColor === 'w' ? 'b' : 'w', 'Time out');
      }
    }, 1000);
  }

  function stopClock() {
    if (clockInterval) {
      clearInterval(clockInterval);
      clockInterval = null;
    }
  }

  function formatClock(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function renderClocks(isClassic = Number(matchConfig.time) <= 0) {
    const wEl = document.getElementById('whiteClock');
    const bEl = document.getElementById('blackClock');
    if (wEl) {
      wEl.textContent = isClassic ? '∞' : formatClock(clocks.w);
      wEl.classList.toggle('active-turn', game && game.turn === 'w' && !game.gameOver);
      wEl.classList.toggle('danger', !isClassic && clocks.w <= 20);
    }
    if (bEl) {
      bEl.textContent = isClassic ? '∞' : formatClock(clocks.b);
      bEl.classList.toggle('active-turn', game && game.turn === 'b' && !game.gameOver);
      bEl.classList.toggle('danger', !isClassic && clocks.b <= 20);
    }
  }

  function getLegalMovesForSquare(r, c) {
    if (!game || !Array.isArray(game.board)) return [];
    if (typeof ChessEngine !== 'undefined' && typeof ChessEngine.getLegalMoves === 'function') {
      return ChessEngine.getLegalMoves(game.board, r, c, game.turn, game.lastMove) || [];
    }
    const piece = game.board[r][c];
    if (!piece || piece[0] !== game.turn) return [];
    const moves = [];
    for (let tr = 0; tr < 8; tr++) {
      for (let tc = 0; tc < 8; tc++) {
        if (tr === r && tc === c) continue;
        const target = game.board[tr][tc];
        if (!target || target[0] !== game.turn) {
          moves.push({ fromR: r, fromC: c, toR: tr, toC: tc, captured: target || null });
        }
      }
    }
    return moves;
  }

  function handleSquareClick(r, c) {
    if (!game || game.gameOver || isAnyModalOpen()) return;
    if (currentMode === 'ai' && game.turn === 'b') return;

    game.hintMove = null;

    if (game.selected) {
      const chosen = game.legalMoves.find(m => m.toR === r && m.toC === c);
      if (chosen) {
        if (isPromotionMove(chosen)) {
          pendingPromoMove = chosen;
          openModal('promoModal');
          return;
        }
        executeMove(chosen);
        return;
      }
    }

    const clickedPiece = game.board[r][c];
    if (clickedPiece && clickedPiece[0] === game.turn) {
      if (game.selected && game.selected.r === r && game.selected.c === c) {
        game.selected = null;
        game.legalMoves = [];
      } else {
        game.selected = { r, c };
        game.legalMoves = getLegalMovesForSquare(r, c);
      }
      playSound('select');
      renderBoard();
      return;
    }

    game.selected = null;
    game.legalMoves = [];
    renderBoard();
  }

  function isPromotionMove(move) {
    const piece = game.board[move.fromR][move.fromC];
    if (!piece || piece[1] !== 'P') return false;
    return (piece[0] === 'w' && move.toR === 0) || (piece[0] === 'b' && move.toR === 7);
  }

  function selectPromotion(promoPieceCode) {
    if (!pendingPromoMove) return;
    const move = { ...pendingPromoMove, promotion: promoPieceCode };
    pendingPromoMove = null;
    closeModal('promoModal');
    executeMove(move);
  }

  function executeMove(move) {
    if (!game || game.gameOver) return;

    game.snapshots.push({
      board: game.board.map(row => row.slice()),
      turn: game.turn,
      lastMove: game.lastMove ? { ...game.lastMove } : null,
      history: game.history.slice(),
      captured: { w: game.captured.w.slice(), b: game.captured.b.slice() }
    });

    const movingPiece = game.board[move.fromR][move.fromC];
    const targetPiece = game.board[move.toR][move.toC];

    if (targetPiece) {
      const capturerColor = movingPiece ? movingPiece[0] : game.turn;
      game.captured[capturerColor].push(targetPiece);
    }

    game.board[move.toR][move.toC] = move.promotion || movingPiece;
    game.board[move.fromR][move.fromC] = null;

    if (movingPiece && movingPiece[1] === 'K' && Math.abs(move.toC - move.fromC) === 2) {
      const row = move.fromR;
      if (move.toC === 6) {
        game.board[row][5] = game.board[row][7];
        game.board[row][7] = null;
      } else if (move.toC === 2) {
        game.board[row][3] = game.board[row][0];
        game.board[row][0] = null;
      }
    }

    game.lastMove = {
      fromR: move.fromR,
      fromC: move.fromC,
      toR: move.toR,
      toC: move.toC,
      piece: movingPiece
    };

    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const tag = movingPiece ? movingPiece[1] : '';
    const notation = `${tag}${files[move.fromC]}${8 - move.fromR}${targetPiece ? 'x' : '-'}${files[move.toC]}${8 - move.toR}`;
    game.history.push(notation);

    game.selected = null;
    game.legalMoves = [];
    game.turn = game.turn === 'w' ? 'b' : 'w';

    playSound(targetPiece ? 'capture' : 'move');

    const status = evaluateGameEnd();
    renderAll();

    if (!status.ended) {
      maybeTriggerBotMove();
    }
  }

  function undoMove() {
    if (!game || game.gameOver || !game.snapshots.length) return;
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }

    const stepsBack = (currentMode === 'ai' && game.turn === 'w' && game.snapshots.length >= 2) ? 2 : 1;
    let snap = null;
    for (let i = 0; i < stepsBack && game.snapshots.length > 0; i++) {
      snap = game.snapshots.pop();
    }
    if (!snap) return;

    game.board = snap.board.map(row => row.slice());
    game.turn = snap.turn;
    game.lastMove = snap.lastMove ? { ...snap.lastMove } : null;
    game.history = snap.history.slice();
    game.captured = { w: snap.captured.w.slice(), b: snap.captured.b.slice() };
    game.selected = null;
    game.legalMoves = [];
    game.hintMove = null;

    playSound('select');
    renderAll();
    maybeTriggerBotMove();
  }

  function evaluateGameEnd() {
    if (typeof ChessEngine !== 'undefined' && typeof ChessEngine.getGameStatus === 'function') {
      const st = ChessEngine.getGameStatus(game.board, game.turn, game.lastMove);
      if (st && st.isOver) {
        finishGame(st.winner || null, st.reason || 'Game over');
        return { ended: true };
      }
    }

    let hasWhiteKing = false;
    let hasBlackKing = false;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (game.board[r][c] === 'wK') hasWhiteKing = true;
        if (game.board[r][c] === 'bK') hasBlackKing = true;
      }
    }
    if (!hasWhiteKing) {
      finishGame('b', 'Checkmate / King captured');
      return { ended: true };
    }
    if (!hasBlackKing) {
      finishGame('w', 'Checkmate / King captured');
      return { ended: true };
    }
    return { ended: false };
  }

  function finishGame(winnerColor, reason) {
    if (!game || game.gameOver) return;
    game.gameOver = true;
    game.winner = winnerColor;
    game.reason = reason;
    stopClock();
    playSound('end');

    const rewardCoins = winnerColor === 'w' ? 100 : 25;
    if (typeof State !== 'undefined' && typeof State.addCoins === 'function') {
      State.addCoins(rewardCoins);
    }

    const crownEl = document.getElementById('resultCrown');
    const titleEl = document.getElementById('resultTitle');
    const subEl = document.getElementById('resultSub');
    const rewEl = document.getElementById('resultRewards');

    if (crownEl) crownEl.textContent = winnerColor === 'w' ? '👑' : winnerColor === 'b' ? '🤖' : '🤝';
    if (titleEl) titleEl.textContent = winnerColor === 'w' ? 'VICTORY!' : winnerColor === 'b' ? 'DEFEAT!' : 'DRAW!';
    if (subEl) subEl.textContent = reason || 'Match completed';
    if (rewEl) rewEl.textContent = `+${rewardCoins} Coins`;

    syncHeader();
    openModal('resultModal');
  }

  function handleResultContinue() {
    closeModal('resultModal');
    createFreshGame(matchConfig);
  }

  function maybeTriggerBotMove() {
    if (!game || game.gameOver || currentMode !== 'ai' || game.turn !== 'b') return;

    aiTimer = setTimeout(() => {
      if (!game || game.gameOver || game.turn !== 'b') return;

      let chosen = null;
      if (typeof ChessAI !== 'undefined' && typeof ChessAI.chooseMove === 'function') {
        chosen = ChessAI.chooseMove(game.board, 'b', game.lastMove, matchConfig.diff);
      }

      if (!chosen) {
        const allMoves = [];
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = game.board[r][c];
            if (p && p[0] === 'b') {
              getLegalMovesForSquare(r, c).forEach(m => allMoves.push(m));
            }
          }
        }
        if (allMoves.length > 0) {
          chosen = allMoves[Math.floor(Math.random() * allMoves.length)];
        }
      }

      if (!chosen) {
        finishGame('w', 'No legal moves for Black');
        renderAll();
        return;
      }

      if (isPromotionMove(chosen) && !chosen.promotion) {
        chosen.promotion = 'bQ';
      }
      executeMove(chosen);
    }, 420);
  }

  function useHint() {
    if (!game || game.gameOver) return;
    const allMoves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = game.board[r][c];
        if (p && p[0] === game.turn) {
          getLegalMovesForSquare(r, c).forEach(m => allMoves.push(m));
        }
      }
    }
    if (!allMoves.length) return;
    const capMove = allMoves.find(m => m.captured);
    game.hintMove = capMove || allMoves[Math.floor(Math.random() * allMoves.length)];
    game.selected = { r: game.hintMove.fromR, c: game.hintMove.fromC };
    game.legalMoves = getLegalMovesForSquare(game.hintMove.fromR, game.hintMove.fromC);
    playSound('select');
    renderBoard();
  }

  function renderBoard() {
    const boardEl = document.getElementById('chessBoard');
    if (!boardEl || !game || !Array.isArray(game.board)) return;

    const d = (typeof State !== 'undefined' && typeof State.get === 'function')
      ? State.get()
      : { boardTheme: 'wood', skin: 'classic' };

    boardEl.className = `chess-board theme-${d.boardTheme || 'wood'} skin-${d.skin || 'classic'}`;
    boardEl.innerHTML = '';

    const wInCheck = (typeof ChessEngine !== 'undefined' && typeof ChessEngine.isInCheck === 'function')
      ? ChessEngine.isInCheck(game.board, 'w')
      : false;
    const bInCheck = (typeof ChessEngine !== 'undefined' && typeof ChessEngine.isInCheck === 'function')
      ? ChessEngine.isInCheck(game.board, 'b')
      : false;

    const glyphs = (typeof ChessEngine !== 'undefined' && ChessEngine.GLYPHS) || {
      wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
      bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
    };

    const legalList = Array.isArray(game.legalMoves) ? game.legalMoves : [];

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('div');
        const isLight = (r + c) % 2 === 0;
        sq.className = 'sq ' + (isLight ? 'light' : 'dark');
        sq.style.pointerEvents = 'auto';

        const piece = game.board[r][c];
        if (piece) {
          const pSpan = document.createElement('span');
          pSpan.className = 'piece ' + piece[0];
          pSpan.textContent = glyphs[piece] || '';
          pSpan.style.pointerEvents = 'none';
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

        const legalMatch = legalList.find(m => m.toR === r && m.toC === c);
        if (legalMatch) {
          const ind = document.createElement('span');
          ind.className = legalMatch.captured || legalMatch.enPassant ? 'move-capture-ring' : 'move-dot';
          ind.style.pointerEvents = 'none';
          sq.appendChild(ind);
        }

        sq.addEventListener('click', (e) => {
          e.stopPropagation();
          handleSquareClick(r, c);
        });
        boardEl.appendChild(sq);
      }
    }
  }

  function renderHistory() {
    const histEl = document.getElementById('moveHistoryList');
    if (!histEl || !game) return;
    if (!game.history.length) {
      histEl.textContent = 'Game started...';
      return;
    }
    histEl.innerHTML = game.history
      .map((mv, idx) => `<span>${Math.floor(idx / 2) + 1}${idx % 2 === 0 ? '.' : '...'} ${mv}</span>`)
      .join('');
    histEl.scrollLeft = histEl.scrollWidth;
  }

  function renderCaptured() {
    const wCapEl = document.getElementById('capturedByWhite');
    const bCapEl = document.getElementById('capturedByBlack');
    const glyphs = (typeof ChessEngine !== 'undefined' && ChessEngine.GLYPHS) || {};
    if (wCapEl && game) {
      wCapEl.textContent = game.captured.w.map(p => glyphs[p] || p).join(' ');
    }
    if (bCapEl && game) {
      bCapEl.textContent = game.captured.b.map(p => glyphs[p] || p).join(' ');
    }
  }

  function syncHeader() {
    if (typeof State === 'undefined' || typeof State.get !== 'function') return;
    const d = State.get();
    const coinEl = document.getElementById('hdrCoins');
    if (coinEl && typeof d.coins !== 'undefined') coinEl.textContent = Number(d.coins).toLocaleString();
    const nameEl = document.getElementById('hdrName');
    if (nameEl && d.name) nameEl.textContent = d.name;
    const avEl = document.getElementById('hdrAvatar');
    if (avEl && d.avatar) avEl.textContent = d.avatar;
    const sndBtn = document.getElementById('soundToggleBtn');
    if (sndBtn) sndBtn.textContent = d.sound === false ? '🔇' : '🔊';
  }

  function toggleSound() {
    if (typeof State !== 'undefined' && typeof State.get === 'function') {
      const d = State.get();
      d.sound = d.sound === false ? true : false;
      if (typeof State.save === 'function') State.save();
    }
    syncHeader();
  }

  function saveProfileDetails() {
    if (typeof State === 'undefined' || typeof State.get !== 'function') return;
    const d = State.get();
    const nameInp = document.getElementById('playerNameInput');
    if (nameInp && nameInp.value.trim()) d.name = nameInp.value.trim();
    if (typeof State.save === 'function') State.save();
    syncHeader();
    updateMatchLabels();
    closeModal('profileModal');
  }

  function switchRulesTab(tabName) {
    const isKing = tabName === 'king';
    const stdBtn = document.getElementById('tabStdRules');
    const kingBtn = document.getElementById('tabKingRules');
    const bodyEl = document.getElementById('rulesContent');
    if (stdBtn) stdBtn.classList.toggle('active', !isKing);
    if (kingBtn) kingBtn.classList.toggle('active', isKing);
    if (bodyEl) {
      bodyEl.innerHTML = isKing
        ? '<p>Win matches and tournaments to earn Royal Coins, unlock piece skins & battlegrounds, and climb the leaderboard.</p>'
        : '<p>Move pieces legally, protect your King, promote pawns reaching the last rank, and checkmate your opponent.</p>';
    }
  }

  function populateStaticUIs() {
    const chatGrid = document.getElementById('quickChatGrid');
    if (chatGrid) {
      chatGrid.innerHTML = QUICK_CHATS.map(msg =>
        `<button type="button" class="ctrl-btn" onclick="App.sendQuickChat('${msg.replace(/'/g, "\\'")}')">${msg}</button>`
      ).join('');
    }

    const promoGrid = document.getElementById('promoChoices');
    if (promoGrid) {
      promoGrid.innerHTML = PROMO_PIECES.map(code =>
        `<button type="button" class="promo-btn" onclick="App.selectPromotion('w${code}')">${code === 'Q' ? '♕' : code === 'R' ? '♖' : code === 'B' ? '♗' : '♘'}</button>`
      ).join('');
    }

    document.querySelectorAll('#modeSelector .sel-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#modeSelector .sel-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        matchConfig.mode = btn.dataset.val || 'ai';
        const diffRow = document.getElementById('difficultyRow');
        if (diffRow) diffRow.style.display = matchConfig.mode === 'ai' ? '' : 'none';
      });
    });

    document.querySelectorAll('#diffSelector .sel-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#diffSelector .sel-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        matchConfig.diff = Number(btn.dataset.val) || 2;
      });
    });

    document.querySelectorAll('#timeSelector .sel-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#timeSelector .sel-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        matchConfig.time = Number(btn.dataset.val) || 0;
      });
    });

    document.querySelectorAll('#stakeSelector .sel-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#stakeSelector .sel-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        matchConfig.stake = Number(btn.dataset.val) || 0;
      });
    });

    switchRulesTab('std');
  }

  function sendQuickChat(text) {
    const el = document.getElementById('myBubble');
    if (el) el.textContent = text;
    closeModal('chatModal');
  }

  function sendCustomChat(e) {
    if (e) e.preventDefault();
    const inp = document.getElementById('customChatInput');
    const val = inp && inp.value.trim();
    if (!val) return;
    if (inp) inp.value = '';
    sendQuickChat(val);
  }

  function renderAll() {
    renderBoard();
    renderClocks(Number(matchConfig.time) <= 0);
    renderHistory();
    renderCaptured();
    syncHeader();
  }

  function playSound(type) {
    if (typeof AudioFX !== 'undefined' && typeof AudioFX.play === 'function') {
      AudioFX.play(type);
    }
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach(el => el.classList.remove('open'));
  }

  function isAnyModalOpen() {
    return Boolean(document.querySelector('.modal-backdrop.open'));
  }

  function init() {
    populateStaticUIs();
    showScreen('lobbyScreen');
    createFreshGame(matchConfig);
  }

  window.addEventListener('DOMContentLoaded', init);

  return {
    init,
    createFreshGame,
    startStandardMatch,
    confirmQuit,
    handleSquareClick,
    selectPromotion,
    handleResultContinue,
    undoMove,
    useHint,
    toggleSound,
    saveProfileDetails,
    switchRulesTab,
    sendQuickChat,
    sendCustomChat,
    renderBoard,
    renderAll,
    syncHeader,
    openModal,
    closeModal,
    closeAllModals
  };
})();
