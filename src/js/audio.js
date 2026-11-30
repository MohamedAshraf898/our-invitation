/* ==========================================================================
   audio.js — optional ambient sound + interaction cues
   --------------------------------------------------------------------------
   · Never plays before a user gesture (the AudioContext is created on click).
   · Uses files from CONFIG.audio when provided; otherwise synthesizes a soft
     warm pad and bell-like chimes with the Web Audio API — no assets needed.
   · Every change in level is a smooth gain ramp, never a hard cut.
   ========================================================================== */

const STORE_KEY = 'ma-wedding-sound';

export class AudioEngine {
  constructor(config) {
    this.cfg = config;
    this.ctx = null;
    this.master = null;
    this.ambientGain = null;
    this.ambientStarted = false;
    this.buffers = {};
    this.sparkleTimer = 0;
    this.listeners = new Set();
    let stored = null;
    try { stored = localStorage.getItem(STORE_KEY); } catch (_) { /* storage blocked */ }
    this.enabled = stored ? stored === 'on' : !!config.defaultOn;
    this.supported = !!(window.AudioContext || window.webkitAudioContext);
    if (!this.supported) this.enabled = false;
  }

  onChange(fn) { this.listeners.add(fn); fn(this.enabled); }
  emit() { this.listeners.forEach((fn) => fn(this.enabled)); }

  /* must be called from inside a user gesture */
  unlock() {
    if (!this.supported) return false;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 3;
      this.master.connect(comp).connect(this.ctx.destination);
      this.preload();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  async preload() {
    const load = async (key, url) => {
      if (!url) return;
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(res.status);
        this.buffers[key] = await this.ctx.decodeAudioData(await res.arrayBuffer());
      } catch (e) {
        console.info(`[audio] "${key}" file unavailable (${url}); using synthesized sound.`);
      }
    };
    await Promise.all([load('enter', this.cfg.enter), load('chime', this.cfg.chime)]);
  }

  setEnabled(on, { fromGesture = true } = {}) {
    this.enabled = !!on && this.supported;
    try { localStorage.setItem(STORE_KEY, this.enabled ? 'on' : 'off'); } catch (_) { /* ignore */ }
    if (this.enabled && fromGesture) {
      this.unlock();
      this.startAmbient();
      this.fadeTo(this.cfg.volume ?? 0.5, 2.5);
    } else if (this.ctx) {
      this.fadeTo(0, 1.2);
    }
    this.emit();
  }

  toggle() { this.setEnabled(!this.enabled); }

  fadeTo(value, seconds) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.master.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(value, t + seconds);
  }

  /* ---------------------------------------------------------- ambient bed */
  startAmbient() {
    if (this.ambientStarted || !this.ctx) return;
    this.ambientStarted = true;
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0.9;
    this.ambientGain.connect(this.master);

    if (this.cfg.ambient) {
      const el = new Audio(this.cfg.ambient);
      el.loop = true;
      el.crossOrigin = 'anonymous';
      el.addEventListener('error', () => { console.info('[audio] ambient file unavailable; using synthesized pad.'); this.synthPad(); }, { once: true });
      const src = this.ctx.createMediaElementSource(el);
      src.connect(this.ambientGain);
      el.play().catch(() => this.synthPad());
      this.ambientEl = el;
      return;
    }
    this.synthPad();
  }

  synthPad() {
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0.16;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.4;
    // slow filter breathing
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.05;
    lfoGain.gain.value = 380;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    const reverb = this.makeReverb(4.5);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    filter.connect(out);
    filter.connect(reverb).connect(wet).connect(out);
    out.connect(this.ambientGain);

    // D major add9 voicing — warm, unresolved, hopeful
    const notes = [73.42, 110, 146.83, 220, 277.18, 329.63, 369.99];
    notes.forEach((f, i) => {
      [-4, 4].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = i < 2 ? 'sine' : 'triangle';
        o.frequency.value = f;
        o.detune.value = det + Math.random() * 3;
        const g = ctx.createGain();
        g.gain.value = (i < 2 ? 0.22 : 0.07) / (1 + i * 0.25);
        // each voice swells independently
        const amp = ctx.createOscillator();
        const ampG = ctx.createGain();
        amp.frequency.value = 0.03 + Math.random() * 0.05;
        ampG.gain.value = g.gain.value * 0.6;
        amp.connect(ampG).connect(g.gain);
        amp.start();
        o.connect(g).connect(filter);
        o.start();
      });
    });

    // occasional distant sparkles
    const sparkle = () => {
      if (this.enabled && !document.hidden) {
        const scale = [587.33, 659.25, 739.99, 880, 987.77, 1174.66];
        this.bell(scale[(Math.random() * scale.length) | 0], { gain: 0.045, decay: 3.5, dest: reverb });
      }
      this.sparkleTimer = setTimeout(sparkle, 2600 + Math.random() * 4200);
    };
    this.sparkleTimer = setTimeout(sparkle, 3000);
  }

  makeReverb(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    return conv;
  }

  bell(freq, { gain = 0.12, decay = 2.4, dest = null } = {}) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(gain, t + 0.01);
    out.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    out.connect(dest || this.master);
    [1, 2.01, 3.98, 5.4].forEach((m, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * m;
      const g = ctx.createGain();
      g.gain.value = 1 / (1 + i * 2.2);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + decay + 0.1);
    });
  }

  /* ---------------------------------------------------------- effects */
  play(name) {
    if (!this.enabled || !this.ctx) return;
    if (this.buffers[name]) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers[name];
      const g = this.ctx.createGain();
      g.gain.value = 0.8;
      src.connect(g).connect(this.master);
      src.start();
      return;
    }
    if (name === 'enter') this.whoosh();
    if (name === 'chime') [880, 1108.73, 1318.51].forEach((f, i) => setTimeout(() => this.bell(f, { gain: 0.08, decay: 2.8 }), i * 110));
    if (name === 'select') this.bell(1318.51, { gain: 0.035, decay: 0.9 });
    if (name === 'success') [587.33, 739.99, 880, 1174.66].forEach((f, i) => setTimeout(() => this.bell(f, { gain: 0.07, decay: 3 }), i * 140));
  }

  whoosh() {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(180, t);
    f.frequency.exponentialRampToValueAtTime(2400, t + 1.2);
    f.frequency.exponentialRampToValueAtTime(300, t + 2.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.9);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 3);
    this.bell(440, { gain: 0.06, decay: 4 });
    setTimeout(() => this.bell(659.25, { gain: 0.05, decay: 4 }), 260);
  }

  pause() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); this.ambientEl?.pause(); }
  resume() { if (this.ctx && this.enabled) { this.ctx.resume(); this.ambientEl?.play().catch(() => {}); } }
}
