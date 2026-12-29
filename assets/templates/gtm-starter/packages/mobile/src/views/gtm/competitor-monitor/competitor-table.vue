<template>
  <gtm-section title="竞品价格监控明细">
    <!-- 导出明细（所选筛选范围内全部明细，Excel） -->
    <template #extra>
      <gtm-export-button :disabled="!data?.total" :loading="exporting" @click="emit('export')" />
    </template>
    <gtm-state :loading="loading" :error="error" :empty="!data?.list.length" @retry="emit('retry')">
      <!-- 明细表格：点击行弹出操作菜单 -->
      <gtm-table
        :columns="columns"
        :rows="data?.list || []"
        :row-key="getRowKey"
        :sticky-first="false"
        clickable
        @row-click="openActions"
      >
        <template #currentPrice="{ row }">
          {{ formatPrice(row.currentPrice) }}
        </template>
        <template #originPrice="{ row }">
          {{ formatPrice(row.originPrice) }}
        </template>
        <template #maxPrice="{ row }">
          {{ formatPrice(row.maxPrice) }}
        </template>
        <template #minPrice="{ row }">
          {{ formatPrice(row.minPrice) }}
        </template>
        <template #avgPrice="{ row }">
          {{ formatPrice(row.avgPrice) }}
        </template>
        <template #priceGap="{ row }">
          <template v-if="row.priceGap === null || row.priceGap === undefined">--</template>
          <template v-else>
            <span :class="getTrendClass(row.priceGap)">{{ formatPrice(row.priceGap) }}</span>/<span
              :class="getTrendClass(row.priceGapRate ?? null)"
              >{{ formatPercent(row.priceGapRate) }}</span
            >
          </template>
        </template>
        <template #fluctuation="{ row }">
          <span :class="getTrendClass(row.fluctuation)">{{ formatPercent(row.fluctuation) }}</span>
        </template>
      </gtm-table>
    </gtm-state>
    <gtm-pager
      v-if="data?.total"
      :page="pageNum"
      :page-size="pageSize"
      :total="data.total"
      @change="emit('page', $event)"
    />
    <!-- 行操作菜单（Figma：详情 / 价格明细 / 取消） -->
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
 * @Description: 移动端竞品价格监控明细：字段随时间周期变化（区间周期增加最高/最低/均价与价格明细）
 */
import { computed, ref, useCssModule } from 'vue';
import type { ActionSheetAction } from 'vant';
import { FLUCTUATION_TIP, PRICE_GAP_TIP } from '@chatbi/shared/constants/gtm';
import { formatPercent, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { ICompetitorAdjust, IPageResult } from '@chatbi/shared/types/gtm';
import GtmExportButton from '@/components/gtm/gtm-export-button.vue';
import GtmPager from '@/components/gtm/gtm-pager.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import GtmTable from '@/components/gtm/gtm-table.vue';
import type { IMobileColumn } from '@/components/gtm/types';

interface Props {
  data: IPageResult<ICompetitorAdjust> | null; // 分页数据
  loading: boolean; // 加载中
  error: string; // 错误
  isPeriod: boolean; // 是否区间周期
  pageNum: number; // 页码
  pageSize: number; // 每页条数
  exporting?: boolean; // 明细导出中
}

const props = withDefaults(defineProps<Props>(), { exporting: false });
const emit = defineEmits<{
  (e: 'retry'): void;
  (e: 'page', value: number): void;
  (e: 'detail', row: ICompetitorAdjust): void;
  (e: 'price-detail', row: ICompetitorAdjust): void;
  (e: 'export'): void;
}>();

// 操作菜单项
interface IMenuAction extends ActionSheetAction {
  key: 'detail' | 'price-detail'; // 操作标识
}

const style = useCssModule();

// 操作菜单显隐
const actionVisible = ref(false);
// 当前操作行
const activeRow = ref<ICompetitorAdjust | null>(null);

// 操作菜单项：区间周期才有价格明细
const actions = computed<IMenuAction[]>(() => {
  const list: IMenuAction[] = [{ name: '详情', key: 'detail' }];
  if (props.isPeriod) {
    list.push({ name: '价格明细', key: 'price-detail' });
  }
  return list;
});

// 当页是否有带颜色的行（冰箱品类）
const hasColor = computed(() => (props.data?.list || []).some((row) => !!row.color));

// 表格列（Figma 169:70162：品牌 → 型号 → 渠道 → 价格 → 波动幅度）
const columns = computed<IMobileColumn[]>(() => {
  const list: IMobileColumn[] = [
    { key: 'brand', title: '品牌', width: 100 },
    { key: 'model', title: '型号', width: 140 },
    // V1.0 小版本：颜色列（冰箱品类有值；当页没有任何带颜色的行时整列隐藏），位于型号之后
    ...(hasColor.value ? [{ key: 'color', title: '颜色', width: 140 }] : []),
    { key: 'channel', title: '渠道', width: 100 },
    { key: 'currentPrice', title: '当前到手价', width: 120 },
    // PRD V1.1：价差（竞品 − 我品对标型号）
    { key: 'priceGap', title: '价差/价差率', width: 150, tip: PRICE_GAP_TIP },
    { key: 'originPrice', title: '原价', width: 100 },
  ];
  if (props.isPeriod) {
    // 区间周期：增加最高价/最低价/均价
    list.push(
      { key: 'maxPrice', title: '最高价', width: 100 },
      { key: 'minPrice', title: '最低价', width: 100 },
      { key: 'avgPrice', title: '均价', width: 100 },
    );
  }
  // V1.0 小版本：删除「时间周期 / 调价时间」列；波动幅度加问号定义
  list.push({ key: 'fluctuation', title: '波动幅度', width: 120, tip: FLUCTUATION_TIP });
  return list;
});

/**
 * 行 key
 * @param {ICompetitorAdjust} row 行
 * @returns {string} key
 */
function getRowKey(row: ICompetitorAdjust): string {
  return row.id;
}

/**
 * 点击行：打开操作菜单
 * @param {ICompetitorAdjust} row 竞品记录
 */
function openActions(row: ICompetitorAdjust): void {
  activeRow.value = row;
  actionVisible.value = true;
}

/**
 * 选择菜单项
 * @param {IMenuAction} action 菜单项
 */
function handleSelect(action: IMenuAction): void {
  const row = activeRow.value;
  if (!row) {
    return;
  }
  if (action.key === 'detail') {
    emit('detail', row);
  } else {
    emit('price-detail', row);
  }
}

/**
 * 波动幅度颜色：上涨红色、下降蓝色、持平默认
 * @param {number | null} value 波动幅度
 * @returns {string} 样式类
 */
function getTrendClass(value: number | null): string {
  if (!value) {
    return '';
  }
  return value > 0 ? style.up : style.down;
}
</script>

<style module lang="less">
// 波动幅度：14px 加粗，上涨红 / 下降蓝
.up {
  font-weight: 600;
  color: @gtm-danger;
}

.down {
  font-weight: 600;
  color: @gtm-link;
}

</style>
