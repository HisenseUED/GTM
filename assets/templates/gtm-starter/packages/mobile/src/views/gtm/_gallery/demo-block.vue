<template>
  <article :id="id" :class="$style.block">
    <header :class="$style.head">
      <h3 :class="$style.title">{{ title }}</h3>
      <code v-if="path" :class="$style.path">{{ path }}</code>
    </header>
    <p v-if="desc" :class="$style.desc">{{ desc }}</p>
    <div :class="$style.stage">
      <slot />
    </div>
    <p v-if="doc" :class="$style.doc">规范文档：<code>docs/mobile/{{ doc }}.md</code></p>
  </article>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端组件画廊展示块：标题 + 源码路径 + 说明 + 演示区 + 规范文档指引
 */
interface Props {
  id?: string; // 锚点
  title: string; // 名称
  path?: string; // 源码路径
  desc?: string; // 说明
  doc?: string; // 规范文档（相对 docs/mobile，不含扩展名，如 components/gtm-alert）
}
defineProps<Props>();
</script>
<style module lang="less">
.block {
  padding: 16px;
  margin-bottom: 12px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}
.head {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.title {
  margin: 0;
  font-size: @gtm-font-16;
  font-weight: 600;
  color: @gtm-text-1;
}
.path {
  font-size: 11px;
  color: @gtm-text-3;
  word-break: break-all;
}
.desc {
  margin: 8px 0 0;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-2;
}
.stage {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 12px;
}
.doc {
  margin: 12px 0 0;
  font-size: 11px;
  color: @gtm-text-3;
}
</style>
