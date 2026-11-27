// 域名锁模块
import { enforceDomain, checkDomain } from '../../config/domains.config.js';
export const domain = {
  ok() { return checkDomain(); },
  run() { return enforceDomain(); }
};
export default domain;
