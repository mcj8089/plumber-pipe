// 管道类型定义 + 方向开口计算
// 使用位掩码: 上=N=1, 右=E=2, 下=S=4, 左=W=8
export const DIRS = { N: 1, E: 2, S: 4, W: 8 };
export const DIR_NAMES = ['', 'N', 'E', 'NE', 'S', 'NS', 'ES', 'NES', 'W', 'NW', 'EW', 'NEW', 'SW', 'NSW', 'ESW', 'NESW'];
export const DIR_OPPOSITE = { 1: 4, 2: 8, 4: 1, 8: 2 };
export const DIR_VECT = { 1: [0, -1], 2: [1, 0], 4: [0, 1], 8: [-1, 0] };

// 每种管道类型 + 旋转对应的开口掩码
// type 1 = 直管 (rotation: 0 水平 / 1 垂直)
// type 2 = 弯管 (rotation: 0 上-右 / 1 右-下 / 2 下-左 / 3 左-上)
// type 3 = T型三通 (rotation: 0 去上左下(堵右) / 1 去右下左(堵上) / 2 去左上右(堵下) / 3 去下右上(堵左))
// type 4 = 十字四通
export function openMask(type, rotation) {
  const r = ((rotation % 4) + 4) % 4;
  switch (type) {
    case 0: return 0; // 空
    case 1: return r % 2 === 0 ? (2 | 8) : (1 | 4); // H / V
    case 2:
      if (r === 0) return 1 | 2;   // N+E
      if (r === 1) return 2 | 4;   // E+S
      if (r === 2) return 4 | 8;   // S+W
      return 1 | 8;                 // W+N
    case 3:
      // 三通: 3开口
      if (r === 0) return 1 | 4 | 8;  // 开口 N S W (堵E)
      if (r === 1) return 1 | 2 | 4;  // N E S (堵W)
      if (r === 2) return 1 | 2 | 8;  // N E W (堵S)
      return 2 | 4 | 8;                // E S W (堵N)
    case 4: return 1 | 2 | 4 | 8;    // 全通
    default: return 0;
  }
}

// 源阀门: 向右开口 (默认朝右)
export const SOURCE_MASK = 2;
// 水表: 向左开口
export const GOAL_MASK = 8;

// 管道是否有某个方向的开口
export function hasOpening(type, rotation, dir) {
  const m = openMask(type, rotation);
  return (m & dir) !== 0;
}

// 邻居单元格的相对坐标: N->(0,-1)...
export function neighborOf(row, col, dir) {
  const [dx, dy] = DIR_VECT[dir];
  return { row: row + dy, col: col + dx };
}
