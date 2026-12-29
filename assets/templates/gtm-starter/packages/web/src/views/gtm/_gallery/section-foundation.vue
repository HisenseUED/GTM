<template>
  <section id="foundation">
    <h2 :class="$style.h2">基础与反馈</h2>
    <demo-block id="alert" title="GtmAlert 全局提示" path="components/gtm/gtm-alert.vue" desc="四种语义色；同一页面的多条说明合并成一条；关闭仅本次页面有效。" doc="gtm-alert">
      <demo-cell v-for="t in alertTypes" :key="t" :label="`type=${t}`" :width="420">
        <gtm-alert :type="t" closable>这是一条{{ t }}提示，文字统一使用 text-1。</gtm-alert>
      </demo-cell>
      <demo-cell label="带标题" :width="420">
        <gtm-alert type="warning" title="上传要求">仅支持 xlsx，单文件不超过 10MB。</gtm-alert>
      </demo-cell>
    </demo-block>
    <demo-block id="empty" title="GtmEmpty 空状态" path="components/gtm/gtm-empty.vue" desc="small 用于图表 / 表格 / 列表；large 用于工作总览等大面板。" doc="gtm-empty">
      <demo-cell label="size=small" :width="280"><gtm-empty /></demo-cell>
      <demo-cell label="size=large" :width="280"><gtm-empty size="large" description="暂无重点产品" /></demo-cell>
    </demo-block>
    <demo-block id="state" title="GtmState 加载状态容器" path="components/gtm/gtm-state.vue" desc="按 加载中 > 失败 > 空 > 内容 的优先级渲染，所有模块级数据区都应包一层。" doc="gtm-state">
      <demo-cell label="loading" :width="260">
        <div :class="$style.box"><gtm-state loading><div :class="$style.fill">内容占位</div></gtm-state></div>
      </demo-cell>
      <demo-cell label="error（可重试）" :width="260">
        <div :class="$style.box"><gtm-state :loading="false" error="x" @retry="retry"><div :class="$style.fill">内容</div></gtm-state></div>
      </demo-cell>
      <demo-cell label="empty" :width="260">
        <div :class="$style.box"><gtm-state :loading="false" empty empty-text="暂无数据"><div :class="$style.fill">内容</div></gtm-state></div>
      </demo-cell>
      <demo-cell label="正常内容" :width="260">
        <div :class="$style.box"><gtm-state :loading="false"><div :class="$style.fill">内容</div></gtm-state></div>
      </demo-cell>
    </demo-block>
    <demo-block id="section" title="GtmSection 模块容器" path="components/gtm/gtm-section.vue" desc="标题 + 提示 + 右侧扩展区。bordered 为卡片边框，filled 为灰底卡片（每日重点工作），marked 仅标题强调条。" doc="gtm-section">
      <demo-cell label="默认" :width="320"><gtm-section title="模块标题" desc="提示文本"><div :class="$style.fill">内容</div></gtm-section></demo-cell>
      <demo-cell label="bordered" :width="320"><gtm-section title="模块标题" bordered><div :class="$style.fill">内容</div></gtm-section></demo-cell>
      <demo-cell label="filled" :width="320">
        <gtm-section title="模块标题" filled>
          <template #extra><n-button size="small">操作</n-button></template>
          <div :class="$style.fill">内容</div>
        </gtm-section>
      </demo-cell>
      <demo-cell label="marked" :width="320"><gtm-section title="模块标题" marked><div :class="$style.fill">内容</div></gtm-section></demo-cell>
    </demo-block>
    <demo-block id="page" title="GtmPage 二级页面骨架" path="components/gtm/gtm-page.vue" desc="标题 + 描述 + 右上角操作 + 滚动主体；keep-alive 返回时恢复滚动位置。整页高度布局，画廊里只给用法示意。" doc="gtm-page">
      <pre :class="$style.code">&lt;gtm-page title="每日重点工作" desc="…" note="数据更新于 …"&gt;
  &lt;template #actions&gt;&lt;gtm-refresh-button @refresh="…" /&gt;&lt;/template&gt;
  …页面内容
&lt;/gtm-page&gt;</pre>
    </demo-block>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 画廊 · 基础与反馈：Alert / Empty / State / Section / Page
 */
import { NButton, useMessage } from 'naive-ui';
import GtmAlert from '@/components/gtm/gtm-alert.vue';
import GtmEmpty from '@/components/gtm/gtm-empty.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';
const message = useMessage();
const alertTypes = ['info', 'warning', 'success', 'error'] as const;
/**
 * 重试演示
 */
function retry(): void {
  message.info('触发 retry 事件');
}
</script>
<style module lang="less">
.h2 {
  margin: 32px 0 16px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
.box {
  position: relative;
  min-height: 140px;
  border: 1px dashed @gtm-border-3;
  border-radius: @gtm-radius-4;
}
.fill {
  padding: 16px;
  font-size: @gtm-font-14;
  color: @gtm-text-2;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-4;
}
.code {
  padding: 12px 16px;
  margin: 0;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-4;
}
</style>
