<template>
  <section id="data">
    <h2 :class="$style.h2">数据展示</h2>
    <demo-block id="table" title="表格（Naive DataTable + GtmSorterIcon）" path="hooks/use-gtm-theme.ts · styles/global.less · components/gtm/gtm-sorter-icon.vue" desc="单行表格：只有横向分割线（single-line）；数值列右对齐；可排序列通过列的 renderSorterIcon 挂载 GtmSorterIcon。" doc="table">
      <demo-cell label="单行表格（含排序）" :width="640">
        <n-data-table :columns="columns" :data="rows" :single-line="true" :bordered="true" />
      </demo-cell>
      <demo-cell label="排序图标三态" :width="240">
        <div :class="$style.row">
          <span>未排序</span><gtm-sorter-icon :order="false" />
          <span>升序</span><gtm-sorter-icon order="ascend" />
          <span>降序</span><gtm-sorter-icon order="descend" />
        </div>
      </demo-cell>
    </demo-block>
    <demo-block id="tags" title="标签：GtmLevelTag / GtmProcessTag / GtmTrendValue" path="components/gtm/gtm-level-tag.vue · gtm-process-tag.vue · gtm-trend-value.vue" desc="预警等级、处理状态用标签；涨跌数值用 GtmTrendValue 着色（涨红、跌蓝、平默认）。" doc="tags">
      <demo-cell label="gtm-level-tag">
        <div :class="$style.row">
          <gtm-level-tag v-for="l in levels" :key="l" :level="l" />
          <gtm-level-tag :level="'serious'" :count="8" />
          <gtm-level-tag :level="null" />
        </div>
      </demo-cell>
      <demo-cell label="gtm-process-tag">
        <div :class="$style.row"><gtm-process-tag v-for="s in statuses" :key="s" :status="s" /></div>
      </demo-cell>
      <demo-cell label="gtm-trend-value">
        <div :class="$style.row">
          <gtm-trend-value :value="3.2" text="+3.2%" />
          <gtm-trend-value :value="-1.5" text="-1.5%" />
          <gtm-trend-value :value="0" text="0.0%" />
          <gtm-trend-value :value="8" text="+8.0%" bold />
        </div>
      </demo-cell>
    </demo-block>
    <demo-block id="row-actions" title="GtmRowActions 预警行操作" path="components/gtm/gtm-row-actions.vue" desc="详情始终可用；待处理可处理、忽略；处理中仅可处理；已处理 / 已忽略 / 无状态时处理与忽略禁用。" doc="gtm-row-actions">
      <demo-cell v-for="s in rowStatuses" :key="String(s)" :label="`status=${s}`">
        <gtm-row-actions :status="s" />
      </demo-cell>
    </demo-block>
    <demo-block id="echart" title="GtmEchart 图表容器" path="components/gtm/gtm-echart.vue" desc="按需初始化、option 变更重绘、容器尺寸自适应；高度由父级决定。配色用 GTM_COLORS 的 chart 系列。" doc="gtm-echart">
      <demo-cell label="折线图" :width="520">
        <div :class="$style.chart"><gtm-echart :option="chartOption" aria-label="示例折线图" /></div>
      </demo-cell>
    </demo-block>
    <demo-block id="data-source" title="GtmDataSource 数据说明" path="components/gtm/gtm-data-source.vue" desc="数据来源 + 更新频率 + 统计周期 + 同步时间。页面底部和弹窗底部（如价格详情）使用同一种样式，没有变体；传 page 时多出奥维抽取 / 刷新时间。" doc="gtm-data-source">
      <demo-cell label="页面底部 / 弹窗底部（统一样式）" :width="720"><gtm-data-source :info="info" period-label="近 30 天" /></demo-cell>
      <demo-cell label="传 page：含奥维抽取 / 刷新时间" :width="720"><gtm-data-source :info="info" period-label="近 30 天" page="inspection" /></demo-cell>
    </demo-block>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 画廊 · 数据展示：表格 / 标签 / 行操作 / 图表 / 数据说明
 */
import { h } from 'vue';
import { NDataTable } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import type { EChartsOption } from 'echarts';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import type { IDataSourceInfo, ProcessStatus, WarnLevel } from '@chatbi/shared/types/gtm';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmEchart from '@/components/gtm/gtm-echart.vue';
import GtmLevelTag from '@/components/gtm/gtm-level-tag.vue';
import GtmProcessTag from '@/components/gtm/gtm-process-tag.vue';
import GtmRowActions from '@/components/gtm/gtm-row-actions.vue';
import GtmSorterIcon from '@/components/gtm/gtm-sorter-icon.vue';
import GtmTrendValue from '@/components/gtm/gtm-trend-value.vue';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';
const levels: WarnLevel[] = ['serious', 'urgent', 'normal', 'ok'];
const statuses: ProcessStatus[] = ['pending', 'processing', 'processed', 'ignored'];
const rowStatuses: Array<ProcessStatus | null> = ['pending', 'processing', 'processed', 'ignored', null];
interface IRow {
  model: string;
  channel: string;
  price: number;
  gap: number;
}
const rows: IRow[] = [
  { model: 'Hisense 65E8N', channel: '京东', price: 4299, gap: 3.2 },
  { model: 'Hisense 75E8N', channel: '天猫', price: 5999, gap: -1.5 },
  { model: 'Hisense 85E8N', channel: '抖音', price: 8999, gap: 0 },
];
/**
 * 排序图标渲染：与业务表格一致，通过列的 renderSorterIcon 挂载
 * @param {{ order: 'ascend' | 'descend' | false }} param0 排序状态
 * @returns {ReturnType<typeof h>} 图标
 */
function renderSorterIcon({ order }: { order: 'ascend' | 'descend' | false }): ReturnType<typeof h> {
  return h(GtmSorterIcon, { order });
}
const columns: DataTableColumns<IRow> = [
  { title: '型号', key: 'model' },
  { title: '渠道', key: 'channel' },
  { title: '价格（元）', key: 'price', align: 'right', sorter: 'default', renderSorterIcon, render: (r) => r.price.toLocaleString() },
  {
    title: '价差',
    key: 'gap',
    align: 'right',
    sorter: 'default',
    renderSorterIcon,
    render: (r) => h(GtmTrendValue, { value: r.gap, text: `${r.gap > 0 ? '+' : ''}${r.gap.toFixed(1)}%` }),
  },
];
const chartOption: EChartsOption = {
  color: [C.chart1, C.chartOrange],
  grid: { left: 40, right: 16, top: 24, bottom: 24 },
  xAxis: { type: 'category', data: ['周一', '周二', '周三', '周四', '周五'], axisLine: { lineStyle: { color: C.chartAxisLine } }, axisLabel: { color: C.text3 } },
  yAxis: { type: 'value', axisLabel: { color: C.text3 }, splitLine: { lineStyle: { type: 'dashed', color: C.border2 } } },
  series: [
    { type: 'line', data: [120, 132, 101, 134, 150] },
    { type: 'line', data: [90, 100, 110, 95, 120] },
  ],
};
const info: IDataSourceInfo = { sources: '奥维云网 / 电商平台', updateFrequency: '每日更新', syncTime: Date.now() };
</script>
<style module lang="less">
.h2 {
  margin: 32px 0 16px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.chart {
  height: 220px;
}
</style>
