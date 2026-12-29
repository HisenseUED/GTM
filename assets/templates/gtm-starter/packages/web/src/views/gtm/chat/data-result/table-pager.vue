<template>
  <div :class="$style.pager">
    <button type="button" :class="$style.btn" :disabled="modelValue <= 1" @click="prev">上一页</button>
    <span :class="$style.cur">{{ modelValue }} / {{ totalPages }}</span>
    <button type="button" :class="$style.btn" :disabled="modelValue >= totalPages" @click="next">下一页</button>
    <span :class="$style.jump">
      跳至
      <input v-model="jumpInput" :class="$style.input" inputmode="numeric" aria-label="跳转页码" @keydown.enter="doJump" />
      页
      <button type="button" :class="$style.btn" @click="doJump">Go</button>
    </span>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 表格翻页器（同步自 Hilnsight TablePager）：上一页 / 当前页 / 下一页 + 跳至 N 页 Go。
 *   跳页规则：输入非整数或超出 1~总页数 → 不跳转、输入框回填当前页
 */
import { ref, watch } from 'vue';
interface Props {
  modelValue: number; // 当前页（从 1 开始）
  totalPages: number; // 总页数（≥1）
}
const props = defineProps<Props>();
const emit = defineEmits<{ (e: 'update:modelValue', value: number): void }>();
const jumpInput = ref('');
// 外部切页后跳页输入框保持为空，避免与当前页不一致
watch(
  () => props.modelValue,
  () => {
    jumpInput.value = '';
  },
);
/**
 * 上一页
 */
function prev(): void {
  if (props.modelValue > 1) {
    emit('update:modelValue', props.modelValue - 1);
  }
}
/**
 * 下一页
 */
function next(): void {
  if (props.modelValue < props.totalPages) {
    emit('update:modelValue', props.modelValue + 1);
  }
}
/**
 * 跳页：非法输入回填当前页
 */
function doJump(): void {
  const n = Number(jumpInput.value);
  if (!Number.isInteger(n) || n < 1 || n > props.totalPages) {
    jumpInput.value = String(props.modelValue);
    return;
  }
  emit('update:modelValue', n);
}
</script>
<style module lang="less">
.pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--ads-text-2);
}
.btn {
  padding: 4px 10px;
  font-size: 12px;
  color: var(--ads-text-1);
  cursor: pointer;
  background: var(--ads-bg-white);
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-base);
  &:hover:not(:disabled) {
    background: var(--ads-fill-2);
  }
  &:disabled {
    color: var(--ads-text-4);
    cursor: not-allowed;
  }
}
.cur {
  color: var(--ads-text-2);
}
.jump {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.input {
  box-sizing: border-box;
  width: 48px;
  height: 24px;
  padding: 0 4px;
  font-size: 12px;
  color: var(--ads-text-1);
  text-align: center;
  border: 1px solid var(--ads-border-2);
  border-radius: var(--ads-radius-base);
  outline: none;
  &:focus {
    border-color: var(--ads-primary);
  }
}
</style>
