// 社媒分享模块 - 海外主流平台
import { t, i18n } from './i18n.js';
import { GAME_CONFIG } from '../../config/game.config.js';

const SHARE_URL = 'https://pipygames.com';
const TITLE = GAME_CONFIG.title;

const PLATFORMS = [
  { id: 'facebook', label: 'Facebook', icon: '📘', type: 'url', url: (u, tx) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  { id: 'x',        label: 'X / Twitter', icon: '𝕏', type: 'url', url: (u, tx) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(u)}&text=${encodeURIComponent(tx)}` },
  { id: 'reddit',   label: 'Reddit',   icon: '🟠', type: 'url', url: (u, tx) => `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(tx)}` },
  { id: 'whatsapp', label: 'WhatsApp', icon: '💬', type: 'url', url: (u, tx) => `https://api.whatsapp.com/send?text=${encodeURIComponent(tx + ' ' + u)}` },
  { id: 'telegram', label: 'Telegram', icon: '✈️', type: 'url', url: (u, tx) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(tx)}` },
  { id: 'linkedin', label: 'LinkedIn', icon: '💼', type: 'url', url: (u, tx) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { id: 'youtube',  label: 'YouTube',  icon: '▶️', type: 'card' },
  { id: 'tiktok',   label: 'TikTok',    icon: '🎵', type: 'card' },
  { id: 'instagram',label: 'Instagram',icon: '📷', type: 'card' }
];

export const share = {
  platforms: PLATFORMS,
  url: SHARE_URL,
  title: TITLE,

  // 文案生成
  buildMessage(nickname = '') {
    if (nickname && nickname.trim()) {
      return t('shareMessageWithName', { name: nickname.trim(), gameTitle: TITLE, url: SHARE_URL });
    }
    return t('shareMessage', { gameTitle: TITLE, url: SHARE_URL });
  },

  // 移动端: Web Share API
  async nativeShare(nickname = '', imageDataUrl = null) {
    const text = this.buildMessage(nickname);
    const payload = { title: TITLE, text, url: SHARE_URL };
    if (imageDataUrl && navigator.canShare && navigator.canShare({ files: [new File([], 'i.png')] })) {
      try {
        const res = await fetch(imageDataUrl);
        const blob = await res.blob();
        const file = new File([blob], 'share.png', { type: 'image/png' });
        payload.files = [file];
      } catch {}
    }
    if (navigator.share) {
      await navigator.share(payload);
      this.track('native', true);
      return true;
    }
    return false;
  },

  // 桌面端: 打开分享 URL
  openPlatform(platformId, nickname = '') {
    const p = PLATFORMS.find(x => x.id === platformId);
    if (!p) return false;
    const text = this.buildMessage(nickname);
    if (p.type === 'url') {
      const url = p.url(SHARE_URL, text);
      window.open(url, '_blank', 'width=600,height=450');
      this.track(platformId, true);
      return true;
    }
    // card 类型：生成卡片
    return 'card';
  },

  // 复制链接
  async copyLink() {
    try {
      await navigator.clipboard.writeText(SHARE_URL);
      return true;
    } catch {
      // 降级
      const ta = document.createElement('textarea');
      ta.value = SHARE_URL;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); return true; } catch { return false; }
      finally { document.body.removeChild(ta); }
    }
  },

  // 埋点
  track(platform, result) {
    try {
      const ev = { event: 'share', platform, result, ts: Date.now(), game: TITLE };
      if (window.__ga__) window.__ga__('send', ev);
      if (window.__fbq__) window.__fbq__('track', 'Share', { platform });
      // 通用自定义事件
      window.dispatchEvent(new CustomEvent('share', { detail: ev }));
    } catch {}
  }
};
export default share;
