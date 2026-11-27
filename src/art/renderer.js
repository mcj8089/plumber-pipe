// 程序化 2D 美术渲染 - 管道、水表、阀门、场景、特效
// 全部使用 Canvas 2D 绘制，带金属质感、渐变、阴影、手绘笔触
import { openMask } from '../game/pipe_types.js';
import { GAME_CONFIG } from '../../config/game.config.js';

const COLORS = GAME_CONFIG.theme;

// ========= 背景层（阳光天空 + 草地，对齐 post.png）=========
export function drawBackground(ctx, w, h, time) {
  // 天空 -> 草地 渐变
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#9fdcff');
  sky.addColorStop(0.42, '#cdeeff');
  sky.addColorStop(0.62, '#e7f7ff');
  sky.addColorStop(0.7, '#bdeea0');
  sky.addColorStop(1, '#8fd96a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 暖阳光晕（右上）
  const sunX = w * 0.84;
  const sunY = h * 0.16;
  const sunR = 260;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, sunR);
  sunGrad.addColorStop(0, 'rgba(255, 247, 214, 0.95)');
  sunGrad.addColorStop(0.18, 'rgba(255, 236, 170, 0.55)');
  sunGrad.addColorStop(0.5, 'rgba(255, 230, 160, 0.18)');
  sunGrad.addColorStop(1, 'rgba(255, 230, 160, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(0, 0, w, h);

  // 漂浮的白云
  const drawCloud = (cx, cy, s, a) => {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 34 * s, 0, Math.PI * 2);
    ctx.arc(cx + 40 * s, cy + 8 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx - 38 * s, cy + 10 * s, 24 * s, 0, Math.PI * 2);
    ctx.arc(cx + 6 * s, cy - 18 * s, 28 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  const cloudDrift = (time * 0.004) % (w + 400);
  drawCloud(((cloudDrift) % (w + 400)) - 200, h * 0.16, 1.2, 0.85);
  drawCloud(((cloudDrift + w * 0.5) % (w + 400)) - 200, h * 0.28, 0.9, 0.7);
  drawCloud(((cloudDrift + w * 0.78) % (w + 400)) - 200, h * 0.1, 0.7, 0.6);

  // 草地纹理（柔和草色波点）
  ctx.save();
  const grassTop = h * 0.66;
  ctx.globalAlpha = 0.5;
  for (let gy = grassTop; gy < h; gy += 46) {
    for (let gx = 30; gx < w; gx += 70) {
      const jitter = Math.sin(gx * 0.05 + gy * 0.03) * 8;
      ctx.fillStyle = gy % 92 < 46 ? '#7fc94f' : '#a6e26f';
      ctx.beginPath();
      ctx.ellipse(gx + jitter, gy, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 底部草丛剪影
  ctx.save();
  ctx.fillStyle = '#5fae3c';
  const baseY = h - 6;
  for (let gx = -20; gx < w + 40; gx += 26) {
    const bh = 26 + Math.sin(gx * 0.13) * 16 + Math.sin(gx * 0.37) * 8;
    ctx.beginPath();
    ctx.moveTo(gx, baseY);
    ctx.quadraticCurveTo(gx + 9, baseY - bh, gx + 18, baseY);
    ctx.fill();
  }
  ctx.restore();
}

// ========= 网格板（白色塑料瓷砖 + 3D 斜边，对齐 post.png）=========
export function drawGridPlate(ctx, config, level) {
  const { cols, rows, cellSize, offsetX, offsetY } = config.grid;
  // 底板
  const plateW = cols * cellSize + 28;
  const plateH = rows * cellSize + 28;
  const px = offsetX - 14;
  const py = offsetY - 14;

  // 阴影层
  ctx.save();
  ctx.shadowColor = 'rgba(40, 70, 110, 0.4)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 16;
  // 主体 - 白色塑料板
  const plateGrad = ctx.createLinearGradient(px, py, px, py + plateH);
  plateGrad.addColorStop(0, '#ffffff');
  plateGrad.addColorStop(0.5, '#f3f8fc');
  plateGrad.addColorStop(1, '#dde8f1');
  ctx.fillStyle = plateGrad;
  roundRect(ctx, px, py, plateW, plateH, 24);
  ctx.fill();
  ctx.restore();

  // 顶部高光带
  ctx.save();
  ctx.globalAlpha = 0.9;
  const hl = ctx.createLinearGradient(px, py, px, py + 26);
  hl.addColorStop(0, 'rgba(255,255,255,0.95)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  roundRect(ctx, px + 2, py + 2, plateW - 4, 24, 22);
  ctx.fill();
  ctx.restore();

  // 每格瓷砖（白塑料 + 浅灰凹槽 + 上沿高光）
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = offsetX + c * cellSize;
      const cy = offsetY + r * cellSize;
      ctx.save();
      // 凹槽底（浅灰）
      ctx.fillStyle = '#c4d2de';
      roundRect(ctx, cx + 4, cy + 6, cellSize - 8, cellSize - 8, 14);
      ctx.fill();
      // 瓷砖面（白）
      const tileGrad = ctx.createLinearGradient(cx, cy, cx, cy + cellSize);
      tileGrad.addColorStop(0, '#ffffff');
      tileGrad.addColorStop(1, '#eef4f9');
      ctx.fillStyle = tileGrad;
      roundRect(ctx, cx + 4, cy + 3, cellSize - 8, cellSize - 9, 14);
      ctx.fill();
      // 上沿高光
      ctx.globalAlpha = 0.8;
      const th = ctx.createLinearGradient(cx, cy + 3, cx, cy + 16);
      th.addColorStop(0, 'rgba(255,255,255,0.9)');
      th.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = th;
      roundRect(ctx, cx + 7, cy + 5, cellSize - 14, 12, 10);
      ctx.fill();
      ctx.restore();
    }
  }

  // 外框描边（淡蓝）
  ctx.save();
  ctx.strokeStyle = 'rgba(150, 190, 225, 0.8)';
  ctx.lineWidth = 3;
  roundRect(ctx, px, py, plateW, plateH, 24);
  ctx.stroke();
  ctx.restore();
}

// ========= 管道绘制（真实金属质感：法兰盘 + 铆钉 + 螺栓接头 + 投影） =========
const ARM_ANGLES = { 2: 0, 4: Math.PI / 2, 8: Math.PI, 1: -Math.PI / 2 }; // E,S,W,N

function pipeRadius(size) { return size * 0.155; }       // 管身半径
function pipeCoreRadius(size) { return pipeRadius(size) * 1.5; } // 中心接头半径

function armsOf(openM) {
  const arr = [];
  if (openM & 2) arr.push(ARM_ANGLES[2]);
  if (openM & 4) arr.push(ARM_ANGLES[4]);
  if (openM & 8) arr.push(ARM_ANGLES[8]);
  if (openM & 1) arr.push(ARM_ANGLES[1]);
  return arr;
}

export function drawPipe(ctx, x, y, size, type, rotation, filled, fillProgress, hovered, time = 0) {
  if (!type || type === 0) return;
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate((rotation * Math.PI) / 2);

  const openM = openMask(type, 0); // rotation已应用, 传入0即可

  // 投影
  ctx.save();
  ctx.translate(4, 6);
  ctx.globalAlpha = 0.3;
  drawPipeSilhouette(ctx, openM, size);
  ctx.restore();

  // 管身金属
  drawPipeArms(ctx, openM, size);

  // 管内水
  if (filled) {
    drawPipeWater(ctx, openM, size, fillProgress ?? 1, time);
  }

  // 法兰盘（盖住管口与水）
  drawFlanges(ctx, openM, size);

  // 中心接头盒
  drawPipeCenter(ctx, size);

  ctx.restore();

  // 悬停光圈
  if (hovered) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPipeSilhouette(ctx, openM, size) {
  const half = size / 2;
  const pr = pipeRadius(size);
  const cr = pipeCoreRadius(size);
  ctx.fillStyle = '#05080c';
  ctx.beginPath();
  ctx.arc(0, 0, cr, 0, Math.PI * 2);
  ctx.fill();
  for (const a of armsOf(openM)) {
    ctx.save();
    ctx.rotate(a);
    ctx.fillRect(cr * 0.5, -pr, half - cr * 0.5, pr * 2);
    ctx.restore();
  }
}

// 管身：金属渐变 + 纵向高光 + 暗缘
function drawPipeArms(ctx, openM, size) {
  const half = size / 2;
  const pr = pipeRadius(size);
  const cr = pipeCoreRadius(size);

  for (const a of armsOf(openM)) {
    ctx.save();
    ctx.rotate(a);
    const from = cr * 0.55;
    // 管身底槽（深色勾边）
    ctx.fillStyle = '#222a33';
    roundRect(ctx, from - 2, -pr - 2, half - from + 2, pr * 2 + 4, 5);
    ctx.fill();
    // 金属渐变管身（明亮浅钢光泽）
    const g = ctx.createLinearGradient(0, -pr, 0, pr);
    g.addColorStop(0, '#8a97a5');
    g.addColorStop(0.14, '#dde6ef');
    g.addColorStop(0.32, '#ffffff');
    g.addColorStop(0.58, '#bcc7d3');
    g.addColorStop(0.82, '#7e8b99');
    g.addColorStop(1, '#5d6976');
    ctx.fillStyle = g;
    roundRect(ctx, from, -pr, half - from, pr * 2, 4);
    ctx.fill();
    // 纵向高光线
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(1.5, size * 0.012);
    ctx.beginPath();
    ctx.moveTo(from + 3, -pr * 0.5);
    ctx.lineTo(half - 3, -pr * 0.5);
    ctx.stroke();
    // 下缘暗线
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.moveTo(from + 3, pr * 0.58);
    ctx.lineTo(half - 3, pr * 0.58);
    ctx.stroke();
    ctx.restore();
  }
}

// 单个法兰盘（带铆钉），在本地 +x 方向 atX 处
function drawFlangeSingle(ctx, atX, pr, size) {
  const fw = Math.max(7, size * 0.08);
  const fh = pr * 1.62;
  // 底影
  ctx.fillStyle = '#1b232c';
  roundRect(ctx, atX - fw - 1.5, -fh - 1.5, fw + 2.5, fh * 2 + 3, 4);
  ctx.fill();
  // 法兰体
  const fg = ctx.createLinearGradient(0, -fh, 0, fh);
  fg.addColorStop(0, '#7e8a98');
  fg.addColorStop(0.22, '#dde5ed');
  fg.addColorStop(0.5, '#a8b4c0');
  fg.addColorStop(1, '#4a545f');
  ctx.fillStyle = fg;
  roundRect(ctx, atX - fw, -fh, fw, fh * 2, 4);
  ctx.fill();
  // 高光描边
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  roundRect(ctx, atX - fw + 0.5, -fh + 0.5, fw - 1, fh * 2 - 1, 3);
  ctx.stroke();
  // 铆钉
  const rr = Math.max(1.6, size * 0.011);
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#333d47';
    ctx.beginPath();
    ctx.arc(atX - fw * 0.5, s * fh * 0.52, rr + 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9d3dd';
    ctx.beginPath();
    ctx.arc(atX - fw * 0.5 - rr * 0.25, s * fh * 0.52 - rr * 0.25, rr, 0, Math.PI * 2);
    ctx.fill();
  }
}

// 所有开口端法兰
function drawFlanges(ctx, openM, size) {
  const half = size / 2;
  const pr = pipeRadius(size);
  for (const a of armsOf(openM)) {
    ctx.save();
    ctx.rotate(a);
    drawFlangeSingle(ctx, half, pr, size);
    ctx.restore();
  }
}

// 中心接头盒（径向渐变 + 六颗螺栓 + 中心盖）
function drawPipeCenter(ctx, size) {
  const cr = pipeCoreRadius(size);

  // 底影
  ctx.fillStyle = 'rgba(8,12,18,0.55)';
  ctx.beginPath();
  ctx.arc(0, 0, cr + 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 主体
  const g = ctx.createRadialGradient(-cr * 0.35, -cr * 0.35, cr * 0.1, 0, 0, cr);
  g.addColorStop(0, '#f2f6fa');
  g.addColorStop(0.45, '#b6c0ca');
  g.addColorStop(0.78, '#7a8692');
  g.addColorStop(1, '#47515b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, cr, 0, Math.PI * 2);
  ctx.fill();

  // 外圈
  ctx.strokeStyle = '#2b343e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, cr, 0, Math.PI * 2);
  ctx.stroke();

  // 六颗螺栓
  const br = Math.max(2, size * 0.016);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const bx = Math.cos(a) * cr * 0.7;
    const by = Math.sin(a) * cr * 0.7;
    ctx.fillStyle = '#333d47';
    ctx.beginPath();
    ctx.arc(bx, by, br + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ced8e2';
    ctx.beginPath();
    ctx.arc(bx - br * 0.25, by - br * 0.25, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // 中心盖
  const cg = ctx.createRadialGradient(-cr * 0.15, -cr * 0.15, 1, 0, 0, cr * 0.44);
  cg.addColorStop(0, '#e9eff5');
  cg.addColorStop(0.7, '#96a2ae');
  cg.addColorStop(1, '#57616b');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(0, 0, cr * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(28,38,48,0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

// 管内水：水体渐变 + 流动斜纹 + 水头亮点
function drawPipeWater(ctx, openM, size, progress, time = 0) {
  const half = size / 2;
  const pr = pipeRadius(size);
  const cr = pipeCoreRadius(size);
  const p = Math.max(0, Math.min(1, progress ?? 1));
  if (p <= 0) return;

  const wg = ctx.createLinearGradient(0, -pr, 0, pr);
  wg.addColorStop(0, '#1d6fb8');
  wg.addColorStop(0.35, '#45b2ee');
  wg.addColorStop(0.55, '#8fdcff');
  wg.addColorStop(1, '#175a9c');

  // 中心腔水（会被中心接头盖住大半）
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.arc(0, 0, cr * 0.98, 0, Math.PI * 2);
  ctx.fill();

  for (const a of armsOf(openM)) {
    ctx.save();
    ctx.rotate(a);
    const from = cr * 0.4;
    const len = Math.max(0, (half - 2) * p);
    if (len > from) {
      // 水体
      ctx.fillStyle = wg;
      ctx.fillRect(from, -pr * 0.82, len - from, pr * 1.64);
      if (p >= 1 && time > 0) {
        // 流动斜纹（水满后持续滚动）
        ctx.save();
        ctx.beginPath();
        ctx.rect(from, -pr * 0.82, half - 2 - from, pr * 1.64);
        ctx.clip();
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 3;
        const gap = 26;
        const flow = (time * 0.09) % gap;
        for (let fx = from - gap + flow; fx < half; fx += gap) {
          ctx.beginPath();
          ctx.moveTo(fx, -pr * 0.55);
          ctx.lineTo(fx + 9, pr * 0.55);
          ctx.stroke();
        }
        ctx.restore();
      } else if (p < 1) {
        // 水头亮点（填充中）
        ctx.fillStyle = 'rgba(225,246,255,0.95)';
        ctx.beginPath();
        ctx.arc(len, 0, pr * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // 上侧水面高光
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(from + 1, -pr * 0.36);
      ctx.lineTo(len, -pr * 0.36);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ========= 源阀门（水源头）=========
export function drawSourceValve(ctx, x, y, size, flowing, time) {
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);

  const half = size / 2;

  // 底座阴影
  ctx.save();
  ctx.shadowColor = 'rgba(20, 60, 100, 0.45)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 6;
  // 阀体（明亮蓝）
  const bodyGrad = ctx.createRadialGradient(-half * 0.2, -half * 0.2, 5, 0, 0, half);
  bodyGrad.addColorStop(0, '#7fd0f5');
  bodyGrad.addColorStop(0.5, '#2f9bdc');
  bodyGrad.addColorStop(1, '#1c5e8e');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, half * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 轮盘辐条（白）
  ctx.strokeStyle = '#eaf6ff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const spin = flowing ? time * 0.0015 : 0;
  ctx.save();
  ctx.rotate(spin);
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, half * 0.6);
    ctx.stroke();
  }
  ctx.restore();

  // 外圈
  ctx.strokeStyle = '#174c74';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, half * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#bfe9ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, half * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  // 右开口管道 (向 E)
  ctx.save();
  ctx.strokeStyle = '#6f7d8b';
  ctx.lineWidth = size * 0.3;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(half * 0.75, 0);
  ctx.lineTo(half, 0);
  ctx.stroke();

  // 管内水流
  if (flowing) {
    const wGrad = ctx.createLinearGradient(half * 0.75, 0, half, 0);
    wGrad.addColorStop(0, '#9fe6ff');
    wGrad.addColorStop(1, '#36b6f0');
    ctx.strokeStyle = wGrad;
    ctx.lineWidth = size * 0.18;
    ctx.beginPath();
    ctx.moveTo(half * 0.75, 0);
    ctx.lineTo(half, 0);
    ctx.stroke();
  }
  ctx.restore();

  // 管口法兰
  drawFlangeSingle(ctx, half - 3, size * 0.16, size);

  // 中心螺栓
  ctx.fillStyle = '#163e5e';
  ctx.beginPath();
  ctx.arc(0, 0, half * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // 顶部高光
  ctx.save();
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-half * 0.2, -half * 0.25, half * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

// ========= 终点排水口（圆角棕色方块 + 下箭头，对齐 post.png）=========
export function drawGoalMeter(ctx, x, y, size, filled, time) {
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);

  const half = size / 2;

  // 基座阴影
  ctx.save();
  ctx.shadowColor = 'rgba(20, 60, 100, 0.4)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 6;
  // 外壳（暖棕圆角方块）
  const bodyGrad = ctx.createLinearGradient(0, -half, 0, half);
  bodyGrad.addColorStop(0, '#e0b277');
  bodyGrad.addColorStop(0.5, '#caa46a');
  bodyGrad.addColorStop(1, '#9c7438');
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, -half * 0.82, -half * 0.82, half * 1.64, half * 1.64, 16);
  ctx.fill();
  ctx.restore();

  // 内嵌深槽
  ctx.fillStyle = '#6e4f24';
  roundRect(ctx, -half * 0.6, -half * 0.6, half * 1.2, half * 1.2, 12);
  ctx.fill();

  // 内侧亮环
  ctx.strokeStyle = 'rgba(255,240,210,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, -half * 0.58, -half * 0.58, half * 1.16, half * 1.16, 11);
  ctx.stroke();

  // 下箭头（白），充满时变亮蓝
  ctx.save();
  ctx.fillStyle = filled ? '#bfeaff' : '#ffe9c4';
  const aw = half * 0.34;
  const ay = -half * 0.18;
  ctx.beginPath();
  ctx.moveTo(0, ay + aw);
  ctx.lineTo(-aw, ay - aw * 0.4);
  ctx.lineTo(-aw * 0.4, ay - aw * 0.4);
  ctx.lineTo(-aw * 0.4, ay - aw);
  ctx.lineTo(aw * 0.4, ay - aw);
  ctx.lineTo(aw * 0.4, ay - aw * 0.4);
  ctx.lineTo(aw, ay - aw * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 左侧连接管 (W方向)
  ctx.save();
  ctx.strokeStyle = '#6f7d8b';
  ctx.lineWidth = size * 0.3;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(-half, 0);
  ctx.lineTo(-half * 0.82, 0);
  ctx.stroke();
  if (filled) {
    ctx.strokeStyle = '#36b6f0';
    ctx.lineWidth = size * 0.18;
    ctx.beginPath();
    ctx.moveTo(-half, 0);
    ctx.lineTo(-half * 0.82, 0);
    ctx.stroke();
  }
  ctx.restore();

  // 管口法兰（W 向）
  ctx.save();
  ctx.rotate(Math.PI);
  drawFlangeSingle(ctx, half - 3, size * 0.16, size);
  ctx.restore();

  // 外壳描边
  ctx.strokeStyle = '#7a5a2c';
  ctx.lineWidth = 3;
  roundRect(ctx, -half * 0.82, -half * 0.82, half * 1.64, half * 1.64, 16);
  ctx.stroke();

  // 充满光晕
  if (filled) {
    ctx.save();
    ctx.globalAlpha = 0.55 + Math.sin(time * 0.004) * 0.2;
    const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, half * 0.9);
    glow.addColorStop(0, 'rgba(100,200,255,0.55)');
    glow.addColorStop(1, 'rgba(100,200,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-half, -half, half * 2, half * 2);
    ctx.restore();
  }

  ctx.restore();
}

// ========= 旋转动画过渡（点击旋转的 pipe）=========
export function drawRotatingPipe(ctx, x, y, size, type, fromRot, toRot, t, filled, time = 0) {
  ctx.save();
  // 快速摆动
  const overshoot = Math.sin(t * Math.PI) * 0.2;
  const rot = fromRot + (toRot - fromRot) * t + overshoot;
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate((rot * Math.PI) / 2);

  const openM = openMask(type, 0);
  drawPipeArms(ctx, openM, size);
  if (filled) drawPipeWater(ctx, openM, size, 1, time);
  drawFlanges(ctx, openM, size);
  drawPipeCenter(ctx, size);

  ctx.restore();
}

// ========= 水流动画 - 装饰气泡（只在已注满的格子） =========
export function drawWaterFlowFx(ctx, filledCells, cellSize, offsetX, offsetY, time) {
  ctx.save();
  for (const key of filledCells) {
    const [r, c] = key.split(',').map(Number);
    const cx = offsetX + c * cellSize + cellSize / 2;
    const cy = offsetY + r * cellSize + cellSize / 2;
    const phase = ((r * 3.7 + c * 2.3) * 0.13 + time * 0.00045) % 1;
    const px = cx + Math.sin(time * 0.002 + r + c) * cellSize * 0.08;
    const py = cy + cellSize * 0.25 - phase * cellSize * 0.5;
    const bubSize = 2.5 + Math.sin(time * 0.005 + r * 2 + c) * 1.2;
    ctx.globalAlpha = 0.5 * Math.sin(phase * Math.PI);
    ctx.fillStyle = '#d8f2ff';
    ctx.beginPath();
    ctx.arc(px, py, bubSize, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ========= 通用 roundRect =========
export function roundRect(ctx, x, y, w, h, r) {
  if (w <= 0 || h <= 0) return; // 宽高为 0/负值时直接跳过（如进度条初始帧）
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ========= 主视觉 Logo 绘制（白字 + 蓝色粗描边 + 柔和阴影，对齐 post.png）=========
export function drawLogo(ctx, w, h, time, safeW) {
  // safeW: cover 裁边后实际可见宽度（未传则按全宽）
  const lw = Math.min(w, safeW || w);
  ctx.save();
  const titleY = h * 0.48;
  ctx.font = `bold ${Math.min(lw / 13.5, 118)}px "Baloo 2", "Fredoka", "Comic Sans MS", "Segoe UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 柔和蓝色投影
  ctx.shadowColor = 'rgba(30, 96, 144, 0.55)';
  ctx.shadowBlur = 18 + Math.sin(time * 0.003) * 6;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 8;

  // 粗蓝描边（双层，外深内亮）
  ctx.lineJoin = 'round';
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#1e6090';
  ctx.strokeText('Plumber Pipe', w / 2, titleY);
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#bfe6ff';
  ctx.strokeText('Plumber Pipe', w / 2, titleY);

  // 白色填充（带轻微蓝阴影）
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Plumber Pipe', w / 2, titleY);

  // 副标题（白字 + 蓝阴影）
  ctx.shadowBlur = 8;
  ctx.shadowColor = 'rgba(30, 96, 144, 0.6)';
  ctx.font = `bold ${Math.min(lw / 26, 38)}px "Baloo 2", "Fredoka", "Comic Sans MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Rotate Pipes. Build the Flow.', w / 2, titleY + 84);

  ctx.restore();
}

// ========= 关卡编号圆圈 =========
export function drawLevelBadge(ctx, cx, cy, size, levelNum, locked, stars, time) {
  ctx.save();
  ctx.translate(cx, cy);

  // 底圆
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  const baseGrad = ctx.createRadialGradient(-size * 0.2, -size * 0.2, 5, 0, 0, size * 0.5);
  if (locked) {
    baseGrad.addColorStop(0, '#5a6070');
    baseGrad.addColorStop(1, '#2a3040');
  } else {
    baseGrad.addColorStop(0, '#78c4f0');
    baseGrad.addColorStop(0.5, '#3f9ed0');
    baseGrad.addColorStop(1, '#1e6090');
  }
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 内圈
  ctx.strokeStyle = locked ? '#4a5060' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
  ctx.stroke();

  // 编号
  ctx.fillStyle = locked ? '#8090a0' : '#ffffff';
  ctx.font = `bold ${size * 0.35}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (locked) {
    ctx.fillText('🔒', 0, 0);
  } else {
    ctx.fillText(String(levelNum), 0, 0);
  }

  // 下方星星
  if (!locked && stars > 0) {
    const starY = size * 0.35;
    for (let i = 0; i < 3; i++) {
      const sx = (i - 1) * size * 0.18;
      drawStar(ctx, sx, starY, size * 0.08, '#ffd54f', '#ffa020');
    }
  }

  ctx.restore();
}

function drawStar(ctx, cx, cy, r, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI / 2) + i * ((Math.PI * 2) / 5);
    const ax = cx + Math.cos(a) * r;
    const ay = cy - Math.sin(a) * r;
    if (i === 0) ctx.moveTo(ax, ay); else ctx.lineTo(ax, ay);
    const b = a + Math.PI / 5;
    const bx = cx + Math.cos(b) * r * 0.5;
    const by = cy - Math.sin(b) * r * 0.5;
    ctx.lineTo(bx, by);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// ========= 水龙头/堵头 stub =========
export function drawStub(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  const half = size / 2;
  const r = half * 0.45;
  // 半球堵头
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 3, 0, 0, r);
  grad.addColorStop(0, '#e0e6ed');
  grad.addColorStop(0.5, '#a0a8b0');
  grad.addColorStop(1, '#505860');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a3038';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}
