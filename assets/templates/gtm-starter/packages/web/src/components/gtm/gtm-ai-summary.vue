<template>
  <section :class="$style.panel" aria-live="polite">
    <!-- 标题 -->
    <div :class="$style.head">
      <!-- AI 图标（Figma ai-assistant-fill 16×16） -->
      <img
        :src="aiIconUrl"
        :class="$style.aiIcon"
        width="16"
        height="16"
        alt=""
        aria-hidden="true"
      />
      <h2 :class="$style.title">{{ title }}</h2>
      <span v-if="summary" :class="$style.time"
        >基于当前筛选条件生成 · {{ formatTime(summary.generatedAt, 'YYYY-MM-DD HH:mm') }}</span
      >
    </div>

    <gtm-state
      :loading="loading"
      :error="error"
      :empty="isInsufficient"
      :empty-text="GTM_TIPS.aiInsufficient"
      empty-size="large"
      @retry="emit('regenerate')"
    >
      <!-- 内容区：卡片 / 建议 / 追问纵向间距 12（Figma embedded-panel gap 12） -->
      <div v-if="summary" :class="$style.body">
        <!-- 结构化卡片 -->
        <div :class="$style.cards">
          <article v-for="card in summary.cards" :key="card.key" :class="$style.card">
            <!-- 标签 + 标题 -->
            <div :class="$style.cardHead">
              <span :class="[$style.cardTag, $style[card.tagType]]">{{ card.label }}</span>
              <span :class="$style.cardTitle">{{ card.title }}</span>
            </div>
            <!-- 摘要（有要点时底部带分隔线） -->
            <p :class="[$style.cardContent, card.points.length && $style.divided]">{{ card.content }}</p>
            <ul v-if="card.points.length" :class="$style.points">
              <!-- 要点：冒号前小标题加粗，后面内容常规粗细 -->
              <li v-for="point in card.points" :key="point">
                <span :class="$style.pointLabel">{{ splitSummaryPoint(point).label }}</span>
                {{ splitSummaryPoint(point).value }}
              </li>
            </ul>
          </article>
        </div>

        <!-- 行动建议 -->
        <div v-if="summary.suggestions.length" :class="$style.suggest">
          <div :class="$style.suggestHead">
            <span :class="$style.suggestTag">行动建议</span>
            <span :class="$style.suggestTitle">GTM决策</span>
          </div>
          <!-- 每条建议：标题（加粗）+ 说明 -->
          <ul :class="$style.suggestList">
            <li v-for="item in summary.suggestions" :key="item" :class="$style.suggestItem">
              <span v-if="splitSuggestion(item).title" :class="$style.suggestItemTitle">
                {{ splitSuggestion(item).title }}
              </span>
              <span :class="$style.suggestItemDesc">{{ splitSuggestion(item).desc }}</span>
            </li>
          </ul>
        </div>

        <!-- 底部：左侧追问问题（宽度不够时换行），右侧「内容由AI生成」 -->
        <div :class="$style.foot">
          <!-- 追问 -->
          <div v-if="summary.followUps.length" :class="$style.follow">
            <span :class="$style.followLabel">我可以继续帮你：</span>
            <div :class="$style.chips">
              <button
                v-for="question in summary.followUps"
                :key="question"
                type="button"
                :class="$style.chip"
                @click="emit('ask', question)"
              >
                <img
                  :src="searchAiIconUrl"
                  :class="$style.chipIcon"
                  width="16"
                  height="16"
                  alt=""
                  aria-hidden="true"
                />
                {{ question }}
              </button>
            </div>
          </div>
          <p :class="$style.aiNote">内容由AI生成</p>
        </div>
      </div>
    </gtm-state>
  </section>
</template>

<script setup lang="ts">
/*
 * @Description: AI 智能总结面板：结构化风险卡片 + 行动建议 + 追问 + 重新生成
 */
import { computed } from 'vue';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import { formatTime, splitSuggestion, splitSummaryPoint } from '@chatbi/shared/utils/gtm-format';
import type { IAiSummary } from '@chatbi/shared/types/gtm';
import aiIconUrl from '@/assets/gtm/ai-assistant-fill.png';
import searchAiIconUrl from '@/assets/gtm/search-ai.png';
import GtmState from './gtm-state.vue';

interface Props {
  title: string; // 标题
  summary: IAiSummary | null; // 总结数据
  loading: boolean; // 加载中
  error?: string; // 错误
}

const props = withDefaults(defineProps<Props>(), { error: '' });
// 无总结或总结既无风险卡片也无行动建议：数据不足
const isInsufficient = computed(
  () => !props.summary || (!props.summary.cards.length && !props.summary.suggestions.length),
);
const emit = defineEmits<{
  (e: 'regenerate'): void;
  (e: 'ask', question: string): void;
}>();
</script>

<style module lang="less">
// 底部行：追问在左（可换行），提示在右并贴底
.foot {
  display: flex;
  gap: 16px;
  align-items: flex-end;
  justify-content: space-between;
}
.foot .follow {
  flex: 1;
  min-width: 0;
}
// 「内容由AI生成」：12px 小灰字
.aiNote {
  flex-shrink: 0;
  margin: 0 0 0 auto;
  white-space: nowrap;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: #86909c;
}
// 背景（Figma embedded-panel）：底色渐变 + 两块模糊光斑
.panel {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  overflow: hidden;
  isolation: isolate;
  background: @gtm-ai-summary-bg;
  border-radius: @gtm-radius-12;

  // 右上角淡蓝光斑
  &::before {
    content: '';
    position: absolute;
    top: -162px;
    right: -139px;
    z-index: -1;
    width: 712px;
    height: 352px;
    background: rgba(223, 229, 254, 0.8);
    border-radius: 50%;
    filter: blur(60px);
    pointer-events: none;
  }

  // 左下角淡青光斑
  &::after {
    content: '';
    position: absolute;
    top: 96px;
    left: -256px;
    z-index: -1;
    width: 938px;
    height: 597px;
    background: rgba(218, 248, 254, 0.6);
    border-radius: 50%;
    filter: blur(60px);
    pointer-events: none;
  }
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.aiIcon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
}

// 标题占满剩余宽度，生成时间与刷新图标靠右（Figma 标题行 gap 8）
.title {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: @gtm-font-16;
  font-weight: 600;
  line-height: 24px;
  color: @gtm-text-1;
}

.time {
  flex-shrink: 0;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-2;
}


// 内容区：卡片 / 建议 / 追问 / 提示纵向间距 12
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

// 每行固定 3 列等宽，超过 3 张自动换行；同一行卡片等高（Figma content row gap 12）
.cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

// 卡片：内边距 12×16，内部间距 8
.card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

.cardHead {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cardTitle {
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 22px;
  color: @gtm-text-1;
}

.cardTag {
  flex-shrink: 0;
  padding: 0 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  border-radius: @gtm-radius-4;
}

.error {
  color: @gtm-danger;
  background: @gtm-danger-bg;
}

.warning {
  color: @gtm-warning;
  background: @gtm-warning-bg;
}

.info {
  color: @gtm-link;
  background: @gtm-link-bg;
}

.success {
  color: @gtm-primary;
  background: @gtm-primary-1;
}

// 摘要：12px / 行高 20px / text-2；有要点时底部 12px 内边距 + 1px 分隔线
.cardContent {
  margin: 0;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
}

.divided {
  padding-bottom: 12px;
  border-bottom: 1px solid @gtm-border-2;
}

// 要点：12px 常规粗细，无项目符号；仅冒号前的小标题加粗
.points {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: @gtm-font-12;
  font-weight: 400;

  // 冒号前小标题：加粗
  .pointLabel {
    font-weight: 600;
  }
  line-height: 20px;
  color: @gtm-text-2;
}

// 行动建议（Figma 108:59200）：白底卡片，标题行 + 一行四列建议
.suggest {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

// 标题行：「行动建议」主色标签 + 「GTM决策」
.suggestHead {
  display: flex;
  align-items: center;
  gap: 8px;
}

.suggestTag {
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-primary;
  background: @gtm-primary-1;
  border-radius: @gtm-radius-4;
}

.suggestTitle {
  font-size: @gtm-font-16;
  font-weight: 600;
  line-height: 24px;
  color: @gtm-text-1;
}

// 建议列表：等宽四列
.suggestList {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.suggestItem {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: @gtm-font-14;
  line-height: 22px;
}

// 建议标题：加粗 / text-2 #4E5969（与说明同色）
.suggestItemTitle {
  font-weight: 600;
  color: @gtm-text-2;
}

// 建议说明：常规 / text-2
.suggestItemDesc {
  color: @gtm-text-2;
}

// 追问：标签与按钮纵向排列，间距 4px
.follow {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.followLabel {
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-2;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

// 追问按钮：白底 / 圆角 10 / 内边距 8×16 / 无边框 / 图标在左
.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
  background: @gtm-white;
  border: 0;
  border-radius: 10px;
  cursor: pointer;

  // 悬停：文字不变色，按钮填充改为浅灰
  &:hover {
    background: @gtm-fill-2;
  }
}

// 追问按钮图标
.chipIcon {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
}
</style>
