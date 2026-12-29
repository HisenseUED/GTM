import type { App } from 'vue';
import { createI18n } from 'vue-i18n';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import enUS from './en-US';
import koKR from './ko-KR';
import zhCN from './zh-CN';
import zhTW from './zh-TW';
import ruRU from './ru-RU';
import { getLocalSetting } from '@chatbi/shared/store/modules/app/helper';
export type Language = 'zh-CN' | 'zh-TW' | 'en-US' | 'ko-KR' | 'ru-RU';

const savedSetting = getLocalSetting();
const defaultLocale = savedSetting?.language || 'zh-CN';

const i18n = createI18n({
  locale: defaultLocale,
  fallbackLocale: 'en-US',
  allowComposition: true,
  messages: {
    'en-US': enUS,
    'ko-KR': koKR,
    'zh-CN': zhCN,
    'zh-TW': zhTW,
    'ru-RU': ruRU,
  },
});

export const t = i18n.global.t;

export function setLocale(locale: Language) {
  i18n.global.locale = locale;
}

export function setupI18n(app: App) {
  app.use(i18n);
  // 统一设置 dayjs 中文 locale，避免各组件重复调用产生全局副作用
  dayjs.locale('zh-cn');
}

export default i18n;

/** 获取 i18n 实例 */
export function getI18n() {
  return i18n;
}
