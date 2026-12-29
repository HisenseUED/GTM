<template>
  <div :class="$style.page">
    <nav :class="$style.nav" aria-label="画廊导航">
      <a v-for="item in nav" :key="item.id" :href="`#${item.id}`" :class="$style.link" @click.prevent="scrollTo(item.id)">{{ item.label }}</a>
    </nav>
    <main :class="$style.main">
      <h1 :class="$style.h1">GTM 移动端组件画廊</h1>
      <gtm-alert type="info">仅设计演示模式可见（构建 --mode demo）。组件规范见 docs/mobile/README.md，页面模式见 docs/mobile/patterns/README.md。</gtm-alert>
      <section-tokens />
      <section-base />
      <section-nav />
      <section-data />
      <section-sheets />
      <section-patterns />
    </main>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: GTM 移动端组件画廊：用真实组件渲染各状态，与 docs/mobile 规范文档一一对应（仅 demo 模式注册路由）
 */
import GtmAlert from '@/components/gtm/gtm-alert.vue';
import SectionBase from './section-base.vue';
import SectionData from './section-data.vue';
import SectionNav from './section-nav.vue';
import SectionPatterns from './section-patterns.vue';
import SectionSheets from './section-sheets.vue';
import SectionTokens from './section-tokens.vue';
const nav = [
  { id: 'tokens', label: 'Token' },
  { id: 'base', label: '基础与反馈' },
  { id: 'nav', label: '导航与筛选' },
  { id: 'data', label: '数据展示' },
  { id: 'sheets', label: '弹层与提示' },
  { id: 'patterns', label: '页面模式' },
];
/**
 * 滚动到锚点（在页面自己的滚动容器内）
 * @param {string} id 锚点 id
 */
function scrollTo(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>
<style module lang="less">
.page {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: @gtm-fill-1;
}
.nav {
  display: flex;
  flex: none;
  gap: 8px;
  padding: 8px 12px;
  overflow-x: auto;
  background: @gtm-white;
  border-bottom: 1px solid @gtm-border-2;
}
.link {
  flex: none;
  padding: 4px 12px;
  font-size: @gtm-font-14;
  color: @gtm-text-2;
  text-decoration: none;
  background: @gtm-fill-2;
  border-radius: 16px;
}
.main {
  flex: 1;
  min-height: 0;
  padding: 12px 12px 48px;
  overflow-y: auto;
}
.h1 {
  margin: 0 0 12px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
</style>
