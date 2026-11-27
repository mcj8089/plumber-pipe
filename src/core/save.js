// 本地存档模块
import { GAME_CONFIG } from '../../config/game.config.js';

const KEY = GAME_CONFIG.save.key;

const DEFAULT_SAVE = {
  // 每关最佳数据 { stars: 0, time: 0 }
  levels: {},
  // 总解锁关卡数
  unlocked: 1,
  // 设置镜像
  settings: {
    sound: true,
    music: true,
    masterVolume: 0.8,
    musicVolume: 0.6,
    sfxVolume: 0.8
  },
  // 是否首次进入
  tutorialSeen: false,
  nicknames: []
};

function loadRaw() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_SAVE));
    const obj = JSON.parse(raw);
    return { ...DEFAULT_SAVE, ...obj };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_SAVE));
  }
}

export const save = {
  data: loadRaw(),
  load() { this.data = loadRaw(); return this.data; },
  flush() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch {}
  },
  setLevelResult(levelId, stars, time) {
    const cur = this.data.levels[levelId] || { stars: 0, time: 0 };
    const newEntry = {
      stars: Math.max(cur.stars || 0, stars || 0),
      time: cur.time ? Math.min(cur.time, time) : (time || 0)
    };
    this.data.levels[levelId] = newEntry;
    // 解锁下一关
    if (levelId >= this.data.unlocked && levelId < 15) {
      this.data.unlocked = levelId + 1;
    }
    this.flush();
    return newEntry;
  },
  getLevel(levelId) {
    return this.data.levels[levelId] || { stars: 0, time: 0 };
  },
  reset() {
    this.data = JSON.parse(JSON.stringify(DEFAULT_SAVE));
    this.flush();
  }
};
export default save;
