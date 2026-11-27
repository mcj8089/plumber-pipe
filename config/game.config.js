// 游戏物理/相机/世界主题参数
export const GAME_CONFIG = {
  title: 'Plumber Pipe',
  version: '1.0.0',
  developer: 'pipygames.com',
  // 画布尺寸（设计分辨率 1920x1080）
  canvas: {
    width: 1920,
    height: 1080
  },
  // 自适应缩放策略
  scaling: {
    mode: 'contain', // contain | cover | fill
    maxScale: 2.5,
    minScale: 0.3
  },
  // 管道网格 (9行 x 15列, 必须完整落在 1080 画布内: 72 + 9*112 = 1080)
  grid: {
    cols: 15,
    rows: 9,
    cellSize: 112,
    offsetX: 120,
    offsetY: 72
  },
  // 关卡计时
  time: {
    perLevel: 120, // 秒
    starThresholds: [30, 60, 120] // 三星/二星/一星时间
  },
  // 游戏主题色（明亮、阳光、休闲手游风格 —— 对齐 post.png）
  theme: {
    bgTop: '#a9e4ff',      // 天空浅蓝
    bgMid: '#d7f3ff',      // 天空过渡
    bgBottom: '#9be36a',   // 草地绿
    boardFrame: '#f4f8fb', // 棋盘塑料白
    boardTile: '#ffffff',
    boardTileEdge: '#cdd8e2',
    pipeMetal: '#dfe7ef',  // 浅钢光泽
    pipeDark: '#9aa7b5',
    water: '#36b6f0',
    waterGlow: '#8fe0ff',
    wall: '#caa46a',
    wallDark: '#a07c3e',
    valve: '#2f9bdc',
    meter: '#e0823a'
  },
  // 音效开关（可在运行时被 audio 覆盖）
  sound: {
    masterVolume: 0.8,
    musicVolume: 0.6,
    sfxVolume: 0.8,
    muted: false,
    musicMuted: false
  },
  // 存档键名
  save: {
    key: 'plumber_pipe_save_v1'
  }
};
