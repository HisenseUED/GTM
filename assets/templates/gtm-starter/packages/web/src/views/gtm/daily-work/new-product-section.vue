<template>
  <gtm-section
    title="竞品上新提醒"
    :desc="`竞品新品上架监测 · 每2小时自动扫描 · ${countPrefix} ${data?.total ?? 0} 条`"
    filled
  >
    <template #extra>
      <span :class="[$style.tag, $style.add]">新增 {{ data?.total ?? 0 }} 款</span>
      <view-all-button @click="emit('jump')" />
    </template>
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <n-data-table
        :columns="columns"
        :data="list"
        :row-key="(row: ILaunchRow) => row.id"
        :scroll-x="660"
        :class="$style.table"
        :theme-overrides="TABLE_EMPTY_OVERRIDES"
        size="small"
      >
        <template #empty>
          <gtm-empty :class="$style.tableEmpty" />
        </template>
      </n-data-table>
    </gtm-state>
  </gtm-section>
</template>
<script setup lang="ts">
/*
 * @Description: 竞品上新提醒（每日重点工作 V1.1，交互对齐原型）：列表展示统计周期内新上市竞品，最多 5 条；
 *   型号下附核心规格；点击「竞品百科」打开竞品百科弹窗；「查看全部」跳转竞品上新提醒页
 */
import { computed, h, useCssModule } from 'vue';
import { NButton, NDataTable } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import type { INewProductResult } from '@chatbi/shared/api/gtm';
import { formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { ILaunchRow } from '@chatbi/shared/types/gtm-pages';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import { TABLE_EMPTY_OVERRIDES } from '@/hooks/use-gtm-theme';
import ViewAllButton from './view-all-button.vue';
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
const style = useCssModule();
// 最多展示 5 条
const list = computed(() => (props.data?.list || []).slice(0, 5));
// 表格列（PRD V1.1：去掉月 / 周 / 近一周均价）
const columns: DataTableColumns<ILaunchRow> = [
  { title: '品牌', key: 'brand', width: 80 },
  {
    title: '型号',
    key: 'model',
    minWidth: 200,
    render: (row) =>
      h('div', { class: style.model }, [
        h('span', { class: style.modelName, title: row.model }, row.model),
        h('span', { class: style.modelSpec, title: row.specs.join(' · ') }, row.specs.slice(0, 3).join(' · ')),
      ]),
  },
  { title: '渠道', key: 'channel', width: 80 },
  { title: '上架时间', key: 'launchDate', width: 110 },
  { title: '首发价', key: 'firstPrice', width: 100, align: 'right', render: (row) => formatPrice(row.firstPrice) },
  {
    title: '操作',
    key: 'actions',
    width: 90,
    fixed: 'right',
    render: (row) => h(NButton, { text: true, size: 'small', class: style.link, onClick: () => emit('detail', row) }, () => '竞品百科'),
  },
];
</script>
<style module lang="less">
// 新增款数标签：绿色（Figma）
.tag {
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  white-space: nowrap;
  border-radius: @gtm-radius-4;
}
.add {
  color: @gtm-success-text;
  background: @gtm-success-bg;
}
.link {
  color: @gtm-primary;
}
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
.modelName {
  font-weight: 600;
}
.modelSpec {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.table {
  overflow: hidden;
  background: @gtm-white;
  border-radius: @gtm-radius-8;
}
.tableEmpty {
  height: 110px;
  padding: 0;
}
</style>
