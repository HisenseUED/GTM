<script setup lang="ts">
/**
 * LazyVisible 视口懒挂载容器
 *
 * 元素进入视口（含 rootMargin 预加载区）后才挂载默认插槽，未进入前渲染 placeholder 插槽占位。
 * 纯逻辑组件，不依赖任何端专用 UI 库，Web 与移动端可复用；占位内容由调用方通过插槽提供。
 *
 * 两级挂载策略：
 * 1. 视口内容由 IntersectionObserver 立即挂载，保证首屏最快可读；
 * 2. 视口外内容注册到预热调度器，首屏绘制完成后在后台串行挂载。
 *
 * 只做第 1 步会把首屏卡顿转成滚动中的持续掉帧；第 2 步若并行推进又会串成长任务链
 * 导致加载期间页面滚不动。因此预热交由 lazyMountScheduler 串行编排，
 * activateTask 返回的 Promise 就是它判断「这一个是否真的加载完了」的依据。
 */
import { onMounted, onUnmounted, ref } from 'vue';
import { cancelWarmup, enqueueWarmup, type WarmupEntry } from '@chatbi/shared/utils/lazyMountScheduler';

const props = withDefaults(
  defineProps<{
    /** 预加载区域：提前多少距离开始挂载，默认提前一屏左右 */
    rootMargin?: string;
    /** 未挂载时的占位高度，应尽量贴近真实内容高度以减少高度跳变 */
    minHeight?: string;
    /** 置 true 可跳过视口判定直接挂载（用于流式等需要立即渲染的场景） */
    eager?: boolean;
    /** 是否参与后台预热。关掉则退化为纯按需懒加载 */
    warmup?: boolean;
    /**
     * 挂载时执行的数据加载任务。
     * 返回 Promise 可让预热调度器等它完成后再推进下一个，从而避免多个重任务叠在一起。
     */
    activateTask?: () => void | Promise<unknown>;
  }>(),
  {
    rootMargin: '300px',
    minHeight: '320px',
    eager: false,
    warmup: true,
    activateTask: undefined,
  },
);

const emit = defineEmits<{
  /** 首次挂载时触发一次 */
  (e: 'visible'): void;
}>();

const rootRef = ref<HTMLElement | null>(null);
const visible = ref(false);
let observer: IntersectionObserver | null = null;

/** 停止观察并释放 observer */
function disposeObserver(): void {
  observer?.disconnect();
  observer = null;
}

/**
 * 标记为可见、挂载内容并执行数据加载任务。
 *
 * 幂等：IntersectionObserver 与预热调度器可能都指向它，重复调用只会执行一次。
 * 返回的 Promise 在数据加载完成后 resolve，供调度器控制串行节奏。
 */
async function activate(): Promise<void> {
  if (visible.value) return;
  visible.value = true;
  // 已挂载则无需继续观察，也无需再排预热
  disposeObserver();
  cancelWarmup(warmupEntry);
  emit('visible');
  await props.activateTask?.();
}

/**
 * 注册到预热调度器的条目。
 * prefetch 只发数据请求不挂载内容，供调度器提前并行预取；activate 负责真正挂载。
 */
const warmupEntry: WarmupEntry = {
  prefetch: () => props.activateTask?.(),
  activate,
};

onMounted(() => {
  if (props.eager) {
    void activate();
    return;
  }

  const el = rootRef.value;
  // 环境不支持 IntersectionObserver 或拿不到节点时，退化为直接挂载，保证内容始终可见
  if (typeof IntersectionObserver === 'undefined' || !el) {
    void activate();
    return;
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      void activate();
    },
    { rootMargin: props.rootMargin },
  );
  observer.observe(el);

  // 视口外内容交给预热调度器兜底，避免等到滚动时才挂载
  if (props.warmup) {
    enqueueWarmup(warmupEntry);
  }
});

onUnmounted(() => {
  disposeObserver();
  cancelWarmup(warmupEntry);
});
</script>

<template>
  <!-- 未挂载时用 minHeight 撑出占位高度，避免滚动条长度和位置在挂载前后剧烈跳变 -->
  <div ref="rootRef" :style="{ minHeight: visible ? undefined : minHeight }">
    <slot v-if="visible" />
    <slot v-else name="placeholder" />
  </div>
</template>
