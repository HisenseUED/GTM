<template>
  <gtm-section title="竞品上新明细" marked>
    <!-- PRD V1.1：明细右上角导出（文件名：竞品上新提醒-明细-YYYYMMDD） -->
    <template #extra>
      <n-button :loading="exporting" :disabled="!data?.total" @click="emit('export')">
        <template #icon>
          <icon-download :size="14" />
        </template>
        导出
      </n-button>
    </template>
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <n-data-table
        :columns="columns"
        :data="data?.list || []"
        :row-key="(row: ILaunchRow) => row.id"
        :scroll-x="1080"
        :single-line="true"
        table-layout="auto"
        :theme-overrides="TABLE_EMPTY_OVERRIDES"
        size="small"
      >
        <template #empty>
          <gtm-empty :class="$style.tableEmpty" />
        </template>
      </n-data-table>
    </gtm-state>
    <div v-if="data?.total" :class="$style.pager">
      <n-pagination
        :page="pageNum"
        :page-size="pageSize"
        :item-count="data.total"
        :page-sizes="PAGE_SIZES"
        show-size-picker
        show-quick-jumper
        @update:page="emit('page', $event)"
        @update:page-size="emit('page-size', $event)"
      >
        <template #prefix>共 {{ data.total }} 条</template>
      </n-pagination>
    </div>
  </gtm-section>
</template>
<script setup lang="ts">
/*
 * @Description: 竞品上新明细（PRD V1.1）：品牌、型号、渠道、核心规格、上市日期、首发价、对我品影响、操作「竞品百科」；
 *   默认按上市日期倒序；右上角导出明细
 */
import { h, useCssModule } from 'vue';
import { NButton, NDataTable, NPagination } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { IconDownload } from '@arco-design/web-vue/es/icon';
import { LAUNCH_IMPACT_COLOR, LAUNCH_IMPACT_LABEL } from '@chatbi/shared/api/gtm';
import { PAGE_SIZES } from '@chatbi/shared/constants/gtm';
import { formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { ILaunchPage, ILaunchRow } from '@chatbi/shared/types/gtm-pages';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import { TABLE_EMPTY_OVERRIDES } from '@/hooks/use-gtm-theme';
interface Props {
  data: ILaunchPage | null; // 分页数据
  loading: boolean; // 加载中
  error: string; // 错误
  pageNum: number; // 页码
  pageSize: number; // 每页条数
  exporting?: boolean; // 导出中
}
withDefaults(defineProps<Props>(), { exporting: false });
const emit = defineEmits<{
  (e: 'retry'): void;
  (e: 'page', value: number): void;
  (e: 'page-size', value: number): void;
  (e: 'detail', row: ILaunchRow): void;
  (e: 'export'): void;
}>();
const style = useCssModule();
const columns: DataTableColumns<ILaunchRow> = [
  { title: '品牌', key: 'brand', width: 80 },
  { title: '型号', key: 'model', width: 150, render: (row) => h('b', row.model) },
  { title: '渠道', key: 'channel', width: 80 },
  {
    title: '核心规格',
    key: 'specs',
    width: 240,
    render: (row) => h('div', { class: style.specs }, row.specs.map((spec) => h('span', { class: style.specTag }, spec))),
  },
  { title: '上市日期', key: 'launchDate', width: 120 },
  { title: '首发价', key: 'firstPrice', width: 100, align: 'right', render: (row) => formatPrice(row.firstPrice) },
  {
    title: '对我品影响',
    key: 'impact',
    width: 210,
    render: (row) =>
      h('div', { class: style.impact }, [
        h('div', { class: style.impactBar }, [
          h('i', { style: { width: `${row.impactPercent}%`, background: LAUNCH_IMPACT_COLOR[row.impactLevel] } }),
        ]),
        h('span', `${LAUNCH_IMPACT_LABEL[row.impactLevel]} · ${row.impactText}`),
      ]),
  },
  {
    title: '操作',
    key: 'actions',
    width: 100,
    fixed: 'right',
    render: (row) => h(NButton, { text: true, type: 'primary', size: 'small', onClick: () => emit('detail', row) }, () => '竞品百科'),
  },
];
</script>
<style module lang="less">
.tableEmpty {
  height: 110px;
  padding: 0;
}
// 分页器右对齐
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
// 核心规格标签 / 影响条
.specs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px 0;
}
.specTag {
  padding: 0 6px;
  font-size: 12px;
  line-height: 20px;
  color: @gtm-text-2;
  white-space: nowrap;
  background: @gtm-fill-2;
  border-radius: 4px;
}
.impact {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 0;
  font-size: 12px;
  color: @gtm-text-2;
}
.impactBar {
  width: 100%;
  height: 4px;
  overflow: hidden;
  background: @gtm-fill-2;
  border-radius: 2px;
  i {
    display: block;
    height: 100%;
    border-radius: 2px;
  }
}
</style>
