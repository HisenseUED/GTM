<template>
  <!-- 翻页器（Figma 移动端/翻页器）：上一页 / 当前页/总页数 / 下一页 -->
  <div v-if="pageCount > 1" :class="$style.wrap">
    <div :class="$style.pager">
      <button
        type="button"
        :class="$style.arrow"
        :disabled="page <= 1"
        aria-label="上一页"
        @click="emit('change', page - 1)"
      >
        <van-icon name="arrow-left" size="16" />
      </button>
      <span :class="$style.text">{{ page }}/{{ pageCount }}</span>
      <button
        type="button"
        :class="$style.arrow"
        :disabled="page >= pageCount"
        aria-label="下一页"
        @click="emit('change', page + 1)"
      >
        <van-icon name="arrow" size="16" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端简易分页（Figma：上一页 / 1/20 / 下一页）
 */
import { computed } from 'vue';

interface Props {
  page: number; // 当前页
  pageSize: number; // 每页条数
  total: number; // 总数
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'change', page: number): void;
}>();

// 总页数
const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)));
</script>

<style module lang="less">
.wrap {
  display: flex;
  justify-content: center;
}

// 胶囊：白底 / 圆角 20 / 阴影 / 内边距 4 12 / 间距 12
.pager {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  padding: 4px 12px;
  background: @gtm-white;
  border-radius: 20px;
  box-shadow: @gtm-shadow-2;
}

// 翻页箭头：可用 #4E5969，禁用 #C9CDD4
.arrow {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  padding: 0;
  color: @gtm-text-2;
  background: transparent;
  border: none;

  &:disabled {
    color: @gtm-border-3;
  }
}

.text {
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
}
</style>
