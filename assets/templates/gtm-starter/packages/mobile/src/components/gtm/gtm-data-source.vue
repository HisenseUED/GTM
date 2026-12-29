<template>
  <footer :class="[$style.footer, card && $style.card]" :data-gtm-data-source="card ? null : ''">
    <span :class="$style.label">数据来源</span>
    <span>{{ sourceText }}</span>
    <p :class="$style.scheduleRow">
      <span :class="$style.scheduleLabel">数据更新时间：</span>{{ formatTime(info?.syncTime) }}
    </p>
    <!-- 奥维数据抽取 / 刷新时间（V1.0 小版本） -->
    <template v-if="schedule">
      <p :class="$style.scheduleRow">
        <span :class="$style.scheduleLabel">奥维抽取数据时间：</span>{{ schedule.extract.join('、') }}
      </p>
      <p :class="$style.scheduleRow">
        <span :class="$style.scheduleLabel">数据刷新时间：</span>{{ schedule.refresh.join('、') }}
      </p>
    </template>
  </footer>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端页面底部数据说明：数据来源 · 更新频率 · 统计周期 + 最近同步时间
 */
import { computed } from 'vue';
import { AVC_SCHEDULE, DEFAULT_DATA_SOURCE } from '@chatbi/shared/constants/gtm';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import type { GtmNotePage } from '@chatbi/shared/constants/gtm';
import type { IDataSourceInfo } from '@chatbi/shared/types/gtm';

interface Props {
  info: IDataSourceInfo | null; // 数据来源
  periodLabel?: string; // 统计周期
  card?: boolean; // 是否为灰底卡片样式（用于弹窗内）
  page?: GtmNotePage; // 页面标识：传入后展示奥维抽取 / 刷新时间
}

const props = withDefaults(defineProps<Props>(), { periodLabel: '', card: false, page: undefined });
// 奥维抽取 / 刷新时间
const schedule = computed(() => (props.page ? AVC_SCHEDULE[props.page] : null));

// 来源文案
const sourceText = computed(() => {
  // 接口未返回时使用默认文案
  const { sources, updateFrequency } = props.info || DEFAULT_DATA_SOURCE;
  const parts = [sources, updateFrequency];
  if (props.periodLabel) {
    parts.push(`统计周期：${props.periodLabel}`);
  }
  return parts.join(' · ');
});
</script>

<style module lang="less">
// 白底卡片（Figma 141:51411）：圆角 12 / 内边距 8 16 / 间距 8 / 正文 12px 行高 18 #86909C
.footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 16px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

// 标题：16px / 行高 24 / 600 / #1D2129
.label {
  font-size: @gtm-font-16;
  font-weight: 600;
  line-height: 24px;
  color: @gtm-text-1;
}

// 奥维抽取 / 刷新时间
.scheduleRow {
  margin: 0;
}
.scheduleLabel {
  font-weight: 600;
  color: @gtm-text-2;
}
// 灰底卡片：#F7F8FA / 圆角 12 / 内边距 16 / 标题 16px 加粗
.card {
  gap: 8px;
  padding: 16px;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-12;

  .label {
    font-size: @gtm-font-16;
    line-height: 22px;
    color: @gtm-text-1;
  }
}
</style>
