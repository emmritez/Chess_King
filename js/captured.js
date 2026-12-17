const CAPTURE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const CAPTURE_ICONS = {
  p: '♟', n: '♞', b: '♝', r: '♜', q: '♛',
  P: '♙', N: '♘', B: '♗', R: '♖', Q: '♕'
};

function updateCapturedDisplay() {
  const topCapEl = document.getElementById('captured-top');
  const botCapEl = document.getElementById('captured-bottom');
  if (!topCapEl || !botCapEl) return;

  const verboseMoves = game.history({ verbose: true });
  const capturedByWhite = []; // black pieces taken by white
  const capturedByBlack = []; // white pieces taken by black

  let whitePoints = 0;
  let blackPoints = 0;

  verboseMoves.forEach(m => {
    if (m.captured) {
      if (m.color === 'w') {
        capturedByWhite.push(m.captured);
        whitePoints += CAPTURE_VALUES[m.captured] || 0;
      } else {
        capturedByBlack.push(m.captured.toUpperCase());
        blackPoints += CAPTURE_VALUES[m.captured] || 0;
      }
    }
  });

  const diff = whitePoints - blackPoints;
  const whiteAdv = diff > 0 ? ` +${diff}` : '';
  const blackAdv = diff < 0 ? ` +${Math.abs(diff)}` : '';

  const whiteText = `${capturedByWhite.map(c => CAPTURE_ICONS[c] || c).join('')}${whiteAdv}`;
  const blackText = `${capturedByBlack.map(c => CAPTURE_ICONS[c] || c).join('')}${blackAdv}`;

  const isTopWhite = boardFlipped;
  topCapEl.textContent = isTopWhite ? whiteText : blackText;
  botCapEl.textContent = isTopWhite ? blackText : whiteText;
}