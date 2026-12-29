<template>
  <n-modal
    :show="show"
    :mask-closable="false"
    :auto-focus="false"
    @update:show="emit('update:show', $event)"
    @after-leave="emit('closed')"
  >
    <div
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      :class="[$style.modal, $style[size], fixedHeight && $style.fixedHeight]"
      :style="maxHeight ? { maxHeight: `min(${maxHeight}px, calc(100vh - 96px))` } : undefined"
    >
      <!-- 消息型（xs，Figma 简单模式）：无关闭按钮、无分割线；标题左侧图标仅在有状态含义时显示 -->
      <template v-if="size === 'xs'">
        <header :class="$style.simpleHeader">
          <component :is="STATUS_ICONS[status]" v-if="status" :size="20" :class="[$style.statusIcon, $style[status]]" />
          <span :class="$style.title" :title="title">{{ title }}</span>
        </header>
        <div :class="$style.simpleBody">
          <slot />
        </div>
        <footer v-if="$slots.footer" :class="$style.simpleFooter">
          <slot name="footer" />
        </footer>
      </template>
      <template v-else>
        <!-- 标题栏：标题 + 可选附加内容（帮助图标 / 副标题）+ 关闭 -->
        <header :class="[$style.header, divided && $style.headerDivided]">
          <div :class="$style.titleWrap">
            <span :class="$style.title" :title="title">{{ title }}</span>
            <span v-if="$slots['title-extra']" :class="$style.titleExtra">
            <slot name="title-extra" />
          </span>
          </div>
          <button type="button" aria-label="关闭" :class="$style.close" @click="emit('update:show', false)">
            <n-icon :size="16"><close /></n-icon>
          </button>
        </header>
        <!-- 提示条：通栏，紧贴标题栏下方 -->
        <div v-if="$slots.banner" :class="$style.banner">
          <slot name="banner" />
        </div>
        <div :class="[$style.body, flushTop && $style.bodyFlushTop]">
          <slot />
        </div>
        <!-- 分页条：特大尺寸表格弹窗，位于内容区与底部栏之间 -->
        <div v-if="$slots.pagination" :class="$style.pagination">
          <slot name="pagination" />
        </div>
        <footer v-if="$slots.footer || $slots['footer-left']" :class="[$style.footer, divided && $style.footerDivided]">
          <div :class="$style.footerLeft">
            <slot name="footer-left" />
          </div>
          <div :class="$style.footerActions">
            <slot name="footer" />
          </div>
        </footer>
      </template>
    </div>
  </n-modal>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 通用弹窗外壳（标题 + 关闭 + 提示条 + 内容 + 分页条 + 底部按钮区），尺寸 xs=400（消息型）/ sm=520 / md=720 / lg=1000
 *   版式对齐 Figma「对话框布局方案」：标题栏 48、内容区内边距 24、底部栏 64（内边距 16 / 20）
 *   分割线：含表单的弹窗传 divided；只有文字 / 只读详情的弹窗不传
 */
import { NIcon, NModal } from 'naive-ui';
import { Close } from '@vicons/carbon';
import {
  IconCheckCircleFill,
  IconCloseCircleFill,
  IconExclamationCircleFill,
  IconInfoCircleFill,
} from '@arco-design/web-vue/es/icon';

interface Props {
  show: boolean; // 是否显示
  title: string; // 标题
  size?: 'xs' | 'sm' | 'md' | 'lg'; // 尺寸：xs=400 消息型 / sm=520 / md=720 / lg=1000
  status?: 'info' | 'success' | 'warning' | 'error'; // 仅 xs：标题左侧状态图标；没有状态含义时不传，不显示图标
  maxHeight?: number; // 弹窗最大高度（px），超出时内容区滚动；不传则取视口高度减 96px
  divided?: boolean; // 标题栏下、底部栏上是否带分割线（含表单的弹窗使用）
  flushTop?: boolean; // 内容区顶部不留内边距（紧接标题栏，用于标题栏下直接是表格的只读弹窗）
  fixedHeight?: boolean; // 固定高度 600（Figma 特大尺寸表格弹窗），不足视口时取视口高度减 96px
}

withDefaults(defineProps<Props>(), {
  size: 'md',
  status: undefined,
  maxHeight: 0,
  divided: false,
  flushTop: false,
  fixedHeight: false,
});
// 状态图标
const STATUS_ICONS = {
  info: IconInfoCircleFill,
  success: IconCheckCircleFill,
  warning: IconExclamationCircleFill,
  error: IconCloseCircleFill,
};
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'closed'): void;
}>();
</script>

<style module lang="less">
.modal {
  display: flex;
  flex-direction: column;
  max-width: calc(100vw - 48px);
  max-height: calc(100vh - 96px);
  background: @gtm-white;
  border-radius: @gtm-radius-12;
  box-shadow: @gtm-shadow-2;
}

.xs {
  width: 400px;
  // 消息型（Figma 简单模式）：圆角 8，内边距 24 32 32
  padding: 24px 32px 32px;
  border-radius: @gtm-radius-8;
}

.sm {
  width: 520px;
}

.md {
  width: 720px;
}

.lg {
  width: 1000px;
}

.fixedHeight {
  height: min(600px, calc(100vh - 96px));
}

.header {
  display: flex;
  flex: none;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
}

// 消息型：标题行（图标 20 + 标题，间距 8，下内边距 16）
.simpleHeader {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  padding-bottom: 16px;
}

.statusIcon {
  flex: none;
}

.info {
  color: @gtm-link;
}

.success {
  color: @gtm-success;
}

.warning {
  color: @gtm-warning;
}

.error {
  color: @gtm-danger;
}

// 消息型：正文 14 / 22 text-1
.simpleBody {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
  .custom-scrollbar();
}

// 消息型：按钮右对齐，间距 8，与正文间距 24
.simpleFooter {
  display: flex;
  flex: none;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 24px;
}

// 含表单的弹窗：标题栏下方分割线（Figma #E5E6E8，取最接近的 border-2）
.headerDivided {
  box-shadow: inset 0 -1px 0 0 @gtm-border-2;
}

.titleWrap {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.title {
  min-width: 0;
  overflow: hidden;
  font-size: @gtm-font-16;
  font-weight: 600;
  line-height: 24px;
  color: @gtm-text-1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// 标题右侧附加内容（帮助图标 / 副标题）：14 / 22 text-3，不换行，标题过长时优先省略标题
.titleExtra {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  margin-left: 8px;
  font-size: @gtm-font-14;
  font-weight: 400;
  line-height: 22px;
  color: @gtm-text-3;
  white-space: nowrap;
}

.close {
  display: inline-flex;
  padding: 4px;
  // 图标本身离右边 20（Figma），抵消按钮点击区域的 4px 内边距
  margin-right: -4px;
  color: @gtm-text-2;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-4;
  cursor: pointer;

  &:hover {
    color: @gtm-text-1;
    background: @gtm-fill-2;
  }
}

// 提示条（Figma alert）：通栏 40 高，内边距 9 / 16，info 底色
.banner {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  padding: 9px 16px;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
  background: @gtm-link-bg;
}

.body {
  flex: 1;
  min-height: 0;
  padding: 24px;
  overflow-y: auto;
  .custom-scrollbar();
}

.bodyFlushTop {
  padding-top: 0;
}

// 分页条（Figma 特大尺寸）：高 52，内边距 0 24 24；内容右对齐，与页面表格分页写法一致（n-pagination + prefix「共 N 条」）
.pagination {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: flex-end;
  box-sizing: border-box;
  height: 52px;
  padding: 0 24px 24px;
}

.footer {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  padding: 16px 20px;
}

.footerDivided {
  box-shadow: inset 0 1px 0 0 @gtm-border-2;
}

// 左侧：已选提示 / 重置等，占满剩余宽度
.footerLeft {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

// 右侧：按钮右对齐，间距 8
.footerActions {
  display: flex;
  flex: none;
  gap: 8px;
  margin-left: auto;
}
</style>
