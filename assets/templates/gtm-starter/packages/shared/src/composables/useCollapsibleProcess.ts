import { computed, ref, watch, onMounted, onUnmounted, type Ref } from 'vue';
import { t } from '@chatbi/shared/locales';

/**
 * 格式化思考耗时（秒 → 可读文本）
 *
 * 数据来源：LangGraph SSE end 事件的 elapsed_seconds
 * - 不足 1 分钟：保留一位小数并去掉尾随 0，如 `4.3秒` / `12秒`
 * - 超过 1 分钟：按分秒展示，如 `2分12秒`；整分时省略秒，如 `2分`
 * - 无效值（非数字 / 负数 / 0）返回空串，由调用方决定不渲染
 */
export function formatThinkingDuration(seconds?: number): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '';
  // 先取整秒，避免 119.7 这类值被拆成「1分60秒」
  const totalSeconds = Math.round(seconds);
  if (totalSeconds < 60) {
    return t('home.durationSeconds', { value: Number(seconds.toFixed(1)) });
  }
  const minutes = Math.floor(totalSeconds / 60);
  const restSeconds = totalSeconds % 60;
  return restSeconds > 0
    ? t('home.durationMinutesSeconds', { minutes, seconds: restSeconds })
    : t('home.durationMinutes', { minutes });
}

/** 思考过程的展示阶段 */
export type CollapsibleProcessStage =
  /** 思考中：本轮回复进行中 */
  | 'thinking'
  /** 已完成思考：思考过程结束，但本轮对话仍在输出最终回答 */
  | 'thought'
  /** 已完成：本轮 SSE 对话整体结束 */
  | 'finished';
/**
 * useCollapsibleProcess - 可折叠思考过程的逻辑层（对齐数字化门店问答的思考方式）
 *
 * - 默认收起；思考中展示「任务思考中」+ 三点动画，用户可手动展开查看工具调用
 * - 回复结束（thinking 变 false）时自动收起，标题变为「已完成思考」
 * - 仅逻辑，不含样式或模板，Web 端和移动端各自实现视觉层
 *
 * @param thinking 本轮回复是否进行中
 * @param duration 本次问答总耗时（秒，可选，仅供需要展示耗时的调用方使用）
 * @param finished 本轮 SSE 对话是否已结束；不传时退化为 `!thinking`
 */
export function useCollapsibleProcess(
  thinking: Ref<boolean | undefined>,
  duration?: Ref<number | undefined>,
  finished?: Ref<boolean | undefined>,
) {
  const expanded = ref(false);
  const opacityArr = ref([1, 0.5, 0.2]);
  let timer: number | null = null;
  /** 本轮对话是否结束：未显式传入时退化为「思考结束即对话结束」 */
  const isFinished = computed(() => (finished?.value !== undefined ? finished.value : !thinking.value));
  /** 当前展示阶段 */
  const stage = computed<CollapsibleProcessStage>(() => {
    if (thinking.value) return 'thinking';
    return isFinished.value ? 'finished' : 'thought';
  });
  /** 是否为对话完成态 */
  const done = computed(() => stage.value === 'finished');
  /** 耗时文案，无有效耗时时为空串 */
  const durationText = computed(() => formatThinkingDuration(duration?.value));
  onMounted(() => {
    if (thinking.value) {
      startDotAnimation();
    }
  });
  onUnmounted(() => stopDotAnimation());
  watch(thinking, (newVal) => {
    if (newVal) {
      startDotAnimation();
      return;
    }
    // 回复结束：停止动画并自动收起
    stopDotAnimation();
    expanded.value = false;
  });
  function handleClick() {
    expanded.value = !expanded.value;
  }
  function startDotAnimation() {
    if (timer) return;
    timer = window.setInterval(() => {
      opacityArr.value.push(opacityArr.value.shift()!);
    }, 500);
  }
  function stopDotAnimation() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }
  return {
    expanded,
    opacityArr,
    stage,
    done,
    durationText,
    handleClick,
  };
}
