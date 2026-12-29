<template>
  <gtm-section title="竞品调价提醒" :desc="`店铺价格变动绝对值大于5%的竞品调价 · ${countPrefix} ${data?.total ?? 0} 条${truncatedText}`" filled>
    <template #extra>
      <span :class="$style.stat">
        <span :class="[$style.tag, $style.down]">降价 {{ data?.stat.down ?? 0 }}</span>
        <span :class="[$style.tag, $style.up]">涨价 {{ data?.stat.up ?? 0 }}</span>
      </span>
      <view-all-button @click="emit('jump')" />
    </template>
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <n-data-table
        :columns="columns"
        :data="data?.list || []"
        :row-key="(row: IDailyCompetitorAdjust) => row.id"
        :scroll-x="1100"
        :max-height="TABLE_MAX_HEIGHT"
        :class="$style.table"
        :theme-overrides="TABLE_EMPTY_OVERRIDES"
        size="small"
      >
        <!-- 表格空状态（与我品价格预警一致：保留表头，表格内高 110） -->
        <template #empty>
          <gtm-empty :class="$style.tableEmpty" />
        </template>
      </n-data-table>
    </gtm-state>
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 竞品调价提醒（每日重点工作）：波动>5% 的调价记录，全部展示，表格限高 400 超出滚动
 */
import { computed, useCssModule } from 'vue';
import { NDataTable } from 'naive-ui';
import { TABLE_MAX_HEIGHT } from '@chatbi/shared/constants/gtm';
import type { IDailyCompetitorAdjust } from '@chatbi/shared/types/gtm';
import type { ICompetitorAdjustResult } from '@chatbi/shared/api/gtm';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import { TABLE_EMPTY_OVERRIDES } from '@/hooks/use-gtm-theme';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import { buildDailyAdjustColumns } from '../competitor-monitor/competitor-columns';
import ViewAllButton from './view-all-button.vue';

interface Props {
  data: ICompetitorAdjustResult | null; // 调价结果
  loading: boolean; // 加载中
  error: string; // 错误
  countPrefix: string; // 统计前缀
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
  (e: 'retry'): void;
  (e: 'detail', row: IDailyCompetitorAdjust): void;
}>();

const style = useCssModule();

// 后端仅返回最近 N 条，总数超出展示条数时的提示
const truncatedText = computed(() => {
  const shown = props.data?.list.length ?? 0;
  return props.data && props.data.total > shown ? `，展示最近 ${shown} 条` : '';
});

// 表格列（固定一套，不随时间周期变化；无价格明细）
const columns = buildDailyAdjustColumns({
  linkClass: style.link,
  titleClass: style.tipTitle,
  modelClass: style.model,
  modelNameClass: style.modelName,
  modelSpecClass: style.modelSpec,
  onDetail: (row) => emit('detail', row),
});
</script>

<style module lang="less">
// 降价 / 涨价数量标签组：标签间距 8
.stat {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

// Figma tag 中号：内边距 2 8 / 12px 行高 20 / 圆角 4
.tag {
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  white-space: nowrap;
  border-radius: @gtm-radius-4;
}

// 降价：红色标签（Figma）
.down {
  color: @gtm-danger;
  background: @gtm-danger-bg;
}

// 涨价：绿色标签（Figma）
.up {
  color: @gtm-success-text;
  background: @gtm-success-bg;
}

.link {
  color: @gtm-primary;
}
// 型号：名称 + 规格两行
.model {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 4px 0;
}
.modelName,
.modelSpec {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.modelSpec {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

// 带悬浮说明的列头：文字与问号图标间距 4
.tipTitle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

// 表格整体白底（与我品价格预警一致）
.table {
  overflow: hidden;
  background: @gtm-white;
  border-radius: @gtm-radius-8;
}

// 表格空状态固定高 110（设计稿），内边距由 TABLE_EMPTY_OVERRIDES 置 0
.tableEmpty {
  height: 110px;
  padding: 0;
}
</style>
