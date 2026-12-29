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
    <p v-if="doc" :class="$style.doc">规范文档：<code>docs/{{ docPath }}.md</code></p>
  </article>
</template>
<script setup lang="ts">
/*
 * @Description: 组件画廊展示块：标题 + 源码路径 + 说明 + 演示区 + 规范文档指引
 */
import { computed } from 'vue';
interface Props {
  id?: string; // 锚点
  title: string; // 名称
  path?: string; // 源码路径
  desc?: string; // 说明
  doc?: string; // 对应的规范文档文件名（不含扩展名）
}
const props = defineProps<Props>();
// 文档路径：以 ../ 开头表示 docs 下其他目录（如 ../patterns/xxx），否则在 docs/components 下
const docPath = computed(() => (props.doc?.startsWith('../') ? props.doc.slice(3) : `components/${props.doc}`));
</script>
<style module lang="less">
.block {
  padding: 20px 24px;
  margin-bottom: 16px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-8;
}
.head {
  display: flex;
  gap: 12px;
  align-items: baseline;
}
.title {
  margin: 0;
  font-size: @gtm-font-16;
  font-weight: 600;
  color: @gtm-text-1;
}
.path {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.desc {
  margin: 4px 0 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
}
.stage {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-top: 16px;
}
.doc {
  margin: 12px 0 0;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
</style>
