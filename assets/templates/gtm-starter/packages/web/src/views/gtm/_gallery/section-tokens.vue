<template>
  <section id="tokens">
    <h2 :class="$style.h2">设计 Token</h2>
    <demo-block title="颜色" path="shared/src/styles/gtm-tokens.less" desc="样式里用 Less 变量（@gtm-*）；Naive 主题覆盖 / ECharts 用 GTM_COLORS（由脚本生成，npm run gen:tokens）。" doc="tokens">
      <div v-for="group in groups" :key="group.name" :class="$style.group">
        <div :class="$style.groupName">{{ group.name }}</div>
        <div :class="$style.swatches">
          <div v-for="item in group.items" :key="item.key" :class="$style.swatch" :title="item.less">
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
      <demo-cell v-for="r in radii" :key="r" :label="`@gtm-radius-${r}`">
        <i :class="[$style.radius, $style[`r${r}`]]" />
      </demo-cell>
      <demo-cell v-for="f in fonts" :key="f" :label="`@gtm-font-${f}`">
        <span :style="{ fontSize: `${f}px`, color: GTM_COLORS.text1 }">AaBb 价格 128.00</span>
      </demo-cell>
    </demo-block>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 画廊 · 设计 Token：直接读取 GTM_COLORS，改 Less 后重新生成即同步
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
const radii = [4, 8, 12];
const fonts = [12, 14, 16, 20, 24];
</script>
<style module lang="less">
.h2 {
  margin: 32px 0 16px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
.group {
  width: 100%;
}
.groupName {
  margin-bottom: 8px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.swatches {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
}
.swatch {
  display: flex;
  gap: 8px;
  align-items: center;
  width: 220px;
}
.chip {
  flex: none;
  width: 32px;
  height: 32px;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-4;
}
.meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: @gtm-font-12;
  line-height: 18px;
}
.less {
  color: @gtm-text-1;
}
.hex {
  color: @gtm-text-3;
}
.radius {
  display: block;
  width: 64px;
  height: 40px;
  background: @gtm-fill-2;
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
</style>
