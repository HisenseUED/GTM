<template>
  <!-- 搜索栏（Figma search-bar）：白底区域 + 灰色圆角输入，左侧搜索图标，有内容时右侧清除 -->
  <div :class="[$style.bar, plain && $style.plain]">
    <label :class="[$style.field, plain && $style.fieldPlain]">
      <gtm-icon name="search" :size="16" :class="$style.icon" />
      <input
        v-model="keyword"
        type="search"
        enterkeyhint="search"
        :placeholder="placeholder"
        :aria-label="placeholder"
        :class="$style.input"
      />
      <button v-if="keyword" type="button" aria-label="清除" :class="$style.clear" @click="keyword = ''">
        <van-icon name="clear" size="16" />
      </button>
    </label>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端统一搜索栏（Figma search-bar：白底 6/16 内边距，灰色 #F2F3F5 圆角 16 输入，14px 占位 #86909C）
 */
import { computed } from 'vue';
import GtmIcon from './gtm-icon.vue';

interface Props {
  modelValue: string; // 搜索关键字
  placeholder?: string; // 占位文案
  plain?: boolean; // 无外层白底：输入框本身为白色（用于灰底页面）
}

const props = withDefaults(defineProps<Props>(), { placeholder: '请输入', plain: false });
const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

// 关键字双向绑定
const keyword = computed({
  get: () => props.modelValue,
  set: (value: string) => emit('update:modelValue', value),
});
</script>

<style module lang="less">
// 白底区域：内边距 6 16
.bar {
  flex-shrink: 0;
  padding: 6px 16px;
  background: @gtm-white;
}

// 无外层白底：去掉白色填充与内边距
.plain {
  padding: 0;
  background: transparent;
}
// 输入胶囊：#F2F3F5 / 圆角 16 / 内边距 6 12 / 图标与文字间距 8
.field {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: @gtm-fill-2;
  border-radius: 16px;
}

.fieldPlain {
  background: @gtm-white;
}
.icon {
  flex-shrink: 0;
  color: @gtm-text-3;
}

.input {
  flex: 1;
  min-width: 0;
  height: 20px;
  margin: 0;
  padding: 0;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-1;
  background: transparent;
  border: none;
  outline: none;
  appearance: none;

  &::placeholder {
    color: @gtm-text-3;
  }

  // 隐藏浏览器自带的清除按钮，使用自定义清除
  &::-webkit-search-cancel-button {
    display: none;
  }
}

.clear {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  padding: 0;
  color: @gtm-text-3;
  background: transparent;
  border: none;
}
</style>
