function renderMoveHistory() {
  const listEl = document.getElementById('move-history-list');
  if (!listEl) return;

  const history = game.history();
  if (!history.length) {
    listEl.innerHTML = '<span class="muted-note">No moves yet</span>';
    return;
  }

  let html = '';
  for (let i = 0; i < history.length; i += 2) {
    const moveNum = Math.floor(i / 2) + 1;
    const whiteMove = history[i] || '';
    const blackMove = history[i + 1] || '';
    html += `<div class="move-pair"><strong>${moveNum}.</strong> ${whiteMove} ${blackMove}</div>`;
  }
  listEl.innerHTML = html;
  listEl.scrollTop = listEl.scrollHeight;
}

function getGamePGN() {
  return game.pgn({ max_width: 80, newline_char: '\n' }) || '1-0';
}

function copyPGN() {
  const pgn = getGamePGN();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(pgn).then(() => {
      alert('PGN copied to clipboard!');
    }).catch(() => fallbackCopyPGN(pgn));
  } else {
    fallbackCopyPGN(pgn);
  }
}

function fallbackCopyPGN(pgn) {
  const temp = document.createElement('textarea');
  temp.value = pgn;
  document.body.appendChild(temp);
  temp.select();
  document.execCommand('copy');
  document.body.removeChild(temp);
  alert('PGN copied!');
}

function downloadPGN() {
  const pgn = getGamePGN();
  const blob = new Blob([pgn], { type: 'application/x-chess-pgn;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chess-king-${Date.now()}.pgn`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}