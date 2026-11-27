// 水流连接算法 - BFS 从 source 出发填充可达管道
// 返回 filled: 已被水填充的 cell 坐标集合, reachedGoal: 是否到达水表

import { openMask, DIR_OPPOSITE, DIR_VECT, neighborOf } from './pipe_types.js';

export function computeWaterFlow(level) {
  const { rows, cols, cells, source, goal } = level;
  const filled = new Set();    // key: "r,c"
  const dist = new Map();      // key "r,c" -> 距源头的跳数（用于逐格流动动画）
  const visited = new Set();
  const queue = [{ row: source.row, col: source.col, fromDir: 0, d: 0 }];
  visited.add(`${source.row},${source.col}`);

  let reachedGoal = false;

  while (queue.length) {
    const cur = queue.shift();
    const { row, col, d } = cur;

    if (row === source.row && col === source.col) {
      // 源阀门: 朝 sourceDir 开口 (默认朝东)
      filled.add(`${row},${col}`);
      dist.set(`${row},${col}`, d);
      const outSide = DIR_OPPOSITE[level.sourceDir ?? 2]; // 邻居需具备的开口
      const n = neighborOf(row, col, level.sourceDir ?? 2);
      if (n.row >= 0 && n.row < rows && n.col >= 0 && n.col < cols) {
        const nCell = cells[n.row][n.col];
        if (nCell) {
          if (nCell.isGoal) {
            // 水表从 goalDir 侧进水 (默认西=8)
            if (outSide === (level.goalDir ?? 8)) {
              reachedGoal = true;
              filled.add(`${n.row},${n.col}`);
              dist.set(`${n.row},${n.col}`, d + 1);
            }
          } else if (nCell.type > 0) {
            const mask = openMask(nCell.type, nCell.rotation);
            if ((mask & outSide) !== 0) {
              visited.add(`${n.row},${n.col}`);
              queue.push({ row: n.row, col: n.col, fromDir: outSide, d: d + 1 });
            }
          }
        }
      }
      continue;
    }

    const cell = cells[row][col];
    if (!cell) continue;

    // 检查 fromDir 是否有开口接收
    if (cur.fromDir) {
      if (cell.isGoal) {
        if (cur.fromDir === (level.goalDir ?? 8)) { // 从 goalDir 侧进水 (默认 W)
          reachedGoal = true;
          filled.add(`${row},${col}`);
          dist.set(`${row},${col}`, d);
        }
        continue;
      }
      const mask = openMask(cell.type, cell.rotation);
      if ((mask & cur.fromDir) === 0) continue; // 没有对应开口
    }

    filled.add(`${row},${col}`);
    dist.set(`${row},${col}`, d);
    const mask = cell.isGoal ? 8 : openMask(cell.type, cell.rotation);

    // 从每个开口扩展（除了 fromDir）
    for (const dir of [1, 2, 4, 8]) {
      if ((mask & dir) === 0) continue;
      if (cur.fromDir && dir === cur.fromDir) continue;
      const n = neighborOf(row, col, dir);
      if (n.row < 0 || n.row >= rows || n.col < 0 || n.col >= cols) continue;
      const key = `${n.row},${n.col}`;
      if (visited.has(key)) continue;
      const opp = DIR_OPPOSITE[dir];
      const nCell = cells[n.row][n.col];
      if (!nCell) continue;
      if (nCell.isGoal) {
        // 水表需从 goalDir 侧进水（opp = 水流入水表的边）
        if (opp === (level.goalDir ?? 8)) {
          visited.add(key);
          queue.push({ row: n.row, col: n.col, fromDir: opp, d: d + 1 });
        }
      } else if (nCell.type > 0) {
        const nMask = openMask(nCell.type, nCell.rotation);
        if ((nMask & opp) !== 0) {
          visited.add(key);
          queue.push({ row: n.row, col: n.col, fromDir: opp, d: d + 1 });
        }
      }
    }
  }

  return { filled, reachedGoal, dist };
}

// 计算星级评价
export function computeStars(secondsLeft, timeConfig) {
  // timeConfig.perLevel 总时长, starThresholds [30,60,120]
  const thresholds = timeConfig.starThresholds;
  const max = timeConfig.perLevel;
  const elapsed = max - secondsLeft;
  if (elapsed <= thresholds[0]) return 3;
  if (elapsed <= thresholds[1]) return 2;
  if (elapsed <= thresholds[2]) return 1;
  return 0;
}
