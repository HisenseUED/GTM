<template>
  <!-- 回答操作栏（Figma dialogue-action-bar）：赞 / 踩（点踩弹反馈）/ 复制 / 生成报告 + 回答时间，顺序与图标和 PC 端一致 -->
  <div :class="$style.footer">
    <div :class="$style.bar">
      <button type="button" :class="$style.btn" aria-label="有用" @click="handleLike">
        <img :src="like === '1' ? riseActiveIcon : likeIcon" alt="" :class="like === '1' ? $style.icon : $style.smallIcon" />
      </button>
      <button type="button" :class="$style.btn" aria-label="没用" @click="handleDislike">
        <img
          :src="like === '0' ? descendingActiveIcon : dislikeIcon"
          alt=""
          :class="like === '0' ? $style.icon : $style.smallIcon"
        />
      </button>
      <button v-if="showCopy" type="button" :class="$style.btn" aria-label="复制" @click="emit('copy')">
        <img :src="copyIcon" alt="" :class="$style.smallIcon" />
      </button>
      <button type="button" :class="$style.btn" aria-label="生成报告" @click="emit('report')">
        <img :src="reportIcon" alt="" :class="$style.reportIcon" />
      </button>
    </div>
    <span v-if="timeText" :class="$style.time">{{ timeText }}</span>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端回答操作栏：点赞 / 点踩互斥切换（点踩时弹出反馈弹窗，与 PC 端一致）、复制、生成报告，右侧回答时间
 *   图标使用与 PC 端相同的位图（rise / descending / copy / report）
 */
import { computed, ref, watch } from 'vue';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import riseActiveIcon from '@/assets/ai-images/rise-active.png';
import descendingActiveIcon from '@/assets/ai-images/descending-active.png';
import likeIcon from '@/assets/gtm/like.png';
import dislikeIcon from '@/assets/gtm/dislike.png';
import copyIcon from '@/assets/gtm/copy.png';
import reportIcon from '@/assets/gtm/feedback.png';

interface Props {
  isLike: string; // 点赞状态：'1' 有用 / '0' 无用 / '' 未操作
  createDate?: string | number; // 回答生成时间
  showCopy?: boolean; // 是否显示复制
}

const props = withDefaults(defineProps<Props>(), { createDate: undefined, showCopy: true });
const emit = defineEmits<{
  (e: 'change', status: string): void;
  (e: 'copy'): void;
  (e: 'feedback'): void;
  (e: 'report'): void;
}>();

// 当前评价状态
const like = ref(props.isLike);

// 回答时间（Figma：06-01 20:30）
const timeText = computed(() => (props.createDate ? formatTime(Number(props.createDate), 'MM-DD HH:mm') : ''));

watch(
  () => props.isLike,
  (value) => {
    like.value = value;
  },
);

/**
 * 点赞：再次点击取消
 */
function handleLike(): void {
  like.value = like.value === '1' ? '' : '1';
  emit('change', like.value);
}

/**
 * 点踩：再次点击取消；否则仅弹出反馈弹窗，提交反馈成功后才由外部把 isLike 置为 '0'（取消弹窗不改变状态）
 */
function handleDislike(): void {
  if (like.value === '0') {
    like.value = '';
    emit('change', like.value);
    return;
  }
  emit('feedback');
}
</script>

<style module lang="less">
.footer {
  display: flex;
  align-items: center;
  gap: 10px;
}

.bar {
  display: flex;
  align-items: center;
}

// 图标位图 28×28（含内边距，实际图形约 16px），与 PC 端一致
.btn {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-4;

  &:active {
    opacity: 0.6;
  }
}

.icon {
  display: block;
  width: 28px;
  height: 28px;
}

// Figma 导出的 3 倍图（48×48 → 16×16），居中显示在 28×28 热区内
.smallIcon {
  display: block;
  width: 16px;
  height: 16px;
}

// 生成报告图标为 36×44 的紧凑位图（3 倍图 → 12×14.67），居中显示
.reportIcon {
  display: block;
  width: 12px;
  height: 14.67px;
}

.time {
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-3;
}
</style>
