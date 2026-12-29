<template>
  <section id="form">
    <h2 :class="$style.h2">按钮与筛选</h2>
    <demo-block id="buttons" title="按钮（Naive Button + 全局主题）" path="hooks/use-gtm-theme.ts（BUTTON_OVERRIDES）" desc="次要按钮为全局默认样式；主要按钮用 type=primary；线框按钮用 primary + ghost，数量用全角括号；文字按钮见 GtmRowActions。" doc="buttons">
      <demo-cell label="主要 primary"><n-button type="primary">查询</n-button></demo-cell>
      <demo-cell label="次要 default（全局默认）"><n-button>导出</n-button></demo-cell>
      <demo-cell label="线框 primary ghost"><n-button type="primary" ghost>管理重点产品（8）</n-button></demo-cell>
      <demo-cell label="危险 error"><n-button type="error">确定</n-button></demo-cell>
      <demo-cell label="禁用"><n-button disabled>导出</n-button></demo-cell>
      <demo-cell label="加载中"><n-button type="primary" loading>查询</n-button></demo-cell>
    </demo-block>
    <demo-block id="refresh" title="GtmRefreshButton 刷新按钮" path="components/gtm/gtm-refresh-button.vue" desc="绿色纯图标 + 悬停提示，放在页面标题栏右上角。" doc="gtm-refresh-button">
      <demo-cell label="默认"><gtm-refresh-button @refresh="refresh" /></demo-cell>
      <demo-cell label="loading"><gtm-refresh-button loading /></demo-cell>
    </demo-block>
    <demo-block id="multi-select" title="GtmMultiSelect 多选筛选" path="components/gtm/gtm-multi-select.vue" desc="值为数组，空数组表示「全部」。searchable 带搜索框，remote 把关键字抛给页面，max 限制数量。" doc="gtm-multi-select">
      <demo-cell label="基础（allLabel）" :width="200">
        <gtm-multi-select v-model="channels" :options="channelOptions" all-label="全渠道" aria-label="渠道" />
      </demo-cell>
      <demo-cell label="searchable + max=2" :width="200">
        <gtm-multi-select v-model="models" :options="modelOptions" placeholder="选择型号" searchable :max="2" aria-label="型号" />
      </demo-cell>
      <demo-cell label="disabled" :width="200">
        <gtm-multi-select v-model="channels" :options="channelOptions" all-label="全渠道" disabled aria-label="渠道" />
      </demo-cell>
    </demo-block>
    <demo-block id="period" title="GtmPeriodSelect 时间周期" path="components/gtm/gtm-period-select.vue" desc="今日 / 昨日 / 近7天 / 近30天 / 自定义。自定义区间最长 366 天，不能选未来日期；未选区间时日期框标红。" doc="gtm-period-select">
      <demo-cell label="默认"><gtm-period-select v-model="period" /></demo-cell>
      <demo-cell label="自定义且未选区间"><gtm-period-select v-model="customPeriod" /></demo-cell>
      <demo-cell label="disabled"><gtm-period-select v-model="period" disabled /></demo-cell>
    </demo-block>
    <demo-block id="filter-bar" title="GtmFilterBar 筛选区外壳" path="components/gtm/gtm-filter-bar.vue" desc="筛选项自适应换行 + 重置 / 查询；点击查询才更新全页。传入 period 时会校验自定义日期范围必填。" doc="gtm-filter-bar">
      <demo-cell label="组合示例" :width="860">
        <gtm-filter-bar :period="customPeriod" @reset="message.info('reset')" @query="message.success('query')">
          <gtm-period-select v-model="customPeriod" />
          <gtm-multi-select v-model="channels" :options="channelOptions" all-label="全渠道" aria-label="渠道" />
        </gtm-filter-bar>
      </demo-cell>
    </demo-block>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 画廊 · 按钮与筛选：按钮 / 刷新 / 多选 / 时间周期 / 筛选区
 */
import { ref } from 'vue';
import { NButton, useMessage } from 'naive-ui';
import type { IOption, IPeriodValue } from '@chatbi/shared/types/gtm';
import GtmFilterBar from '@/components/gtm/gtm-filter-bar.vue';
import GtmMultiSelect from '@/components/gtm/gtm-multi-select.vue';
import GtmPeriodSelect from '@/components/gtm/gtm-period-select.vue';
import GtmRefreshButton from '@/components/gtm/gtm-refresh-button.vue';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';
const message = useMessage();
const channels = ref<string[]>([]);
const models = ref<string[]>([]);
const period = ref<IPeriodValue>({ type: 'last7', range: null });
const customPeriod = ref<IPeriodValue>({ type: 'custom', range: null });
const channelOptions: IOption[] = ['京东', '天猫', '抖音', '拼多多'].map((v) => ({ label: v, value: v }));
const modelOptions: IOption[] = ['65E8N', '75E8N', '85E8N', '100E8N'].map((v) => ({ label: `Hisense ${v}`, value: v }));
/**
 * 刷新演示
 */
function refresh(): void {
  message.info('触发 refresh 事件');
}
</script>
<style module lang="less">
.h2 {
  margin: 32px 0 16px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
</style>
