<template>
  <gtm-section title="我品价格预警" :desc="`严重等级预警明细 · ${countPrefix} ${data?.total ?? 0} 条`">
    <!-- 查看全部 -->
    <template #extra>
      <span :class="$style.link" @click="emit('jump')">
        查看全部
        <van-icon name="arrow" size="12" />
      </span>
    </template>
    <!-- 等级统计 -->
    <div :class="$style.stat">
      <span :class="[$style.statTag, $style.statSerious]">严重 {{ data?.stat.serious ?? 0 }}</span>
      <span :class="[$style.statTag, $style.statUrgent]">紧急 {{ data?.stat.urgent ?? 0 }}</span>
      <span :class="[$style.statTag, $style.statNormal]">一般 {{ data?.stat.normal ?? 0 }}</span>
    </div>
    <gtm-state :loading="loading" :error="error" :empty="!data?.list.length" @retry="emit('retry')">
      <div :class="$style.list">
        <!-- 预警卡片（Figma 133:43485）：型号 + 等级 / 渠道 + 描述 / 触发时间 + 处理状态 / 操作 -->
        <article v-for="item in visibleList" :key="item.id" :class="$style.card">
          <div :class="$style.head">
            <span :class="$style.model">{{ item.model }}</span>
            <span v-if="item.level" :class="[$style.level, $style[item.level]]">{{
              WARN_LEVEL_MAP[item.level].label
            }}</span>
          </div>
          <div :class="$style.body">
            <div :class="$style.descRow">
              <span :class="$style.channel">{{ item.channel }}</span>
              <p :class="$style.desc">{{ item.description }}</p>
            </div>
            <div :class="$style.infoRow">
              <span :class="$style.info">
                <span :class="$style.infoLabel">触发时间</span>
                <span :class="$style.infoValue">{{ formatTime(item.triggerTime, 'HH:mm') }}</span>
              </span>
              <span :class="$style.info">
                <span :class="$style.infoLabel">处理状态</span>
                <span :class="$style.infoValue">{{ item.status ? PROCESS_STATUS_MAP[item.status].label : '--' }}</span>
              </span>
            </div>
            <gtm-row-actions
              variant="capsule"
              :status="item.status"
              @detail="emit('detail', item)"
              @process="emit('process', item)"
              @ignore="emit('ignore', item)"
            />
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
 * @Description: 我品价格预警（移动端卡片列表，Figma 133:43485）：严重等级预警最多 5 条，等级优先 → 触发时间倒序
 */
import { computed, watch } from 'vue';
import { PROCESS_STATUS_MAP, WARN_LEVEL_MAP } from '@chatbi/shared/constants/gtm';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import type { IPriceWarningResult } from '@chatbi/shared/api/gtm';
import type { IPriceWarning } from '@chatbi/shared/types/gtm';
import { useExpandList } from '../../../composables/use-expand-list';
import GtmExpandMore from '../../../components/gtm/gtm-expand-more.vue';
import GtmRowActions from '../../../components/gtm/gtm-row-actions.vue';
import GtmSection from '../../../components/gtm/gtm-section.vue';
import GtmState from '../../../components/gtm/gtm-state.vue';

interface Props {
  data: IPriceWarningResult | null; // 预警结果
  loading: boolean; // 加载中
  error: string; // 错误
  countPrefix: string; // 统计前缀
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
  (e: 'retry'): void;
  (e: 'detail', row: IPriceWarning): void;
  (e: 'process', row: IPriceWarning): void;
  (e: 'ignore', row: IPriceWarning): void;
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

// 等级统计：间距 8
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

.statSerious {
  color: @gtm-danger;
  background: @gtm-danger-bg;
}

.statUrgent {
  color: @gtm-warning;
  background: @gtm-warning-bg;
}

.statNormal {
  color: @gtm-primary-6;
  background: @gtm-primary-6-bg;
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

// 卡片头：高 46 / 内边距 0 12，型号 + 等级标签
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  height: 46px;
  padding: 0 12px;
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

// 等级标签：实心 / 10px 中粗 / 白字 / 高 18 / 圆角 4
.level {
  flex-shrink: 0;
  padding: 0 4px;
  font-size: 10px;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-white;
  white-space: nowrap;
  border-radius: @gtm-radius-4;
}

.serious {
  background: @gtm-danger;
}

.urgent {
  background: @gtm-warning;
}

.normal {
  background: @gtm-primary-5;
}

// 卡片内容：内边距 0 12 12 / 间距 12
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 0 12px 12px;
}

.descRow {
  display: flex;
  align-items: flex-start;
  gap: 4px;
}

// 渠道标签：青色渐变 / 白字 10px 中粗 / 高 18 / 圆角 4
.channel {
  flex-shrink: 0;
  box-sizing: border-box;
  min-width: 42px;
  margin-top: 2px;
  padding: 0 4px;
  font-size: 10px;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-white;
  text-align: center;
  white-space: nowrap;
  background: linear-gradient(90deg, @gtm-primary-5 0%, @gtm-primary-3 100%);
  border-radius: @gtm-radius-4;
}

// 描述：14px / 行高 22 / #86909C
.desc {
  flex: 1;
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-3;
}

// 触发时间 / 处理状态：两列，间距 8
.infoRow {
  display: flex;
  gap: 8px;
}

.info {
  display: flex;
  flex: 1;
  gap: 4px;
  font-size: @gtm-font-14;
  line-height: 22px;
}

.infoLabel {
  color: @gtm-text-3;
}

.infoValue {
  color: @gtm-text-1;
}
</style>
