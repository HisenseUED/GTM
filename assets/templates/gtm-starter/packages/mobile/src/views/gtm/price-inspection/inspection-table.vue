<template>
  <gtm-section title="我品价格巡检明细">
    <!-- 导出明细（所选筛选范围内全部明细，Excel：修改前 / 修改后两个 sheet） -->
    <template #extra>
      <gtm-export-button :disabled="!data?.total" :loading="exporting" @click="emit('export')" />
    </template>
    <!-- 等级 / 待处理统计（Figma 169:67205） -->
    <div :class="$style.stat">
      <span :class="[$style.statTag, $style.serious]">严重 {{ data?.stat.serious ?? 0 }}</span>
      <span :class="[$style.statTag, $style.urgent]">紧急 {{ data?.stat.urgent ?? 0 }}</span>
      <span :class="[$style.statTag, $style.normal]">一般 {{ data?.stat.normal ?? 0 }}</span>
      <span :class="[$style.statTag, $style.pending]">待处理 {{ data?.stat.pending ?? 0 }}</span>
    </div>
    <gtm-state :loading="loading" :error="error" :empty="!data?.list.length" @retry="emit('retry')">
      <!-- 明细表格：点击行弹出操作菜单 -->
      <gtm-table
        :columns="columns"
        :rows="data?.list || []"
        :row-key="getRowKey"
        :spans="spans"
        :sticky-first="false"
        clickable
        @row-click="openActions"
      >
        <template #pagePrice="{ row }">
          {{ formatPrice(row.pagePrice) }}
        </template>
        <template #finalPrice="{ row }">
          {{ formatPrice(row.finalPrice) }}
        </template>
        <template #priceDiff="{ row }">
          <template v-if="row.priceDiff === null || row.basePrice === null">--</template>
          <template v-else>
            <span :class="getTrendClass(row.priceDiff)">{{ formatPrice(row.priceDiff) }}</span>
            /
            <span :class="getTrendClass(row.priceDiffRate)">{{ formatPercent(row.priceDiffRate) }}</span>
          </template>
        </template>
        <template #level="{ row }">
          <gtm-tags
            kind="level"
            :level="row.basePrice === null ? 'ok' : row.level"
            :empty-text="row.basePrice === null ? GTM_TIPS.noBasePrice : '--'"
          />
        </template>
        <template #status="{ row }">
          <gtm-tags kind="status" :status="getStatus(row)" />
        </template>
        <template #salesVolume="{ row }">
          {{ row.salesVolume === null ? '--' : `${formatNumber(row.salesVolume)}台` }}
        </template>
        <template #salesAmount="{ row }">
          {{ row.salesAmount === null ? '--' : `¥${formatNumber(row.salesAmount / 10000)}万` }}
        </template>
      </gtm-table>
    </gtm-state>
    <!-- 翻页器 -->
    <gtm-pager
      v-if="data?.total"
      :class="$style.pager"
      :page="pageNum"
      :page-size="pageSize"
      :total="data.total"
      @change="emit('page', $event)"
    />
    <!-- 行操作菜单（Figma：详情 / 处理 / 忽略 / 取消） -->
    <van-action-sheet
      v-model:show="actionVisible"
      :actions="actions"
      cancel-text="取消"
      close-on-click-action
      @select="handleSelect"
    />
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端我品价格巡检明细（Figma 165:63644）：横向滚动表格，型号/渠道合并；点击行弹出详情/处理/忽略菜单
 */
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { computed, ref, useCssModule } from 'vue';
import { showConfirmDialog } from 'vant';
import type { ActionSheetAction } from 'vant';
import { formatNumber, formatPercent, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { IInspectionPage, IInspectionRow, ProcessStatus } from '@chatbi/shared/types/gtm';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import GtmExportButton from '@/components/gtm/gtm-export-button.vue';
import GtmPager from '@/components/gtm/gtm-pager.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import GtmTable from '@/components/gtm/gtm-table.vue';
import GtmTags from '@/components/gtm/gtm-tags.vue';
import type { IMobileColumn } from '@/components/gtm/types';

interface Props {
  data: IInspectionPage | null; // 分页数据
  loading: boolean; // 加载中
  error: string; // 错误
  pageNum: number; // 页码
  pageSize: number; // 每页条数
  exporting?: boolean; // 明细导出中
}

const props = withDefaults(defineProps<Props>(), { exporting: false });
const emit = defineEmits<{
  (e: 'retry'): void;
  (e: 'page', value: number): void;
  (e: 'detail', row: IInspectionRow): void;
  (e: 'process', row: IInspectionRow): void;
  (e: 'ignore', row: IInspectionRow): void;
  (e: 'export'): void;
}>();

// 表格列（宽度参考 Figma：型号 140 / 渠道 100）
const BASE_COLUMNS: IMobileColumn[] = [
  { key: 'model', title: '型号', width: 140 },
  { key: 'channel', title: '渠道', width: 100 },
  { key: 'shopName', title: '店铺名称', width: 200 },
  { key: 'skuId', title: 'SKU', width: 140 },
  { key: 'pagePrice', title: '当前售价', width: 100 },
  { key: 'finalPrice', title: '到手价', width: 100 },
  { key: 'priceDiff', title: '价差/违规比例', width: 160 },
  { key: 'level', title: '预警等级', width: 100 },
  { key: 'status', title: '处理状态', width: 100 },
  { key: 'salesVolume', title: '销量', width: 100 },
  { key: 'salesAmount', title: '销额', width: 110 },
];
// V1.0 小版本：颜色列（冰箱品类有值；当页没有任何带颜色的行时整列隐藏），位于 SKU 之后
const columns = computed<IMobileColumn[]>(() => {
  const hasColor = (props.data?.list || []).some((row) => !!row.color);
  if (!hasColor) {
    return BASE_COLUMNS;
  }
  const index = BASE_COLUMNS.findIndex((item) => item.key === 'skuId');
  return [
    ...BASE_COLUMNS.slice(0, index + 1),
    { key: 'color', title: '颜色', width: 140 },
    ...BASE_COLUMNS.slice(index + 1),
  ];
});

// 操作菜单项
interface IMenuAction extends ActionSheetAction {
  key: 'detail' | 'process' | 'ignore'; // 操作标识
}

const style = useCssModule();

// 操作菜单显隐
const actionVisible = ref(false);
// 当前操作行
const activeRow = ref<IInspectionRow | null>(null);

// 型号 / 渠道合并跨度（非分组首行为 0）
const spans = computed<Record<string, number[]>>(() => {
  const list = props.data?.list || [];
  const sameModel = (a: IInspectionRow, b: IInspectionRow) => a.model === b.model;
  const sameChannel = (a: IInspectionRow, b: IInspectionRow) => a.model === b.model && a.channel === b.channel;
  return {
    model: list.map((_, index) => getRunLength(list, index, sameModel)),
    channel: list.map((_, index) => getRunLength(list, index, sameChannel)),
  };
});

// 操作菜单项：待处理 / 处理中可处理，仅待处理可忽略（后端状态机限制），其余状态仅可查看详情
const actions = computed<IMenuAction[]>(() => {
  const list: IMenuAction[] = [{ name: '详情', key: 'detail' }];
  const status = activeRow.value ? getStatus(activeRow.value) : null;
  if (status === 'pending' || status === 'processing') {
    list.push({ name: '处理', key: 'process' });
  }
  if (status === 'pending') {
    list.push({ name: '忽略', key: 'ignore', color: C.danger });
  }
  return list;
});

/**
 * 计算分组首行的连续行数，非首行返回 0
 * @param {IInspectionRow[]} list 列表
 * @param {number} index 当前行
 * @param {(a: IInspectionRow, b: IInspectionRow) => boolean} isSame 分组判定
 * @returns {number} rowSpan
 */
function getRunLength(
  list: IInspectionRow[],
  index: number,
  isSame: (a: IInspectionRow, b: IInspectionRow) => boolean,
): number {
  if (index > 0 && isSame(list[index - 1], list[index])) {
    return 0;
  }
  let length = 1;
  while (index + length < list.length && isSame(list[index], list[index + length])) {
    length++;
  }
  return length;
}

/**
 * 行 key
 * @param {IInspectionRow} row 行
 * @returns {string} key
 */
function getRowKey(row: IInspectionRow): string {
  return row.id;
}

/**
 * 正常价格行不展示处理状态
 * @param {IInspectionRow} row 行
 * @returns {ProcessStatus | null} 状态
 */
function getStatus(row: IInspectionRow): ProcessStatus | null {
  return row.level === 'ok' ? null : row.status;
}

/**
 * 价差涨跌颜色：上涨红色、下降蓝色、持平默认
 * @param {number | null} value 价差或价差率
 * @returns {string} 样式类
 */
function getTrendClass(value: number | null): string {
  if (!value) {
    return '';
  }
  return value > 0 ? style.up : style.down;
}

/**
 * 点击行：打开操作菜单
 * @param {IInspectionRow} row 巡检记录
 */
function openActions(row: IInspectionRow): void {
  activeRow.value = row;
  actionVisible.value = true;
}

/**
 * 选择菜单项
 * @param {IMenuAction} action 菜单项
 * @returns {Promise<void>} 完成
 */
async function handleSelect(action: IMenuAction): Promise<void> {
  const row = activeRow.value;
  if (!row) {
    return;
  }
  if (action.key === 'detail') {
    emit('detail', row);
  } else if (action.key === 'process') {
    emit('process', row);
  } else if (action.key === 'ignore') {
    // 忽略需二次确认
    try {
      await showConfirmDialog({ title: '忽略预警', message: '忽略后不再提醒，并标记为已忽略' });
      emit('ignore', row);
    } catch (error) {
      // 用户取消
    }
  }
}
</script>

<style module lang="less">
// 统计标签行：间距 8
.stat {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  // 与标题行的间距为 8：区块纵向 gap 12 + 标题区下内边距 4 = 16，抵消 8
  margin-top: -8px;
}

// 统计标签：内边距 2 8 / 圆角 4 / 12px
.statTag {
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  white-space: nowrap;
  border-radius: @gtm-radius-4;
}

.serious {
  color: @gtm-danger;
  background: @gtm-danger-bg;
}

.urgent {
  color: @gtm-warning;
  background: @gtm-warning-bg;
}

.normal {
  color: @gtm-primary-6;
  background: @gtm-primary-6-bg;
}

.pending {
  color: @gtm-text-1;
  background: @gtm-fill-2;
}

// 价差涨跌：上涨红 / 下降蓝
.up {
  color: @gtm-danger;
}

.down {
  color: @gtm-link;
}

// 翻页器与表格间距共 16
.pager {
  margin-top: 4px;
}
</style>
