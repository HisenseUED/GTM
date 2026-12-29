<template>
  <section :class="[$style.section, bordered && $style.bordered, filled && $style.filled]">
    <div v-if="title" :class="$style.head">
      <!-- 标题左侧强调条（Figma PC端/重点工作/标题） -->
      <i v-if="filled || marked" :class="$style.bar" aria-hidden="true" />
      <h2 :class="$style.title">{{ title }}</h2>
      <span v-if="desc" :class="$style.desc">{{ desc }}</span>
      <div :class="$style.extra">
        <slot name="extra" />
      </div>
    </div>
    <slot />
  </section>
</template>

<script setup lang="ts">
/*
 * @Description: 页面模块容器：标题 + 提示文本 + 右侧扩展区
 */
interface Props {
  title?: string; // 模块标题
  desc?: string; // 提示文本
  bordered?: boolean; // 是否带卡片边框
  filled?: boolean; // 是否为灰底卡片（每日重点工作模块样式，自带标题强调条）
  marked?: boolean; // 仅显示标题前的强调条（不带灰底）
}

withDefaults(defineProps<Props>(), { title: '', desc: '', bordered: false, filled: false, marked: false });
</script>

<style module lang="less">
.section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bordered {
  padding: 16px;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}

// 灰底卡片（Figma：#F7F8FA / 圆角 12 / 内边距 16 / 标题与内容间距 12）
.filled {
  padding: 16px;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-12;

  .head {
    padding: 4px 0;
  }
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}

// 标题强调条 3×18
.bar {
  flex: none;
  width: 3px;
  height: 18px;
  background: @gtm-primary;
}

.title {
  margin: 0;
  font-size: @gtm-font-16;
  font-weight: 600;
  color: @gtm-text-1;
}

.desc {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

.extra {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}
</style>
