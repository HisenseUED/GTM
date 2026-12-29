<template>
  <section id="nav">
    <h2 :class="$style.h2">导航与筛选</h2>
    <demo-block id="nav-bar" title="GtmNavBar 顶栏" path="components/gtm/gtm-nav-bar.vue" desc="毛玻璃圆形菜单按钮 + 标题 + 右侧操作：chat 为新对话，tools 为导出 + 刷新。功能页副标题显示数据更新时间。" doc="components/gtm-nav-bar">
      <demo-cell label="mode=tools（可导出）"><div :class="$style.navBg"><gtm-nav-bar title="重点产品表现" subtitle="数据 20:00 更新" mode="tools" can-export /></div></demo-cell>
      <demo-cell label="mode=chat"><div :class="$style.navBg"><gtm-nav-bar title="新对话" mode="chat" /></div></demo-cell>
      <demo-cell label="mode=none"><div :class="$style.navBg"><gtm-nav-bar title="历史对话" /></div></demo-cell>
    </demo-block>
    <demo-block id="sub-bar" title="GtmSubBar 二级筛选条" path="components/gtm/gtm-sub-bar.vue" desc="时间周期胶囊 + 筛选按钮；选择后由页面触发查询。filterCount 显示已生效筛选数；customText 让页面自己弹出周期面板（如周 / 月）。" doc="components/gtm-sub-bar">
      <demo-cell label="默认（点周期弹出周期面板）"><gtm-sub-bar v-model:period="period" :filter-count="2" @filter="toast('打开筛选')" /></demo-cell>
      <demo-cell label="customText（页面自管周期）"><gtm-sub-bar :period="period" custom-text="12.21~12.27" @period-click="toast('页面弹出周/月面板')" @filter="toast('打开筛选')" /></demo-cell>
      <demo-cell label="periodTitle=抓取时间"><gtm-sub-bar v-model:period="period" period-title="抓取时间" @filter="toast('打开筛选')" /></demo-cell>
    </demo-block>
    <demo-block id="search-bar" title="GtmSearchBar 搜索栏" path="components/gtm/gtm-search-bar.vue" desc="灰色圆角 16 输入。默认带白色外层；plain 无外层白底，用于灰底页面。" doc="components/gtm-search-bar">
      <demo-cell label="默认"><gtm-search-bar v-model="keyword" placeholder="搜索型号" /></demo-cell>
      <demo-cell label="plain"><gtm-search-bar v-model="keyword" plain placeholder="搜索文件名" /></demo-cell>
    </demo-block>
    <demo-block id="buttons" title="按钮：GtmAddModelButton / GtmExportButton" path="components/gtm/gtm-add-model-button.vue · gtm-export-button.vue" desc="管理重点产品：通栏线框按钮，高 36 / 圆角 18 / 0.5px 描边。导出按钮：32 点击区、20px 下载图标（与顶栏同一个 gtm-icon），放在明细区块标题右侧。" doc="components/buttons">
      <demo-cell label="gtm-add-model-button"><gtm-add-model-button @click="toast('管理重点产品')" /></demo-cell>
      <demo-cell label="gtm-export-button：默认 / 禁用 / 导出中">
        <div :class="$style.row"><gtm-export-button @click="toast('导出明细')" /><gtm-export-button disabled /><gtm-export-button loading /></div>
      </demo-cell>
    </demo-block>
    <demo-block id="icon" title="GtmIcon 图标" path="components/gtm/gtm-icon.vue" desc="内置矢量图标，颜色跟随 currentColor；位图图标通过 src 传入。所有「下载」图标都用 name=download。" doc="components/gtm-icon">
      <div :class="$style.icons">
        <div v-for="name in icons" :key="name" :class="$style.icon"><gtm-icon :name="name" :size="20" /><span>{{ name }}</span></div>
      </div>
    </demo-block>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端画廊 · 导航与筛选：NavBar / SubBar / SearchBar / 按钮 / Icon
 */
import { ref } from 'vue';
import { showToast } from 'vant';
import type { IPeriodValue } from '@chatbi/shared/types/gtm';
import GtmAddModelButton from '@/components/gtm/gtm-add-model-button.vue';
import GtmExportButton from '@/components/gtm/gtm-export-button.vue';
import GtmIcon from '@/components/gtm/gtm-icon.vue';
import type { GtmIconName } from '@/components/gtm/gtm-icon.vue';
import GtmNavBar from '@/components/gtm/gtm-nav-bar.vue';
import GtmSearchBar from '@/components/gtm/gtm-search-bar.vue';
import GtmSubBar from '@/components/gtm/gtm-sub-bar.vue';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';
const period = ref<IPeriodValue>({ type: 'last7', range: null });
const keyword = ref('');
const icons: GtmIconName[] = [
  'menu', 'new-chat', 'download', 'refresh', 'renew', 'search', 'sidebar', 'chevron-down', 'chevron-right', 'expand',
  'collapse', 'send', 'plus', 'add', 'image', 'link', 'file-text', 'folder',
];
/**
 * 轻提示演示
 * @param {string} text 文案
 */
function toast(text: string): void {
  showToast(text);
}
</script>
<style module lang="less">
.h2 {
  margin: 24px 0 12px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
// 顶栏背景：模拟页面顶部的浅主色渐变
.navBg {
  padding: 8px 0;
  background: linear-gradient(180deg, @gtm-primary-1 0%, @gtm-fill-1 100%);
  border-radius: @gtm-radius-8;
}
.row {
  display: flex;
  gap: 12px;
  align-items: center;
}
.icons {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px 8px;
}
.icon {
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: center;
  font-size: 11px;
  color: @gtm-text-3;
  > span:first-child {
    color: @gtm-text-1;
  }
}
</style>
