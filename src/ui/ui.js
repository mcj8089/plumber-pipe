// DOM UI 层 - 所有界面元素
import { t, i18n } from '../core/i18n.js';
import { audio } from '../core/audio.js';
import { save } from '../core/save.js';
import { share } from '../core/share.js';
import { GAME_CONFIG } from '../../config/game.config.js';
import { LEVELS } from '../../config/levels.js';
import { SCREENS } from '../game/game.js';

export class UI {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('ui-layer');
    this.root.innerHTML = '';
    this.current = null; // 当前 screen

    // 屏幕容器
    this.screens = {
      menu: this._mkScreen(),
      levelSelect: this._mkScreen(),
      hud: this._mkScreen(),
      pause: this._mkScreen(),
      results: this._mkScreen(),
      share: this._mkScreen(),
      tutorial: this._mkScreen()
    };
    this.root.append(...Object.values(this.screens));

    this._setupGameCallbacks();
  }

  _mkScreen() {
    const d = document.createElement('div');
    d.className = 'ui-screen';
    return d;
  }

  _setupGameCallbacks() {
    this.game.hudCallbacks.updateTime = (s) => this.updateTime(s);
    this.game.hudCallbacks.updateLevel = (n) => this.updateLevel(n);
    this.game.hudCallbacks.showResults = (type, stars, time) => this.showResults(type, stars, time);
  }

  // ============ 主入口：根据 screen 切换 DOM ============
  show(screen) {
    this.current = screen;
    // 全部隐藏
    for (const el of Object.values(this.screens)) el.classList.remove('show');
    switch (screen) {
      case SCREENS.MENU: this._buildMenu(); break;
      case SCREENS.LEVEL_SELECT: this._buildLevelSelect(); break;
      case SCREENS.PLAYING: this._buildHUD(); break;
      case SCREENS.PAUSED: this._buildHUD(); this._buildPause(); break;
      case SCREENS.RESULTS: this._buildResults(); break;
    }
  }

  hideAll() {
    for (const el of Object.values(this.screens)) el.classList.remove('show');
  }

  // ============ 菜单 ============
  _buildMenu() {
    const el = this.screens.menu;
    el.innerHTML = '';
    el.classList.add('show');

    // 按钮组 - logo 副标题(约 56%)下方 (按钮放在 62%)
    const btnGroup = document.createElement('div');
    btnGroup.className = 'btn-group';
    btnGroup.style.top = '62%';
    btnGroup.style.left = '50%';
    btnGroup.style.transform = 'translateX(-50%)';
    btnGroup.style.flexDirection = 'column';

    const play = this._mkBigBtn(t('playBtn'), '#3fb5f0');
    play.onclick = () => {
      audio.click();
      this.game.loadLevel(Math.max(0, save.data.unlocked - 1));
      this.show(SCREENS.PLAYING);
    };

    const levels = this._mkBigBtn(t('levelsBtn'), '#f0a830');
    levels.onclick = () => {
      audio.click();
      this.show(SCREENS.LEVEL_SELECT);
    };

    const how = this._mkBigBtn(t('howToPlayBtn'), '#88c070');
    how.onclick = () => {
      audio.click();
      this.showTutorial();
    };

    btnGroup.append(play, levels, how);
    el.appendChild(btnGroup);

    // 社交链接 & 设置图标
    const bottomBar = document.createElement('div');
    bottomBar.style.cssText = 'position:absolute; bottom:28px; left:0; right:0; display:flex; justify-content:center; gap:18px;';

    const shareBtn = this._mkIconBtn('🔗', t('shareTitle', { gameTitle: GAME_CONFIG.title }));
    shareBtn.onclick = () => { audio.click(); this.showSharePanel(); };

    const setBtn = this._mkIconBtn('⚙️', t('settingsBtn'));
    setBtn.onclick = () => { audio.click(); this.showSettings(); };

    const musicBtn = this._mkIconBtn(GAME_CONFIG.sound.musicMuted ? '🔇' : '🎵', t('music'));
    musicBtn.onclick = () => {
      audio.click();
      GAME_CONFIG.sound.musicMuted = !GAME_CONFIG.sound.musicMuted;
      audio.setMusicMuted(GAME_CONFIG.sound.musicMuted);
      musicBtn.textContent = GAME_CONFIG.sound.musicMuted ? '🔇' : '🎵';
    };

    bottomBar.append(shareBtn, setBtn, musicBtn);
    el.appendChild(bottomBar);
  }

  _mkBigBtn(text, color) {
    const b = document.createElement('button');
    b.className = 'big-btn';
    b.textContent = text;
    b.style.background = `linear-gradient(180deg, ${color}, ${this._darken(color, 0.35)})`;
    b.style.setProperty('--bd', this._darken(color, 0.5));
    b.onmouseenter = () => audio.hover();
    return b;
  }
  _mkIconBtn(icon, title) {
    const b = document.createElement('button');
    b.className = 'icon-btn';
    b.textContent = icon;
    b.title = title;
    b.onmouseenter = () => audio.hover();
    return b;
  }
  _darken(hex, amount) {
    const c = hex.replace('#', '');
    const r = Math.max(0, parseInt(c.slice(0, 2), 16) * (1 - amount));
    const g = Math.max(0, parseInt(c.slice(2, 4), 16) * (1 - amount));
    const b = Math.max(0, parseInt(c.slice(4, 6), 16) * (1 - amount));
    return `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
  }

  // ============ 关卡选择 ============
  _buildLevelSelect() {
    const el = this.screens.levelSelect;
    el.innerHTML = '';
    el.classList.add('show');

    const title = document.createElement('div');
    title.className = 'screen-title';
    title.textContent = t('levelSelect');
    title.style.top = '5%';
    el.appendChild(title);

    // 返回按钮
    const back = this._mkIconBtn('←', t('menu'));
    back.style.position = 'absolute'; back.style.left = '20px'; back.style.top = '20px';
    back.onclick = () => { audio.click(); this.show(SCREENS.MENU); this.game.setScreen(SCREENS.MENU); };
    el.appendChild(back);

    // 关卡网格
    const grid = document.createElement('div');
    grid.className = 'level-grid';
    const unlocked = save.data.unlocked;
    LEVELS.forEach((lv, i) => {
      const btn = document.createElement('button');
      btn.className = 'level-card';
      const locked = i + 1 > unlocked;
      const saved = save.getLevel(i + 1);
      btn.innerHTML = `
        <div class="level-num">${locked ? '🔒' : i + 1}</div>
        <div class="level-stars">${'★'.repeat(saved.stars)}${'☆'.repeat(3 - saved.stars)}</div>
      `;
      if (locked) btn.classList.add('locked');
      btn.onclick = () => {
        if (locked) { audio.locked(); return; }
        audio.click();
        this.game.loadLevel(i);
        this.show(SCREENS.PLAYING);
      };
      grid.appendChild(btn);
    });
    el.appendChild(grid);
  }

  // ============ 游戏内 HUD ============
  _buildHUD() {
    const el = this.screens.hud;
    el.innerHTML = '';
    el.classList.add('show');

    // 顶栏
    const topbar = document.createElement('div');
    topbar.className = 'hud-topbar';

    const menuBtn = this._mkIconBtn('←', t('menu'));
    menuBtn.onclick = () => {
      audio.click();
      if (confirm(t('quitConfirm'))) {
        this.show(SCREENS.MENU);
        this.game.setScreen(SCREENS.MENU);
      }
    };

    const levelLabel = document.createElement('div');
    levelLabel.className = 'hud-label';
    levelLabel.id = 'hud-level';
    levelLabel.textContent = `${t('level')}: ${this.game.levelIndex + 1}`;

    const timeLabel = document.createElement('div');
    timeLabel.className = 'hud-label';
    timeLabel.id = 'hud-time';
    timeLabel.textContent = `${t('time')}: ${this.game.secondsLeft}s`;

    const pauseBtn = this._mkIconBtn('⏸', t('pause'));
    pauseBtn.onclick = () => {
      audio.click();
      this.show(SCREENS.PAUSED);
      this.game.setScreen(SCREENS.PAUSED);
    };

    topbar.append(menuBtn, levelLabel, timeLabel, pauseBtn);
    el.appendChild(topbar);

    // 实时提示 - 源和目标光环
    const hintLayer = document.createElement('div');
    hintLayer.className = 'hud-hints';
    this._buildHints(hintLayer);
    el.appendChild(hintLayer);
  }

  _buildHints(container) {
    const config = GAME_CONFIG.grid;
    const game = this.game;
    if (!game.level) return;

    // 把 canvas 坐标换算成百分比 (canvas 是 1920x1080)
    const cell = config.cellSize;
    const scaleW = 100 / GAME_CONFIG.canvas.width;
    const scaleH = 100 / GAME_CONFIG.canvas.height;

    const placeHint = (r, c, label, color) => {
      const h = document.createElement('div');
      h.className = 'hint-pulse';
      h.style.left = `${(config.offsetX + c * cell + cell / 2) * scaleW}%`;
      h.style.top = `${(config.offsetY + r * cell + cell / 2) * scaleH}%`;
      h.style.borderColor = color;
      const txt = document.createElement('div');
      txt.className = 'hint-text';
      txt.textContent = label;
      h.appendChild(txt);
      container.appendChild(h);
    };
    placeHint(game.level.source.row, game.level.source.col, t('hintSource'), '#6fd080');
    placeHint(game.level.goal.row, game.level.goal.col, t('hintGoal'), '#f06060');
  }

  updateTime(s) {
    const el = document.getElementById('hud-time');
    if (el) el.textContent = `${t('time')}: ${s}s`;
  }
  updateLevel(n) {
    const el = document.getElementById('hud-level');
    if (el) el.textContent = `${t('level')}: ${n}`;
  }

  // ============ 暂停 ============
  _buildPause() {
    const el = this.screens.pause;
    el.innerHTML = '';
    el.classList.add('show');
    el.style.position = 'fixed';
    el.style.inset = '0';
    el.style.background = 'rgba(0,0,0,0.6)';
    el.style.display = 'flex';
    el.style.flexDirection = 'column';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.zIndex = 100;

    const title = document.createElement('div');
    title.className = 'screen-title';
    title.textContent = t('paused');
    el.appendChild(title);

    const resume = this._mkBigBtn(t('resume'), '#3fb5f0');
    resume.onclick = () => {
      audio.click();
      el.classList.remove('show');
      this.game.setScreen(SCREENS.PLAYING);
    };

    const restart = this._mkBigBtn(t('restart'), '#f0a830');
    restart.onclick = () => {
      audio.click();
      this.game.loadLevel(this.game.levelIndex);
      el.classList.remove('show');
      this.show(SCREENS.PLAYING);
    };

    const menu = this._mkBigBtn(t('menu'), '#88c070');
    menu.onclick = () => {
      audio.click();
      this.game.setScreen(SCREENS.MENU);
      el.classList.remove('show');
      this.show(SCREENS.MENU);
    };

    el.append(resume, restart, menu);
  }

  // ============ 结算 ============
  showResults(type, stars, time) {
    this._buildResults();
    // 数据由 showResults 回调渲染
  }
  _buildResults() {
    const el = this.screens.results;
    el.innerHTML = '';
    el.classList.add('show');

    const game = this.game;
    const isWin = game.reachedGoal;
    const stars = isWin ? game.resultStars : 0;
    const timeLeft = isWin ? game.resultTime : 0;
    const timeUsed = GAME_CONFIG.time.perLevel - timeLeft;

    const panel = document.createElement('div');
    panel.className = 'results-panel';

    const title = document.createElement('div');
    title.className = 'results-title';
    title.textContent = isWin ? t('levelComplete') : t('levelFailed');
    panel.appendChild(title);

    // 星星
    const starsRow = document.createElement('div');
    starsRow.className = 'results-stars';
    for (let i = 0; i < 3; i++) {
      const s = document.createElement('div');
      s.className = 'result-star' + (i < stars ? ' on' : '');
      s.textContent = i < stars ? '★' : '☆';
      starsRow.appendChild(s);
    }
    panel.appendChild(starsRow);

    // 统计
    const stats = document.createElement('div');
    stats.className = 'results-stats';
    if (isWin) {
      stats.innerHTML = `
        <div>${t('bestTime')}: ${timeUsed}s</div>
      `;
    } else {
      stats.innerHTML = `<div>${t('noTime')}</div>`;
    }
    panel.appendChild(stats);

    // 按钮
    const btns = document.createElement('div');
    btns.className = 'results-btns';

    const retry = this._mkBigBtn(t('retry'), '#3fb5f0');
    retry.onclick = () => {
      audio.click();
      this.game.loadLevel(this.game.levelIndex);
      this.show(SCREENS.PLAYING);
    };

    const shareBtn = this._mkBigBtn(t('shareTitle', { gameTitle: GAME_CONFIG.title }), '#88c070');
    shareBtn.onclick = () => { audio.click(); this.showSharePanel(); };

    const menuBtn = this._mkBigBtn(t('backToLevels'), '#607080');
    menuBtn.onclick = () => {
      audio.click();
      this.game.setScreen(SCREENS.LEVEL_SELECT);
      this.show(SCREENS.LEVEL_SELECT);
    };

    btns.append(retry, shareBtn, menuBtn);

    // 下一关
    if (isWin && this.game.levelIndex < LEVELS.length - 1) {
      const next = this._mkBigBtn(t('nextLevel'), '#f0a830');
      next.onclick = () => {
        audio.click();
        this.game.loadLevel(this.game.levelIndex + 1);
        this.show(SCREENS.PLAYING);
      };
      btns.appendChild(next);
    }
    panel.appendChild(btns);
    el.appendChild(panel);
  }

  // ============ 设置弹窗 ============
  showSettings() {
    const el = document.createElement('div');
    el.className = 'modal-bg';
    el.innerHTML = `
      <div class="modal-panel">
        <h2>${t('settings')}</h2>
        <div class="settings-row">
          <span>${t('masterVolume')}</span>
          <input type="range" min="0" max="100" value="${GAME_CONFIG.sound.masterVolume * 100}" data-vol="master">
          <span class="vol-val">${Math.round(GAME_CONFIG.sound.masterVolume * 100)}%</span>
        </div>
        <div class="settings-row">
          <span>${t('musicVolume')}</span>
          <input type="range" min="0" max="100" value="${GAME_CONFIG.sound.musicVolume * 100}" data-vol="music">
          <span class="vol-val">${Math.round(GAME_CONFIG.sound.musicVolume * 100)}%</span>
        </div>
        <div class="settings-row">
          <span>${t('sfxVolume')}</span>
          <input type="range" min="0" max="100" value="${GAME_CONFIG.sound.sfxVolume * 100}" data-vol="sfx">
          <span class="vol-val">${Math.round(GAME_CONFIG.sound.sfxVolume * 100)}%</span>
        </div>
        <div class="settings-row">
          <span>${t('music')}</span>
          <button class="toggle-btn" data-key="music">${GAME_CONFIG.sound.musicMuted ? t('off') : t('on')}</button>
        </div>
        <div class="settings-row">
          <span>${t('sound')}</span>
          <button class="toggle-btn" data-key="sound">${GAME_CONFIG.sound.muted ? t('off') : t('on')}</button>
        </div>
        <div class="settings-actions">
          <button class="big-btn" id="settings-close">${t('resume')}</button>
          <button class="big-btn" id="tutorial-replay" style="background:linear-gradient(180deg,#88c070,#4a8030)">${t('tutorialReplay')}</button>
        </div>
      </div>
    `;
    this.root.appendChild(el);

    el.querySelectorAll('input[type=range]').forEach(sl => {
      sl.oninput = () => {
        const v = parseInt(sl.value, 10) / 100;
        sl.parentElement.querySelector('.vol-val').textContent = Math.round(v * 100) + '%';
        if (sl.dataset.vol === 'master') GAME_CONFIG.sound.masterVolume = v;
        if (sl.dataset.vol === 'music') GAME_CONFIG.sound.musicVolume = v;
        if (sl.dataset.vol === 'sfx') GAME_CONFIG.sound.sfxVolume = v;
        audio._applyVolumes();
      };
    });

    el.querySelectorAll('.toggle-btn').forEach(b => {
      b.onclick = () => {
        audio.click();
        if (b.dataset.key === 'music') {
          GAME_CONFIG.sound.musicMuted = !GAME_CONFIG.sound.musicMuted;
          audio.setMusicMuted(GAME_CONFIG.sound.musicMuted);
        } else if (b.dataset.key === 'sound') {
          GAME_CONFIG.sound.muted = !GAME_CONFIG.sound.muted;
          audio.setMuted(GAME_CONFIG.sound.muted);
        }
        b.textContent = b.dataset.key === 'music'
          ? (GAME_CONFIG.sound.musicMuted ? t('off') : t('on'))
          : (GAME_CONFIG.sound.muted ? t('off') : t('on'));
      };
    });

    el.querySelector('#settings-close').onclick = () => { audio.click(); el.remove(); };
    el.querySelector('#tutorial-replay').onclick = () => { audio.click(); el.remove(); this.showTutorial(); };
    el.onclick = (e) => { if (e.target === el) el.remove(); };
  }

  // ============ 分享面板 ============
  showSharePanel() {
    const el = document.createElement('div');
    el.className = 'modal-bg';
    el.innerHTML = `
      <div class="modal-panel share-panel">
        <h2>${t('shareTitle', { gameTitle: GAME_CONFIG.title })}</h2>
        <p class="share-sub">${t('shareSubtitle')}</p>
        <div class="nickname-row">
          <label>${t('nicknameLabel')}</label>
          <input type="text" id="share-nick" placeholder="${t('nicknamePlaceholder')}" maxlength="20">
        </div>
        <div class="share-platforms">
          ${share.platforms.map(p => `<button class="share-plat-btn" data-plat="${p.id}"><span>${p.icon}</span>${p.label}</button>`).join('')}
        </div>
        <div class="share-actions">
          <button class="big-btn" id="copy-link">${t('copyLink')}</button>
          <button class="big-btn" id="native-share" style="background:linear-gradient(180deg,#7dd4ff,#3fb5f0)">📱 ${t('sharePlatform') || 'Share'}</button>
          <button class="big-btn" id="share-close" style="background:linear-gradient(180deg,#607080,#3a4555)">${t('menu')}</button>
        </div>
      </div>
    `;
    this.root.appendChild(el);

    const nickInput = el.querySelector('#share-nick');

    el.querySelectorAll('.share-plat-btn').forEach(b => {
      b.onclick = async () => {
        audio.click();
        const plat = b.dataset.plat;
        const nick = nickInput.value.trim();
        const result = share.openPlatform(plat, nick);
        if (result === 'card') {
          // 生成分享卡片
          await this._showShareCard(nick, plat);
        }
      };
    });

    el.querySelector('#copy-link').onclick = async () => {
      audio.click();
      await share.copyLink();
      el.querySelector('#copy-link').textContent = t('copied');
      setTimeout(() => { el.querySelector('#copy-link').textContent = t('copyLink'); }, 2000);
    };

    el.querySelector('#native-share').onclick = async () => {
      audio.click();
      const nick = nickInput.value.trim();
      const ok = await share.nativeShare(nick);
      if (!ok) await share.copyLink();
    };

    el.querySelector('#share-close').onclick = () => { audio.click(); el.remove(); };
    el.onclick = (e) => { if (e.target === el) el.remove(); };
  }

  async _showShareCard(nickname, platform) {
    // 生成一张带二维码的分享卡片（canvas 截图 + 文字）
    const canvas = this.game.canvas;
    const w = canvas.width, h = canvas.height;
    const out = document.createElement('canvas');
    out.width = 600; out.height = 700;
    const octx = out.getContext('2d');

    // 背景（明亮天空）
    const cardBg = octx.createLinearGradient(0, 0, 0, out.height);
    cardBg.addColorStop(0, '#a9e4ff');
    cardBg.addColorStop(0.45, '#d7f3ff');
    cardBg.addColorStop(1, '#bfe9a0');
    octx.fillStyle = cardBg;
    octx.fillRect(0, 0, out.width, out.height);
    // 游戏截图缩略
    octx.drawImage(canvas, 0, 40, out.width, out.width * 9 / 16);
    // 底部留白渐变
    const grad = octx.createLinearGradient(0, out.width * 9 / 16, 0, out.height);
    grad.addColorStop(0, 'rgba(143,227,106,0)');
    grad.addColorStop(1, '#bfe9a0');
    octx.fillStyle = grad;
    octx.fillRect(0, out.width * 9 / 16, out.width, out.height);

    // 标题
    octx.fillStyle = '#1e6090';
    octx.font = 'bold 32px "Baloo 2", "Comic Sans MS", sans-serif';
    octx.textAlign = 'center';
    octx.fillText(GAME_CONFIG.title, out.width / 2, out.width * 9 / 16 + 84);

    // 昵称
    if (nickname) {
      octx.fillStyle = '#2b3a4a';
      octx.font = '18px "Baloo 2", "Comic Sans MS", sans-serif';
      octx.fillText(`@${nickname}`, out.width / 2, out.width * 9 / 16 + 120);
    }

    // 网站
    octx.fillStyle = '#2f8fd6';
    octx.font = 'bold 22px "Baloo 2", "Comic Sans MS", sans-serif';
    octx.fillText('pipygames.com', out.width / 2, out.height - 30);

    const dataUrl = out.toDataURL('image/png');

    // 弹窗提示
    const tip = document.createElement('div');
    tip.className = 'modal-bg';
    tip.innerHTML = `
      <div class="modal-panel">
        <h3>${t('shareCard')}</h3>
        <img src="${dataUrl}" class="share-card-img">
        <p style="font-size:14px; color:#5a6b7c;">Open ${platform} app & paste link: pipygames.com</p>
        <button class="big-btn" id="card-close">OK</button>
      </div>
    `;
    this.root.appendChild(tip);
    tip.querySelector('#card-close').onclick = () => tip.remove();
  }

  // ============ 新手教学 ============
  showTutorial() {
    const steps = [
      { title: t('tutorialStep1Title'), desc: t('tutorialStep1Desc'), visual: 'tap' },
      { title: t('tutorialStep2Title'), desc: t('tutorialStep2Desc'), visual: 'connect' },
      { title: t('tutorialStep3Title'), desc: t('tutorialStep3Desc'), visual: 'water' }
    ];
    let i = 0;

    const el = document.createElement('div');
    el.className = 'tutorial-overlay';
    el.innerHTML = `
      <div class="tutorial-card">
        <canvas id="tut-canvas" width="500" height="300"></canvas>
        <h2 class="tut-title">${steps[0].title}</h2>
        <p class="tut-desc">${steps[0].desc}</p>
        <div class="tut-btns">
          <button id="tut-skip">${t('tutorialSkip')}</button>
          <button id="tut-next" class="big-btn">${t('tutorialNext')}</button>
        </div>
      </div>
    `;
    this.root.appendChild(el);

    const canvas = el.querySelector('#tut-canvas');
    const tctx = canvas.getContext('2d');

    function drawStep(idx) {
      tctx.clearRect(0, 0, canvas.width, canvas.height);
      const bg = tctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, '#bfe9ff');
      bg.addColorStop(1, '#e7f7ff');
      tctx.fillStyle = bg;
      tctx.fillRect(0, 0, canvas.width, canvas.height);
      // 简单管道示意
      const cell = 80;
      const cx = 80, cy = 110;
      tctx.strokeStyle = '#cfd8e2';
      tctx.lineWidth = 18;
      tctx.lineCap = 'round';
      if (idx === 0) {
        // 一个弯管 + 手指点击动画
        tctx.beginPath();
        tctx.moveTo(cx + cell / 2, cy);
        tctx.lineTo(cx + cell / 2, cy + cell);
        tctx.lineTo(cx + cell, cy + cell);
        tctx.stroke();
        // 手指
        const fx = cx + cell + 30 + Math.sin(performance.now() * 0.003) * 8;
        tctx.fillStyle = '#ff9040';
        tctx.beginPath();
        tctx.arc(fx, cy + cell + 20, 14, 0, Math.PI * 2);
        tctx.fill();
        tctx.fillStyle = '#fff';
        tctx.font = '12px sans-serif';
        tctx.fillText('👆', fx - 8, cy + cell + 25);
      } else if (idx === 1) {
        // 绿色源 -> 管道 -> 红色水表
        tctx.beginPath();
        tctx.moveTo(40, cy + cell / 2);
        tctx.lineTo(canvas.width - 40, cy + cell / 2);
        tctx.stroke();
        // 源圆
        tctx.fillStyle = '#6fd080';
        tctx.beginPath();
        tctx.arc(40, cy + cell / 2, 22, 0, Math.PI * 2);
        tctx.fill();
        // 水表
        tctx.fillStyle = '#f06060';
        tctx.beginPath();
        tctx.arc(canvas.width - 40, cy + cell / 2, 22, 0, Math.PI * 2);
        tctx.fill();
      } else {
        // 水填满 + 闪光
        tctx.strokeStyle = '#c0c8d0';
        tctx.beginPath();
        tctx.moveTo(40, cy + cell / 2);
        tctx.lineTo(canvas.width - 40, cy + cell / 2);
        tctx.stroke();
        const flow = Math.sin(performance.now() * 0.005) * 0.4 + 0.6;
        tctx.strokeStyle = `rgba(100,200,255,${flow})`;
        tctx.lineWidth = 10;
        tctx.beginPath();
        tctx.moveTo(40, cy + cell / 2);
        tctx.lineTo(canvas.width - 40, cy + cell / 2);
        tctx.stroke();
      }
      requestAnimationFrame(() => { if (el.isConnected) drawStep(i); });
    }
    drawStep(0);

    const title = el.querySelector('.tut-title');
    const desc = el.querySelector('.tut-desc');
    const nextBtn = el.querySelector('#tut-next');
    el.querySelector('#tut-skip').onclick = () => { audio.click(); el.remove(); };
    nextBtn.onclick = () => {
      audio.click();
      i++;
      if (i >= steps.length) {
        el.remove();
        save.data.tutorialSeen = true;
        save.flush();
        return;
      }
      title.textContent = steps[i].title;
      desc.textContent = steps[i].desc;
      if (i === steps.length - 1) nextBtn.textContent = t('tutorialDone');
    };
  }
}
