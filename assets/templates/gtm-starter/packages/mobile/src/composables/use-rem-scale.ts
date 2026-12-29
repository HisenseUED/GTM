/*
 * @Description: rem 缩放换算：移动端样式通过 postcss-pxtorem + amfe-flexible 随屏幕宽度缩放，
 *   而 ECharts 画布内的字号、间距是固定 px，不会跟着缩放。该 hook 提供与 CSS 一致的缩放系数，
 *   让图表内的尺寸与页面其余内容等比例变化。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue';

// 与 postcss-pxtorem 的 rootValue 保持一致（375 设计稿 → 根字号 37.5px）
const ROOT_VALUE = 37.5;

/**
 * 读取当前缩放系数（根字号 / 设计稿根字号）
 * @returns {number} 缩放系数，读取失败时为 1
 */
function readScale(): number {
  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return rootSize > 0 ? rootSize / ROOT_VALUE : 1;
}

/**
 * 提供与页面 rem 缩放一致的像素换算
 * @returns {{ scale: Ref<number>; px: (value: number) => number }} 缩放系数与换算函数
 */
export function useRemScale() {
  // 当前缩放系数
  const scale = ref(readScale());

  /**
   * 将设计稿 px 换算为当前屏幕下的实际 px
   * @param {number} value 设计稿 px
   * @returns {number} 实际 px
   */
  function px(value: number): number {
    return Math.round(value * scale.value * 100) / 100;
  }

  /**
   * 屏幕尺寸变化后刷新缩放系数
   */
  function update(): void {
    scale.value = readScale();
  }

  onMounted(() => {
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('resize', update);
    window.removeEventListener('orientationchange', update);
  });

  return { scale, px };
}
