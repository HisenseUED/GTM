<template>
  <section id="sheets">
    <h2 :class="$style.h2">弹层与提示</h2>
    <demo-block id="sheet" title="GtmSheet 底部弹窗" path="components/gtm/gtm-sheet.vue" desc="底部弹层外壳：居中标题 + 关闭 + 滚动内容 + 底部胶囊按钮（44 高）。gray 内容区灰底、flush 去左右内边距、showBack 子视图返回。下面的周期 / 筛选 / 滚轮选择都基于它。" doc="components/gtm-sheet">
      <demo-cell label="基础（带底部按钮）"><van-button size="small" @click="sheetShow = true">打开</van-button></demo-cell>
      <demo-cell label="时间周期 GtmPeriodSheet"><van-button size="small" @click="periodShow = true">打开</van-button></demo-cell>
      <demo-cell label="筛选 GtmFilterSheet"><van-button size="small" @click="filterShow = true">打开</van-button></demo-cell>
      <demo-cell label="单列滚轮 GtmOptionWheelSheet"><van-button size="small" @click="wheelShow = true">打开</van-button></demo-cell>
    </demo-block>
    <demo-block id="page-popup" title="GtmPagePopup 全屏页弹层" path="components/gtm/gtm-page-popup.vue" desc="从右侧滑入的整页：返回导航 + 内容 + 底部固定按钮；top 插槽放导航下的固定区（如搜索框）。用于价格异常处理、选择联系人、管理重点产品等整页。" doc="components/gtm-page-popup">
      <demo-cell label="打开"><van-button size="small" @click="pageShow = true">打开</van-button></demo-cell>
    </demo-block>
    <demo-block id="popover" title="GtmPopoverMenu 浮窗菜单" path="components/gtm/gtm-popover-menu.vue" desc="点击触发元素后在其下方弹出，文字居左、无分割线，可置灰。数据结果块的下载就是它。" doc="components/gtm-popover-menu">
      <demo-cell label="点击图标"><gtm-popover-menu v-model:show="popShow" :actions="popActions" @select="toast(`选择 ${$event.text}`)"><button type="button" :class="$style.iconBtn"><gtm-icon name="download" :size="20" /></button></gtm-popover-menu></demo-cell>
    </demo-block>
    <demo-block id="toast" title="轻提示 / 删除确认" path="utils/gtm-toast.ts · utils/gtm-delete-confirm.ts" desc="轻提示除点赞成功外都是纯文字；删除确认：标题固定「删除确认」，按钮固定「取消」「确定」，文案由业务传入。" doc="components/delete-confirm">
      <demo-cell label="showToast / showLikeToast">
        <div :class="$style.row"><van-button size="small" @click="toast('已导出 42 条明细')">文字提示</van-button><van-button size="small" @click="showLikeToast()">点赞成功</van-button></div>
      </demo-cell>
      <demo-cell label="showDeleteConfirm"><van-button size="small" @click="askDelete">删除</van-button></demo-cell>
    </demo-block>

    <gtm-sheet v-model:show="sheetShow" title="弹窗标题">
      <p :class="$style.p">内容区。超出最大高度时在内部滚动。</p>
      <template #footer><van-button round block type="primary" @click="sheetShow = false">确定</van-button></template>
    </gtm-sheet>
    <gtm-period-sheet v-model:show="periodShow" :model-value="period" @confirm="period = $event; toast('已选择周期')" />
    <gtm-filter-sheet v-model:show="filterShow" :value="filter" :build-sections="buildSections" @confirm="filter = $event; toast('已应用筛选')" @reset="filter = {}" />
    <gtm-option-wheel-sheet v-model:show="wheelShow" title="上市时间" :options="wheelOptions" :model-value="wheel" @confirm="wheel = $event; toast(`选择 ${wheel}`)" />
    <gtm-page-popup v-model:show="pageShow" title="页面弹层">
      <p :class="$style.p">整页内容。</p>
      <template #footer><van-button round block type="primary" @click="pageShow = false">确认</van-button></template>
    </gtm-page-popup>
  </section>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端画廊 · 弹层与提示：Sheet / PeriodSheet / FilterSheet / WheelSheet / PagePopup / PopoverMenu / Toast / 删除确认
 */
import { ref } from 'vue';
import { showToast } from 'vant';
import type { IPeriodValue } from '@chatbi/shared/types/gtm';
import GtmFilterSheet from '@/components/gtm/gtm-filter-sheet.vue';
import GtmIcon from '@/components/gtm/gtm-icon.vue';
import GtmOptionWheelSheet from '@/components/gtm/gtm-option-wheel-sheet.vue';
import GtmPagePopup from '@/components/gtm/gtm-page-popup.vue';
import GtmPeriodSheet from '@/components/gtm/gtm-period-sheet.vue';
import GtmPopoverMenu from '@/components/gtm/gtm-popover-menu.vue';
import GtmSheet from '@/components/gtm/gtm-sheet.vue';
import type { FilterDraft, IFilterSection } from '@/components/gtm/types';
import { showDeleteConfirm } from '@/utils/gtm-delete-confirm';
import { showLikeToast } from '@/utils/gtm-toast';
import DemoBlock from './demo-block.vue';
import DemoCell from './demo-cell.vue';
const sheetShow = ref(false);
const periodShow = ref(false);
const filterShow = ref(false);
const wheelShow = ref(false);
const pageShow = ref(false);
const popShow = ref(false);
const period = ref<IPeriodValue>({ type: 'last7', range: null });
const filter = ref<FilterDraft>({});
const wheel = ref('last7');
const wheelOptions = [
  { label: '今日', value: 'today' },
  { label: '昨日', value: 'yesterday' },
  { label: '近7天', value: 'last7' },
  { label: '近30天', value: 'last30' },
];
const popActions = [{ text: 'CSV' }, { text: 'Excel' }, { text: 'PNG', disabled: true }];
/**
 * 按草稿计算筛选分组（演示：渠道多选、预警等级多选）
 * @returns {IFilterSection[]} 分组
 */
function buildSections(): IFilterSection[] {
  return [
    { key: 'channels', title: '渠道', multiple: true, options: ['京东', '天猫', '抖音', '拼多多'].map((v) => ({ label: v, value: v })) },
    { key: 'levels', title: '预警等级', multiple: true, options: [['serious', '严重'], ['urgent', '紧急'], ['normal', '一般']].map(([value, label]) => ({ label, value })) },
  ];
}
/**
 * 轻提示演示
 * @param {string} text 文案
 */
function toast(text: string): void {
  showToast(text);
}
/**
 * 打开删除确认
 */
function askDelete(): void {
  showDeleteConfirm({ message: '确定删除「示例产品」吗？删除后无法恢复。' }).then(() => toast('已确认删除')).catch(() => undefined);
}
</script>
<style module lang="less">
.h2 {
  margin: 24px 0 12px;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
.row {
  display: flex;
  gap: 8px;
}
.p {
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
}
.iconBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: @gtm-text-1;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 50%;
}
</style>
