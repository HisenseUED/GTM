<template>
  <!-- 全屏页面弹层：顶部返回导航 + 内容滚动区 + 底部固定按钮，从右侧滑入 -->
  <van-popup
    :show="show"
    position="right"
    teleport="body"
    :style="{ width: '100%', height: '100%' }"
    :class="$style.popup"
    @update:show="emit('update:show', $event)"
  >
    <van-nav-bar :title="title" left-arrow :border="false" @click-left="emit('update:show', false)" />
    <!-- 导航下方固定区（如搜索框） -->
    <slot name="top" />
    <div :class="$style.body">
      <slot />
    </div>
    <footer v-if="$slots.footer" :class="$style.footer">
      <slot name="footer" />
    </footer>
  </van-popup>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 移动端全屏页面弹层（Figma 价格异常处理 / 证据链 / 选择联系人等整页）：导航 + 滚动内容 + 底部按钮
 */
interface Props {
  show: boolean; // 是否显示
  title: string; // 导航标题
}

defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
}>();
</script>

<style module lang="less">
.popup {
  display: flex;
  flex-direction: column;
  background: @gtm-fill-1;
}

.body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

// 底部按钮：避让安全区
.footer {
  flex-shrink: 0;
  padding: 8px 16px calc(8px + env(safe-area-inset-bottom));
}
</style>
