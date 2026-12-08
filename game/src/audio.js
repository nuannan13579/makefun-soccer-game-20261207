// Ember Strikers — all sounds are synthesized live with WebAudio.
// No audio files are shipped; every effect below is an original patch.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  click() { this._tone(660, 0.07, 'triangle', 0.18); }
  kick(power = 1) {
    this._noise(0.09, 0.25 * power, 900);
    this._tone(150, 0.1, 'sine', 0.3 * power, 60);
  }
  pass() { this._tone(420, 0.08, 'triangle', 0.16, 560); }
  bounce() { this._tone(190, 0.06, 'sine', 0.12, 90); }
  whistle(blasts = 1) {
    for (let i = 0; i < blasts; i++) {
      const delay = i * 0.28;
      setTimeout(() => this._tone(2350, 0.22, 'square', 0.12), delay * 1000);
    }
  }
  goalCheer() {
    this._noise(1.6, 0.5, 2400);
    this._tone(523, 0.5, 'triangle', 0.14, 784);
    this._tone(659, 0.5, 'triangle', 0.14, 988);
    this._tone(784, 0.7, 'triangle', 0.16, 1046);
  }
  concedeGroan() { this._noise(0.9, 0.22, 900); }
  fullTime() {
    this.whistle(3);
    setTimeout(() => this._tone(392, 0.5, 'triangle', 0.12), 900);
  }
}
