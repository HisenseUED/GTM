/**
 * 懒挂载预热调度器
 *
 * 配合 LazyVisible 使用：视口内的内容由 IntersectionObserver 立即挂载，
 * 视口外的内容注册到本调度器，在首屏绘制完成后于后台逐个挂载。
 *
 * 为什么需要预热：
 * 纯懒加载会把首屏的一次性卡顿转成滚动过程中的持续卡顿。历史会话里一个图表的挂载
 * 成本（echarts.init + 表格渲染）通常超过一帧预算，滚到哪儿就在哪儿掉帧，
 * 而交互中的掉帧比首屏等待更容易被感知。预热把这部分工作挪到用户阅读首屏的空档。
 *
 * 为什么必须串行：
 * 若按帧连续激活，几十次 echarts.init 会串成一条长任务链，中间不给浏览器处理输入的机会，
 * 表现就是「加载期间整个对话滚不动」。改成等上一个任务真正完成再启动下一个之后，
 * 等待网络的那段时间主线程是空闲的，滚动和点击都能被及时响应。
 * 代价是全量预热变慢，但预热从靠近视口的一侧开始，用户滚到的位置通常已经就绪。
 *
 * 调度策略：
 * 1. 串行：一次只推进一个任务，await 其完成（含数据请求）后再等两帧让渲染落地。
 * 2. 空闲驱动：优先在 requestIdleCallback 的空闲片段启动，主线程忙时自然让位。
 * 3. 从队尾开始：入队顺序即 DOM 顺序，加载历史后视口停在底部，队尾离视口最近。
 * 4. 滚动期间暂停：此时 IntersectionObserver 正在按需挂载视口内容，预热不去抢主线程。
 */

/**
 * 预热条目
 *
 * 把「取数据」和「挂载内容」拆成两步，是因为两者的瓶颈完全不同：
 * 取数据是网络等待，不占主线程，可以放心并行；
 * 挂载内容要跑 echarts.init、表格渲染，是实打实的主线程长任务，必须串行。
 * 拆开后网络等待与挂载动作重叠，预热整体快很多，同时主线程仍然一次只做一件重活。
 */
export interface WarmupEntry {
  /** 仅拉取数据、不挂载内容。会被并行提前调用，需自带去重 */
  prefetch: () => void | Promise<unknown>;
  /** 挂载内容并等待其数据就绪，串行执行 */
  activate: () => void | Promise<unknown>;
}

/** 待预热条目队列，顺序与组件挂载（DOM）顺序一致 */
let warmupQueue: WarmupEntry[] = [];

/** 是否有任务正在执行，串行推进的互斥标记 */
let busy = false;

/** requestIdleCallback / setTimeout 句柄，0 表示未排期 */
let idleHandle = 0;

/** 排期使用的是 idle 回调还是 setTimeout 兜底，决定如何取消 */
let idleHandleIsTimeout = false;

/** 最近一次滚动的时间戳，用于滚动期间暂停预热 */
let lastScrollTime = 0;

/** scroll 监听是否已挂载 */
let scrollBound = false;

/**
 * 预热启动延迟（ms）。
 * 让首屏绘制和视口内图表的加载先跑完，避免预热和首屏抢主线程。
 */
const WARMUP_START_DELAY = 200;

/**
 * 滚动后的静默等待（ms）。
 * 滚动停止超过该时长才恢复预热，避免在连续滚动中反复抢占主线程。
 */
const SCROLL_IDLE_DELAY = 150;

/** idle 回调的超时兜底（ms）：一直没有空闲片段时也要推进，避免任务饿死 */
const IDLE_TIMEOUT = 1000;

/** 空闲片段至少剩余多少毫秒才启动任务 */
const MIN_IDLE_MS = 5;

/**
 * 提前并行预取的条目数。
 * 取大了会占满同域连接、和视口内内容的请求抢带宽，留几个连接给其他请求更稳。
 */
const PREFETCH_AHEAD = 4;

/** requestIdleCallback 的最小可用形态，避免依赖 lib.dom 的版本差异 */
interface IdleDeadlineLike {
  didTimeout: boolean;
  timeRemaining: () => number;
}
type RequestIdleCallbackLike = (
  callback: (deadline: IdleDeadlineLike) => void,
  options?: { timeout?: number },
) => number;

/** 取当前环境的 requestIdleCallback，不支持则返回 undefined */
function getRequestIdleCallback(): RequestIdleCallbackLike | undefined {
  const fn = (globalThis as { requestIdleCallback?: RequestIdleCallbackLike }).requestIdleCallback;
  return typeof fn === 'function' ? fn : undefined;
}

/** 记录滚动时间戳 */
function onDocumentScroll(): void {
  lastScrollTime = Date.now();
}

/** 队列非空时挂载全局滚动监听，用于判断是否处于滚动中 */
function bindScrollWatcher(): void {
  if (scrollBound || typeof document === 'undefined') return;
  // 捕获阶段监听，覆盖消息区等内部滚动容器；passive 保证不影响滚动性能
  document.addEventListener('scroll', onDocumentScroll, { capture: true, passive: true });
  scrollBound = true;
}

/** 队列清空后移除滚动监听，避免常驻 */
function unbindScrollWatcher(): void {
  if (!scrollBound || typeof document === 'undefined') return;
  document.removeEventListener('scroll', onDocumentScroll, { capture: true } as EventListenerOptions);
  scrollBound = false;
}

/** 取消已排期的调度 */
function cancelScheduled(): void {
  if (!idleHandle) return;
  if (idleHandleIsTimeout) {
    clearTimeout(idleHandle);
  } else {
    const cancel = (globalThis as { cancelIdleCallback?: (handle: number) => void }).cancelIdleCallback;
    cancel?.(idleHandle);
  }
  idleHandle = 0;
}

/** 停止调度并清理监听 */
function stop(): void {
  cancelScheduled();
  unbindScrollWatcher();
}

/** 等待若干帧，让 Vue 完成 patch、echarts 完成 init 与首帧绘制 */
function waitFrames(count: number): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'undefined') {
      setTimeout(resolve, 16 * count);
      return;
    }
    let remaining = count;
    const step = () => {
      remaining -= 1;
      if (remaining <= 0) {
        resolve();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/**
 * 对即将出队的若干条目并行发起数据预取。
 *
 * 纯网络操作，不占主线程，因此可以放心并行。等轮到它们挂载时数据往往已就绪，
 * 串行挂载就不必逐个等网络往返，预热整体耗时大幅下降。
 * 条目自身需对重复调用去重（loadDataRef 按 id 复用 Promise）。
 */
function prefetchAhead(): void {
  const end = warmupQueue.length;
  const start = Math.max(0, end - PREFETCH_AHEAD);
  for (let i = end - 1; i >= start; i -= 1) {
    void warmupQueue[i].prefetch();
  }
}

/** 串行执行一个条目：等其数据就绪并等渲染落地后再继续排期 */
async function runNext(): Promise<void> {
  busy = true;
  // 先把后续几项的请求发出去，让网络等待和本轮挂载重叠
  prefetchAhead();
  const entry = warmupQueue.pop();
  try {
    // activate 内部自带幂等保护，已被 IntersectionObserver 激活过的会直接返回
    await entry?.activate();
    // 数据到达后 Vue 还需要一次 patch 才会挂载图表，echarts 在其 onMounted 里 init，
    // 这里多等一帧让这部分工作在本轮内完成，避免和下一个条目叠在同一帧
    await waitFrames(2);
  } catch {
    // 单个条目失败不阻塞队列推进，失败态由各自组件呈现
  } finally {
    busy = false;
    schedule();
  }
}

/** 空闲回调：判断当前是否适合推进任务 */
function onIdle(deadline?: IdleDeadlineLike): void {
  idleHandle = 0;

  if (warmupQueue.length === 0) {
    stop();
    return;
  }

  // 滚动中：让位给 IntersectionObserver 的按需挂载，稍后重试
  if (Date.now() - lastScrollTime < SCROLL_IDLE_DELAY) {
    schedule();
    return;
  }

  // 空闲片段太短则等下一次；didTimeout 说明已等够久，无论如何都要推进
  if (deadline && !deadline.didTimeout && deadline.timeRemaining() < MIN_IDLE_MS) {
    schedule();
    return;
  }

  void runNext();
}

/** 排期下一次推进 */
function schedule(delay = 0): void {
  if (idleHandle || busy || warmupQueue.length === 0) return;

  if (delay > 0) {
    idleHandleIsTimeout = true;
    idleHandle = setTimeout(() => {
      idleHandle = 0;
      onIdle();
    }, delay) as unknown as number;
    return;
  }

  const requestIdle = getRequestIdleCallback();
  if (requestIdle) {
    idleHandleIsTimeout = false;
    idleHandle = requestIdle(onIdle, { timeout: IDLE_TIMEOUT });
    return;
  }

  // 不支持 requestIdleCallback（如部分 Safari）时用宏任务兜底，同样保持串行
  idleHandleIsTimeout = true;
  idleHandle = setTimeout(() => {
    idleHandle = 0;
    onIdle();
  }, 32) as unknown as number;
}

/**
 * 注册一个待预热的条目。
 *
 * @param entry - activate 必须自带幂等保护（重复调用无副作用）
 */
export function enqueueWarmup(entry: WarmupEntry): void {
  warmupQueue.push(entry);
  bindScrollWatcher();
  // 首次入队后延迟启动，给首屏让路
  schedule(WARMUP_START_DELAY);
}

/**
 * 移除待预热的条目。
 * 内容已被 IntersectionObserver 激活或组件已卸载时调用，避免浪费调度轮次。
 */
export function cancelWarmup(entry: WarmupEntry): void {
  const index = warmupQueue.indexOf(entry);
  if (index >= 0) {
    warmupQueue.splice(index, 1);
  }
  if (warmupQueue.length === 0 && !busy) {
    stop();
  }
}

/** 清空预热队列（用于测试或整页销毁场景） */
export function clearWarmupQueue(): void {
  warmupQueue = [];
  stop();
}
