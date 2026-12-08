// Ember Strikers — canvas rendering: pitch, stands, crowd, players, ball and HUD.
import { BALL_RADIUS, MATCH_SECONDS, PITCH, PLAYER_RADIUS, TEAMS } from './config.js';

const STAND_TOP = 8;
const STAND_BOTTOM = 592;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.crowd = [];
    this._seedCrowd();
  }

  _seedCrowd() {
    // A fixed crowd of dots in the stands; each has a home seat and a cheer phase.
    let s = 1234567;
    const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    const palette = ['#ffd23e', '#ff8fa3', '#9fd8ff', '#b6ff9f', '#ffffff', '#ffb347', '#d9a7ff'];
    for (let i = 0; i < 520; i++) {
      const topStand = rnd() < 0.5;
      this.crowd.push({
        x: 20 + rnd() * 920,
        y: topStand ? STAND_TOP + 6 + rnd() * 44 : STAND_BOTTOM - 50 + rnd() * 44,
        c: palette[Math.floor(rnd() * palette.length)],
        ph: rnd() * Math.PI * 2,
        r: 2.2 + rnd() * 1.8,
      });
    }
  }

  draw(match, time) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    this._drawStands(ctx, match.crowdEnergy, time);
    this._drawPitch(ctx, time);
    this._drawGoals(ctx);
    this._drawPlayers(ctx, match, time);
    this._drawBall(ctx, match.ball);
    this._drawParticles(ctx, match.particles);
    this._drawScoreboard(ctx, match);
    if (match.phase === 'title') this._drawTitle(ctx, match, time);
    if (match.phase === 'countdown') this._drawCountdown(ctx, match);
    if (match.phase === 'goal') this._drawGoalBanner(ctx, match, time);
    if (match.phase === 'fulltime') this._drawFullTime(ctx, match, time);
    if (match.phase === 'paused') this._drawPaused(ctx, match);
    this._drawHints(ctx, match);
  }

  _drawStands(ctx, energy, time) {
    ctx.fillStyle = '#101c2e';
    ctx.fillRect(0, 0, 960, 600);
    // Stands: two dark bands with a jumping crowd.
    ctx.fillStyle = '#1b2f47';
    ctx.fillRect(0, STAND_TOP, 960, 52);
    ctx.fillRect(0, STAND_BOTTOM - 52, 960, 52);
    for (const fan of this.crowd) {
      const jump = energy > 0.15 ? Math.abs(Math.sin(time * 9 + fan.ph)) * 10 * energy : 0;
      ctx.fillStyle = fan.c;
      ctx.beginPath();
      ctx.arc(fan.x, fan.y - jump, fan.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Advertising boards between stands and pitch.
    const ads = [
      ['EMBER COLA', '#ff7a1a'], ['WAVE ENERGY', '#2b7fff'], ['PIXEL BOOTS', '#ffd23e'],
      ['FOX SPORTS', '#ff8fa3'], ['AZURE AIR', '#9fd8ff'], ['GOAL! MAG', '#b6ff9f'],
    ];
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ads.forEach((ad, i) => {
      const x = 80 + i * 160;
      ctx.fillStyle = '#0d1622';
      ctx.fillRect(x - 70, 60, 140, 14);
      ctx.fillStyle = ad[1];
      ctx.fillText(ad[0], x, 67);
      ctx.fillStyle = '#0d1622';
      ctx.fillRect(x - 70, 526, 140, 14);
      ctx.fillStyle = ad[1];
      ctx.fillText(ad[0], x, 533);
    });
  }

  _drawPitch(ctx, time) {
    // Mowed stripes.
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2a8f3d';
      ctx.fillRect(PITCH.left + (i * (PITCH.right - PITCH.left)) / 12, PITCH.top, (PITCH.right - PITCH.left) / 12 + 1, PITCH.bottom - PITCH.top);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo((PITCH.left + PITCH.right) / 2, PITCH.top);
    ctx.lineTo((PITCH.left + PITCH.right) / 2, PITCH.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc((PITCH.left + PITCH.right) / 2, (PITCH.top + PITCH.bottom) / 2, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc((PITCH.left + PITCH.right) / 2, (PITCH.top + PITCH.bottom) / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes and arcs, both ends.
    for (const side of [-1, 1]) {
      const gx = side < 0 ? PITCH.left : PITCH.right;
      const dir = -side;
      ctx.strokeRect(side < 0 ? PITCH.left : PITCH.right - 118, PITCH.top + 96, 118, PITCH.bottom - PITCH.top - 192);
      ctx.strokeRect(side < 0 ? PITCH.left : PITCH.right - 52, PITCH.top + 168, 52, PITCH.bottom - PITCH.top - 336);
      ctx.beginPath();
      ctx.arc(gx + dir * 78, (PITCH.top + PITCH.bottom) / 2, 52, side < 0 ? -0.9 : Math.PI - 0.9, side < 0 ? 0.9 : Math.PI + 0.9);
      ctx.stroke();
      // Penalty spot.
      ctx.beginPath();
      ctx.arc(gx + dir * 78, (PITCH.top + PITCH.bottom) / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs (quarter circles inside the pitch).
      for (const [cx, cy, a0, a1] of [
        [PITCH.left, PITCH.top, 0, Math.PI / 2],
        [PITCH.right, PITCH.top, Math.PI / 2, Math.PI],
        [PITCH.right, PITCH.bottom, Math.PI, (Math.PI * 3) / 2],
        [PITCH.left, PITCH.bottom, (Math.PI * 3) / 2, Math.PI * 2],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 12, a0, a1);
        ctx.stroke();
      }
    }
  }

  _drawGoals(ctx) {
    for (const side of ['left', 'right']) {
      const x = side === 'left' ? PITCH.left - PITCH.goalDepth : PITCH.right;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, PITCH.goalTop, PITCH.goalDepth, PITCH.goalBottom - PITCH.goalTop);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, PITCH.goalTop, PITCH.goalDepth, PITCH.goalBottom - PITCH.goalTop);
      // Net mesh.
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const y = PITCH.goalTop + ((PITCH.goalBottom - PITCH.goalTop) * i) / 4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + PITCH.goalDepth, y); ctx.stroke();
      }
      for (let i = 1; i < 3; i++) {
        const gx = x + (PITCH.goalDepth * i) / 3;
        ctx.beginPath(); ctx.moveTo(gx, PITCH.goalTop); ctx.lineTo(gx, PITCH.goalBottom); ctx.stroke();
      }
      // Posts.
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(side === 'left' ? PITCH.left : PITCH.right, PITCH.goalTop, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(side === 'left' ? PITCH.left : PITCH.right, PITCH.goalBottom, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  _drawPlayers(ctx, match, time) {
    const all = [...match.homePlayers, ...match.awayPlayers];
    for (const p of all) {
      const bob = Math.hypot(p.vx, p.vy) > 30 ? Math.sin(time * 14 + p.number * 2) * 1.5 : 0;
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS * 0.9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // Controlled-player ring.
      if (p.controlled) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y + bob, PLAYER_RADIUS + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - PLAYER_RADIUS - 20 + Math.sin(time * 5) * 3);
        ctx.lineTo(p.x - 6, p.y - PLAYER_RADIUS - 30 + Math.sin(time * 5) * 3);
        ctx.lineTo(p.x + 6, p.y - PLAYER_RADIUS - 30 + Math.sin(time * 5) * 3);
        ctx.closePath();
        ctx.fill();
      }
      // Body: kit circle with trim ring and number.
      ctx.fillStyle = p.team.kit;
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob, PLAYER_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.team.kitTrim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob, PLAYER_RADIUS - 1.5, 0, Math.PI * 2);
      ctx.stroke();
      // Facing tick.
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + bob);
      ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER_RADIUS + 3), p.y + bob + Math.sin(p.face) * (PLAYER_RADIUS + 3));
      ctx.stroke();
      // Head.
      ctx.fillStyle = '#f2c89b';
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob - 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Number.
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(p.number), p.x, p.y + bob + 6);
      // Stamina bar under the controlled player.
      if (p.controlled) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(p.x - 16, p.y + PLAYER_RADIUS + 8, 32, 5);
        ctx.fillStyle = p.stamina > 30 ? '#7dff6a' : '#ff5a5a';
        ctx.fillRect(p.x - 15, p.y + PLAYER_RADIUS + 9, 30 * Math.max(0, p.stamina) / 100, 3);
      }
    }
  }

  _drawBall(ctx, ball) {
    // Shadow on the grass, then the ball itself, lifted by its height.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 4, BALL_RADIUS, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const y = ball.y - ball.z * 0.45;
    const scale = 1 + ball.z * 0.0012;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ball.x, y, BALL_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ball.x, y, BALL_RADIUS * scale, 0, Math.PI * 2);
    ctx.stroke();
    // Rotating pentagon patches so the ball reads at speed.
    ctx.fillStyle = '#222222';
    for (let i = 0; i < 3; i++) {
      const a = ball.spin + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(ball.x + Math.cos(a) * 3.4 * scale, y + Math.sin(a) * 3.4 * scale, 2.1 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawParticles(ctx, particles) {
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  _drawScoreboard(ctx, match) {
    const cx = 480;
    const clock = Math.max(0, Math.ceil(match.clock));
    const mm = String(Math.floor(clock / 60)).padStart(2, '0');
    const ss = String(clock % 60).padStart(2, '0');
    ctx.fillStyle = 'rgba(8,14,24,0.88)';
    ctx.fillRect(cx - 190, 4, 380, 46);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 190, 4, 380, 46);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = TEAMS.home.kit;
    ctx.fillText('FOX', cx - 140, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`${match.score.home}  -  ${match.score.away}`, cx - 62, 20);
    ctx.fillStyle = TEAMS.away.kit;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('WAV', cx + 16, 20);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px system-ui, monospace';
    ctx.fillText(`${mm}:${ss}`, cx + 108, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`Ember Foxes vs Azure Waves  ·  ${match.difficultyLabel}  ·  ${MATCH_SECONDS / 60}-min match`, cx, 40);
  }

  _drawTitle(ctx, match, time) {
    ctx.fillStyle = 'rgba(6,12,20,0.72)';
    ctx.fillRect(0, 0, 960, 600);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('EMBER STRIKERS', 480, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('A five-a-side street cup. Outscore the Azure Waves before the clock runs out.', 480, 196);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Move: WASD / Arrows    Sprint: Shift    Pass: Space    Shoot: K or click the pitch', 480, 228);
    ctx.fillText('The ring marks your player. Passes build moves; shots from range rise and dip.', 480, 252);
    // Difficulty buttons.
    const diffs = ['rookie', 'pro', 'legend'];
    diffs.forEach((key, i) => {
      const x = 300 + i * 180;
      const y = 300;
      const selected = match.difficulty === key;
      ctx.fillStyle = selected ? '#ff7a1a' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(x - 75, y - 26, 150, 52);
      ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.strokeRect(x - 75, y - 26, 150, 52);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(key.toUpperCase(), x, y - 6);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText({ rookie: 'Gentle pace', pro: 'Even contest', legend: 'Relentless press' }[key], x, y + 14);
    });
    // Start button.
    const pulse = 0.75 + Math.sin(time * 4) * 0.25;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#2f9e44';
    ctx.fillRect(380, 380, 200, 54);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(380, 380, 200, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('KICK OFF', 480, 407);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('Click KICK OFF or press Enter  ·  1 / 2 / 3 picks difficulty', 480, 462);
    ctx.fillText('Sound: M to mute  ·  Pause: P', 480, 486);
  }

  _drawCountdown(ctx, match) {
    const n = Math.ceil(match.phaseTimer);
    ctx.fillStyle = 'rgba(6,12,20,0.45)';
    ctx.fillRect(0, 0, 960, 600);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 96px system-ui, sans-serif';
    ctx.fillText(n > 0 ? String(n) : 'GO!', 480, 300);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Ember Foxes vs Azure Waves', 480, 380);
  }

  _drawGoalBanner(ctx, match, time) {
    const scorer = match.lastGoalTeam;
    const label = scorer === 'home' ? 'GOAL!  EMBER FOXES SCORE!' : 'GOAL!  AZURE WAVES SCORE!';
    const color = scorer === 'home' ? '#ff7a1a' : '#2b7fff';
    const scale = 1 + Math.sin(Math.min(1, match.goalAnim) * Math.PI) * 0.08;
    ctx.save();
    ctx.translate(480, 250);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(6,12,20,0.78)';
    ctx.fillRect(-330, -52, 660, 104);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.strokeRect(-330, -52, 660, 104);
    ctx.fillStyle = color;
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -10);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(`FOX ${match.score.home}  -  ${match.score.away} WAV`, 0, 30);
    ctx.restore();
  }

  _drawFullTime(ctx, match, time) {
    ctx.fillStyle = 'rgba(6,12,20,0.78)';
    ctx.fillRect(0, 0, 960, 600);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('FULL TIME', 480, 170);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    const outcome = match.score.home > match.score.away ? 'FOXES WIN THE CUP!' : match.score.home < match.score.away ? 'WAVES TAKE IT THIS TIME' : 'A DEAD-HEAT DRAW';
    ctx.fillText(outcome, 480, 240);
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`Ember Foxes ${match.score.home}  -  ${match.score.away} Azure Waves`, 480, 300);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`Shots: Foxes ${match.stats.shotsHome}  ·  Waves ${match.stats.shotsAway}      Passes: ${match.stats.passes}`, 480, 348);
    ctx.fillText(match.score.home > match.score.away ? 'The crowd is still singing. Run it back?' : 'Rematch? The Foxes want revenge.', 480, 382);
    ctx.fillStyle = '#2f9e44';
    ctx.fillRect(380, 420, 200, 54);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(380, 420, 200, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('REMATCH', 480, 447);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('Press R or click REMATCH', 480, 500);
  }

  _drawPaused(ctx, match) {
    ctx.fillStyle = 'rgba(6,12,20,0.6)';
    ctx.fillRect(0, 0, 960, 600);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('PAUSED', 480, 280);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P to resume', 480, 330);
  }

  _drawHints(ctx, match) {
    if (match.phase !== 'play') return;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('WASD move · Shift sprint · Space pass · K / click shoot · P pause · M mute', 12, 592);
    if (match.muted) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd23e';
      ctx.fillText('MUTED', 948, 592);
    }
  }
}
