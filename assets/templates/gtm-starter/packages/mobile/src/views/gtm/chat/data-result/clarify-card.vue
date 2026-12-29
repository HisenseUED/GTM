<template>
  <!-- 引导语 + 澄清卡（PRD 5.1.3.11：卡片不阻塞输入框，列出 2~6 个候选指标） -->
  <div :class="$style.clarify">
    <p :class="$style.lead">{{ card.lead }}</p>
    <div :class="[$style.card, done && $style.cardDone]">
      <header :class="$style.head">
        <span :class="$style.title">{{ card.title }}</span>
        <span v-if="submitted" :class="[$style.badge, $style.badgeDone]">已提交</span>
        <span v-else-if="skipped" :class="[$style.badge, $style.badgeSkip]">已跳过</span>
        <button
          type="button"
          :class="$style.collapse"
          :aria-label="collapsed ? '展开' : '收起'"
          @click="collapsed = !collapsed"
        >
          <icon-down v-if="collapsed" :size="16" /><icon-up v-else :size="16" />
        </button>
      </header>
      <!-- 结束态只读：显示所选口径 -->
      <div v-if="done" v-show="!collapsed" :class="$style.result">
        <p :class="$style.q">1. 请选择要分析的口径</p>
        <p :class="[$style.a, skipped && $style.aEmpty]">{{ skipped ? '—' : submittedLabel }}</p>
      </div>
      <!-- 候选单选：整行可点 -->
      <template v-else-if="!collapsed">
        <div :class="$style.body">
          <p :class="$style.q"><span :class="$style.req">*</span> 请选择要分析的口径</p>
          <van-radio-group v-model="selected" :class="$style.options" :checked-color="C.primary6">
            <van-radio v-for="c in card.candidates" :key="c.key" :name="c.key" :class="$style.option">
              {{ c.label }}
              <span v-if="c.hint" :class="$style.hint">（{{ c.hint }}）</span>
            </van-radio>
            <!-- 其他：用户自行输入口径 -->
            <van-radio :name="CUSTOM_KEY" :class="$style.option">其他（自行输入）</van-radio>
          </van-radio-group>
          <input
            v-if="isCustom"
            v-model="customText"
            :class="$style.custom"
            maxlength="50"
            placeholder="请输入你想分析的口径，如：券后到手价"
            aria-label="自定义口径"
          />
        </div>
        <footer :class="$style.actions">
          <van-button type="primary" round block :disabled="!canSubmit" @click="onSubmit">提交</van-button>
        </footer>
      </template>
    </div>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端模糊指标澄清卡（对应 PC 的 ClarifyCard，同步自 Hilnsight）：
 *   候选单选 + 「其他（自行输入）」，提交后进入只读态（已提交 / 已跳过）
 */
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { computed, ref } from 'vue';
import { IconDown, IconUp } from '@arco-design/web-vue/es/icon';
import type { IClarifyCandidate, IMetricClarify } from '@chatbi/shared/types/gtm-data';
interface Props {
  card: IMetricClarify; // 澄清卡数据
  state?: 'pending' | 'submitted' | 'skipped'; // 结束态（由外部控制，如输入框回复命中选项后自动提交）
  label?: string; // 已提交的口径名称
}
const props = withDefaults(defineProps<Props>(), { state: 'pending', label: '' });
const emit = defineEmits<{
  (e: 'resolve', candidate: IClarifyCandidate): void; // 选中某候选并提交
}>();
// 「其他（自行输入）」选项的内置 key
const CUSTOM_KEY = '__custom__';
const selected = ref('');
const customText = ref('');
const collapsed = ref(false);
const isCustom = computed(() => selected.value === CUSTOM_KEY);
// 口径已选定（候选，或「其他」且已填写）
const canSubmit = computed(() => (isCustom.value ? !!customText.value.trim() : !!selected.value));
// 本地提交态（点击提交后立即只读）与外部结束态合并
const localSubmitted = ref(false);
const localLabel = ref('');
const submitted = computed(() => localSubmitted.value || props.state === 'submitted');
const skipped = computed(() => !submitted.value && props.state === 'skipped');
const done = computed(() => submitted.value || skipped.value);
const submittedLabel = computed(() => localLabel.value || props.label || '—');
/**
 * 提交所选口径
 */
function onSubmit(): void {
  if (!canSubmit.value) {
    return;
  }
  const candidate: IClarifyCandidate = isCustom.value
    ? { key: 'custom', label: customText.value.trim() }
    : (props.card.candidates.find((x) => x.key === selected.value) as IClarifyCandidate);
  localSubmitted.value = true;
  localLabel.value = candidate.label;
  emit('resolve', candidate);
}
</script>
<style module lang="less">
.clarify {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.lead {
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
}
.card {
  background: @gtm-white;
  border: 0.5px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}
// 结束态（已提交 / 已跳过）：弱化背景
.cardDone {
  background: @gtm-fill-1;
}
.head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 12px 8px;
}
.title {
  flex: 1;
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}
.badge {
  padding: 0 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  border-radius: @gtm-radius-4;
}
.badgeDone {
  color: @gtm-success;
  background: @gtm-success-bg;
}
.badgeSkip {
  color: @gtm-text-3;
  background: @gtm-fill-2;
}
.collapse {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: @gtm-text-3;
  background: none;
  border: none;
}
.body {
  padding: 0 12px;
}
.q {
  margin: 0 0 6px;
  font-size: @gtm-font-14;
  color: @gtm-text-1;
}
.req {
  color: @gtm-danger;
}
.options {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: flex-start;
  width: 100%;
}
.option {
  width: 100%;
  padding: 8px 6px;
  font-size: @gtm-font-14;
  border-radius: @gtm-radius-8;
}
.hint {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.custom {
  box-sizing: border-box;
  width: 100%;
  height: 36px;
  padding: 0 10px;
  margin-top: 4px;
  font-size: @gtm-font-14;
  color: @gtm-text-1;
  border: 0.5px solid @gtm-border-2;
  border-radius: @gtm-radius-8;
  outline: none;
}
.actions {
  padding: 8px 12px 12px;
}
.result {
  padding: 0 12px 12px;
}
.a {
  margin: 0;
  font-size: @gtm-font-14;
  color: @gtm-text-2;
}
.aEmpty {
  color: @gtm-text-3;
}
</style>
