<template>
  <!-- 展开更多 / 收起 -->
  <div v-if="hasMore || canCollapse" :class="$style.more">
    <span v-if="hasMore" :class="$style.link" @click="emit('expand')">
      展开更多
      <van-icon name="arrow-down" size="12" />
    </span>
    <span v-else :class="$style.link" @click="emit('collapse')">
      收起
      <van-icon name="arrow-up" size="12" />
    </span>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 列表底部“展开更多 / 收起”操作
 */
interface Props {
  hasMore: boolean; // 是否还有更多
  canCollapse: boolean; // 是否可收起
}

defineProps<Props>();
const emit = defineEmits<{
  (e: 'expand'): void;
  (e: 'collapse'): void;
}>();
</script>

<style module lang="less">
// 底部操作：居中
.more {
  display: flex;
  justify-content: center;
  margin-top: 12px;
}

// 12px 中粗 / #86909C
.link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  color: @gtm-text-3;
}
</style>
