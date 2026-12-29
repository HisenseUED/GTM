<template>
  <!-- 你可能还想了解（同步自海外智能投放助手 FollowUpCard，Quick 卡片）：白底描边卡片，头部「标题 + 收起 / 展开箭头」，
       头部下方分割线；选项为纯文字行；点选后卡片保留，所有选项置灰且不可再点，被选中的一项灰底标出 -->
  <div v-if="options.length" :class="$style.card" role="group" aria-label="你可能还想了解">
    <button type="button" :class="$style.head" :aria-expanded="open" @click="open = !open">
      <span :class="$style.title">你可能还想了解：</span>
      <component :is="open ? IconUp : IconDown" :size="14" :class="$style.chevron" />
    </button>
    <div v-if="open" :class="$style.body">
      <n-tooltip
        v-for="question in list"
        :key="question"
        placement="top-start"
        :disabled="!truncated[question]"
        :delay="300"
      >
        <template #trigger>
          <button
            type="button"
            :class="[$style.option, picked && $style.done, picked === question && $style.picked]"
            :disabled="!!picked || disabled"
            @mouseenter="checkTruncated(question, $event)"
            @click="handlePick(question)"
          >
            <span data-no-ellipsis-tip :class="$style.question">{{ question }}</span>
          </button>
        </template>
        {{ question }}
      </n-tooltip>
    </div>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 回答下方的「你可能还想了解」推荐问题卡片：最多 5 条，单行省略（被省略时悬浮显示全文）；
 *   点击即作为下一轮提问，之后全部选项置灰不可再点，被选中的一项灰底标出（卡片不消失）
 */
import { computed, reactive, ref } from 'vue';
import { NTooltip } from 'naive-ui';
import { IconDown, IconUp } from '@arco-design/web-vue/es/icon';
// 最多展示条数
const MAX_COUNT = 5;
interface Props {
  options: string[]; // 推荐问题
  disabled?: boolean; // 禁用（如正在提交）
}
const props = withDefaults(defineProps<Props>(), { disabled: false });
const emit = defineEmits<{ (e: 'ask', question: string): void }>();
const list = computed(() => props.options.slice(0, MAX_COUNT));
// 卡片展开状态、已选问题
const open = ref(true);
const picked = ref<string | null>(null);
// 每个问题是否被省略
const truncated = reactive<Record<string, boolean>>({});
/**
 * 鼠标移入时测量问题文字是否被省略
 * @param {string} question 问题
 * @param {MouseEvent} event 事件
 */
function checkTruncated(question: string, event: MouseEvent): void {
  const el = (event.currentTarget as HTMLElement).querySelector<HTMLElement>('span');
  truncated[question] = !!el && el.scrollWidth > el.clientWidth;
}
/**
 * 选中问题：记录已选并发起提问
 * @param {string} question 问题
 */
function handlePick(question: string): void {
  if (picked.value) {
    return;
  }
  picked.value = question;
  emit('ask', question);
}
</script>
<style module lang="less">
// 宽度随内容（最小 300，最大为内容区宽度）；问题单行，超出省略
.card {
  align-self: flex-start;
  width: fit-content;
  min-width: 300px;
  max-width: 100%;
  margin-top: 16px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  padding: 10px 16px;
  text-align: left;
  cursor: pointer;
  background: none;
  border: none;
}
.title {
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 22px;
  color: @gtm-text-1;
}
.chevron {
  flex-shrink: 0;
  color: @gtm-text-3;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  border-top: 1px solid @gtm-border-2;
}
.option {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 6px 8px;
  text-align: left;
  cursor: pointer;
  background: none;
  border: none;
  border-radius: @gtm-radius-8;
  transition: background 0.15s;
  &:hover:not(:disabled) {
    background: @gtm-fill-1;
  }
  &:disabled {
    cursor: default;
  }
}
// 已选择：全部置灰，被选中的一项灰底
.done .question {
  color: @gtm-text-4;
}
.picked {
  background: @gtm-fill-1;
}
.question {
  min-width: 0;
  overflow: hidden;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
