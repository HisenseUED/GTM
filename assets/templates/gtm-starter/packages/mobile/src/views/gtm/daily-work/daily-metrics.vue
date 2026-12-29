<template>
  <gtm-section title="核心指标" :desc="`经营核心数据一览 · ${periodLabel}`">
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <div :class="$style.list">
        <article
          v-for="card in cards"
          :key="card.label"
          :class="[$style.card, card.danger && $style.cardDanger]"
          @click="card.action && emit('jump')"
        >
          <!-- 标题行：名称 + 操作入口 -->
          <div :class="$style.head">
            <span :class="$style.label">{{ card.label }}</span>
            <span v-if="card.action" :class="$style.link">
              {{ card.action }}
              <van-icon name="arrow" size="12" />
            </span>
          </div>
          <!-- 数值行 -->
          <div :class="$style.valueRow">
            <span :class="[$style.value, card.bold && $style.valueBold, card.danger && $style.danger]">{{
              card.value
            }}</span>
            <span v-if="card.unit" :class="$style.unit">{{ card.unit }}</span>
          </div>
          <!-- 补充说明 -->
          <div :class="$style.subRow">
            <span>{{ card.sub }}</span>
            <span v-if="card.subTail" :class="[$style.subTail, card.tailHighlight && $style.subHighlight]">{{
              card.subTail
            }}</span>
          </div>
        </article>
      </div>
    </gtm-state>
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 核心指标卡片（Figma 129:40844，单列纵向）：无巡检数据时显示 --，不计算完成率与违规率
 */
import { computed } from 'vue';
import { EMPTY_TEXT, formatNumber, formatPercent } from '@chatbi/shared/utils/gtm-format';
import type { ICoreMetrics } from '@chatbi/shared/types/gtm';
import GtmSection from '../../../components/gtm/gtm-section.vue';
import GtmState from '../../../components/gtm/gtm-state.vue';

interface Props {
  data: ICoreMetrics | null; // 核心指标
  loading: boolean; // 加载中
  error: string; // 错误
  periodLabel: string; // 周期文案
}

interface IMetricCard {
  label: string; // 名称
  action: string; // 右侧操作入口文案
  value: string; // 数值
  unit: string; // 数值后缀（如 /2,000）
  sub: string; // 补充说明
  subTail: string; // 补充说明后的数值
  tailHighlight: boolean; // 补充数值是否高亮（蓝色加粗）
  danger: boolean; // 是否异常卡片（红色）
  bold: boolean; // 数值是否 600 字重
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
  (e: 'retry'): void;
}>();

// 卡片
const cards = computed<IMetricCard[]>(() => {
  const data = props.data;
  // 无任何有效统计（各计数均为空或 0）时视为无数据；长跨度时去重类指标为 null，按字段显示 --
  const hasData = [
    data?.inspectedSku,
    data?.planSku,
    data?.abnormalCount,
    data?.seriousCount,
    data?.urgentCount,
    data?.normalCount,
  ].some((value) => !!value);
  return [
    {
      label: '巡检SKU数',
      action: '详情',
      value: formatNumber(data?.inspectedSku),
      unit: data?.planSku ? `/${formatNumber(data.planSku)}` : '',
      sub: '完成率',
      subTail: hasData ? formatPercent(data?.completionRate, false) : EMPTY_TEXT,
      tailHighlight: false,
      danger: false,
      bold: false,
    },
    {
      label: '价格异常数',
      action: '处理',
      value: formatNumber(data?.abnormalCount),
      unit: '',
      sub: `严重 ${formatNumber(data?.seriousCount)}｜紧急 ${formatNumber(data?.urgentCount)}｜一般 ${formatNumber(data?.normalCount)}`,
      subTail: '',
      tailHighlight: false,
      danger: true,
      bold: false,
    },
    {
      label: '违规率',
      action: '',
      value: data?.violationRate == null ? EMPTY_TEXT : `${data.violationRate.toFixed(2)}%`,
      unit: '',
      sub: '较上期',
      subTail: formatPercent(data?.violationRateDelta),
      tailHighlight: true,
      danger: false,
      bold: true,
    },
    {
      label: '涉及渠道数',
      action: '',
      value: formatNumber(data?.channelCount),
      unit: '',
      sub: data?.channels.join(' / ') || EMPTY_TEXT,
      subTail: '',
      tailHighlight: false,
      danger: false,
      bold: true,
    },
  ];
});
</script>

<style module lang="less">
// 卡片列表：单列，间距 12
.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

// 卡片：#F7F8FA / 圆角 12 / 内边距 12 16 / 间距 4
.card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-12;
}

// 异常卡片：红色 10% 底
.cardDanger {
  background: rgba(245, 63, 63, 0.1);
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
}

// 名称：14px / 行高 22 / #4E5969
.label {
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
}

// 操作入口：12px 中粗 / #86909C，右侧带 12px 箭头
.link {
  display: inline-flex;
  align-items: center;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-text-3;
}

.valueRow {
  display: flex;
  align-items: flex-end;
  gap: 4px;
}

// 数值：24px / 行高 34 / 中粗 / #1F2329
.value {
  font-size: 24px;
  font-weight: 500;
  line-height: 34px;
  color: @gtm-text-strong;
}

.valueBold {
  font-weight: 600;
}

.danger {
  color: @gtm-danger;
}

// 数值后缀：14px / #86909C，与数值底部对齐
.unit {
  font-size: @gtm-font-14;
  line-height: 24px;
  color: @gtm-text-3;
}

// 补充说明：12px / 行高 20 / #86909C
.subRow {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-3;
}

.subTail {
  color: @gtm-text-3;
}

// 高亮数值：蓝色加粗
.subHighlight {
  font-weight: 600;
  color: @gtm-link;
}
</style>
