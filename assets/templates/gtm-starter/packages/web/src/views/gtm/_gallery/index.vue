<template>
  <div :class="$style.root">
    <aside :class="$style.nav">
      <div :class="$style.brand">GTM 组件画廊</div>
      <a v-for="item in nav" :key="item.id" :href="`#${item.id}`" :class="$style.link" @click.prevent="scrollTo(item.id)">{{ item.label }}</a>
    </aside>
    <main :class="$style.main">
      <gtm-alert type="info">仅设计演示模式可见（构建 --mode demo）。组件规范见 docs/components/README.md，页面模式见 docs/patterns/README.md。</gtm-alert>
      <section-tokens />
      <section-foundation />
      <section-data />
      <section-form />
      <section-overlay />
      <section-patterns />
    </main>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: GTM 组件画廊：用真实组件渲染各状态，与 docs/components 规范文档一一对应（仅 demo 模式注册路由）
 */
import GtmAlert from '@/components/gtm/gtm-alert.vue';
import SectionData from './section-data.vue';
import SectionForm from './section-form.vue';
import SectionFoundation from './section-foundation.vue';
import SectionOverlay from './section-overlay.vue';
import SectionPatterns from './section-patterns.vue';
import SectionTokens from './section-tokens.vue';
const nav = [
  { id: 'tokens', label: '设计 Token' },
  { id: 'foundation', label: '基础与反馈' },
  { id: 'alert', label: '· GtmAlert' },
  { id: 'empty', label: '· GtmEmpty' },
  { id: 'state', label: '· GtmState' },
  { id: 'section', label: '· GtmSection' },
  { id: 'page', label: '· GtmPage' },
  { id: 'data', label: '数据展示' },
  { id: 'table', label: '· 表格 / 排序图标' },
  { id: 'tags', label: '· 标签 / 涨跌值' },
  { id: 'row-actions', label: '· GtmRowActions' },
  { id: 'echart', label: '· GtmEchart' },
  { id: 'data-source', label: '· GtmDataSource' },
  { id: 'form', label: '按钮与筛选' },
  { id: 'buttons', label: '· 按钮' },
  { id: 'refresh', label: '· GtmRefreshButton' },
  { id: 'multi-select', label: '· GtmMultiSelect' },
  { id: 'period', label: '· GtmPeriodSelect' },
  { id: 'filter-bar', label: '· GtmFilterBar' },
  { id: 'overlay', label: '弹窗' },
  { id: 'modal', label: '· GtmModal' },
  { id: 'modal-status', label: '· GtmModal 状态图标' },
  { id: 'delete-confirm', label: '· 删除确认' },
  { id: 'patterns', label: '页面模式' },
  { id: 'pattern-list-query', label: '· 列表查询页' },
];
/**
 * 滚动到锚点
 * @param {string} id 锚点 id
 */
function scrollTo(id: string): void {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>
<style module lang="less">
.root {
  display: flex;
  height: 100vh;
  background: @gtm-fill-1;
}
.nav {
  flex: none;
  width: 220px;
  padding: 16px 12px;
  overflow-y: auto;
  background: @gtm-white;
  border-right: 1px solid @gtm-border-2;
}
.brand {
  padding: 0 8px 12px;
  font-size: @gtm-font-16;
  font-weight: 600;
  color: @gtm-text-1;
}
.link {
  display: block;
  padding: 4px 8px;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
  text-decoration: none;
  border-radius: @gtm-radius-4;

  &:hover {
    color: @gtm-primary;
    background: @gtm-primary-1;
  }
}
.main {
  flex: 1;
  min-width: 0;
  padding: 24px 32px 64px;
  overflow-y: auto;
}
</style>
