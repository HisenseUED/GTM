<template>
  <section :class="[$style.section, plain && $style.plain]">
    <div v-if="title" :class="$style.head">
      <div :class="$style.titleWrap">
        <h2 :class="$style.title">{{ title }}</h2>
        <span v-if="desc" :class="$style.desc">{{ desc }}</span>
      </div>
      <div :class="$style.extra">
        <slot name="extra" />
      </div>
    </div>
    <slot />
  </section>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端模块卡片（Figma 移动端/重点工作/标题）：标题 + 提示文本 + 右侧扩展
 */
interface Props {
  title?: string; // 标题
  desc?: string; // 提示文本
  plain?: boolean; // 无卡片背景
}

withDefaults(defineProps<Props>(), { title: '', desc: '', plain: false });
</script>

<style module lang="less">
.section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

.plain {
  padding: 0;
  background: transparent;
}

.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
}

.titleWrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

// 标题：16px / 行高 22 / 中粗 / #1D2129
.title {
  margin: 0;
  font-size: @gtm-font-16;
  font-weight: 500;
  line-height: 22px;
  color: @gtm-text-1;
}

// 描述：12px / 行高 18 / #86909C / 单行超出省略
.desc {
  .text-ellipsis();
  display: block;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
}

.extra {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 8px;
  font-size: @gtm-font-12;
}
</style>
