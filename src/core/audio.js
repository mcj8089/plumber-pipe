// 音频管理模块 - 使用 WebAudio API 程序化生成音效（零外部资源）
import { GAME_CONFIG } from '../../config/game.config.js';

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicTimer = null;
    this.musicPattern = null;
    this.enabled = true;
    this.musicEnabled = true;
    this._init();
  }
  _init() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this._applyVolumes();
    } catch (e) {
      console.warn('AudioContext unavailable', e);
    }
  }
  _applyVolumes() {
    if (!this.ctx) return;
    const cfg = GAME_CONFIG.sound;
    this.masterGain.gain.value = cfg.muted ? 0 : cfg.masterVolume;
    this.musicGain.gain.value = cfg.musicMuted ? 0 : cfg.musicVolume;
    this.sfxGain.gain.value = cfg.sfxVolume;
  }
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  setMuted(v) { GAME_CONFIG.sound.muted = v; this._applyVolumes(); }
  setMusicMuted(v) { GAME_CONFIG.sound.musicMuted = v; this._applyVolumes(); if (v) this.stopMusic(); else this.startMusic(); }
  setMusicVolume(v) { GAME_CONFIG.sound.musicVolume = v; this._applyVolumes(); }
  setSfxVolume(v) { GAME_CONFIG.sound.sfxVolume = v; this._applyVolumes(); }

  // 单个音符
  _beep(freq, duration, type = 'sine', gain = 0.3, dest = null) {
    if (!this.ctx || GAME_CONFIG.sound.muted) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(gain, this.ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(g);
    g.connect(dest || this.sfxGain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration + 0.05);
  }

  // 旋转管道 - 金属咔哒声
  rotate() {
    this.resume();
    this._beep(420, 0.07, 'square', 0.2);
    setTimeout(() => this._beep(540, 0.05, 'square', 0.14), 40);
    setTimeout(() => this._beep(300, 0.04, 'triangle', 0.1), 80);
  }
  // 点击（双层音更饱满）
  click() {
    this.resume();
    this._beep(880, 0.05, 'triangle', 0.22);
    setTimeout(() => this._beep(1320, 0.04, 'sine', 0.12), 20);
  }
  // 点击锁定项（低沉拒绝音）
  locked() {
    this.resume();
    this._beep(220, 0.1, 'square', 0.14);
    setTimeout(() => this._beep(160, 0.16, 'square', 0.14), 90);
  }
  // 水流接通
  waterFlow() {
    this.resume();
    this._beep(220, 0.25, 'sawtooth', 0.2);
    setTimeout(() => this._beep(330, 0.25, 'sawtooth', 0.2), 100);
    setTimeout(() => this._beep(440, 0.3, 'sine', 0.25), 200);
  }
  // 关卡完成
  levelComplete() {
    this.resume();
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => setTimeout(() => this._beep(n, 0.2, 'triangle', 0.25), i * 110));
    setTimeout(() => {
      // 欢快收尾
      [659, 784, 880, 1047].forEach((n, i) =>
        setTimeout(() => this._beep(n, 0.18, 'sine', 0.2), i * 90));
    }, 500);
  }
  // 失败
  fail() {
    this.resume();
    [440, 349, 261].forEach((n, i) =>
      setTimeout(() => this._beep(n, 0.3, 'sawtooth', 0.2), i * 150));
  }
  // 星星
  star() {
    this.resume();
    this._beep(1319, 0.12, 'triangle', 0.22);
    setTimeout(() => this._beep(1760, 0.15, 'sine', 0.2), 60);
  }
  // 按钮悬停
  hover() {
    if (!this.ctx) return;
    this._beep(1000, 0.02, 'sine', 0.05);
  }

  // 简易循环 BGM
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const melody = [
      392, 494, 587, 494, 392, 494, 587, 784,
      587, 659, 587, 494, 440, 392, 349, 392
    ];
    let i = 0;
    const playNext = () => {
      if (!GAME_CONFIG.sound.musicMuted) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = melody[i % melody.length];
        g.gain.value = 0;
        g.gain.linearRampToValueAtTime(0.06, this.ctx.currentTime + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.28);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.3);
      }
      i++;
    };
    this.musicTimer = setInterval(playNext, 320);
  }
  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
};

export const audio = new AudioEngine();
export default audio;
