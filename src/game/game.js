// 游戏主循环与状态机
import { LEVELS } from '../../config/levels.js';
import { GAME_CONFIG } from '../../config/game.config.js';
import { save } from '../core/save.js';
import { audio } from '../core/audio.js';
import { computeWaterFlow, computeStars } from './connection.js';
import { drawBackground, drawGridPlate, drawPipe, drawSourceValve, drawGoalMeter, drawWaterFlowFx, drawStub, drawLogo, roundRect } from '../art/renderer.js';
import { t } from '../core/i18n.js';

export const SCREENS = {
  LOADING: 'loading',
  MENU: 'menu',
  LEVEL_SELECT: 'level_select',
  PLAYING: 'playing',
  PAUSED: 'paused',
  RESULTS: 'results'
};

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.W = GAME_CONFIG.canvas.width;
    this.H = GAME_CONFIG.canvas.height;
    this.canvas.width = this.W;
    this.canvas.height = this.H;

    this.screen = SCREENS.LOADING;
    this.time = 0;
    this.lastTime = 0;

    // Level state
    this.levelIndex = 0;
    this.level = null;
    this.filled = new Set();
    this.reachedGoal = false;
    this.secondsLeft = GAME_CONFIG.time.perLevel;
    this.lastTick = 0;

    // Pipe rotation animation
    this.rotatingCells = new Map(); // key -> {from, to, start}

    // Water fill 动画: 逐格沿路径流动
    this.flowDist = new Map();       // key -> 距源头跳数
    this.waterFlowing = false;
    this.waterFlowStart = 0;
    this.flowTotalTime = 0;
    this._flowSig = '';
    this._flowCompleteFired = false;
    this.goalReachTime = 0;

    // Results
    this.resultStars = 0;
    this.resultTime = 0;

    // HUD refs (will be set by UI)
    this.hudCallbacks = {
      showResults: null,
      updateTime: null,
      updateLevel: null,
      setPaused: null
    };

    // Screen transition
    this.screenStartTime = 0;
    this.loadingProgress = 0;

    this._bindInput();
    this._loop = this._loop.bind(this);
  }

  start() {
    this.lastTime = performance.now();
    requestAnimationFrame(this._loop);
  }

  setScreen(screen) {
    this.screen = screen;
    this.screenStartTime = performance.now();
  }

  // ========= 关卡 =========
  loadLevel(index) {
    this.levelIndex = index;
    // 深拷贝，避免修改原始关卡
    const src = LEVELS[index];
    this.level = {
      rows: src.rows,
      cols: src.cols,
      source: { ...src.source },
      goal: { ...src.goal },
      sourceDir: src.sourceDir ?? 2,
      goalDir: src.goalDir ?? 8,
      cells: src.cells.map(row => row.map(c => c ? { ...c } : null))
    };

    // 随机打乱所有非固定管道的旋转 - 保证关卡需要玩家解开
    this._scramblePipes();

    this.filled = new Set();
    this.reachedGoal = false;
    this.secondsLeft = GAME_CONFIG.time.perLevel;
    this.flowDist = new Map();
    this.waterFlowing = false;
    this.waterFlowStart = 0;
    this.flowTotalTime = 0;
    this._flowSig = '';
    this._flowCompleteFired = false;
    this.goalReachTime = 0;
    this.rotatingCells.clear();
    this.setScreen(SCREENS.PLAYING);
    this.hudCallbacks.updateLevel?.(index + 1);
    this.hudCallbacks.updateTime?.(this.secondsLeft);
  }

  _scramblePipes() {
    // 打乱所有可旋转管道的 rotation，至少打乱 75%
    let scrambled = 0;
    let total = 0;
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.level.cells[r][c];
        if (!cell || cell.fixed) continue;
        if (cell.type === 0 && !cell.isStub) continue;
        total++;
        // 给一个随机旋转 (1-3 步)，保证不完全还原
        const steps = 1 + Math.floor(Math.random() * 3); // 1,2,3
        cell.rotation = (cell.rotation + steps) % 4;
        scrambled++;
      }
    }
    // 再做一遍确保不是全连接状态
    for (let attempt = 0; attempt < 5; attempt++) {
      const { reachedGoal } = computeWaterFlow(this.level);
      if (!reachedGoal) break;
      // 如果接通了，再随机转几个
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          const cell = this.level.cells[r][c];
          if (!cell || cell.fixed) continue;
          if (cell.type === 0 && !cell.isStub) continue;
          cell.rotation = (cell.rotation + 1 + Math.floor(Math.random() * 3)) % 4;
        }
      }
    }
  }

  rotatePipe(row, col) {
    if (!this.level || this.screen !== SCREENS.PLAYING) return false;
    const cell = this.level.cells[row][col];
    if (!cell) return false;
    if (cell.fixed) return false;
    const key = `${row},${col}`;
    if (this.rotatingCells.has(key)) return false;

    const from = cell.rotation;
    cell.rotation = (cell.rotation + 1) % 4;
    const to = cell.rotation;
    this.rotatingCells.set(key, { from, to, startTime: performance.now(), duration: 280 });

    audio.rotate();
    this._recomputeFlow();
    return true;
  }

  _recomputeFlow() {
    if (!this.level) return;
    const { filled, reachedGoal, dist } = computeWaterFlow(this.level);
    const prevGoal = this.reachedGoal;
    this.filled = filled;
    this.reachedGoal = reachedGoal;
    this.flowDist = dist || new Map();

    if (this._winSfxTimer) { clearTimeout(this._winSfxTimer); this._winSfxTimer = null; }

    // 计算总流动时长: 每跳延迟 130ms + 单格注满 300ms
    let maxD = 0;
    for (const d of this.flowDist.values()) maxD = Math.max(maxD, d);
    this.flowTotalTime = maxD * 130 + 320;

    const sig = [...filled].sort().join('|');
    const changed = sig !== this._flowSig;
    this._flowSig = sig;

    if (!filled.size) {
      this.waterFlowing = false;
      this._flowCompleteFired = false;
      return;
    }

    if (changed) {
      // 连通集合变化: 水重新从源头涌出
      this.waterFlowStart = performance.now();
      this.waterFlowing = true;
      this._flowCompleteFired = false;
    }

    if (reachedGoal && !prevGoal) {
      // 刚接通到水表
      this.goalReachTime = this.secondsLeft;
      if (!changed) {
        this.waterFlowStart = performance.now();
        this.waterFlowing = true;
        this._flowCompleteFired = false;
      }
      audio.waterFlow();
      this._winSfxTimer = setTimeout(() => audio.levelComplete(), Math.min(900, this.flowTotalTime));
    } else if (!reachedGoal && prevGoal) {
      // 胜利流程被断开: 水退回重新流到当前连通范围
      this.waterFlowStart = performance.now();
      this.waterFlowing = filled.size > 0;
      this._flowCompleteFired = false;
    }
  }

  // ========= 输入 =========
  _bindInput() {
    const handle = (cx, cy) => {
      if (this.screen !== SCREENS.PLAYING) return;
      const g = GAME_CONFIG.grid;
      const { offsetX, offsetY, cellSize } = g;
      const col = Math.floor((cx - offsetX) / cellSize);
      const row = Math.floor((cy - offsetY) / cellSize);
      if (row >= 0 && row < this.level.rows && col >= 0 && col < this.level.cols) {
        this.rotatePipe(row, col);
      }
    };

    const pointScale = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      const sx = this.W / rect.width;
      const sy = this.H / rect.height;
      return { x: (clientX - rect.left) * sx, y: (clientY - rect.top) * sy };
    };

    this.canvas.addEventListener('click', (e) => {
      const { x, y } = pointScale(e.clientX, e.clientY);
      handle(x, y);
    });
    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        const t = e.touches[0];
        const { x, y } = pointScale(t.clientX, t.clientY);
        handle(x, y);
        e.preventDefault();
      }
    }, { passive: false });
  }

  // ========= 主循环 =========
  _loop(now) {
    const dt = Math.min(50, now - this.lastTime);
    this.lastTime = now;
    this.time = now;

    this._update(dt, now);
    this._render(now);
    requestAnimationFrame(this._loop);
  }

  _update(dt, now) {
    if (this.screen === SCREENS.PLAYING) {
      // 倒计时
      this.lastTick = (this.lastTick || 0) + dt;
      if (this.lastTick >= 1000) {
        this.lastTick -= 1000;
        if (this.secondsLeft > 0) this.secondsLeft--;
        this.hudCallbacks.updateTime?.(this.secondsLeft);
        if (this.secondsLeft <= 0 && !this.reachedGoal) {
          this._onFail();
        }
      }

      // 水流填充: 全路径注满后触发胜利
      if (this.waterFlowing && !this._flowCompleteFired) {
        const elapsed = now - this.waterFlowStart;
        if (elapsed >= this.flowTotalTime) {
          this._flowCompleteFired = true;
          if (this.reachedGoal) this._onComplete();
        }
      }

      // 旋转动画
      for (const [key, anim] of this.rotatingCells) {
        const t = Math.min(1, (now - anim.startTime) / anim.duration);
        anim.t = t;
        if (t >= 1) this.rotatingCells.delete(key);
      }
    }

    if (this.screen === SCREENS.LOADING) {
      this.loadingProgress = Math.min(1, Math.max(0, this.loadingProgress) + Math.max(0, dt) / 1500);
      if (this.loadingProgress >= 1) {
        this.setScreen(SCREENS.MENU);
      }
    }
  }

  _onComplete() {
    if (!this.reachedGoal) return; // 双保险: 连接已断开则不给胜利
    this.resultTime = this.goalReachTime;
    this.resultStars = computeStars(this.resultTime, GAME_CONFIG.time);
    save.setLevelResult(this.levelIndex + 1, this.resultStars, GAME_CONFIG.time.perLevel - this.resultTime);
    if (this.resultStars > 0) audio.star();
    setTimeout(() => this.hudCallbacks.showResults?.('win', this.resultStars, this.resultTime), 500);
    this.setScreen(SCREENS.RESULTS);
  }

  _onFail() {
    audio.fail();
    this.setScreen(SCREENS.RESULTS);
    setTimeout(() => this.hudCallbacks.showResults?.('fail', 0, 0), 500);
  }

  // ========= 渲染 =========
  _render(now) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    if (this.screen === SCREENS.LOADING) this._renderLoading(ctx, now);
    else if (this.screen === SCREENS.MENU) this._renderMenu(ctx, now);
    else if (this.screen === SCREENS.LEVEL_SELECT) this._renderLevelSelect(ctx, now);
    else if (this.screen === SCREENS.PLAYING || this.screen === SCREENS.PAUSED || this.screen === SCREENS.RESULTS) {
      this._renderGame(ctx, now);
      if (this.screen === SCREENS.PAUSED) this._renderPauseOverlay(ctx, now);
    }
  }

  _renderLoading(ctx, now) {
    drawBackground(ctx, this.W, this.H, now);
    drawLogo(ctx, this.W, this.H, now, this.safeW);
    // 进度条
    const barW = 500, barH = 16;
    const bx = (this.W - barW) / 2;
    const by = this.H * 0.75;
    ctx.save();
    roundRect(ctx, bx - 6, by - 6, barW + 12, barH + 12, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fill();
    roundRect(ctx, bx, by, barW, barH, 8);
    ctx.fillStyle = '#0a1a2a';
    ctx.fill();
    const fw = barW * this.loadingProgress;
    const fg = ctx.createLinearGradient(bx, by, bx + fw, by);
    fg.addColorStop(0, '#7dd4ff');
    fg.addColorStop(1, '#3fb5f0');
    ctx.fillStyle = fg;
    roundRect(ctx, bx, by, fw, barH, 8);
    ctx.fill();
    ctx.fillStyle = '#1e6090';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(this.loadingProgress * 100)}%`, this.W / 2, by + barH + 36);
    ctx.restore();

    // 底部网站和健康提示（留出 cover 裁边余量）
    ctx.fillStyle = 'rgba(30, 96, 144, 0.85)';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('pipygames.com', this.W / 2, this.H - 130);
    ctx.fillStyle = 'rgba(43, 58, 74, 0.7)';
    ctx.font = '14px sans-serif';
    ctx.fillText(t('loadingHealthTip'), this.W / 2, this.H - 102);
  }

  _renderMenu(ctx, now) {
    drawBackground(ctx, this.W, this.H, now);
    drawLogo(ctx, this.W, this.H, now, this.safeW);
    // 菜单按钮位置留给 DOM UI 处理 (UI 层覆盖按钮)
  }

  _renderLevelSelect(ctx, now) {
    drawBackground(ctx, this.W, this.H, now);
    // 关卡网格板（柔和白玻面板）
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    roundRect(ctx, 120, 200, this.W - 240, this.H - 320, 20);
    ctx.fill();
    ctx.restore();
  }

  _renderGame(ctx, now) {
    drawBackground(ctx, this.W, this.H, now);
    if (!this.level) return;
    drawGridPlate(ctx, GAME_CONFIG, this.level);

    const g = GAME_CONFIG.grid;
    const { offsetX, offsetY, cellSize } = g;
    const flowElapsed = this.waterFlowing ? now - this.waterFlowStart : 0;
    const doneCells = []; // 已注满的格子（画气泡）

    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.level.cells[r][c];
        if (!cell) continue;
        const x = offsetX + c * cellSize;
        const y = offsetY + r * cellSize;
        const key = `${r},${c}`;

        if (cell.isSource) {
          drawSourceValve(ctx, x, y, cellSize, this.waterFlowing, now);
        } else if (cell.isGoal) {
          drawGoalMeter(ctx, x, y, cellSize, this.reachedGoal, now);
        } else if (cell.isStub) {
          drawStub(ctx, x, y, cellSize);
        } else if (cell.type > 0) {
          const filled = this.filled.has(key) && this.waterFlowing;
          // 逐格流动: 该格距源头 d 跳, 延迟 d*130ms 后用 300ms 注满
          const d = this.flowDist.get(key) ?? 0;
          const fp = filled ? Math.max(0, Math.min(1, (flowElapsed - d * 130) / 300)) : 0;
          if (filled && fp >= 1) doneCells.push(key);
          const rotating = this.rotatingCells.get(key);
          if (rotating) {
            // 画动画过渡
            ctx.save();
            ctx.translate(x + cellSize / 2, y + cellSize / 2);
            const overshoot = Math.sin(rotating.t * Math.PI) * 0.18;
            const rot = rotating.from + (rotating.to - rotating.from) * rotating.t + overshoot;
            ctx.rotate((rot * Math.PI) / 2);
            // 临时修改 rotation 来绘制
            const tempRot = cell.rotation;
            cell.rotation = 0; // rotation 已在外面叠加，这里 openMask 需要 rotation=0
            drawPipe(ctx, -cellSize / 2, -cellSize / 2, cellSize, cell.type, 0, filled, fp, false, now);
            cell.rotation = tempRot;
            ctx.restore();
          } else {
            drawPipe(ctx, x, y, cellSize, cell.type, cell.rotation, filled, fp, false, now);
          }
        }
      }
    }

    // 水流 FX（气泡）
    drawWaterFlowFx(ctx, doneCells, cellSize, offsetX, offsetY, now);

    // 完成闪光
    if (this.reachedGoal) {
      ctx.save();
      const flash = Math.abs(Math.sin(now * 0.006));
      ctx.globalAlpha = flash * 0.2;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.restore();
    }
  }

  _renderPauseOverlay(ctx, now) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 80px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t('paused'), this.W / 2, this.H / 2);
    ctx.restore();
  }
}
