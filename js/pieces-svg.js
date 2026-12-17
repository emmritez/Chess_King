const PIECE_STYLES = {
  neo3d: {
    label: '3D Neo-Classic',
    wFill: 'url(#wNeoGrad)',
    wStroke: '#1e293b',
    bFill: 'url(#bNeoGrad)',
    bStroke: '#090d16'
  },
  glass3d: {
    label: '3D Glass',
    wFill: 'rgba(255, 255, 255, 0.72)',
    wStroke: '#e2e8f0',
    bFill: 'rgba(30, 41, 59, 0.78)',
    bStroke: '#94a3b8'
  },
  gold3d: {
    label: 'Neo-3D Gold',
    wFill: 'url(#wGoldGrad)',
    wStroke: '#78350f',
    bFill: 'url(#bObsidianGrad)',
    bStroke: '#f59e0b'
  }
};

let currentPieceStyle = localStorage.getItem('ck_piece_style') || 'neo3d';

function setPieceStyle(styleKey) {
  currentPieceStyle = PIECE_STYLES[styleKey] ? styleKey : 'neo3d';
  localStorage.setItem('ck_piece_style', currentPieceStyle);
  const sel = document.getElementById('piece-style-select');
  if (sel) sel.value = currentPieceStyle;
  if (typeof renderBoard === 'function') renderBoard();
}

function buildPieceSVG(pieceKey) {
  const isWhite = pieceKey === pieceKey.toUpperCase();
  const type = pieceKey.toLowerCase();
  const palette = PIECE_STYLES[currentPieceStyle] || PIECE_STYLES.neo3d;
  const fill = isWhite ? palette.wFill : palette.bFill;
  const stroke = isWhite ? palette.wStroke : palette.bStroke;
  const accent = isWhite ? '#ffffff' : '#cbd5e1';

  const defs = `
    <defs>
      <linearGradient id="wNeoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="65%" stop-color="#e2e8f0"/>
        <stop offset="100%" stop-color="#94a3b8"/>
      </linearGradient>
      <linearGradient id="bNeoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#475569"/>
        <stop offset="55%" stop-color="#1e293b"/>
        <stop offset="100%" stop-color="#020617"/>
      </linearGradient>
      <linearGradient id="wGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="55%" stop-color="#eab308"/>
        <stop offset="100%" stop-color="#a16207"/>
      </linearGradient>
      <linearGradient id="bObsidianGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#090d16"/>
      </linearGradient>
      <filter id="pieceShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="2.2" stdDeviation="1.4" flood-color="#000000" flood-opacity="0.45"/>
      </filter>
    </defs>
  `;

  const shapes = {
    p: `
      <circle cx="22.5" cy="13.5" r="5.2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <path d="M16.5 21.5c0-2.5 2.6-4 6-4s6 1.5 6 4c0 2.1-1.3 3.7-3.2 4.4l4.7 8.1H14l4.7-8.1c-1.9-.7-2.2-2.3-2.2-4.4z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="11.5" y="34" width="22" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
    `,
    r: `
      <rect x="12.5" y="34" width="20" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <path d="M15 34l1.5-15h12L30 34z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M13 11h4v3h3.5v-3h4v3H28v-3h4v8H13z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
    `,
    n: `
      <rect x="12" y="34" width="21" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <path d="M14.5 34c.5-7 3.5-10 7-13l-2.5-2.5c-2.5 1-4.5 0-5-2-.6-2.2 1.4-5.5 5-7.5 3.8-2.1 9.5-1 11.5 4 2 5 0 11.5-2.5 16l2 5H14.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="19.5" cy="12.5" r="1.4" fill="${accent}"/>
    `,
    b: `
      <rect x="12.5" y="34" width="20" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <path d="M22.5 8.5c-4.5 4.2-7 8.5-7 13 0 3.6 2.2 6.2 4.5 7.5L17.5 34h10l-2.5-5c2.3-1.3 4.5-3.9 4.5-7.5 0-4.5-2.5-8.8-7-13z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M22.5 14v6M19.5 17h6" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>
    `,
    q: `
      <rect x="11.5" y="34" width="22" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <path d="M13.5 34L10 15l7.5 7 5-12 5 12 7.5-7L31.5 34z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="10" cy="13" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
      <circle cx="22.5" cy="8.5" r="2.2" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
      <circle cx="35" cy="13" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
    `,
    k: `
      <rect x="11.5" y="34" width="22" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <path d="M15 34l1-12c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6l1 12H15z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M22.5 7v8M19 10.5h7" stroke="${fill}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M22.5 7v8M19 10.5h7" stroke="${stroke}" stroke-width="1.4" stroke-linecap="round"/>
    `
  };

  return `<svg viewBox="0 0 45 45" style="filter:url(#pieceShadow)">${defs}${shapes[type] || shapes.p}</svg>`;
}

document.addEventListener('DOMContentLoaded', () => {
  const sel = document.getElementById('piece-style-select');
  if (sel) sel.value = currentPieceStyle;
});