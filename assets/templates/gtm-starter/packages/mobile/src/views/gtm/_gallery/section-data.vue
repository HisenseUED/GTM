<template>
  <section id="data">
    <h2 :class="$style.h2">数据展示</h2>
    <demo-block id="table" title="GtmTable 横滑表格" path="components/gtm/gtm-table.vue" desc="表头灰底 fill-2 加粗；首列可吸左（stickyFirst）；只有横向分割线；支持行合并（spans）、单元格插槽、点击行（clickable）。" doc="components/gtm-table">
      <demo-cell label="吸左首列 + 横滑 + 涨跌插槽">
        <gtm-table :columns="columns" :rows="pagedRows" :row-key="(r: IRow) => r.id">
          <template #gap="{ row }"><span :class="row.gap > 0 ? $style.up : $style.down">{{ row.gap > 0 ? '+' : '' }}{{ row.gap }}%</span></template>
          <template #level="{ row }"><gtm-tags kind="level" :level="row.level" /></template>
          <template #status="{ row }"><gtm-tags kind="status" :status="row.status" /></template>
        </gtm-table>
        <gtm-pager :page="page" :page-size="PAGE_SIZE" :total="rows.length" @change="page = $event" />
      </demo-cell>
      <demo-cell label="clickable（点击行）">
        <gtm-table :columns="columns.slice(0, 3)" :rows="rows.slice(0, 3)" :row-key="(r: IRow) => r.id" clickable @row-click="(r: IRow) => toast(`点击 ${r.model}`)" />
      </demo-cell>
    </demo-block>
    <demo-block id="pager" title="GtmPager 分页" path="components/gtm/gtm-pager.vue" desc="上一页 / 当前页 / 总页数 / 下一页。每页 10 条（明细表格本地分页）。" doc="components/gtm-pager">
      <demo-cell label="第 1 页 / 共 3 页"><gtm-pager :page="1" :page-size="10" :total="25" /></demo-cell>
    </demo-block>
    <demo-block id="tags" title="GtmTags 标签" path="components/gtm/gtm-tags.vue" desc="预警等级（严重 / 紧急 / 一般 / 正常）与处理状态（待处理 / 处理中 / 已处理 / 已忽略）；无值显示 --。" doc="components/gtm-tags">
      <demo-cell label="kind=level"><div :class="$style.row"><gtm-tags v-for="l in levels" :key="l" kind="level" :level="l" /><gtm-tags kind="level" :level="null" /></div></demo-cell>
      <demo-cell label="kind=status"><div :class="$style.row"><gtm-tags v-for="s in statuses" :key="s" kind="status" :status="s" /></div></demo-cell>
    </demo-block>
    <demo-block id="checkbox" title="GtmCheckbox 多选框" path="components/gtm/gtm-checkbox.vue" desc="统一多选框，管理重点产品、文件库附件选择共用。" doc="components/gtm-checkbox">
      <demo-cell label="点击切换">
        <div :class="$style.row"><gtm-checkbox :checked="checked" @click="checked = !checked" /><gtm-checkbox :checked="!checked" @click="checked = !checked" /></div>
      </demo-cell>
    </demo-block>
    <demo-block id="echart" title="GtmEchart 图表容器" path="components/gtm/gtm-echart.vue" desc="option 变更重绘、容器尺寸自适应，高度由父级决定。图表内字号 / 间距不随 rem 缩放，用 useRemScale().px 换算。配色用 GTM_COLORS。" doc="components/gtm-echart">
      <demo-cell label="折线图"><div :class="$style.chart"><gtm-echart :option="option" aria-label="示例折线图" /></div></demo-cell>
    </demo-block>
    <demo-block id="ai-summary" title="GtmAiSummary AI 总结" path="components/gtm/gtm-ai-summary.vue" desc="风险卡片默认收起为 2 行，点「展开详情」看全文；传 actionTitle 时建议以「GTM决策」卡片展示；底部有追问和「内容由AI生成」。" doc="components/gtm-ai-summary">
      <demo-cell label="正常（带 GTM决策）"><gtm-ai-summary title="AI总结与建议" :summary="summary" :loading="false" action-title="GTM决策" @ask="toast" /></demo-cell>
      <demo-cell label="loading"><gtm-ai-summary title="AI总结与建议" :summary="null" loading /></demo-cell>
    </demo-block>
    <demo-block id="data-source" title="GtmDataSource 数据说明" path="components/gtm/gtm-data-source.vue" desc="数据来源 · 更新频率 · 统计周期 + 最近同步时间。传 page 多出奥维抽取 / 刷新时间。移动端另有 card 灰底卡片变体（目前仅价格详情弹窗使用；PC 端已统一为单一样式，移动端是否统一待确认）。" doc="components/gtm-data-source">
      <demo-cell label="默认"><gtm-data-source :info="info" period-label="近 30 天" /></demo-cell>
      <demo-cell label="传 page（含奥维时间）"><gtm-data-source :info="info" period-label="近 30 天" page="inspection" /></demo-cell>
      <demo-cell label="card（弹窗内）"><gtm-data-source :info="info" period-label="近 30 天" card /></demo-cell>
    </demo-block>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端画廊 · 数据展示：Table / Pager / Tags / Checkbox / Echart / AiSummary / DataSource
 */
import { computed, ref } from 'vue';
import { showToast } from 'vant';
import type { EChartsOption } from 'echarts';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import type { IAiSummary, IDataSourceInfo, ProcessStatus, WarnLevel } from '@chatbi/shared/types/gtm';
import GtmAiSummary from '@/components/gtm/gtm-ai-summary.vue';
import GtmCheckbox from '@/components/gtm/gtm-checkbox.vue';
import GtmDataSource from '@/components/gtm/gtm-data-source.vue';
import GtmEchart from '@/components/gtm/gtm-echart.vue';
import GtmPager from '@/components/gtm/gtm-pager.vue';
import GtmTable from '@/components/gtm/gtm-table.vue';
import GtmTags from '@/components/gtm/gtm-tags.vue';
import type { IMobileColumn } from '@/components/gtm/types';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';
interface IRow {
  id: string;
  model: string;
  channel: string;
  price: number;
  gap: number;
  level: WarnLevel;
  status: ProcessStatus;
}
const levels: WarnLevel[] = ['serious', 'urgent', 'normal', 'ok'];
const statuses: ProcessStatus[] = ['pending', 'processing', 'processed', 'ignored'];
const CHANNELS = ['京东', '天猫', '抖音', '拼多多'];
const PAGE_SIZE = 5;
const rows: IRow[] = Array.from({ length: 12 }, (_, i) => ({
  id: `r${i}`,
  model: `Hisense ${55 + (i % 5) * 10}E8N`,
  channel: CHANNELS[i % 4],
  price: 3000 + i * 377,
  gap: Number((((i * 13) % 17) - 8).toFixed(1)),
  level: levels[(i * 3) % 4],
  status: statuses[(i * 7) % 4],
}));
const columns: IMobileColumn[] = [
  { key: 'model', title: '型号', width: 130 },
  { key: 'channel', title: '渠道', width: 70 },
  { key: 'price', title: '到手价', width: 90 },
  { key: 'gap', title: '价差率', width: 90 },
  { key: 'level', title: '预警等级', width: 90 },
  { key: 'status', title: '处理状态', width: 90 },
];
const page = ref(1);
const pagedRows = computed(() => rows.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE));
const checked = ref(true);
const info: IDataSourceInfo = { sources: '奥维云网 / 电商平台', updateFrequency: '每日更新', syncTime: Date.now() };
const summary: IAiSummary = {
  generatedAt: Date.now(),
  cards: [
    { key: 'a', label: '重点风险', title: '价格异常', tagType: 'error', content: '今日全渠道价格巡检完成率 98.7%，发现价格异常 12 项，其中严重违规 3 项集中在拼多多渠道。', points: ['严重：拼多多 3 项', '紧急：京东 5 项'] },
    { key: 'b', label: '市场动态', title: '竞品调价', tagType: 'warning', content: 'TCL 65Q9L PRO 降价 12.3%，与我品 65E7Q 价差缩小至 ¥217。', points: [] },
  ],
  suggestions: ['立即处理：优先核查拼多多严重破价链接', '重点核查：京东紧急预警 5 项', '策略调整：评估对标 TCL 降价的应对价', '长期优化：补齐月度底价配置'],
  followUps: ['拼多多破价处理方案', 'TCL降价影响评估'],
};
const option = computed<EChartsOption>(() => ({
  color: [C.primary5, C.chartOrange],
  grid: { left: 36, right: 12, top: 20, bottom: 24 },
  xAxis: { type: 'category', data: ['周一', '周二', '周三', '周四', '周五'], axisLine: { lineStyle: { color: C.border3 } }, axisLabel: { color: C.text3 } },
  yAxis: { type: 'value', axisLabel: { color: C.text3 }, splitLine: { lineStyle: { type: 'dashed', color: C.border2 } } },
  series: [{ type: 'line', data: [120, 132, 101, 134, 150] }, { type: 'line', data: [90, 100, 110, 95, 120] }],
}));
/**
 * 轻提示演示
 * @param {string} text 文案
 */
function toast(text: string): void {
  showToast(text);
}
</script>
<style module lang="less">
.h2 {
  margin: 24px 0 12px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.up {
  font-weight: 600;
  color: @gtm-danger;
}
.down {
  font-weight: 600;
  color: @gtm-link;
}
.chart {
  height: 160px;
  background: @gtm-white;
  border-radius: @gtm-radius-8;
}
</style>
