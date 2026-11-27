// 入口 - main.js
import { sdk } from './sdk/sdk.js';
import { Game, SCREENS } from './game/game.js';
import { UI } from './ui/ui.js';
import { enforceDomain } from '../config/domains.config.js';
import { GAME_CONFIG } from '../config/game.config.js';

async function boot() {
  // 1. 域名检查
  const domainResult = enforceDomain();
  if (!domainResult.ok) {
    const block = document.getElementById('domain-block');
    block.classList.remove('hidden');
    return; // 等待自动跳转
  }

  // 2. SDK 初始化（i18n、save、ads）
  await sdk.init();

  // 3. 创建游戏实例
  const canvas = document.getElementById('game-canvas');
  const game = new Game(canvas);

  // 4. 创建 UI 并绑定回调
  const ui = new UI(game);

  // 5. 屏幕状态驱动
  const origSet = game.setScreen.bind(game);
  game.setScreen = function(screen) {
    origSet(screen);
    if (screen === SCREENS.LOADING) ui.hideAll();
    else ui.show(screen);
  };

  // 6. 启动渲染循环
  game.start();

  // 7. 加载 -> 菜单（由 loading 自动推进）
  game.setScreen(SCREENS.LOADING);

  // 8. 音频初始化手势
  const resumeAudio = () => {
    sdk.audio.resume();
    if (!GAME_CONFIG.sound.musicMuted) sdk.audio.startMusic();
    document.removeEventListener('click', resumeAudio);
    document.removeEventListener('touchstart', resumeAudio);
  };
  document.addEventListener('click', resumeAudio);
  document.addEventListener('touchstart', resumeAudio);

  // 9. 首次进入教学
  if (!sdk.save.data.tutorialSeen) {
    setTimeout(() => ui.showTutorial(), 2000);
  }

  // 10. 窗口 resize - 自适应缩放（cover 模式：铺满窗口，居中裁边，无 letterbox 缝隙）
  const resize = () => {
    const wrap = document.getElementById('game-wrap');
    const w = wrap.clientWidth, h = wrap.clientHeight;
    const scale = Math.max(w / game.W, h / game.H);
    canvas.style.width = (game.W * scale) + 'px';
    canvas.style.height = (game.H * scale) + 'px';
    // cover 裁边后画布内实际可见宽度（供 Logo 等宽元素自适应）
    game.safeW = Math.min(game.W, game.H * w / h);
  };
  window.addEventListener('resize', resize);
  resize();

  // 11. 可见性处理
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREENS.PLAYING) {
      game.setScreen(SCREENS.PAUSED);
    }
  });

  console.log('[Plumber Pipe] Boot complete');
}

boot().catch(err => {
  console.error('[Plumber Pipe] Boot failed:', err);
});
