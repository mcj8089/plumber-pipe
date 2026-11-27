// 国际化 i18n 模块
import { LOCALES, t as _t, setLanguage as _setLang } from '../../config/locales.js';

export const t = _t;
export const setLanguage = _setLang;

export const i18n = {
  get current() { return LOCALES.current; },
  set current(v) { _setLang(v); },
  setLanguage: _setLang,
  t: _t,
  // 默认从 URL hash / localStorage 读取
  init() {
    const hash = (window.location.hash || '').toLowerCase();
    const saved = localStorage.getItem('plumber_lang');
    let lang = null;
    if (hash.includes('lang=en')) lang = 'en';
    else if (hash.includes('lang=zh')) lang = 'zh';
    if (!lang && saved) lang = saved;
    if (!lang) lang = 'en'; // 默认英文
    this.current = lang;
    localStorage.setItem('plumber_lang', lang);
    return lang;
  }
};
export default i18n;
