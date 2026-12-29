<template>
  <van-popup
    :show="show"
    position="bottom"
    round
    teleport="body"
    safe-area-inset-bottom
    :style="{ maxHeight: height }"
    :class="$style.popup"
    @update:show="emit('update:show', $event)"
  >
    <!-- 标题栏（Figma bars：居中标题 + 关闭） -->
    <header :class="$style.header">
      <!-- 返回：弹窗内切换到子视图时显示，回到上一视图（不叠层） -->
      <button v-if="showBack" type="button" :class="$style.back" aria-label="返回" @click="emit('back')">
        <van-icon name="arrow-left" size="16" />
      </button>
      <span :class="$style.title">{{ title }}</span>
      <button type="button" :class="$style.close" aria-label="关闭" @click="emit('update:show', false)">
        <van-icon name="cross" size="10" />
      </button>
    </header>
    <div :class="[$style.body, !$slots.footer && $style.bodyPlain, flush && $style.bodyFlush, gray && $style.gray]">
      <slot />
    </div>
    <!-- 底部按钮（Figma CTA button：胶囊按钮 44px） -->
    <footer v-if="$slots.footer" :class="[$style.footer, 'gtm-sheet-footer', gray && $style.gray]">
      <slot name="footer" />
    </footer>
  </van-popup>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 移动端底部弹窗外壳（Figma 移动端底部弹窗公共样式）：标题 + 关闭 + 滚动内容 + 底部按钮
 */
interface Props {
  show: boolean; // 是否显示
  title: string; // 标题
  height?: string; // 最大高度
  flush?: boolean; // 内容区是否去除左右内边距（如左右分栏布局）
  gray?: boolean; // 内容区与底部按钮区使用灰底（白色卡片浮于其上，标题栏仍为白色）
  showBack?: boolean; // 标题栏左侧显示返回（弹窗内子视图）
}

withDefaults(defineProps<Props>(), { height: '80vh', flush: false, gray: false, showBack: false });
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'back'): void;
}>();
</script>

<style module lang="less">
.popup {
  display: flex;
  flex-direction: column;
}

.header {
  position: relative;
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  height: 46px;
}

.title {
  font-size: @gtm-font-16;
  font-weight: 500;
  line-height: 22px;
  color: @gtm-text-1;
}

.back {
  position: absolute;
  top: 11px;
  left: 16px;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: @gtm-text-1;
  background: none;
  border: none;
}
.close {
  position: absolute;
  top: 12px;
  right: 16px;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 22px;
  height: 22px;
  padding: 0;
  color: @gtm-text-1;
  background: @gtm-fill-2;
  border: none;
  border-radius: 50%;
}

.body {
  flex: 1;
  min-height: 0;
  padding: 8px 16px 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.gray {
  background: @gtm-fill-1;
}
.bodyPlain {
  padding-bottom: 16px;
}

.bodyFlush {
  padding-right: 0;
  padding-left: 0;
}

.footer {
  display: flex;
  flex-shrink: 0;
  gap: 16px;
  padding: 16px 16px 4px;

  // 胶囊按钮：次按钮描边、主按钮实心（Figma 线框按钮 / 主要按钮）
  --van-button-default-height: 44px;
  --van-button-default-font-size: @gtm-font-16;
  --van-button-default-color: @gtm-primary;
  --van-button-default-background: @gtm-white;
  --van-button-default-border-color: @gtm-primary;
  --van-button-primary-color: @gtm-white;
  --van-button-primary-background: @gtm-primary;
  --van-button-primary-border-color: @gtm-primary;
  --van-button-border-width: 0.5px;
  --van-button-radius: 22px;
}
</style>
