/*
 * @Description: 页面内滚动辅助：滑到底部「数据来源 / 更新时间」模块并短暂高亮
 */

/**
 * 平滑滚动到页面底部的数据更新时间模块（带 data-gtm-data-source 标记），并闪一下底色提示位置
 * @returns {void}
 */
export function scrollToDataSource(): void {
  const el = document.querySelector<HTMLElement>('[data-gtm-data-source]');
  if (!el) {
    return;
  }
  el.scrollIntoView({ behavior: 'smooth', block: 'end' });
  // 滚动结束前后闪一下底色（浏览器不支持 Web Animations 时忽略）
  if (typeof el.animate === 'function') {
    el.animate(
      [{ boxShadow: '0 0 0 2px rgba(0,170,166,0.55)' }, { boxShadow: '0 0 0 2px rgba(0,170,166,0)' }],
      { duration: 1400, delay: 300, easing: 'ease-out' },
    );
  }
}
