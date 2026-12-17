let pendingPromotion = null;

function needsPromotion(fromSq, toSq) {
  const piece = game.get(fromSq);
  if (!piece || piece.type !== 'p') return false;
  const targetRank = toSq[1];
  return (piece.color === 'w' && targetRank === '8') || (piece.color === 'b' && targetRank === '1');
}

function openPromotionModal(fromSq, toSq) {
  pendingPromotion = { from: fromSq, to: toSq };
  const modal = document.getElementById('modal-promotion');
  if (modal) modal.classList.remove('hidden');
}

function selectPromotionPiece(pieceCode) {
  const modal = document.getElementById('modal-promotion');
  if (modal) modal.classList.add('hidden');
  if (!pendingPromotion) return;

  const { from, to } = pendingPromotion;
  pendingPromotion = null;
  executeMove(from, to, pieceCode || 'q');
}