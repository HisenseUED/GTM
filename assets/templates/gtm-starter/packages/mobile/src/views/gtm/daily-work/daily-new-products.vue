<template>
  <gtm-section title="竞品上新提醒" :desc="`竞品新品上架监测 · 每2小时自动扫描 · ${countPrefix} ${data?.total ?? 0} 条`">
    <!-- 查看全部 -->
    <template #extra>
      <span :class="$style.link" @click="emit('jump')">
        查看全部
        <van-icon name="arrow" size="12" />
      </span>
    </template>
    <div :class="$style.stat">
      <span :class="$style.statTag">新增{{ data?.total ?? 0 }}款</span>
    </div>
    <gtm-state :loading="loading" :error="error" :empty="!data?.list.length" @retry="emit('retry')">
      <div :class="$style.list">
        <article v-for="item in visibleList" :key="item.id" :class="$style.card">
          <div :class="$style.head">
            <div :class="$style.titleRow">
              <span :class="$style.brand">{{ item.brand }}</span>
              <span :class="$style.model">{{ item.model }}</span>
            </div>
            <span :class="$style.spec">{{ item.specs.slice(0, 3).join(' · ') || '--' }}</span>
          </div>
          <div :class="$style.body">
            <div :class="$style.cell">
              <span :class="$style.label">上架时间</span>
              <span :class="$style.value">{{ item.launchDate }}</span>
            </div>
            <div :class="$style.cell">
              <span :class="$style.label">首发价</span>
              <span :class="$style.value">{{ formatPrice(item.firstPrice) }}</span>
            </div>
            <div :class="$style.footer">
              <button type="button" :class="$style.detail" @click="emit('detail', item)">竞品百科</button>
            </div>
          </div>
        </article>
      </div>
      <gtm-expand-more :has-more="hasMore" :can-collapse="canCollapse" @expand="expand" @collapse="collapse" />
    </gtm-state>
  </gtm-section>
</template>
<script setup lang="ts">
/*
 * @Description: 竞品上新提醒（移动端卡片，V1.1 设计稿）：首屏 3 条，展开更多；点击「竞品百科」查看详情
 */
import { computed, watch } from 'vue';
import { formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { INewProductResult } from '@chatbi/shared/api/gtm';
import type { ILaunchRow } from '@chatbi/shared/types/gtm-pages';
import { useExpandList } from '../../../composables/use-expand-list';
import GtmExpandMore from '../../../components/gtm/gtm-expand-more.vue';
import GtmSection from '../../../components/gtm/gtm-section.vue';
import GtmState from '../../../components/gtm/gtm-state.vue';
interface Props {
  data: INewProductResult | null; // 上新结果
  loading: boolean; // 加载中
  error: string; // 错误
  countPrefix: string; // 统计前缀
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
  (e: 'retry'): void;
  (e: 'detail', row: ILaunchRow): void;
}>();
const { visibleList, hasMore, canCollapse, expand, collapse } = useExpandList(
  computed(() => props.data?.list || []),
);
// 重新加载时恢复默认条数
watch(
  () => props.loading,
  (isLoading) => {
    if (isLoading) {
      collapse();
    }
  },
);
</script>
<style module lang="less">
.link {
  display: inline-flex;
  align-items: center;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-text-3;
}
.stat {
  display: flex;
  gap: 8px;
}
// 新增款数：绿青色标签
.statTag {
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-primary-5;
  background: @gtm-primary-6-bg;
  border-radius: @gtm-radius-4;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.card {
  background: @gtm-fill-1;
  border-radius: @gtm-radius-12;
}
.head {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 12px 12px;
}
.titleRow {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 22px;
}
.brand {
  display: inline-flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  box-sizing: border-box;
  min-width: 38px;
  height: 22px;
  padding: 0 4px;
  font-size: 10px;
  font-weight: 500;
  color: @gtm-white;
  white-space: nowrap;
  background: @gtm-chart-purple;
  border-radius: @gtm-radius-4;
}
.model {
  .text-ellipsis();
  flex: 1;
  font-size: @gtm-font-16;
  font-weight: 500;
  line-height: 22px;
  color: @gtm-text-1;
}
.spec {
  .text-ellipsis();
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-3;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 12px 12px;
}
.cell {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: @gtm-font-14;
  line-height: 22px;
}
.label {
  flex-shrink: 0;
  color: @gtm-text-3;
}
.value {
  color: @gtm-text-1;
}
.footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}
.detail {
  width: 80px;
  height: 32px;
  padding: 0;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-primary-5;
  background: transparent;
  border: 0.5px solid @gtm-primary-5;
  border-radius: 16px;
}
</style>
