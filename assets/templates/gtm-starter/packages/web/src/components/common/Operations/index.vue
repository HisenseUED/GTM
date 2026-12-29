<template>
  <div class="wrapper">
    <HoverIcon v-if="showRegenerate" name="ico-resend" :iconSize="16" :wrapperSize="28" @click="reGenerate" />

    <NTooltip trigger="hover" placement="top">
      <template #trigger>
        <div class="op-icon" :class="{ 'op-icon--active': like == '1' }" @click="handleLikeClick">
          <img v-show="like != '1'" :src="likeIcon" class="op-icon__img op-icon__img--small" alt="like" />
          <img v-show="like == '1'" :src="riseActiveIcon" class="op-icon__img" alt="like active" />
        </div>
      </template>
      有用
    </NTooltip>
    <NTooltip trigger="hover" placement="top">
      <template #trigger>
        <div class="op-icon" :class="{ 'op-icon--active': like == '0' }" @click="handleNotLikeClick">
          <img v-show="like != '0'" :src="dislikeIcon" class="op-icon__img op-icon__img--small" alt="dislike" />
          <img v-show="like == '0'" :src="descendingActiveIcon" class="op-icon__img" alt="dislike active" />
        </div>
      </template>
      没用
    </NTooltip>
    <NTooltip v-if="showCopy" trigger="hover" placement="top">
      <template #trigger>
        <div class="op-icon" @click="copyAnswer">
          <img :src="copyIcon" class="op-icon__img op-icon__img--small" alt="copy" />
        </div>
      </template>
      复制
    </NTooltip>
    <NTooltip trigger="hover" placement="top">
      <template #trigger>
        <div class="op-icon" @click="handleReport">
          <img :src="feedbackIcon" class="op-icon__img op-icon__img--feedback" alt="report" />
        </div>
      </template>
      生成报告
    </NTooltip>
  </div>
</template>
<script lang="ts" setup>
import { ref,watch } from 'vue';
import { NTooltip } from 'naive-ui';
import HoverIcon from '@/components/common/HoverIcon/index.vue';
import riseActiveIcon from '@/assets/ai-images/rise-active.png';
import descendingActiveIcon from '@/assets/ai-images/descending-active.png';
import likeIcon from '@/assets/gtm/like.png';
import dislikeIcon from '@/assets/gtm/dislike.png';
import feedbackIcon from '@/assets/gtm/feedback.png';
import copyIcon from '@/assets/gtm/copy.png';
import { useI18n } from 'vue-i18n';
const props = defineProps({
  isLike: {
    type: [String, null],
    default: '',
  },
  showRegenerate: {
    type: Boolean,
    default: true,
  },
  showCopy: {
    type: Boolean,
    default: true,
  },
});
const like = ref(props.isLike || '');
const { t } = useI18n();


// 同步外部 isLike prop 变化（历史会话加载后 isLike 会从空变为实际值）
watch(
  () => props.isLike,
  (val) => {
    like.value = val || '';
  },
);
const handleLikeClick = () => {
  like.value = like.value === '1' ? '' : '1';
  emits('change', like.value);
  if (like.value === '1') window.$message?.success('感谢反馈');
};
// 点踩：再次点击取消；否则仅弹出反馈弹窗，提交反馈成功后才由外部把 isLike 置为 '0'（取消弹窗不改变状态）
const handleNotLikeClick = () => {
  if (like.value === '0') {
    like.value = '';
    emits('change', like.value);
    return;
  }
  emits('feedback');
};
const copyAnswer = () => {
  emits('copy');
};
const reGenerate = () => {
  emits('re-generate');
};
// 生成报告
const handleReport = () => {
  emits('report');
};
const emits = defineEmits(['change', 'copy', 're-generate', 'feedback', 'report']);
</script>
<style lang="less" scoped>
.wrapper {
  display: flex;
  gap: 4px;
  height: 28px;
  justify-content: flex-end;
  align-items: center;
}

.op-icon {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  cursor: pointer;

  &:hover {
    background-color: white;
  }

  &__img {
    width: 28px;
    height: 28px;
    display: block;
    flex-shrink: 0;
  }

  // Figma 导出的 3 倍图（48×48 → 16×16），居中显示在 28×28 热区内。选中态图标为 112×112（图形约 60×60），按 28×28 显示，图形与未选中态等大
  &__img--small {
    width: 16px;
    height: 16px;
  }

  // 反馈图标为 36×44 的紧凑位图（3 倍图 → 12×14.67），居中显示在 28×28 热区内
  &__img--feedback {
    width: 12px;
    height: 14.67px;
  }
}
</style>
