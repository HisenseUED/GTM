/*
 * @Description: 全局省略号气泡：鼠标悬浮在被「…」省略的文字上时，显示完整内容气泡（样式同 Tooltip：深色底白字，圆角 4）
 *   - 只在文字真的被省略时出现（单行 text-overflow: ellipsis 或多行 line-clamp 溢出）
 *   - 已有 Naive Tooltip / n-ellipsis 处理的位置不重复显示（标记 data-no-ellipsis-tip，或位于 .n-ellipsis 内）
 *   - 显示期间临时移除元素 title，避免与浏览器原生提示叠加
 */
// 向上查找被省略元素的最大层数
const MAX_DEPTH = 4;
// 气泡与目标的间距
const GAP = 8;

/**
 * 元素文字是否被省略
 * @param {HTMLElement} el 元素
 * @returns {boolean} 是否被省略
 */
function isEllipsis(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  // 多行截断（-webkit-line-clamp）
  if (style.webkitLineClamp && style.webkitLineClamp !== 'none') {
    return el.scrollHeight > el.clientHeight + 1;
  }
  return style.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1;
}

/**
 * 安装全局省略号气泡（在 document 上监听，页面中所有省略文字自动生效）
 * @returns {() => void} 卸载函数
 */
export function installEllipsisTip(): () => void {
  let bubble: HTMLDivElement | null = null;
  let current: HTMLElement | null = null;
  let savedTitle: string | null = null;

  /**
   * 隐藏气泡并还原 title
   */
  function hide(): void {
    bubble?.remove();
    bubble = null;
    if (current && savedTitle !== null) {
      current.setAttribute('title', savedTitle);
    }
    current = null;
    savedTitle = null;
  }

  /**
   * 在目标上方显示气泡（上方放不下时放下方）
   * @param {HTMLElement} target 被省略元素
   * @param {string} text 完整文字
   */
  function show(target: HTMLElement, text: string): void {
    hide();
    current = target;
    savedTitle = target.getAttribute('title');
    target.removeAttribute('title');
    const el = document.createElement('div');
    el.textContent = text;
    el.setAttribute('role', 'tooltip');
    el.style.cssText =
      'position:fixed;z-index:4000;max-width:360px;padding:8px 14px;font-size:14px;line-height:1.5;color:#fff;' +
      'background:#1d2129;border-radius:4px;word-break:break-all;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,.15);';
    document.body.appendChild(el);
    const rect = target.getBoundingClientRect();
    const tip = el.getBoundingClientRect();
    const top = rect.top - tip.height - GAP < 8 ? rect.bottom + GAP : rect.top - tip.height - GAP;
    const left = Math.min(Math.max(8, rect.left + rect.width / 2 - tip.width / 2), window.innerWidth - tip.width - 8);
    el.style.top = `${top}px`;
    el.style.left = `${left}px`;
    bubble = el;
  }

  /**
   * 查找被省略的目标元素
   * @param {EventTarget | null} start 事件目标
   * @returns {HTMLElement | null} 目标
   */
  function findTarget(start: EventTarget | null): HTMLElement | null {
    let el = start instanceof HTMLElement ? start : null;
    for (let depth = 0; el && el !== document.body && depth < MAX_DEPTH; depth += 1) {
      if (el.closest('[data-no-ellipsis-tip], .n-ellipsis, .n-tooltip, [role="tooltip"]')) {
        return null;
      }
      if (isEllipsis(el)) {
        return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  const onOver = (event: MouseEvent): void => {
    const target = findTarget(event.target);
    if (!target) {
      if (current) {
        hide();
      }
      return;
    }
    if (target === current) {
      return;
    }
    const text = (target.innerText || target.textContent || '').trim();
    if (text) {
      show(target, text);
    }
  };
  const onOut = (event: MouseEvent): void => {
    if (current && !current.contains(event.relatedTarget as Node | null)) {
      hide();
    }
  };
  document.addEventListener('mouseover', onOver);
  document.addEventListener('mouseout', onOut);
  window.addEventListener('scroll', hide, true);
  window.addEventListener('mousedown', hide, true);
  return () => {
    document.removeEventListener('mouseover', onOver);
    document.removeEventListener('mouseout', onOut);
    window.removeEventListener('scroll', hide, true);
    window.removeEventListener('mousedown', hide, true);
    hide();
  };
}
