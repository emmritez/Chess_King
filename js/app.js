const App = (() => {
  const DEFAULT_CLOCK = 180; // 3 minutes per side

  let game = null;
  let clocks = { w: DEFAULT_CLOCK, b: DEFAULT_CLOCK };
  let clockInterval = null;
  let aiTimer = null;
  let pendingPromoMove = null;
  let currentMode = 'bot'; // 'bot' | 'pvp' | 'tournament'

  function createFreshGame(mode = currentMode) {
    currentMode = mode;
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }

    game = {
      board: typeof ChessEngine !== 'undefined' && ChessEngine.createInitialBoard
        ? ChessEngine.createInitialBoard()
        : createFallbackBoard(),
      turn: 'w',
      selected: null,
      legalMoves: [],
      lastMove: null,
      hintMove: null,
      history: [],
      captured: { w: [], b: [] },
      gameOver: false,
      winner: null,
      reason: ''
    };

    clocks = { w: DEFAULT_CLOCK, b: DEFAULT_CLOCK };
    pendingPromoMove = null;
    renderAll();
    startClock();
    maybeTriggerBotMove();
  }

  function startStandardMatch(mode = 'bot') {
    closeAllModals();
    createFreshGame(mode);
  }

  function startTournamentMatch() {
    closeAllModals();
    createFreshGame('tournament');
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

  function startClock() {
    stopClock();
    clockInterval = setInterval(() => {
      if (!game || game.gameOver) return;
      if (isAnyModalOpen()) return;

      const activeColor = game.turn;
      clocks[activeColor] = Math.max(0, clocks[activeColor] - 1);
      renderClocks();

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

  function renderClocks() {
    const wEl = document.getElementById('whiteClock');
    const bEl = document.getElementById('blackClock');
    if (wEl) {
      wEl.textContent = formatClock(clocks.w);
      wEl.classList.toggle('active-turn', game && game.turn === 'w' && !game.gameOver);
      wEl.classList.toggle('danger', clocks.w <= 20);
    }
    if (bEl) {
      bEl.textContent = formatClock(clocks.b);
      bEl.classList.toggle('active-turn', game && game.turn === 'b' && !game.gameOver);
      bEl.classList.toggle('danger', clocks.b <= 20);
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
    if (!game || game.gameOver) return;
    if (isAnyModalOpen()) return;
    if (currentMode === 'bot' && game.turn === 'b') return;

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

    const notation = formatMoveNotation(move, movingPiece, Boolean(targetPiece));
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

  function formatMoveNotation(move, piece, isCapture) {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const fromSq = `${files[move.fromC]}${8 - move.fromR}`;
    const toSq = `${files[move.toC]}${8 - move.toR}`;
    const tag = piece ? piece[1] : '';
    return `${tag}${fromSq}${isCapture ? 'x' : '-'}${toSq}`;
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

    if (typeof State !== 'undefined' && typeof State.recordMatchResult === 'function') {
      State.recordMatchResult(winnerColor, currentMode);
    }

    if (winnerColor === 'w' && typeof State !== 'undefined' && typeof State.addCoins === 'function') {
      State.addCoins(100);
    } else if (typeof State !== 'undefined' && typeof State.addCoins === 'function') {
      State.addCoins(25);
    }

    const crownEl = document.getElementById('resultCrown');
    const titleEl = document.getElementById('resultTitle');
    const subEl = document.getElementById('resultSubtitle');
    const rewardEl = document.getElementById('resultReward');

    if (crownEl) crownEl.textContent = winnerColor === 'w' ? '👑' : winnerColor === 'b' ? '🤖' : '🤝';
    if (titleEl) {
      titleEl.textContent = winnerColor === 'w'
        ? 'VICTORY!'
        : winnerColor === 'b'
          ? 'DEFEAT!'
          : 'DRAW!';
    }
    if (subEl) subEl.textContent = reason || 'Match completed';
    if (rewardEl) {
      rewardEl.textContent = winnerColor === 'w' ? '+100 Royal Coins' : '+25 Participation Coins';
    }

    syncHeader();
    openModal('resultModal');
  }

  function maybeTriggerBotMove() {
    if (!game || game.gameOver || currentMode !== 'bot' || game.turn !== 'b') return;

    aiTimer = setTimeout(() => {
      if (!game || game.gameOver || game.turn !== 'b') return;

      let chosen = null;
      if (typeof ChessAI !== 'undefined' && typeof ChessAI.chooseMove === 'function') {
        chosen = ChessAI.chooseMove(game.board, 'b', game.lastMove);
      }

      if (!chosen) {
        const allMoves = [];
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const p = game.board[r][c];
            if (p && p[0] === 'b') {
              const mList = getLegalMovesForSquare(r, c);
              mList.forEach(m => allMoves.push(m));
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
    }, 450);
  }

  function requestHint() {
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

  function resignMatch() {
    if (!game || game.gameOver) return;
    const loser = game.turn;
    finishGame(loser === 'w' ? 'b' : 'w', `${loser === 'w' ? 'White' : 'Black'} resigned`);
    renderAll();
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
    const histEl = document.getElementById('moveHistory');
    if (!histEl || !game) return;
    if (!game.history.length) {
      histEl.textContent = 'No moves yet';
      return;
    }
    histEl.innerHTML = game.history
      .map((mv, idx) => `<span>${Math.floor(idx / 2) + 1}${idx % 2 === 0 ? '.' : '...'} ${mv}</span>`)
      .join('');
    histEl.scrollLeft = histEl.scrollWidth;
  }

  function renderCaptured() {
    const wCapEl = document.getElementById('whiteCaptured');
    const bCapEl = document.getElementById('blackCaptured');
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
    const coinEl = document.getElementById('headerCoins') || document.getElementById('coinCount');
    if (coinEl && typeof d.coins !== 'undefined') {
      coinEl.textContent = Number(d.coins).toLocaleString();
    }
    const nameEl = document.getElementById('headerPlayerName') || document.getElementById('playerNameDisplay');
    if (nameEl && d.name) {
      nameEl.textContent = d.name;
    }
  }

  function saveProfileDetails() {
    if (typeof State === 'undefined' || typeof State.get !== 'function') return;
    const d = State.get();
    const nameInp = document.getElementById('profileNameInput') || document.getElementById('playerNameInput');
    const bioInp = document.getElementById('profileBioInput') || document.getElementById('playerBioInput');
    const titleSel = document.getElementById('profileTitleSelect') || document.getElementById('playerTitleSelect');

    if (nameInp && nameInp.value.trim()) d.name = nameInp.value.trim();
    if (bioInp) d.bio = bioInp.value.trim();
    if (titleSel) d.title = titleSel.value;

    if (typeof State.save === 'function') State.save();
    syncHeader();
    closeModal('profileModal');
  }

  function switchRulesTab(tabName) {
    const tab = tabName === 'rules' ? 'rules' : 'guide';
    document.querySelectorAll('[data-rules-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.rulesTab === tab);
    });
    const guidePanel = document.getElementById('rulesGuidePanel');
    const rulesPanel = document.getElementById('rulesListPanel');
    if (guidePanel) guidePanel.style.display = tab === 'guide' ? 'block' : 'none';
    if (rulesPanel) rulesPanel.style.display = tab === 'rules' ? 'block' : 'none';
  }

  function renderAll() {
    renderBoard();
    renderClocks();
    renderHistory();
    renderCaptured();
    syncHeader();
  }

  function playSound(type) {
    if (typeof AudioFX !== 'undefined' && typeof AudioFX.play === 'function') {
      AudioFX.play(type);
    }
  }

  function setBoardTheme(themeName) {
    if (typeof State !== 'undefined' && typeof State.setBoardTheme === 'function') {
      State.setBoardTheme(themeName);
    } else if (typeof State !== 'undefined' && typeof State.get === 'function') {
      State.get().boardTheme = themeName;
      if (typeof State.save === 'function') State.save();
    }
    renderBoard();
  }

  function setSkin(skinName) {
    if (typeof State !== 'undefined' && typeof State.setSkin === 'function') {
      State.setSkin(skinName);
    } else if (typeof State !== 'undefined' && typeof State.get === 'function') {
      State.get().skin = skinName;
      if (typeof State.save === 'function') State.save();
    }
    renderBoard();
  }

  function openShop() { openModal('shopModal'); }
  function openDaily() { openModal('dailyModal'); }
  function openWheel() { openModal('wheelModal'); }
  function openProfile() { openModal('profileModal'); }
  function openLeaderboard() { openModal('leaderboardModal'); }
  function openChat() { openModal('chatModal'); }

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
    createFreshGame(currentMode);
  }

  window.addEventListener('DOMContentLoaded', init);

  return {
    init,
    createFreshGame,
    startStandardMatch,
    startTournamentMatch,
    handleSquareClick,
    selectPromotion,
    requestHint,
    resignMatch,
    renderBoard,
    renderAll,
    syncHeader,
    saveProfileDetails,
    switchRulesTab,
    setBoardTheme,
    setSkin,
    openShop,
    openDaily,
    openWheel,
    openProfile,
    openLeaderboard,
    openChat,
    openModal,
    closeModal,
    closeAllModals
  };
})();
