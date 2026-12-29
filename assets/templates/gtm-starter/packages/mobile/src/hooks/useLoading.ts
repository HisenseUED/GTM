/**
 * useLoading - 移动端路由级 loading 蒙层
 *
 * 与 Web 端 (web/src/hooks/useLoading.ts) 对齐：
 * 通过 DOM 操作创建/移除 loading 蒙层，覆盖内容区域。
 * 在路由守卫 beforeEach 中创建，afterEach 中延迟 300ms 移除。
 */

/** 创建 loading DOM 元素并返回 */
export function useShowLoading(): HTMLDivElement {
  const loadingEl = document.createElement('div');
  loadingEl.id = 'route-loading';
  loadingEl.innerHTML = `
    <div style="
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(255, 255, 255, 0.7);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1999; // 低于 vant popup（2000+），确保侧边栏在 loading 之上
    ">
      <div style="width: 50px; height: 50px;">
        <svg class="circular-spinner" viewBox="25 25 50 50" style="
          animation: rotate 2s linear infinite;
          height: 100%;
          transform-origin: center center;
          width: 100%;
        ">
          <circle cx="50" cy="50" r="20" fill="none" stroke-width="4"
            style="
              stroke: #90EE90;
              opacity: 0.3;
            "></circle>
          <circle class="spinner-path" cx="50" cy="50" r="20" fill="none" stroke-width="4"
            style="
              stroke-dasharray: 1, 200;
              stroke-dashoffset: 0;
              animation: dash 1.5s ease-in-out infinite;
              stroke-linecap: round;
              stroke: #22BBB3;
            "></circle>
        </svg>
      </div>
    </div>
    <style>
      @keyframes rotate {
        100% { transform: rotate(360deg); }
      }
      @keyframes dash {
        0% { stroke-dasharray: 1, 200; stroke-dashoffset: 0; }
        50% { stroke-dasharray: 89, 200; stroke-dashoffset: -35px; }
        100% { stroke-dasharray: 89, 200; stroke-dashoffset: -124px; }
      }
    </style>
  `;
  return loadingEl;
}

/** 移除 loading DOM 元素 */
export function useHideLoading(): void {
  document.getElementById('route-loading')?.remove();
}
