/**
 * useVisualViewport - visual viewport 单一真源
 *
 * 浏览器有两个视口：
 * - layout viewport：`window.innerHeight`，`position: fixed` 元素锚定于此，键盘弹起时 iOS 不会缩小它
 * - visual viewport：`window.visualViewport`，用户实际看到的窗口，键盘弹起时高度变小、且可能被整体偏移
 *
 * iOS WKWebView 判定聚焦元素被键盘遮挡时，会偏移 visual viewport（`offsetTop > 0`），
 * 而该偏移只通过 `visualViewport` 的 **scroll** 事件送达（resize 不触发），
 * 漏听 scroll 会导致 fixed 根容器不跟随、相对用户视野整块上移，即键盘弹起时的"闪动"。
 *
 * 采用模块级单例：视口是全局唯一的物理量，多个消费者共享同一份数据可避免各自维护基准而互相打架；
 * 监听器按引用计数注册/移除。
 *
 * 回调必须**同步**写入响应式值，禁止用 requestAnimationFrame 推迟：
 * iOS 的视口偏移由合成器直接应用，事件送达时画面已经偏移，补偿 transform 必须赶在
 * 下一次绘制前进入 DOM（Vue 的微任务 flush 在绘制前执行，能做到）；若推迟到下一帧 rAF，
 * 用户必然看到一帧未补偿的跳变，几何跟随等于失效。同一任务内的多次写入由 Vue 调度器
 * 自动合并为一次渲染，无需额外节流。
 *
 * 几何换算（Android/鸿蒙下 offsetTop 恒为 0、innerHeight === vv.height，公式自动退化为无位移）：
 * - 顶部锚定容器：`height = height`、`translateY(offsetTop)`
 * - 底部锚定容器：`translateY(-keyboardHeight)`、`maxHeight = height`
 */
import { ref, getCurrentInstance, onMounted, onBeforeUnmount, type Ref } from 'vue';

export interface VisualViewportState {
  /** visual viewport 高度（px），不支持该 API 时回退为 window.innerHeight */
  height: Ref<number>;
  /** visual viewport 相对 layout viewport 的顶部偏移（px），Android 恒为 0 */
  offsetTop: Ref<number>;
  /** 键盘占据的高度（px）= layout viewport 底部与 visual viewport 底部之间的距离 */
  keyboardHeight: Ref<number>;
}

function readHeight(): number {
  if (typeof window === 'undefined') return 0;
  return Math.round(window.visualViewport?.height ?? window.innerHeight);
}

/** 以下三个值由 sync() 统一写入，消费方只读，请勿直接赋值 */
const height = ref(readHeight());
const offsetTop = ref(0);
const keyboardHeight = ref(0);

let refCount = 0;
let listening = false;

function sync(): void {
  if (typeof window === 'undefined') return;
  const vv = window.visualViewport;
  const nextHeight = Math.round(vv?.height ?? window.innerHeight);
  const nextOffsetTop = Math.round(vv?.offsetTop ?? 0);
  // 键盘高度不依赖任何缓存基准：layout viewport 减去 visual viewport 占据的区间
  const nextKeyboardHeight = Math.max(0, Math.round(window.innerHeight - nextOffsetTop - nextHeight));

  if (height.value !== nextHeight) height.value = nextHeight;
  if (offsetTop.value !== nextOffsetTop) offsetTop.value = nextOffsetTop;
  if (keyboardHeight.value !== nextKeyboardHeight) keyboardHeight.value = nextKeyboardHeight;
}

function addListeners(): void {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  const vv = window.visualViewport;
  if (vv) {
    vv.addEventListener('resize', sync);
    // 键盘导致的视口偏移只经由 scroll 送达，缺失该监听会漏掉 offsetTop 变化
    vv.addEventListener('scroll', sync);
  }
  // 兜底：不支持 visualViewport 或屏幕旋转场景
  window.addEventListener('resize', sync);
  sync();
}

function removeListeners(): void {
  if (!listening || typeof window === 'undefined') return;
  listening = false;
  const vv = window.visualViewport;
  if (vv) {
    vv.removeEventListener('resize', sync);
    vv.removeEventListener('scroll', sync);
  }
  window.removeEventListener('resize', sync);
}

export function useVisualViewport(): VisualViewportState {
  // 在组件内调用时按引用计数管理监听器生命周期；在组件外调用则直接复用已有单例数据
  if (getCurrentInstance()) {
    onMounted(() => {
      refCount++;
      if (refCount === 1) addListeners();
    });
    onBeforeUnmount(() => {
      refCount = Math.max(0, refCount - 1);
      if (refCount === 0) removeListeners();
    });
  }

  return { height, offsetTop, keyboardHeight };
}
