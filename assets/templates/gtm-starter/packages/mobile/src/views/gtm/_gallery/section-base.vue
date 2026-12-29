<template>
  <section id="base">
    <h2 :class="$style.h2">基础与反馈</h2>
    <demo-block id="alert" title="GtmAlert 全局提示" path="components/gtm/gtm-alert.vue" desc="四种语义色；文字统一 text-1；同一页面的多条说明合并成一条。" doc="components/gtm-alert">
      <demo-cell v-for="t in alertTypes" :key="t" :label="`type=${t}`">
        <gtm-alert :type="t" closable>这是一条 {{ t }} 提示，文字统一使用 text-1。</gtm-alert>
      </demo-cell>
    </demo-block>
    <demo-block id="empty" title="GtmEmpty 空状态" path="components/gtm/gtm-empty.vue" desc="撑满父容器高度、内容垂直居中；compact 用于卡片 / 模块内嵌。" doc="components/gtm-empty">
      <demo-cell label="默认（父级给高度）"><div :class="$style.box"><gtm-empty /></div></demo-cell>
      <demo-cell label="compact"><gtm-empty compact text="暂无重点产品" /></demo-cell>
    </demo-block>
    <demo-block id="state" title="GtmState 加载状态容器" path="components/gtm/gtm-state.vue" desc="加载中 > 失败（可重试）> 空 > 内容。所有模块级数据区都要包一层。" doc="components/gtm-state">
      <demo-cell label="loading"><div :class="$style.box"><gtm-state loading><div :class="$style.fill">内容占位</div></gtm-state></div></demo-cell>
      <demo-cell label="error（可重试）"><div :class="$style.box"><gtm-state :loading="false" error="x" @retry="toast('触发 retry')"><div :class="$style.fill">内容</div></gtm-state></div></demo-cell>
      <demo-cell label="empty"><div :class="$style.box"><gtm-state :loading="false" empty empty-text="暂无数据"><div :class="$style.fill">内容</div></gtm-state></div></demo-cell>
      <demo-cell label="正常内容"><div :class="$style.box"><gtm-state :loading="false"><div :class="$style.fill">内容</div></gtm-state></div></demo-cell>
    </demo-block>
    <demo-block id="section" title="GtmSection 模块卡片" path="components/gtm/gtm-section.vue" desc="白色圆角 12 卡片：标题 + 说明 + 右侧扩展区（常放下载图标或「查看全部」）。plain 去掉卡片底。" doc="components/gtm-section">
      <demo-cell label="默认 + extra 下载">
        <gtm-section title="重点产品明细" desc="2026-12-21 ~ 2026-12-27 · 共 8 款重点产品">
          <template #extra><gtm-export-button @click="toast('导出明细')" /></template>
          <div :class="$style.fill">内容</div>
        </gtm-section>
      </demo-cell>
      <demo-cell label="plain（无卡片背景）">
        <gtm-section title="模块标题" plain><div :class="$style.fill">内容</div></gtm-section>
      </demo-cell>
    </demo-block>
    <demo-block id="expand-more" title="GtmExpandMore 展开更多" path="components/gtm/gtm-expand-more.vue" desc="列表底部「展开更多 / 收起」。" doc="components/gtm-expand-more">
      <demo-cell label="还有更多"><gtm-expand-more has-more :can-collapse="false" @expand="toast('展开')" /></demo-cell>
      <demo-cell label="可收起"><gtm-expand-more :has-more="false" can-collapse @collapse="toast('收起')" /></demo-cell>
    </demo-block>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端画廊 · 基础与反馈：Alert / Empty / State / Section / ExpandMore
 */
import { showToast } from 'vant';
import GtmAlert from '@/components/gtm/gtm-alert.vue';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import GtmExpandMore from '@/components/gtm/gtm-expand-more.vue';
import GtmExportButton from '@/components/gtm/gtm-export-button.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';
const alertTypes = ['info', 'warning', 'success', 'error'] as const;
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
.box {
  position: relative;
  min-height: 120px;
  background: @gtm-white;
  border-radius: @gtm-radius-8;
}
.fill {
  padding: 16px;
  font-size: @gtm-font-14;
  color: @gtm-text-2;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-4;
}
</style>
