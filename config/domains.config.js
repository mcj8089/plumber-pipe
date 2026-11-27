// 域名锁配置：仅允许本地 localhost 与 pipygames.com 域名下正常运行
// 其他域名加载完成后等待 3 秒自动跳转至 pipygames.com
export const DOMAINS_CONFIG = {
  allowed: [
    'localhost',
    '127.0.0.1',
    'pipygames.com',
    // 允许子域
    '*.pipygames.com'
  ],
  redirect: 'https://pipygames.com',
  redirectDelayMs: 3000
};

export function checkDomain() {
  const hostname = window.location.hostname || '';
  const allowed = DOMAINS_CONFIG.allowed;
  for (const rule of allowed) {
    if (rule.startsWith('*.')) {
      const suffix = rule.slice(1); // ".pipygames.com"
      if (hostname.endsWith(suffix)) return true;
    } else {
      if (hostname === rule) return true;
    }
  }
  return false;
}

export function enforceDomain() {
  if (checkDomain()) return { ok: true };
  setTimeout(() => {
    window.location.href = DOMAINS_CONFIG.redirect;
  }, DOMAINS_CONFIG.redirectDelayMs);
  return { ok: false, redirecting: DOMAINS_CONFIG.redirect };
}
