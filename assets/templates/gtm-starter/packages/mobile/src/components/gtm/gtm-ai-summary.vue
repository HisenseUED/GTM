<template>
  <section :class="$style.panel">
    <!-- 标题栏：AI 图标 + 标题 -->
    <div :class="$style.headWrap">
      <div :class="$style.head">
        <img :src="aiIcon" alt="" :class="$style.aiIcon" />
        <h2 :class="$style.title">{{ title }}</h2>
      </div>
      <span v-if="summary" :class="$style.time"
        >基于当前筛选条件生成 · {{ formatTime(summary.generatedAt, 'YYYY-MM-DD HH:mm') }}</span
      >
    </div>

    <gtm-state
      :loading="loading"
      :error="error"
      :empty="isInsufficient"
      :empty-text="GTM_TIPS.aiInsufficient"
      @retry="emit('regenerate')"
    >
      <div v-if="summary" :class="$style.body">
        <!-- 风险卡片 -->
        <div :class="$style.cards">
          <article v-for="card in summary.cards" :key="card.key" :class="$style.card">
            <div :class="[$style.cardHead, isExpanded(card.key) && card.points.length > 0 && $style.cardHeadLine]">
              <div :class="$style.cardTitleRow">
                <span :class="[$style.tag, $style[card.tagType]]">{{ card.label }}</span>
                <span :class="$style.cardTitle">{{ card.title }}</span>
              </div>
              <!-- 收起时摘要最多两行，展开后显示全文与要点 -->
              <p :class="[$style.content, !isExpanded(card.key) && $style.clamp]">
                <template v-for="(segment, index) in getContentSegments(card)" :key="index">
                  <em v-if="segment.highlight" :class="$style.highlight">{{ segment.text }}</em>
                  <template v-else>{{ segment.text }}</template>
                </template>
              </p>
            </div>
            <ul v-if="isExpanded(card.key) && card.points.length" :class="$style.points">
              <li v-for="point in card.points" :key="point">
                <span :class="$style.lead">{{ splitPoint(point).lead }}</span
                >{{ splitPoint(point).rest }}
              </li>
            </ul>
            <!-- 展开 / 收起详情：在当前页面就地展开 -->
            <button
              v-if="card.points.length"
              type="button"
              :class="$style.toggle"
              :aria-expanded="isExpanded(card.key)"
              @click="toggleCard(card.key)"
            >
              {{ isExpanded(card.key) ? '收起' : '展开详情' }}
              <van-icon :name="isExpanded(card.key) ? 'arrow-up' : 'arrow-down'" size="12" />
            </button>
          </article>
          <!-- 行动建议（带标题：标签 + 标题，每条为「标题 + 说明」） -->
          <article v-if="summary.suggestions.length && actionTitle" :class="$style.card">
            <div :class="$style.cardTitleRow">
              <span :class="[$style.tag, $style.info]">行动建议</span>
              <span :class="$style.cardTitle">{{ actionTitle }}</span>
            </div>
            <!-- 收起：小标题以「·」连成摘要；展开：每条建议为「标题 + 说明」 -->
            <p v-if="!actionOpen && actionTitles" :class="[$style.content, $style.clamp]">{{ actionTitles }}</p>
            <ul v-else :class="$style.actions">
              <li v-for="item in summary.suggestions" :key="item" :class="$style.actionItem">
                <span v-if="parseSuggestion(item).label" :class="$style.actionLabel">{{
                  parseSuggestion(item).label
                }}</span>
                <span :class="$style.actionDesc">{{ parseSuggestion(item).desc }}</span>
              </li>
            </ul>
            <!-- 展开 / 收起：与上方风险卡片一致 -->
            <button type="button" :class="$style.toggle" :aria-expanded="actionOpen" @click="actionOpen = !actionOpen">
              {{ actionOpen ? '收起' : '展开详情' }}
              <van-icon :name="actionOpen ? 'arrow-up' : 'arrow-down'" size="12" />
            </button>
          </article>
          <!-- 行动建议（默认：序号列表） -->
          <article v-else-if="summary.suggestions.length" :class="$style.card">
            <span :class="$style.cardTitle">行动建议</span>
            <ol :class="$style.suggest">
              <li v-for="item in summary.suggestions" :key="item">
                {{ item }}
              </li>
            </ol>
          </article>
        </div>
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
              <img :src="searchAiIcon" alt="" :class="$style.chipIcon" />
              {{ question }}
            </button>
          </div>
        </div>
        <!-- AI 生成内容提示 -->
        <p :class="$style.aiNote">内容由AI生成</p>
      </div>
    </gtm-state>
  </section>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端 AI 总结面板（Figma embedded-panel 129:40725）：风险卡片纵向排列 + 行动建议 + 追问 + 重新生成
 */
import { computed, ref } from 'vue';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import type { IAiSummary, IAiSummaryCard } from '@chatbi/shared/types/gtm';
import aiIcon from '@/assets/gtm/ai-assistant-fill.png';
import searchAiIcon from '@/assets/gtm/search-ai.png';
import GtmState from './gtm-state.vue';

interface Props {
  title: string; // 标题
  summary: IAiSummary | null; // 总结
  loading: boolean; // 加载中
  error?: string; // 错误
  actionTitle?: string; // 行动建议卡片标题（如“GTM决策”），传入后建议按「标题 + 说明」展示
}

const props = withDefaults(defineProps<Props>(), { error: '', actionTitle: '' });
// 无总结或总结既无风险卡片也无行动建议：数据不足
const isInsufficient = computed(
  () => !props.summary || (!props.summary.cards.length && !props.summary.suggestions.length),
);
// 已展开详情的卡片
const expandedKeys = ref<string[]>([]);
/**
 * 卡片是否已展开
 * @param {string} key 卡片 key
 * @returns {boolean} 是否展开
 */
function isExpanded(key: string): boolean {
  return expandedKeys.value.includes(key);
}
/**
 * 展开 / 收起卡片详情
 * @param {string} key 卡片 key
 */
function toggleCard(key: string): void {
  expandedKeys.value = isExpanded(key) ? expandedKeys.value.filter((item) => item !== key) : [...expandedKeys.value, key];
}
// GTM决策是否已展开
const actionOpen = ref(false);
// 收起态摘要：全部建议都有小标题时，用「·」连接
const actionTitles = computed(() => {
  const list = (props.summary?.suggestions || []).map((item) => parseSuggestion(item).label);
  return list.length && list.every(Boolean) ? list.join(' · ') : '';
});
const emit = defineEmits<{
  (e: 'regenerate'): void;
  (e: 'ask', question: string): void;
}>();

/**
 * 拆分卡片正文：严重风险卡片中的数量短语（如“2 项严重破价”）高亮为红色
 * @param {IAiSummaryCard} card 风险卡片
 * @returns {{ text: string; highlight: boolean }[]} 正文片段
 */
function getContentSegments(card: IAiSummaryCard): { text: string; highlight: boolean }[] {
  const match = card.tagType === 'error' ? card.content.match(/\d+\s*项[^，,。]*/) : null;
  if (!match || match.index === undefined) {
    return [{ text: card.content, highlight: false }];
  }
  const end = match.index + match[0].length;
  return [
    { text: card.content.slice(0, match.index), highlight: false },
    { text: match[0], highlight: true },
    { text: card.content.slice(end), highlight: false },
  ].filter((segment) => segment.text);
}

/**
 * 拆分行动建议：首个空格前（不超过 6 个字）作为标题，其余为说明
 * @param {string} item 建议文案
 * @returns {{ label: string; desc: string }} 标题与说明
 */
function parseSuggestion(item: string): { label: string; desc: string } {
  const match = item.match(/^(\S+?)[\s\u3000]+(.+)$/);
  if (!match || match[1].length > 6) {
    return { label: '', desc: item };
  }
  return { label: match[1], desc: match[2] };
}

/**
 * 拆分要点：冒号及其之前的部分加粗（如“拼多多：”），其余为说明
 * @param {string} point 要点文案
 * @returns {{ lead: string; rest: string }} 拆分结果
 */
function splitPoint(point: string): { lead: string; rest: string } {
  const index = point.search(/[：:]/);
  if (index < 0) {
    return { lead: '', rest: point };
  }
  return { lead: point.slice(0, index + 1), rest: point.slice(index + 1) };
}
</script>

<style module lang="less">
// 「内容由AI生成」：12px 小灰字
.aiNote {
  margin: 0;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
}
// 面板：浅蓝渐变底 + 左上蓝、左下青的柔光（Figma embedded-panel）/ 内边距 12 16 / 间距 12 / 圆角 12
.panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 16px;
  background:
    radial-gradient(ellipse 360px 280px at 85% 0%, rgba(223, 229, 254, 0.8), rgba(223, 229, 254, 0) 70%),
    radial-gradient(ellipse 420px 260px at 0% 100%, rgba(205, 242, 252, 0.85), rgba(205, 242, 252, 0) 70%),
    radial-gradient(ellipse 300px 520px at 0% 40%, rgba(214, 222, 252, 0.7), rgba(214, 222, 252, 0) 75%),
    linear-gradient(135deg, #e7edfc 16%, #e6eafc 100%);
  border-radius: @gtm-radius-12;
}

// 标题区：标题行与时间间距 4
.headWrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.aiIcon {
  display: block;
  width: 16px;
  height: 16px;
}

// 标题：16px / 行高 22 / 中粗 / #1D2129
.title {
  flex: 1;
  margin: 0;
  font-size: @gtm-font-16;
  font-weight: 500;
  line-height: 22px;
  color: @gtm-text-1;
}


// 生成时间：12px / 行高 18 / #4E5969
.time {
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-2;
}

// 内容区：卡片 / 追问 / 提示之间统一间距 12
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

// 卡片：白底 / 圆角 12 / 内边距 12 16 / 间距 8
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
  flex-direction: column;
  gap: 8px;
}

// 有要点时，标题区与要点之间以 1px 分割线隔开
.cardHeadLine {
  padding-bottom: 12px;
  border-bottom: 1px solid @gtm-border-2;
}

.cardTitleRow {
  display: flex;
  align-items: center;
  gap: 8px;
}

// 标题：14px / 行高 22 / 600 / #1D2129
.cardTitle {
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 22px;
  color: @gtm-text-1;
}

// 标签：内边距 2 8 / 圆角 4 / 12px
.tag {
  padding: 2px 8px;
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

.info,
.success {
  color: @gtm-primary-6;
  background: @gtm-primary-6-bg;
}

// 正文：12px / 行高 20 / #4E5969
.content {
  margin: 0;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
}

.clamp {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
// 展开详情按钮：品牌色小字，左对齐
.toggle {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 2px;
  padding: 0;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-primary;
  background: none;
  border: none;
}
// 正文中的高亮短语（严重风险）：红色
.highlight {
  font-style: normal;
  color: @gtm-danger;
}

// 行动建议列表：每条「标题 + 说明」纵向排列，条目间距 8
.actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 4px 0 0;
  padding: 0;
  list-style: none;
}

.actionItem {
  display: flex;
  flex-direction: column;
}

// 建议标题：12px 加粗 / 行高 20 / #1D2129
.actionLabel {
  font-size: @gtm-font-12;
  font-weight: 600;
  line-height: 20px;
  color: @gtm-text-1;
}

// 建议说明：12px / 行高 20 / #4E5969
.actionDesc {
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
}

.points {
  margin: 0;
  padding: 0;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
  list-style: none;
}

// 要点前缀（如“拼多多：”）加粗
.lead {
  font-weight: 600;
}

.suggest {
  margin: 0;
  padding-left: 16px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
  list-style: decimal;
}

// 追问：标题 14px，问题胶囊自上而下排列（按内容宽度），间距 12
.follow {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.followLabel {
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

// 问题：白底 / 圆角 10 / 内边距 8 16 / 14px / 图标 16 间距 4
.chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 16px;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-1;
  background: @gtm-white;
  border: none;
  border-radius: 10px;

  &:active {
    background: @gtm-fill-2;
  }
}

.chipIcon {
  display: block;
  width: 16px;
  height: 16px;
}
</style>
