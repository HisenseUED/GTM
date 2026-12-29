<template>
  <footer :class="$style.footer" data-gtm-data-source>
    <span :class="$style.label">数据来源</span>
    <span>{{ sourceText }}</span>
    <!-- 弹性占位：同一行时把更新时间推到右侧；换行后占位留在上一行末尾，更新时间从新行左侧开始 -->
    <span :class="$style.spacer" aria-hidden="true" />
    <span>数据更新时间：{{ formatTime(info?.syncTime) }}</span>
    <!-- 奥维数据抽取 / 刷新时间（V1.0 小版本）：独占一行 -->
    <div v-if="schedule" :class="$style.schedule">
      <p :class="$style.scheduleRow">
        <span :class="$style.scheduleLabel">奥维抽取数据时间：</span>{{ schedule.extract.join('、') }}
      </p>
      <p :class="$style.scheduleRow">
        <span :class="$style.scheduleLabel">数据刷新时间：</span>{{ schedule.refresh.join('、') }}
      </p>
    </div>
  </footer>
</template>

<script setup lang="ts">
/*
 * @Description: 页面底部数据说明：数据来源 + 更新频率 + 统计周期 + 最近同步时间
 */
import { computed } from 'vue';
import { AVC_SCHEDULE, DEFAULT_DATA_SOURCE } from '@chatbi/shared/constants/gtm';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import type { GtmNotePage } from '@chatbi/shared/constants/gtm';
import type { IDataSourceInfo } from '@chatbi/shared/types/gtm';

interface Props {
  info: IDataSourceInfo | null; // 数据来源信息
  periodLabel?: string; // 统计周期
  page?: GtmNotePage; // 页面标识：传入后展示奥维抽取 / 刷新时间
}

const props = withDefaults(defineProps<Props>(), { periodLabel: '', page: undefined });

// 奥维抽取 / 刷新时间
const schedule = computed(() => (props.page ? AVC_SCHEDULE[props.page] : null));

// 数据来源文案
const sourceText = computed(() => {
  // 接口未返回时使用默认文案
  const { sources, updateFrequency } = props.info || DEFAULT_DATA_SOURCE;
  const parts = [sources, updateFrequency];
  if (props.periodLabel) {
    parts.push(`统计周期：${props.periodLabel}`);
  }
  return parts.join('　·　');
});
</script>

<style module lang="less">
.footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-8;
}

.label {
  font-weight: 600;
  color: @gtm-text-2;
}

// 弹性占位：宽度 0 起步、占满剩余空间；负外边距抵消 gap，避免提前换行
.spacer {
  flex: 1 0 0;
  margin-left: -8px;
}

// 奥维抽取 / 刷新时间：独占一行，两行说明上下排列
.schedule {
  display: flex;
  flex: 0 0 100%;
  flex-direction: column;
  gap: 4px;
}

.scheduleRow {
  margin: 0;
  line-height: 20px;
}

.scheduleLabel {
  font-weight: 600;
  color: @gtm-text-2;
}
</style>
