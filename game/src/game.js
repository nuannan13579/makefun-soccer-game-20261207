// Ember Strikers — the match: phases, scoring, clock, stamina and player control.
import {
  BALL_RADIUS, BASE_SPEED, DIFFICULTIES, FORMATIONS, MATCH_SECONDS, PITCH,
  PLAYER_RADIUS, SPRINT_MULTIPLIER, STAMINA_DRAIN, STAMINA_REGEN, TEAMS,
} from './config.js';
import { Ball, Player, dist, dribbleBall, nearestPlayer } from './physics.js';
import { updateAiPlayer } from './ai.js';

export class Match {
  constructor(sound) {
    this.sound = sound;
    this.difficulty = 'pro';
    this.phase = 'title'; // title | countdown | play | goal | fulltime | paused
    this.phaseTimer = 0;
    this.clock = MATCH_SECONDS;
    this.time = 0;
    this.score = { home: 0, away: 0 };
    this.stats = { shotsHome: 0, shotsAway: 0, passes: 0 };
    this.ball = new Ball();
    this.homePlayers = [];
    this.awayPlayers = [];
    this.particles = [];
    this.crowdEnergy = 0;
    this.lastGoalTeam = null;
    this.goalAnim = 0;
    this.muted = false;
    this.controlled = null;
    this._buildSquads();
  }

  get difficultyLabel() { return DIFFICULTIES[this.difficulty].label; }

  _buildSquads() {
    this.homePlayers = FORMATIONS.home.map((f, i) => {
      const x = PITCH.left + f.x * (PITCH.right - PITCH.left);
      const y = PITCH.top + f.y * (PITCH.bottom - PITCH.top);
      return new Player(TEAMS.home, f.role, x, y, i + 1);
    });
    this.awayPlayers = FORMATIONS.away.map((f, i) => {
      const x = PITCH.left + f.x * (PITCH.right - PITCH.left);
      const y = PITCH.top + f.y * (PITCH.bottom - PITCH.top);
      return new Player(TEAMS.away, f.role, x, y, i + 6);
    });
  }

  startMatch() {
    this.score = { home: 0, away: 0 };
    this.stats = { shotsHome: 0, shotsAway: 0, passes: 0 };
    this.clock = MATCH_SECONDS;
    this.crowdEnergy = 0.1;
    this.lastGoalTeam = null;
    this.particles = [];
    this._resetPositions('home');
    this.phase = 'countdown';
    this.phaseTimer = 3;
    this.sound.ensure();
    this.sound.whistle(1);
  }

  _resetPositions(kickoffTeam) {
    for (const p of [...this.homePlayers, ...this.awayPlayers]) p.resetToHome();
    this.ball.reset();
    // Kick-off: the ball sits at the centre spot for the kicking team.
    this.ball.lastTouch = kickoffTeam;
    this._pickControlled();
  }

  _pickControlled() {
    const nearest = nearestPlayer(this.homePlayers, this.ball.x, this.ball.y);
    for (const p of this.homePlayers) p.controlled = false;
    if (nearest) {
      nearest.controlled = true;
      this.controlled = nearest;
    }
  }

  _switchControlledIfNeeded() {
    // The ring follows the Fox closest to the ball whenever the ball changes hands.
    if (!this.controlled) { this._pickControlled(); return; }
    const nearest = nearestPlayer(this.homePlayers, this.ball.x, this.ball.y);
    const dControlled = dist(this.controlled.x, this.controlled.y, this.ball.x, this.ball.y);
    const dNearest = nearest ? dist(nearest.x, nearest.y, this.ball.x, this.ball.y) : Infinity;
    if (nearest && nearest !== this.controlled && dNearest + 26 < dControlled) {
      this.controlled.controlled = false;
      nearest.controlled = true;
      this.controlled = nearest;
    }
  }

  onKick(player, power) {
    this.sound.ensure();
    this.sound.kick(Math.min(1, power / 700));
    if (player.team.key === 'home') this.stats.shotsHome += power > 500 ? 1 : 0;
    else this.stats.shotsAway += power > 500 ? 1 : 0;
  }

  _spawnConfetti(x, y, color) {
    for (let i = 0; i < 90; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 420,
        vy: -Math.random() * 380 - 60,
        size: 3 + Math.random() * 5,
        color: ['#ffd23e', '#ff7a1a', '#ffffff', color][Math.floor(Math.random() * 4)],
        life: 1.4 + Math.random() * 0.8,
        maxLife: 2.2,
      });
    }
  }

  _goal(scorer) {
    this.score[scorer === 'home' ? 'home' : 'away'] += 1;
    this.lastGoalTeam = scorer;
    this.goalAnim = 0;
    this.phase = 'goal';
    this.phaseTimer = 2.6;
    this.crowdEnergy = 1;
    const gx = scorer === 'home' ? PITCH.right : PITCH.left;
    this._spawnConfetti(gx, (PITCH.top + PITCH.bottom) / 2, scorer === 'home' ? '#ff7a1a' : '#2b7fff');
    this.sound.ensure();
    if (scorer === 'home') this.sound.goalCheer();
    else this.sound.concedeGroan();
  }

  _fullTime() {
    this.phase = 'fulltime';
    this.phaseTimer = 0;
    this.sound.ensure();
    this.sound.fullTime();
    this.crowdEnergy = this.score.home > this.score.away ? 0.8 : 0.25;
  }

  // Particles always animate, even on menus.
  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 500 * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
  }

  update(dt, input) {
    this.time += dt;
    this.crowdEnergy = Math.max(0, this.crowdEnergy - dt * 0.25);
    this.updateParticles(dt);

    if (this.phase === 'title') { this._updateTitle(input); return; }
    if (this.phase === 'paused') {
      if (input.wasPressed('p', 'P', 'Escape')) { this.phase = 'play'; this.sound.click(); }
      return;
    }
    if (this.phase === 'countdown') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.phase = 'play';
      return;
    }
    if (this.phase === 'goal') {
      this.goalAnim = Math.min(1, this.goalAnim + dt * 1.4);
      this.phaseTimer -= dt;
      this.ball.update(dt);
      if (this.phaseTimer <= 0) {
        this._resetPositions(this.lastGoalTeam === 'home' ? 'away' : 'home');
        this.phase = 'countdown';
        this.phaseTimer = 2;
      }
      return;
    }
    if (this.phase === 'fulltime') {
      if (input.wasPressed('r', 'R', 'Enter')) { this.startMatch(); return; }
      const click = input.consumeClick();
      if (click && click.x > 380 && click.x < 580 && click.y > 420 && click.y < 474) this.startMatch();
      return;
    }
    if (this.phase !== 'play') return;

    // ---- play ----
    this.clock -= dt;
    if (this.clock <= 0) { this.clock = 0; this._fullTime(); return; }
    if (input.wasPressed('p', 'P', 'Escape')) { this.phase = 'paused'; this.sound.click(); return; }
    if (input.wasPressed('m', 'M')) { this.muted = this.sound.toggleMute(); }

    this._updateControlled(input, dt);
    for (const p of this.awayPlayers) updateAiPlayer(p, this, dt);
    for (const p of this.homePlayers) {
      if (p !== this.controlled) updateAiPlayer(p, this, dt);
    }
    const all = [...this.homePlayers, ...this.awayPlayers];
    for (const p of all) p.integrate(dt);
    for (const p of all) p.separate(all);
    // Dribbling: whoever is closest to a slow ball carries it.
    const carrier = nearestPlayer(all, this.ball.x, this.ball.y);
    if (carrier) dribbleBall(carrier, this.ball, dt);
    this.ball.update(dt);
    this._switchControlledIfNeeded();
    const scorer = this.ball.crossedLine();
    if (scorer) this._goal(scorer);
  }

  _updateTitle(input) {
    if (input.wasPressed('1')) { this.difficulty = 'rookie'; this.sound.ensure(); this.sound.click(); }
    if (input.wasPressed('2')) { this.difficulty = 'pro'; this.sound.ensure(); this.sound.click(); }
    if (input.wasPressed('3')) { this.difficulty = 'legend'; this.sound.ensure(); this.sound.click(); }
    if (input.wasPressed('Enter', ' ')) { this.startMatch(); return; }
    const click = input.consumeClick();
    if (!click) return;
    const diffs = ['rookie', 'pro', 'legend'];
    for (let i = 0; i < 3; i++) {
      const x = 300 + i * 180;
      if (click.x > x - 75 && click.x < x + 75 && click.y > 274 && click.y < 326) {
        this.difficulty = diffs[i];
        this.sound.ensure();
        this.sound.click();
        return;
      }
    }
    if (click.x > 380 && click.x < 580 && click.y > 380 && click.y < 434) this.startMatch();
  }

  _updateControlled(input, dt) {
    const p = this.controlled;
    if (!p) return;
    const mv = input.moveVector();
    const sprinting = input.down('Shift') && p.stamina > 1 && (mv.x !== 0 || mv.y !== 0);
    p.sprinting = sprinting;
    if (sprinting) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
    else p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt);
    const speed = BASE_SPEED * (sprinting ? SPRINT_MULTIPLIER : 1);
    p.moveVector(mv.x * speed, mv.y * speed, dt);
    if (mv.x !== 0 || mv.y !== 0) p.face = Math.atan2(mv.y, mv.x);

    const nearBall = dist(p.x, p.y, this.ball.x, this.ball.y) < PLAYER_RADIUS + BALL_RADIUS + 10;
    const ballSlow = Math.hypot(this.ball.vx, this.ball.vy) < 420;
    const haveBall = nearBall && ballSlow && this.ball.lastTouch === 'home';

    // Pass: to the team-mate best placed up the pitch.
    if (input.wasPressed(' ', 'j', 'J') && haveBall && p.kickCooldown <= 0) {
      const mates = this.homePlayers.filter((m) => m !== p && m.role !== 'GK');
      let best = null;
      let bestScore = -Infinity;
      for (const m of mates) {
        const forward = (m.x - p.x) * TEAMS.home.attacks;
        const d = dist(p.x, p.y, m.x, m.y);
        const s = forward * 1.4 - d * 0.4;
        if (s > bestScore) { bestScore = s; best = m; }
      }
      if (best) {
        const lead = 0.25;
        const aimX = best.x + best.vx * lead;
        const aimY = best.y + best.vy * lead;
        const d = dist(p.x, p.y, aimX, aimY);
        const power = Math.min(620, 300 + d * 1.1);
        this.ball.kick(Math.atan2(aimY - this.ball.y, aimX - this.ball.x), power, 'home');
        p.kickCooldown = 0.45;
        this.stats.passes += 1;
        this.sound.ensure();
        this.sound.pass();
      }
    }

    // Shoot: K, or click anywhere on the pitch to aim there.
    const click = input.consumeClick();
    let shootAngle = null;
    let shootPower = 0;
    if (input.wasPressed('k', 'K') && haveBall && p.kickCooldown <= 0) {
      const goalY = (PITCH.goalTop + PITCH.goalBottom) / 2 + (Math.random() - 0.5) * 60;
      shootAngle = Math.atan2(goalY - this.ball.y, PITCH.right - this.ball.x);
      shootPower = 640;
    } else if (click && haveBall && p.kickCooldown <= 0) {
      shootAngle = Math.atan2(click.y - this.ball.y, click.x - this.ball.x);
      const d = dist(this.ball.x, this.ball.y, click.x, click.y);
      shootPower = Math.min(760, 380 + d * 0.9);
    }
    if (shootAngle !== null) {
      this.ball.kick(shootAngle, shootPower, 'home');
      p.kickCooldown = 0.7;
      this.stats.shotsHome += 1;
      this.onKick(p, shootPower);
    }

    // Loose-ball tackle: nudge a slow ball away from a nearby opponent.
    if (!haveBall && nearBall && ballSlow && p.kickCooldown <= 0 && this.ball.lastTouch === 'away') {
      const mate = nearestPlayer(this.homePlayers.filter((m) => m !== p), p.x, p.y);
      if (mate) {
        this.ball.kick(Math.atan2(mate.y - this.ball.y, mate.x - this.ball.x), 360, 'home');
        p.kickCooldown = 0.6;
        this.sound.ensure();
        this.sound.kick(0.5);
      }
    }
  }
}
