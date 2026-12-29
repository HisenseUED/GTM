<template>
  <!-- 引导语气泡 + 澄清卡片（PRD 5.1.3.11：卡片不阻塞输入框，列出 2~6 个候选指标） -->
  <div class="clarify gtm-ads">
    <p class="clarify__lead">{{ card.lead }}</p>
    <div class="clarify__card" :class="{ 'clarify__card--done': done }">
      <header class="clarify__head">
        <span class="clarify__title">{{ card.title }}</span>
        <span v-if="submitted" class="clarify__badge clarify__badge--done">已提交</span>
        <span v-else-if="skipped" class="clarify__badge clarify__badge--skip">已跳过</span>
        <button
          type="button"
          class="clarify__collapse"
          :aria-label="collapsed ? '展开' : '收起'"
          @click="collapsed = !collapsed"
        >
          <icon-down v-if="collapsed" :size="16" /><icon-up v-else :size="16" />
        </button>
      </header>
      <!-- 已提交只读态：显示所选口径 -->
      <div v-if="submitted" v-show="!collapsed" class="clarify__result">
        <p class="clarify__q">1. 请选择要分析的口径</p>
        <p class="clarify__a">{{ submittedLabel }}</p>
      </div>
      <!-- 已跳过只读态 -->
      <div v-else-if="skipped" v-show="!collapsed" class="clarify__result">
        <p class="clarify__q">1. 请选择要分析的口径</p>
        <p class="clarify__a clarify__a--empty">—</p>
      </div>
      <!-- 候选单选 -->
      <template v-else-if="!collapsed">
        <div class="clarify__body">
          <p class="clarify__q"><span class="clarify__req">*</span> 请选择要分析的口径</p>
          <n-radio-group v-model:value="selected" class="clarify__options">
            <n-radio v-for="c in card.candidates" :key="c.key" :value="c.key" class="clarify__option">
              {{ c.label }}
              <span v-if="c.hint" class="clarify__hint">（{{ c.hint }}）</span>
            </n-radio>
            <!-- 其他：用户自行输入口径 -->
            <n-radio :value="CUSTOM_KEY" class="clarify__option">其他（自行输入）</n-radio>
          </n-radio-group>
          <n-input
            v-if="isCustom"
            v-model:value="customText"
            class="clarify__custom"
            placeholder="请输入你想分析的口径，如：券后到手价"
            maxlength="50"
            show-count
            clearable
          />
        </div>
        <footer class="clarify__actions">
          <n-button type="primary" :disabled="!canSubmit" @click="onSubmit">提交</n-button>
        </footer>
      </template>
    </div>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 模糊指标澄清卡（同步自 Hilnsight ClarifyCard）：候选单选 + 「其他（自行输入）」，提交后进入只读态
 */
import { computed, ref } from 'vue';
import { NButton, NInput, NRadio, NRadioGroup } from 'naive-ui';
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
<style lang="less">
@import './ads-tokens.less';
</style>
<style scoped lang="less">
.clarify {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.clarify__lead {
  margin: 0;
  font-size: 14px;
  line-height: 22px;
  color: var(--ads-text-1);
}

.clarify__card {
  max-width: 600px;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-card);
  box-shadow: var(--ads-shadow-1);
  overflow: hidden;
}

.clarify__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
}

.clarify__title {
  flex: 1;
  font-size: 14px;
  font-weight: 600;
  color: var(--ads-text-1);
}

/* 右上角结束标签：已提交(绿) / 已跳过(红) */
.clarify__badge {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  font-size: 12px;
  border-radius: var(--ads-radius-base);
}

.clarify__badge--done {
  color: var(--ads-success);
  background: var(--ads-success-bg);
}

.clarify__badge--skip {
  color: var(--ads-danger);
  background: var(--ads-danger-bg);
}

.clarify__collapse {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: var(--ads-text-3);
  background: none;
  border: none;
  border-radius: 50%; // icon 按钮 hover 底色圆形（全站统一）
  cursor: pointer;

  &:hover {
    background: var(--ads-fill-2);
    color: var(--ads-text-1);
  }
}

.clarify__body {
  padding: 0 16px 8px;
}

.clarify__q {
  margin: 0 0 10px;
  font-size: 14px;
  color: var(--ads-text-1);
}

.clarify__req {
  color: var(--ads-danger);
  margin-right: 2px;
}

.clarify__options {
  display: flex;
  flex-direction: column;
  align-items: flex-start; // 选项整体居左
  gap: 4px;
  width: 100%;
}

/* 候选项：整行可点、内容左对齐，悬浮高亮 */
.clarify__option {
  display: flex;
  align-items: center;
  justify-content: flex-start; // 选项内容居左
  height: auto;
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--ads-radius-base);
  white-space: normal;
  transition: background 0.15s;

  &:hover {
    background: var(--ads-primary-bg); // 悬浮高亮
  }

  font-size: 14px;
  color: var(--ads-text-1);
}

.clarify__hint {
  color: var(--ads-text-3);
  font-size: 13px;
}

/* 「其他」自定义输入框：缩进到单选框文字下方 */
.clarify__custom {
  margin: 4px 0 0 28px;
  width: calc(100% - 28px);
}

/* 第二问（时间范围）标题：与上一组拉开间距 */
.clarify__q--second {
  margin-top: 16px;
}

/* 时间范围选择器：占满卡片宽度 */
.clarify__date {
  width: 100%;
}

.clarify__actions {
  display: flex;
  gap: 8px;
  padding: 8px 16px 16px;

}

/* 已提交只读态 */
.clarify__result {
  padding: 0 16px 16px;
}

.clarify__a {
  margin: 0;
  font-size: 14px;
  color: var(--ads-text-2);
}

/* 已跳过的空内容：弱化显示 */
.clarify__a--empty {
  color: var(--ads-text-3);
}

/* 结束态卡片（已提交 / 已跳过）：弱化背景 */
.clarify__card--done {
  background: var(--ads-fill-1);
}
</style>
