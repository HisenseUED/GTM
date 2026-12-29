<template>
  <button type="button" :class="[$style.btn, count && $style.active]" @click="emit('click')">
    <gtm-icon :src="count ? filterActiveIcon : filterIcon" :size="12" />
    筛选<template v-if="count">({{ count }})</template>
  </button>
</template>
<script setup lang="ts">
/*
 * @Description: 筛选按钮（同 gtm-sub-bar 的筛选样式），选中后图标与文字为主色
 */
import filterIcon from '@/assets/filter.png';
import filterActiveIcon from '@/assets/filter-active.png';
import GtmIcon from './gtm-icon.vue';
interface Props {
  count?: number; // 已生效筛选项数量
}
withDefaults(defineProps<Props>(), { count: 0 });
const emit = defineEmits<{ (e: 'click'): void }>();
</script>
<style module lang="less">
.btn {
  display: flex;
  flex-shrink: 0;
  gap: 4px;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-text-1;
  background: @gtm-white;
  border: none;
  border-radius: 14px;
}
.active {
  color: @gtm-primary;
}
</style>
