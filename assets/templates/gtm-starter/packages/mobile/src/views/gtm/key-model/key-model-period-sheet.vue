<template>
  <!-- 选择统计周期：周（短周期）/ 月（长周期）切换 + 滚轮选择，底部通栏「确定」（滚轮样式同 Figma 底部弹窗） -->
  <gtm-sheet :show="show" title="选择统计周期" @update:show="emit('update:show', $event)">
    <div :class="$style.tabs" role="tablist" aria-label="周期粒度">
      <button
        v-for="item in MODE_OPTIONS"
        :key="item.value"
        type="button"
        role="tab"
        :aria-selected="draftMode === item.value"
        :class="[$style.tab, draftMode === item.value && $style.active]"
        @click="handleMode(item.value)"
      >
        {{ item.label }}
      </button>
    </div>
    <van-picker
      v-model="draftPeriod"
      class="gtm-wheel"
      :columns="columns"
      :show-toolbar="false"
      :visible-option-num="5"
      :option-height="46"
    />
    <template #footer>
      <van-button block round type="primary" @click="handleConfirm">确定</van-button>
    </template>
  </gtm-sheet>
</template>
<script setup lang="ts">
/*
 * @Description: 重点产品表现「统计周期」选择弹窗：周 / 月切换后在对应周期列表中滚动选择（单个周期，与 PC 一致）
 */
import { computed, ref, watch } from 'vue';
import { getKeyModelPeriodOptions } from '@chatbi/shared/api/gtm';
import type { KeyModelPeriodMode } from '@chatbi/shared/types/gtm-pages';
import GtmSheet from '@/components/gtm/gtm-sheet.vue';
interface Props {
  show: boolean; // 是否显示
  mode: KeyModelPeriodMode; // 当前周期粒度
  period: string; // 当前周期取值
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'confirm', value: { mode: KeyModelPeriodMode; period: string }): void;
}>();
const MODE_OPTIONS: { label: string; value: KeyModelPeriodMode }[] = [
  { label: '周（短周期）', value: 'week' },
  { label: '月（长周期）', value: 'month' },
];
// 草稿：周期粒度 / 周期取值（滚轮用数组）
const draftMode = ref<KeyModelPeriodMode>('week');
const draftPeriod = ref<string[]>([]);
// 滚轮列
const columns = computed(() =>
  getKeyModelPeriodOptions(draftMode.value).map((item) => ({ text: item.label, value: item.value })),
);
watch(
  () => props.show,
  (show) => {
    if (show) {
      draftMode.value = props.mode;
      draftPeriod.value = [props.period];
    }
  },
);
/**
 * 切换周 / 月：滚轮回到该粒度下最近一个周期
 * @param {KeyModelPeriodMode} mode 粒度
 */
function handleMode(mode: KeyModelPeriodMode): void {
  draftMode.value = mode;
  draftPeriod.value = [getKeyModelPeriodOptions(mode)[0].value];
}
/**
 * 确认
 */
function handleConfirm(): void {
  emit('confirm', { mode: draftMode.value, period: draftPeriod.value[0] });
  emit('update:show', false);
}
</script>
<style module lang="less">
// 周 / 月切换：灰底胶囊分段
.tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 8px;
  padding: 2px;
  background: @gtm-fill-2;
  border-radius: 16px;
}
.tab {
  flex: 1;
  height: 28px;
  font-size: @gtm-font-14;
  color: @gtm-text-3;
  background: transparent;
  border: none;
  border-radius: 14px;
}
.active {
  font-weight: 600;
  color: @gtm-text-1;
  background: @gtm-white;
}
</style>
