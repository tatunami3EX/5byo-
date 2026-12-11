(function (global) {
  'use strict';

  const Panic5 = (global.Panic5 = global.Panic5 || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.beatTimer = 0;
      this.beatStep = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 6;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.32;

      comp.connect(this.master);
      this.master.connect(this.ctx.destination);
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.master && this.ctx) {
        this.master.gain.setValueAtTime(this.muted ? 0 : 0.32, this.ctx.currentTime);
      }
    }

    isMuted() {
      return this.muted;
    }

    tone(freq, dur, type = 'square', gainVal = 0.25, delay = 0, slideTo = null) {
      if (this.muted || !this.ctx || !this.master) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    noise(dur, gainVal = 0.2, delay = 0, highpass = 800) {
      if (this.muted || !this.ctx || !this.master) return;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * dur));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const now = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = highpass;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(now);
    }

    playTransition(speed = 1) {
      this.init();
      const s = 1 / Math.max(1, Math.min(speed, 4.0));
      this.tone(261.6, 0.09 * s, 'square', 0.22, 0 * s);
      this.tone(329.6, 0.09 * s, 'square', 0.22, 0.14 * s);
      this.tone(392.0, 0.09 * s, 'square', 0.24, 0.28 * s);
      this.tone(523.3, 0.16 * s, 'square', 0.28, 0.42 * s);
    }

    playPrompt() {
      this.tone(660, 0.07, 'square', 0.22, 0);
      this.tone(880, 0.12, 'square', 0.24, 0.06);
    }

    playWin() {
      this.tone(523.25, 0.08, 'square', 0.24, 0);
      this.tone(659.25, 0.08, 'square', 0.24, 0.07);
      this.tone(783.99, 0.08, 'square', 0.24, 0.14);
      this.tone(1046.5, 0.22, 'square', 0.28, 0.21);
    }

    playLose() {
      this.tone(260, 0.14, 'sawtooth', 0.24, 0, 190);
      this.tone(185, 0.26, 'sawtooth', 0.26, 0.14, 110);
    }

    playSpeedUp() {
      const notes = [440, 554, 659, 880, 1108];
      notes.forEach((n, i) => {
        this.tone(n, 0.09, 'square', 0.22, i * 0.065);
      });
    }

    playBossIntro() {
      for (let i = 0; i < 4; i++) {
        this.tone(220, 0.12, 'sawtooth', 0.25, i * 0.18, 440);
      }
      this.tone(110, 0.35, 'square', 0.28, 0.72, 65);
    }

    playGameOver() {
      const notes = [392, 349, 329, 261];
      notes.forEach((n, i) => {
        this.tone(n, 0.22, 'triangle', 0.28, i * 0.18);
      });
    }

    playSfx(name) {
      switch (name) {
        case 'pop':
          this.tone(360, 0.07, 'sine', 0.28, 0, 740);
          break;
        case 'pluck':
          this.tone(280, 0.1, 'triangle', 0.3, 0, 920);
          break;
        case 'hit':
          this.noise(0.08, 0.3, 0, 400);
          this.tone(160, 0.08, 'square', 0.25, 0, 70);
          break;
        case 'laser':
          this.tone(880, 0.1, 'sawtooth', 0.18, 0, 220);
          break;
        case 'boom':
          this.noise(0.32, 0.36, 0, 120);
          this.tone(120, 0.28, 'sawtooth', 0.28, 0, 40);
          break;
        case 'coin':
          this.tone(987.77, 0.06, 'square', 0.2, 0);
          this.tone(1318.51, 0.18, 'square', 0.22, 0.06);
          break;
        case 'snip':
          this.noise(0.05, 0.26, 0, 2200);
          this.tone(1100, 0.04, 'triangle', 0.16, 0, 600);
          break;
        case 'tick':
          this.tone(800, 0.03, 'square', 0.12, 0);
          break;
        case 'warn':
          this.tone(720, 0.07, 'square', 0.2, 0);
          this.tone(960, 0.07, 'square', 0.2, 0.08);
          break;
        default:
          this.tone(520, 0.06, 'square', 0.18, 0);
      }
    }

    resetBeat() {
      this.beatTimer = 0;
      this.beatStep = 0;
    }

    updateBeat(dt, speed = 1, isBoss = false) {
      if (this.muted || !this.ctx) return;
      const stepInterval = (isBoss ? 0.16 : 0.2) / Math.max(0.8, Math.min(speed, 3.6));
      this.beatTimer += dt;
      if (this.beatTimer >= stepInterval) {
        this.beatTimer -= stepInterval;
        const bassNotes = isBoss
          ? [110, 110, 130.8, 146.8, 110, 110, 164.8, 146.8]
          : [130.8, 130.8, 164.8, 196.0, 146.8, 146.8, 174.6, 196.0];
        const note = bassNotes[this.beatStep % bassNotes.length];
        this.tone(note, stepInterval * 0.65, 'triangle', 0.12, 0);
        if (this.beatStep % 2 === 1) {
          this.noise(0.025, 0.06, 0, 3500);
        }
        this.beatStep++;
      }
    }
  }

  Panic5.audio = new SoundEngine();
})(window);
