let soundEnabled = true;
const AudioContextClass = window.AudioContext || window.webkitAudioContext;
const audioCtx = AudioContextClass ? new AudioContextClass() : null;

function toggleSound() {
  soundEnabled = !soundEnabled;
  document.getElementById('btn-sound').textContent = soundEnabled ? '🔊' : '🔇';
}

function playTone(freq, duration, type = 'sine') {
  if (!soundEnabled || !audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

const SFX = {
  move: () => playTone(320, 0.08, 'triangle'),
  capture: () => playTone(180, 0.14, 'sawtooth'),
  check: () => playTone(520, 0.25, 'square'),
  gameOver: () => {
    playTone(440, 0.15);
    setTimeout(() => playTone(554, 0.15), 150);
    setTimeout(() => playTone(659, 0.3), 300);
  }
};