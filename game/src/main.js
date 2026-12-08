// Ember Strikers — bootstrap: game loop, shot presets for screenshots, resize fit.
import { Match } from './game.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { PITCH } from './config.js';

const canvas = document.getElementById('game');
const sound = new SoundBank();
const match = new Match(sound);
const renderer = new Renderer(canvas);
const input = new Input(canvas);

// Deterministic presets so screenshots show real states of the game itself:
// ?shot=start (title), ?shot=play (mid-match), ?shot=goal (celebration), ?shot=end (full time).
function applyShotPreset() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  if (shot === 'start') {
    match.phase = 'title';
    match.difficulty = 'pro';
  } else if (shot === 'play') {
    match.startMatch();
    match.phase = 'play';
    match.phaseTimer = 0;
    match.clock = 72;
    match.score = { home: 1, away: 0 };
    match.stats = { shotsHome: 5, shotsAway: 3, passes: 9 };
    match.ball.x = 560; match.ball.y = 300; match.ball.vx = 120; match.ball.vy = -40;
    match.ball.lastTouch = 'home';
    match.homePlayers[3].x = 540; match.homePlayers[3].y = 316;
    match.homePlayers[4].x = 640; match.homePlayers[4].y = 240;
    match.awayPlayers[3].x = 610; match.awayPlayers[3].y = 350;
    match.awayPlayers[4].x = 700; match.awayPlayers[4].y = 280;
    match._pickControlled();
    match.crowdEnergy = 0.35;
  } else if (shot === 'goal') {
    match.startMatch();
    match.phase = 'play';
    match.clock = 61;
    match.score = { home: 1, away: 0 };
    match._goal('home');
    match.goalAnim = 0.5;
    match.ball.x = PITCH.right + 12; match.ball.y = 300; match.ball.vx = 0; match.ball.vy = 0;
  } else if (shot === 'end') {
    match.startMatch();
    match.phase = 'play';
    match.clock = 0;
    match.score = { home: 3, away: 1 };
    match.stats = { shotsHome: 11, shotsAway: 6, passes: 24 };
    match._fullTime();
  }
  // Freeze the clock in shot mode so the frame is stable for the screenshot.
  if (shot) match.shotMode = true;
}

applyShotPreset();
window.__ember = match; // debug hook for local play-testing only

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!match.shotMode) match.update(dt, input);
  else if (match.phase === 'goal') {
    match.goalAnim = Math.min(1, match.goalAnim + dt * 0.2);
    match.time += dt;
    // Let the confetti burst spread for the camera instead of freezing at spawn.
    match.updateParticles(dt * 1.5);
    match.crowdEnergy = 1;
  }
  else match.time += dt;
  renderer.draw(match, match.time / 1000 + performance.now() / 1000);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keep the canvas fitted to the window while preserving its 8:5 aspect.
function fit() {
  const scale = Math.min(window.innerWidth / 960, window.innerHeight / 600, 1.4);
  canvas.style.width = `${Math.floor(960 * scale)}px`;
  canvas.style.height = `${Math.floor(600 * scale)}px`;
}
window.addEventListener('resize', fit);
fit();
