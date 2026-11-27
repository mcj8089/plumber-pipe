// 广告SDK配置位 - 预留接入接口
export const ADS_CONFIG = {
  enabled: true,
  // 各广告位 ID（接入时替换为实际值）
  slots: {
    interstitial: {
      id: 'ca-app-pub-XXXXXXXXXXXXXXXX/YYYYYYYYYY',
      name: '全局插屏'
    },
    rewarded: {
      id: 'ca-app-pub-XXXXXXXXXXXXXXXX/ZZZZZZZZZZ',
      name: '激励视频'
    },
    banner: {
      id: 'ca-app-pub-XXXXXXXXXXXXXXXX/AAAAAAAAAA',
      name: '底部横幅'
    }
  },
  // 渠道开关
  channels: {
    admob: true,
    facebook: false,
    unity: false,
    ironSource: false
  },
  // 展示频率控制
  frequency: {
    interstitialEveryLevels: 3,  // 每过 N 关弹一次插屏
    rewardedEveryLevels: 5,
    bannerAutoShow: false,
    bannerPosition: 'bottom'
  }
};

let AdSDK = null;

export function getAdSDK() {
  return AdSDK;
}

// 模拟 SDK（接入后替换为真实 SDK）
class MockAdSDK {
  constructor() {
    this.initialized = false;
  }
  async init() {
    this.initialized = true;
    return true;
  }
  async showInterstitial() { return true; }
  async showRewarded() {
    // 100% 奖励
    return { rewarded: true };
  }
  async showBanner() { return true; }
  hideBanner() { return true; }
  on(event, cb) { /* noop */ }
}

export async function initAds() {
  if (!ADS_CONFIG.enabled) return null;
  AdSDK = new MockAdSDK();
  await AdSDK.init();
  return AdSDK;
}
