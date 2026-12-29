export function useShowLoading() {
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
      z-index: 9999;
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
              stroke: #00AAA6;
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
export function useHideLoading() {
  document.getElementById('route-loading')?.remove();
}
