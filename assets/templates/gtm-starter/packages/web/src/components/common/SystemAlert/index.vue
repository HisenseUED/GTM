<script lang="ts" setup>
/**
 * SystemAlert 系统提醒
 *
 * 用于系统级异常（网络中断、无法获取 hidata 数据等）的用户侧提醒：
 * - 固定宽度 600px，高度随内容自适应
 * - 两种形态：带操作按钮 / 无操作按钮（不传 actionText 即为无按钮样式）
 * - 默认数秒后自动消失；鼠标悬停或键盘聚焦时暂停计时，保证操作按钮来得及点击
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { SYSTEM_ALERT_DURATION, SYSTEM_ALERT_LEVEL, type SystemAlertLevel } from '@chatbi/shared/constants/enum';

interface Props {
  /** 提醒级别：warning 橙色（链路异常可重试），error 红色（业务异常需重新发起） */
  level?: SystemAlertLevel;
  /** 标题 */
  title: string;
  /** 描述文案 */
  description?: string;
  /** 操作按钮文案；为空则渲染无操作按钮样式 */
  actionText?: string;
  /** 自动消失时长（ms），0 表示常驻不消失 */
  duration?: number;
}

const props = withDefaults(defineProps<Props>(), {
  level: SYSTEM_ALERT_LEVEL.WARNING,
  description: '',
  actionText: '',
  duration: SYSTEM_ALERT_DURATION,
});

const emit = defineEmits<{
  /** 点击操作按钮 */
  (e: 'action'): void;
  /** 提醒消失（自动消失或点击操作后收起） */
  (e: 'close'): void;
}>();

const visible = ref(true);
let timer: ReturnType<typeof setTimeout> | null = null;

function clearTimer(): void {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
}

/** 启动自动消失计时；duration <= 0 视为常驻 */
function startTimer(): void {
  clearTimer();
  if (!visible.value || props.duration <= 0) return;
  timer = setTimeout(() => {
    timer = null;
    visible.value = false;
    emit('close');
  }, props.duration);
}

/** 悬停或聚焦时暂停计时，避免提醒在用户操作前消失 */
function pause(): void {
  clearTimer();
}

/** 离开后恢复计时 */
function resume(): void {
  startTimer();
}

function handleAction(): void {
  clearTimer();
  visible.value = false;
  emit('action');
}

// 文案或级别变化视为一条新提醒：重新展示并重启计时
watch(
  () => [props.level, props.title, props.description] as const,
  () => {
    visible.value = true;
    startTimer();
  },
  { immediate: true },
);

onBeforeUnmount(clearTimer);

const isError = computed(() => props.level === SYSTEM_ALERT_LEVEL.ERROR);
</script>

<template>
  <Transition
    :enter-from-class="$style.fadeFrom"
    :enter-active-class="$style.fadeActive"
    :leave-active-class="$style.fadeActive"
    :leave-to-class="$style.fadeTo"
  >
    <div
      v-if="visible"
      :class="[$style.systemAlert, isError ? $style.error : $style.warning]"
      role="alert"
      aria-live="assertive"
      @mouseenter="pause"
      @mouseleave="resume"
      @focusin="pause"
      @focusout="resume"
    >
      <!-- 感叹号图标：内联 SVG 以 currentColor 跟随级别配色 -->
      <svg :class="$style.icon" viewBox="0 0 14 14" width="16" height="16" aria-hidden="true" focusable="false">
        <path
          fill="currentColor"
          fill-rule="evenodd"
          d="M2.668968,11.331017Q0.875,9.5370388,0.875,7Q0.875,4.4629688,2.6689721,2.6689669Q4.4629688,0.875,6.9999995,0.875Q9.5370378,0.875,11.331019,2.6689711Q13.124999,4.462971,13.124999,7Q13.124999,9.537035,11.331017,11.331017Q9.537035,13.125,6.9999995,13.125Q4.4629717,13.125,2.668968,11.331017ZM3.2732968,10.7266874Q4.816977,12.270349,6.9999995,12.270349Q9.1830273,12.270349,10.7266884,10.7266884Q12.270348,9.1830282,12.270348,7Q12.270348,4.8169761,10.7266855,3.2732973Q9.1830311,1.72965097,6.9999995,1.72965109Q4.8169727,1.72965091,3.2732964,3.2733014Q1.72965103,4.8169727,1.72965103,7Q1.72965103,9.1830311,3.2732968,10.7266874ZM7.0000162,3.1541913C6.7640581,3.1541913,6.5727763,3.3454731,6.5727763,3.5814314L6.5726905,8.1395702C6.5727763,8.3755288,6.7640581,8.5668106,7.0000162,8.5668106C7.2359753,8.5668106,7.4272566,8.3755288,7.4272566,8.1395702L7.4273419,3.5814314C7.4272566,3.3454731,7.2359753,3.1541913,7.0000162,3.1541913ZM7.0000343,10.7035227C7.3933759,10.7035227,7.7122431,10.384655,7.7122431,9.9913139C7.7122431,9.597971,7.3933759,9.2791042,7.0000343,9.2791042C6.6066914,9.2791042,6.2878246,9.597971,6.2878246,9.9913139C6.2878246,10.384655,6.6066914,10.7035227,7.0000343,10.7035227Z"
        />
      </svg>
      <div :class="$style.body">
        <p :class="$style.title">{{ title }}</p>
        <p v-if="description" :class="$style.desc">{{ description }}</p>
      </div>
      <button v-if="actionText" type="button" :class="$style.action" @click="handleAction">
        {{ actionText }}
      </button>
    </div>
  </Transition>
</template>

<style module lang="less">
.systemAlert {
  box-sizing: border-box;
  // 固定宽度 600px，高度由内容决定；max-width 兜底窄容器不溢出
  width: 600px;
  max-width: 100%;
  padding: @space-12 @space-m;
  border-radius: @radius-m;
  .flex-auto(row, flex-start, flex-start, @space-10);
}

.icon {
  flex-shrink: 0;
  // 与标题首行光学对齐
  margin-top: 3px;
}

.body {
  flex: 1;
  min-width: 0;
}

.title {
  margin: 0;
  .text-font(@font-s, currentColor, 22px, 500);
}

.desc {
  margin: @space-xs 0 0;
  .text-font(@font-2s, @text-2, 20px);
  word-break: break-word;
  overflow-wrap: break-word;
}

.action {
  flex-shrink: 0;
  align-self: center;
  height: 28px;
  padding: 0 @space-12;
  border: none;
  border-radius: @radius-s;
  cursor: pointer;
  .text-font(@font-2s, @white, 28px, 500, center);

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
}

.warning {
  color: @status-failed-color;
  background-color: @alert-warning-bg;

  .action {
    background-color: @status-failed-color;

    &:hover {
      background-color: darken(@status-failed-color, 6%);
    }
  }
}

.error {
  color: @status-abnormal-color;
  background-color: @alert-error-bg;

  .action {
    background-color: @status-abnormal-color;

    &:hover {
      background-color: darken(@status-abnormal-color, 6%);
    }
  }
}

.fadeActive {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.fadeFrom,
.fadeTo {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .fadeActive {
    transition: none;
  }

  .fadeFrom,
  .fadeTo {
    transform: none;
  }
}
</style>
