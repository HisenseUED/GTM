import type { Directive } from 'vue';

/**
 * 滚动条自动显隐指令
 *
 * 滚动时显示滚动条 thumb，停止滚动 3 秒后自动隐藏。
 * 通过原生 addEventListener 注册 scroll 监听，与 Vue @scroll 独立运行，互不干扰。
 *
 * CSS 类约定：
 * - .auto-scrollbar: 指令 mounted 时添加，设置 scrollbar 结构样式（宽/track/thumb 默认透明）
 * - .is-scrolling: scroll 事件触发时添加，3s 后移除，控制 thumb 可见性
 */

interface ScrollState {
  /** 隐藏定时器，3s 后触发移除 .is-scrolling 类 */
  timer: ReturnType<typeof setTimeout> | null;
  /** 滚动事件回调，从 WeakMap 取出用于 removeEventListener */
  onScroll: () => void;
}

/** 全局状态存储，key 为 DOM 元素，元素被 GC 时自动清理 */
const scrollStateMap = new WeakMap<HTMLElement, ScrollState>();

/** 停止滚动后隐藏滚动条的延迟时间（毫秒） */
const HIDE_DELAY = 3000;

const vAutoScrollbar: Directive<HTMLElement> = {
  mounted(el) {
    el.classList.add('auto-scrollbar');

    const state: ScrollState = {
      timer: null,
      onScroll: () => {
        el.classList.add('is-scrolling');
        if (state.timer) {
          clearTimeout(state.timer);
        }
        state.timer = setTimeout(() => {
          el.classList.remove('is-scrolling');
        }, HIDE_DELAY);
      },
    };

    el.addEventListener('scroll', state.onScroll, { passive: true });
    scrollStateMap.set(el, state);
  },
  unmounted(el) {
    const state = scrollStateMap.get(el);
    if (state) {
      el.removeEventListener('scroll', state.onScroll);
      if (state.timer) {
        clearTimeout(state.timer);
      }
      el.classList.remove('is-scrolling');
      el.classList.remove('auto-scrollbar');
      scrollStateMap.delete(el);
    }
  },
};

export default vAutoScrollbar;
