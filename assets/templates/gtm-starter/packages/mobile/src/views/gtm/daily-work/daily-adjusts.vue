<template>
  <gtm-section title="竞品调价提醒" :desc="`波动幅度大于5%的竞品调价 · ${countPrefix} ${data?.total ?? 0} 条`">
    <!-- 查看全部 -->
    <template #extra>
      <span :class="$style.link" @click="emit('jump')">
        查看全部
        <van-icon name="arrow" size="12" />
      </span>
    </template>
    <!-- 涨跌统计 -->
    <div :class="$style.stat">
      <span :class="[$style.statTag, $style.statDown]">降价 {{ data?.stat.down ?? 0 }}</span>
      <span :class="[$style.statTag, $style.statUp]">涨价 {{ data?.stat.up ?? 0 }}</span>
    </div>
    <gtm-state
      :loading="loading"
      :error="error"
      :empty="!data?.list.length"
      @retry="emit('retry')"
    >
      <div :class="$style.list">
        <!-- 调价卡片（字段与 PC 对齐）：品牌 + 渠道 + 型号 / 店铺名称 / 最低到手价、原价、日环比 / 日期 / 详情 -->
        <article v-for="item in visibleList" :key="item.id" :class="$style.card">
          <div :class="$style.head">
            <div :class="$style.titleRow">
              <span :class="[$style.tag, $style.brand]">{{ item.brand }}</span>
              <span :class="[$style.tag, $style.channel]">{{ item.channel }}</span>
              <span :class="$style.model">{{ item.model }}</span>
            </div>
            <span :class="$style.spec">{{ item.spec || item.shopName || '--' }}</span>
          </div>
          <div :class="$style.body">
            <div :class="$style.grid">
              <div v-for="price in getPrices(item)" :key="price.label" :class="$style.cell">
                <span :class="$style.label">{{ price.label }}</span>
                <span :class="$style.value">{{ price.value }}</span>
              </div>
              <!-- 波动幅度：上涨红色 + 向上箭头，下降蓝色 + 向下箭头 -->
              <div :class="$style.cell">
                <span :class="$style.label">波动幅度</span>
                <span :class="[$style.value, $style[getTrend(item.fluctuation)]]">
                  {{ formatPercent(Math.abs(item.fluctuation ?? 0), false) }}
                  <svg
                    v-if="getTrend(item.fluctuation) !== 'flat'"
                    :class="[$style.arrow, getTrend(item.fluctuation) === 'down' && $style.arrowDown]"
                    viewBox="0 0 12 12"
                    width="12"
                    height="12"
                    aria-hidden="true"
                  >
                    <path d="M6 1.5 11 7H7.5v3.5h-3V7H1z" fill="currentColor" />
                  </svg>
                </span>
              </div>
            </div>
            <!-- 调价周期（V1.1 设计稿） -->
            <div :class="$style.cell">
              <span :class="$style.label">调价周期</span>
              <span :class="$style.value">{{ item.periodLabel || '--' }}</span>
            </div>
            <!-- 详情 -->
            <div :class="$style.footer">
              <button type="button" :class="$style.detail" @click="emit('detail', item)">详情</button>
            </div>
          </div>
        </article>
      </div>
      <!-- 展开更多 / 收起 -->
      <gtm-expand-more :has-more="hasMore" :can-collapse="canCollapse" @expand="expand" @collapse="collapse" />
    </gtm-state>
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 竞品调价提醒（移动端卡片，Figma 141:48547）：波动>5%，首屏最多 5 条；点击「详情」查看证据链
 */
import { computed, watch } from 'vue';
import { formatPercent, formatPrice } from '@chatbi/shared/utils/gtm-format';
import type { ICompetitorAdjustResult } from '@chatbi/shared/api/gtm';
import type { IDailyCompetitorAdjust } from '@chatbi/shared/types/gtm';
import { useExpandList } from '../../../composables/use-expand-list';
import GtmExpandMore from '../../../components/gtm/gtm-expand-more.vue';
import GtmSection from '../../../components/gtm/gtm-section.vue';
import GtmState from '../../../components/gtm/gtm-state.vue';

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

// 展开更多：默认 3 条，每次追加 5 条
const { visibleList, hasMore, canCollapse, expand, collapse } = useExpandList(
  computed(() => props.data?.list || []),
);

// 重新加载（刷新 / 切换筛选）时恢复默认 3 条
watch(
  () => props.loading,
  (isLoading) => {
    if (isLoading) {
      collapse();
    }
  },
);

/**
 * 波动方向
 * @param {number | null} value 波动幅度（带正负号）
 * @returns {'up' | 'down' | 'flat'} 上涨 / 下降 / 持平
 */
function getTrend(value: number | null): 'up' | 'down' | 'flat' {
  if (!value) {
    return 'flat';
  }
  return value > 0 ? 'up' : 'down';
}

/**
 * 价格网格（V1.1 设计稿）：当前到手价 / 原价 / 最高价 / 最低价 / 均价
 * @param {IDailyCompetitorAdjust} item 记录
 * @returns {{ label: string; value: string }[]} 价格
 */
function getPrices(item: IDailyCompetitorAdjust): { label: string; value: string }[] {
  return [
    { label: '当前到手价', value: formatPrice(item.currentPrice) },
    { label: '原价', value: formatPrice(item.originPrice) },
    { label: '最高价', value: formatPrice(item.maxPrice) },
    { label: '最低价', value: formatPrice(item.minPrice) },
    { label: '均价', value: formatPrice(item.avgPrice) },
  ];
}
</script>

<style module lang="less">
// 查看全部：12px 中粗 / #86909C，右侧带 12px 箭头
.link {
  display: inline-flex;
  align-items: center;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-text-3;
}

// 涨跌统计：间距 8
.stat {
  display: flex;
  gap: 8px;
}

// 统计标签：内边距 2 8 / 圆角 4 / 12px
.statTag {
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  border-radius: @gtm-radius-4;
}

.statDown {
  color: @gtm-danger;
  background: @gtm-danger-bg;
}

.statUp {
  color: @gtm-success;
  background: @gtm-success-bg;
}

// 卡片列表：间距 12
.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

// 卡片：#F7F8FA / 圆角 12
.card {
  background: @gtm-fill-1;
  border-radius: @gtm-radius-12;
}

// 卡片头：内边距 12 12 0 / 间距 4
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

// 品牌 / 渠道标签：高 22 / 10px 中粗 / 白字 / 圆角 4
.tag {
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
  border-radius: @gtm-radius-4;
}

.brand {
  background: @gtm-chart-purple;
}

.channel {
  background: linear-gradient(90deg, @gtm-primary-5 0%, @gtm-primary-3 100%);
}

// 型号：16px 中粗 / 单行省略
.model {
  .text-ellipsis();
  flex: 1;
  font-size: @gtm-font-16;
  font-weight: 500;
  line-height: 22px;
  color: @gtm-text-1;
}

// 规格：14px / 行高 22 / #86909C
.spec {
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-3;
}

// 卡片内容：内边距 0 12 12 / 间距 12（价格网格间距 8）
.body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 12px 12px;
}

// 价格网格：两列
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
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
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: @gtm-text-1;
}

// 上涨红色 / 下降蓝色
.up {
  color: @gtm-danger;
}

.down {
  color: #3491fa;
}

.flat {
  color: @gtm-text-1;
}

.arrow {
  display: block;
}

.arrowDown {
  transform: rotate(180deg);
}

// 详情按钮：右对齐 / 宽 80 高 32 / 圆角 16 / 0.5px 青色描边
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
