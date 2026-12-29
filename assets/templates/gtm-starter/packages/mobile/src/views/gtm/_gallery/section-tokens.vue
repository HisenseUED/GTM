<template>
  <section id="tokens">
    <h2 :class="$style.h2">设计 Token</h2>
    <demo-block title="颜色" path="shared/src/styles/gtm-tokens.less" doc="tokens">
      <p :class="$style.note">与 PC 端共用同一份 token。移动端主题（gtm-theme.less）把 <code>@gtm-primary</code> 指向 primary-5（#22BBB3），需要明确主色时直接用 <code>@gtm-primary-5</code> / <code>@gtm-primary-6</code>。</p>
      <div v-for="group in groups" :key="group.name" :class="$style.group">
        <div :class="$style.groupName">{{ group.name }}</div>
        <div :class="$style.swatches">
          <div v-for="item in group.items" :key="item.key" :class="$style.swatch">
            <i :class="$style.chip" :style="{ background: item.value }" />
            <div :class="$style.meta">
              <span :class="$style.less">{{ item.less }}</span>
              <span :class="$style.hex">{{ item.value }}</span>
            </div>
          </div>
        </div>
      </div>
    </demo-block>
    <demo-block title="圆角 / 字号" path="shared/src/styles/gtm-tokens.less" doc="tokens">
      <demo-cell label="圆角 @gtm-radius-4 / 8 / 12">
        <div :class="$style.row"><i :class="[$style.radius, $style.r4]" /><i :class="[$style.radius, $style.r8]" /><i :class="[$style.radius, $style.r12]" /></div>
      </demo-cell>
      <demo-cell label="字号 @gtm-font-12 / 14 / 16 / 20 / 24">
        <div :class="$style.fonts">
          <span v-for="f in fonts" :key="f" :style="{ fontSize: `${f}px` }">价格 {{ f }}</span>
        </div>
      </demo-cell>
    </demo-block>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端画廊 · 设计 Token：直接读取 GTM_COLORS
 */
import { GTM_COLORS } from '@chatbi/shared/constants/gtm-tokens';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';
const GROUPS: Array<{ name: string; test: RegExp }> = [
  { name: '主色', test: /^primary/ },
  { name: '文字', test: /^text/ },
  { name: '填充 / 线条 / 白', test: /^(fill|border|white)/ },
  { name: '危险', test: /^danger/ },
  { name: '警告', test: /^warning/ },
  { name: '成功', test: /^success/ },
  { name: '链接 / 信息', test: /^link/ },
  { name: '紫（标签）', test: /^purple/ },
  { name: '对话区', test: /^(chat|gray)/ },
  { name: '图表', test: /^chart/ },
];
/**
 * 驼峰 key 还原为 Less 变量名，如 primaryBg5 → @gtm-primary-bg-5
 * @param {string} key GTM_COLORS 的 key
 * @returns {string} Less 变量名
 */
function toLessName(key: string): string {
  return `@gtm-${key.replace(/([A-Z])/g, '-$1').replace(/([a-z])(\d)/g, '$1-$2').toLowerCase()}`;
}
const groups = GROUPS.map((g) => ({
  name: g.name,
  items: Object.entries(GTM_COLORS)
    .filter(([key]) => g.test.test(key))
    .map(([key, value]) => ({ key, value, less: toLessName(key) })),
}));
const fonts = [12, 14, 16, 20, 24];
</script>
<style module lang="less">
.h2 {
  margin: 24px 0 12px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
.note {
  margin: 0 0 4px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-2;
}
.group {
  width: 100%;
}
.groupName {
  margin-bottom: 6px;
  font-size: 11px;
  color: @gtm-text-3;
}
.swatches {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.swatch {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
}
.chip {
  flex: none;
  width: 28px;
  height: 28px;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-4;
}
.meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: 11px;
  line-height: 16px;
}
.less {
  overflow: hidden;
  color: @gtm-text-1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hex {
  color: @gtm-text-3;
}
.row {
  display: flex;
  gap: 12px;
}
.radius {
  display: block;
  width: 56px;
  height: 36px;
  background: @gtm-white;
  border: 1px solid @gtm-border-3;
}
.r4 {
  border-radius: @gtm-radius-4;
}
.r8 {
  border-radius: @gtm-radius-8;
}
.r12 {
  border-radius: @gtm-radius-12;
}
.fonts {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  align-items: baseline;
  color: @gtm-text-1;
}
</style>
