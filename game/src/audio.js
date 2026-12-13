// Stillwater Dawn — every sound is synthesised live with WebAudio:
// water, birdsong, the reel's click and the small brass of a good catch.
// No audio files, no network. Starts on first input (browser rule).

export class LakeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientTimer = 0;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWater();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // Filtered noise, breathing slowly — the lake lapping the dock posts.
  startWater() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = ctx.createGain(); gain.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(); lfo.start();
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise(dur, freq, vol = 0.25, delay = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(this.master);
    src.start(t0);
  }

  castWhoosh() { this.noise(0.35, 1400, 0.12); this.tone(520, 0.3, 'sine', 0.05, 980); }
  splash(big = false) { this.noise(big ? 0.5 : 0.28, big ? 700 : 1100, big ? 0.4 : 0.22); }
  nibble() { this.tone(880, 0.09, 'sine', 0.1, 660); }
  strike() { this.noise(0.18, 900, 0.3); this.tone(330, 0.22, 'triangle', 0.22, 660); }
  reelClick() { this.noise(0.03, 2600, 0.07); }
  strain() { this.tone(196, 0.16, 'sawtooth', 0.05, 185); }
  snap() { this.noise(0.12, 3200, 0.35); this.tone(740, 0.3, 'sine', 0.16, 180); }
  escape() { this.splash(true); this.tone(392, 0.4, 'sine', 0.12, 262, 0.08); }
  coin() { this.tone(1318, 0.12, 'square', 0.06); this.tone(1760, 0.2, 'square', 0.06, null, 0.07); }
  buy() { this.coin(); this.tone(1046, 0.25, 'triangle', 0.14, null, 0.12); }
  denied() { this.tone(220, 0.18, 'triangle', 0.12, 196); }

  catchFanfare(rarity) {
    const base = { common: 523, uncommon: 587, rare: 659, epic: 784, legendary: 880 }[rarity] || 523;
    [0, 4, 7, 12].forEach((semi, i) => {
      this.tone(base * Math.pow(2, semi / 12), 0.42, 'triangle', 0.18, null, i * 0.11);
    });
    if (rarity === 'epic' || rarity === 'legendary') {
      [16, 19, 24].forEach((semi, i) => {
        this.tone(base * Math.pow(2, semi / 12), 0.6, 'sine', 0.14, null, 0.45 + i * 0.13);
      });
    }
    this.splash(true);
  }

  bird() {
    const f = 2100 + Math.random() * 900;
    this.tone(f, 0.14, 'sine', 0.045, f * 1.25);
    this.tone(f * 1.12, 0.18, 'sine', 0.04, f * 0.9, 0.17);
  }

  // Called every frame; birdsong drifts in now and then.
  ambience(dt) {
    if (!this.ctx || this.muted) return;
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 4 + Math.random() * 7;
      if (Math.random() < 0.75) this.bird();
    }
  }
}
