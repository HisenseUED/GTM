<template>
  <gtm-section title="核心指标" :desc="`经营核心数据一览 · ${periodLabel}`" filled>
    <gtm-state :loading="loading" :error="error" @retry="emit('retry')">
      <div :class="$style.grid">
        <!-- 巡检SKU数 -->
        <article :class="$style.card">
          <div :class="$style.head">
            <span :class="$style.label">
              <img :class="$style.labelIcon" :src="fileSearchIcon" alt="" aria-hidden="true" />
              巡检SKU数
            </span>
            <n-button text size="tiny" icon-placement="right" :class="$style.link" @click="emit('jump')">
              详情
              <template #icon>
                <n-icon :size="12"><chevron-right /></n-icon>
              </template>
            </n-button>
          </div>
          <span v-if="isEmpty" :class="$style.noData">{{ GTM_TIPS.metricEmpty }}</span>
          <template v-else>
            <div :class="$style.valueRow">
              <span :class="$style.value">{{ formatNumber(data?.inspectedSku) }}</span>
              <span v-if="data?.planSku" :class="$style.unit">/{{ formatNumber(data.planSku) }}</span>
            </div>
            <div :class="$style.sub">
              完成率 <b>{{ completionText }}</b>
            </div>
          </template>
        </article>

        <!-- 价格异常数 -->
        <article :class="$style.card">
          <div :class="$style.head">
            <span :class="$style.label">
              <img :class="$style.labelIcon" :src="triangleAlertIcon" alt="" aria-hidden="true" />
              价格异常数
            </span>
            <n-button text size="tiny" icon-placement="right" :class="$style.link" @click="emit('jump')">
              处理
              <template #icon>
                <n-icon :size="12"><chevron-right /></n-icon>
              </template>
            </n-button>
          </div>
          <span v-if="isEmpty" :class="$style.noData">{{ GTM_TIPS.metricEmpty }}</span>
          <template v-else>
            <div :class="$style.valueRow">
              <span :class="[$style.value, $style.danger]">{{ formatNumber(data?.abnormalCount) }}</span>
            </div>
            <div :class="$style.sub">
              严重 {{ formatNumber(data?.seriousCount) }}｜紧急 {{ formatNumber(data?.urgentCount) }}｜一般
              {{ formatNumber(data?.normalCount) }}
            </div>
          </template>
        </article>

        <!-- 违规率 -->
        <article :class="$style.card">
          <div :class="$style.head">
            <span :class="$style.label">
              <img :class="$style.labelIcon" :src="packageSearchIcon" alt="" aria-hidden="true" />
              违规率
            </span>
          </div>
          <span v-if="isEmpty" :class="$style.noData">{{ GTM_TIPS.metricEmpty }}</span>
          <template v-else>
            <div :class="$style.valueRow">
              <span :class="$style.value">{{ violationText }}</span>
            </div>
            <div :class="$style.sub">
              较上期
              <span :class="deltaClass">{{ formatPercent(data?.violationRateDelta) }}</span>
            </div>
          </template>
        </article>

        <!-- 涉及渠道数 -->
        <article :class="$style.card">
          <div :class="$style.head">
            <span :class="$style.label">
              <img :class="$style.labelIcon" :src="gitMergeIcon" alt="" aria-hidden="true" />
              涉及渠道数
            </span>
          </div>
          <span v-if="isEmpty" :class="$style.noData">{{ GTM_TIPS.metricEmpty }}</span>
          <template v-else>
            <div :class="$style.valueRow">
              <span :class="$style.value">{{ formatNumber(data?.channelCount) }}</span>
            </div>
            <div :class="$style.sub">{{ data?.channels.join(' / ') || '--' }}</div>
          </template>
        </article>
      </div>
    </gtm-state>
  </gtm-section>
</template>

<script setup lang="ts">
/*
 * @Description: 核心指标：巡检SKU数 / 价格异常数 / 违规率 / 涉及渠道数（无数据显示 --，不计算完成率与违规率）
 */
import { computed, useCssModule } from 'vue';
import { NButton, NIcon } from 'naive-ui';
import { ChevronRight } from '@vicons/carbon';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import { EMPTY_TEXT, formatNumber, formatPercent } from '@chatbi/shared/utils/gtm-format';
import type { ICoreMetrics } from '@chatbi/shared/types/gtm';
import fileSearchIcon from '@/assets/gtm/file-search.png';
import gitMergeIcon from '@/assets/gtm/git-merge.png';
import packageSearchIcon from '@/assets/gtm/package-search.png';
import triangleAlertIcon from '@/assets/gtm/triangle-alert.png';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';

interface Props {
  data: ICoreMetrics | null; // 核心指标
  loading: boolean; // 加载中
  error: string; // 错误
  periodLabel: string; // 时间周期文案
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
  (e: 'retry'): void;
}>();

const style = useCssModule();

// 无任何有效统计（各计数均为空或 0）时，卡片统一展示「无数据」（Figma 空状态）；
// 长跨度（>31 天）时后端对去重类指标返回 null，等级计数仍有值，此时按字段显示 --
const isEmpty = computed(() => {
  const { inspectedSku, planSku, abnormalCount, seriousCount, urgentCount, normalCount } = props.data || {};
  return ![inspectedSku, planSku, abnormalCount, seriousCount, urgentCount, normalCount].some((value) => !!value);
});
// 完成率文案（后端已按百分数返回，无法计算时为 null）
const completionText = computed(() => formatPercent(props.data?.completionRate, false));
// 违规率文案
const violationText = computed(() =>
  props.data?.violationRate == null ? EMPTY_TEXT : `${props.data.violationRate.toFixed(2)}%`,
);
// 环比颜色：下降为好（绿），上升为差（红）
const deltaClass = computed(() => ((props.data?.violationRateDelta || 0) > 0 ? style.danger : style.success));
</script>

<style module lang="less">
.grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;

  // 宽度 < 1280：2 × 2 排列（Figma 页面断点）
  @media (max-width: 1279px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

// 无数据（Figma：14px / 行高 28px / text-3，区域高 56px 居中）
.noData {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 56px;
  font-size: @gtm-font-14;
  line-height: 28px;
  color: @gtm-text-3;
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: @gtm-font-14;
  color: @gtm-text-2;
}

// 标题前图标：42×42 的 3 倍图 → 14×14
.labelIcon {
  display: block;
  flex-shrink: 0;
  width: 14px;
  height: 14px;
}

.link {
  color: @gtm-primary;
}

.valueRow {
  display: flex;
  align-items: flex-end;
  gap: 4px;
}

.value {
  font-size: @gtm-font-24;
  font-weight: 600;
  line-height: 32px;
  color: @gtm-text-1;
}

.unit {
  padding-bottom: 4px;
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}

.sub {
  font-size: @gtm-font-12;
  color: @gtm-text-3;

  b {
    font-weight: 600;
    color: @gtm-text-1;
  }
}

.danger {
  color: @gtm-danger;
}

.success {
  color: @gtm-success;
}
</style>
