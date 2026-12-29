/**
 * ═════════════════════════════════════════════════
 * 共享枚举常量
 * ═════════════════════════════════════════════════
 */

import { getI18n } from '@chatbi/shared/locales';

// 菜单图标 - 由各子应用在本地 constants/enum 中定义
// 移除了 @envAsset SVG 导入，因为这些资源文件只在各子应用中存在

/**
 * 获取 i18n 翻译
 * 注意：i18n 实例在 @shared/i18n 模块加载时已创建
 */
const t = (key: string): string => {
  const i18n = getI18n();
  if (i18n?.global?.t) {
    return i18n.global.t(key);
  }
  return key;
};

/**
 * 创建带延迟翻译的选项对象
 * label 使用 getter，确保语言切换后能获取最新翻译
 * @param value 选项值
 * @param labelKey 翻译 key
 */
const createLazyOption = <T>(value: T, labelKey: string) => ({
  value,
  get label() {
    return t(labelKey);
  },
});

/** 布尔值映射（0/1） */
export const BOOLEAN_MAP = {
  TRUE: createLazyOption(1, 'map.boolean.true'),
  FALSE: createLazyOption(0, 'map.boolean.false'),
};
