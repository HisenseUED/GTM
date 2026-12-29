<template>
  <!-- 与设计稿 / PC 端一致的图标：固定 size×size 居中容器，颜色跟随 currentColor -->
  <span :class="$style.icon" :style="{ width: `${size}px`, height: `${size}px` }" aria-hidden="true">
    <img v-if="src" :src="src" :width="size" :height="size" alt="" />
    <svg
      v-else-if="glyph"
      :viewBox="glyph.viewBox"
      :width="size"
      :height="size"
      :fill="glyph.stroke ? 'none' : 'currentColor'"
      :stroke="glyph.stroke ? 'currentColor' : undefined"
      :stroke-width="glyph.stroke ? glyph.strokeWidth || 2 : undefined"
      stroke-linecap="round"
      stroke-linejoin="round"
      :fill-rule="glyph.evenodd ? 'evenodd' : undefined"
    >
      <path v-for="path in glyph.paths" :key="path" :d="path" />
    </svg>
  </span>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 移动端图标：Ant Design ContactsOutlined / MonitorOutlined、Carbon Add（与 PC 端侧边栏一致），
 *   Lucide menu / message-square-plus / arrow-down-to-line / rotate-cw（Figma 移动端菜单栏）；位图图标通过 src 传入
 */
import { computed } from 'vue';

interface IGlyph {
  viewBox: string;
  paths: string[]; // 路径
  stroke?: boolean; // 描边图标（否则为填充图标）
  strokeWidth?: number; // 描边宽度
  evenodd?: boolean; // 奇偶填充（镂空）
}

export type GtmIconName =
  | 'contacts'
  | 'monitor'
  | 'add'
  | 'menu'
  | 'new-chat'
  | 'download'
  | 'refresh'
  | 'renew'
  | 'search'
  | 'sidebar'
  | 'chevron-down'
  | 'chevron-right'
  | 'expand'
  | 'collapse'
  | 'send'
  | 'plus'
  | 'image'
  | 'link'
  | 'file-text'
  | 'folder';

interface Props {
  name?: GtmIconName; // 内置矢量图标名称
  src?: string; // 位图图标地址（优先于 name）
  size?: number; // 图标尺寸（px）
}

// 内置矢量图标（路径来源：@ant-design/icons-svg、@vicons/carbon、lucide，与 PC 端 / Figma 同源）
const GLYPHS: Record<GtmIconName, IGlyph> = {
  contacts: {
    viewBox: '64 64 896 896',
    paths: [
      'M594.3 601.5a111.8 111.8 0 0029.1-75.5c0-61.9-49.9-112-111.4-112s-111.4 50.1-111.4 112c0 29.1 11 55.5 29.1 75.5a158.09 158.09 0 00-74.6 126.1 8 8 0 008 8.4H407c4.2 0 7.6-3.3 7.9-7.5 3.8-50.6 46-90.5 97.2-90.5s93.4 40 97.2 90.5c.3 4.2 3.7 7.5 7.9 7.5H661a8 8 0 008-8.4c-2.8-53.3-32-99.7-74.7-126.1zM512 578c-28.5 0-51.7-23.3-51.7-52s23.2-52 51.7-52 51.7 23.3 51.7 52-23.2 52-51.7 52zm416-354H768v-56c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v56H548v-56c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v56H328v-56c0-4.4-3.6-8-8-8h-56c-4.4 0-8 3.6-8 8v56H96c-17.7 0-32 14.3-32 32v576c0 17.7 14.3 32 32 32h832c17.7 0 32-14.3 32-32V256c0-17.7-14.3-32-32-32zm-40 568H136V296h120v56c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-56h148v56c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-56h148v56c0 4.4 3.6 8 8 8h56c4.4 0 8-3.6 8-8v-56h120v496z',
    ],
  },
  monitor: {
    viewBox: '64 64 896 896',
    paths: [
      'M692.8 412.7l.2-.2-34.6-44.3a7.97 7.97 0 00-11.2-1.4l-50.4 39.3-70.5-90.1a7.97 7.97 0 00-11.2-1.4l-37.9 29.7a7.97 7.97 0 00-1.4 11.2l70.5 90.2-.2.1 34.6 44.3c2.7 3.5 7.7 4.1 11.2 1.4l50.4-39.3 64.1 82c2.7 3.5 7.7 4.1 11.2 1.4l37.9-29.6c3.5-2.7 4.1-7.7 1.4-11.2l-64.1-82.1zM608 112c-167.9 0-304 136.1-304 304 0 70.3 23.9 135 63.9 186.5L114.3 856.1a8.03 8.03 0 000 11.3l42.3 42.3c3.1 3.1 8.2 3.1 11.3 0l253.6-253.6C473 696.1 537.7 720 608 720c167.9 0 304-136.1 304-304S775.9 112 608 112zm161.2 465.2C726.2 620.3 668.9 644 608 644s-118.2-23.7-161.2-66.8C403.7 534.2 380 476.9 380 416s23.7-118.2 66.8-161.2c43-43.1 100.3-66.8 161.2-66.8s118.2 23.7 161.2 66.8c43.1 43 66.8 100.3 66.8 161.2s-23.7 118.2-66.8 161.2z',
    ],
  },
  add: { viewBox: '0 0 32 32', paths: ['M17 15V8h-2v7H8v2h7v7h2v-7h7v-2z'] },
  menu: { viewBox: '0 0 24 24', stroke: true, paths: ['M4 6h16', 'M4 12h16', 'M4 18h16'] },
  'new-chat': {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z', 'M12 7v6', 'M9 10h6'],
  },
  download: { viewBox: '0 0 24 24', stroke: true, paths: ['M12 17V3', 'm6 11 6 6 6-6', 'M19 21H5'] },
  refresh: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: ['M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8', 'M21 3v5h-5'],
  },
  // 展开 / 收起箭头（Carbon ChevronDown / ChevronRight，与 PC 端历史对话一致）
  'chevron-down': { viewBox: '0 0 32 32', paths: ['M16 22L6 12l1.4-1.4l8.6 8.6l8.6-8.6L26 12z'] },
  'chevron-right': { viewBox: '0 0 32 32', paths: ['M22 16L12 26l-1.4-1.4l8.6-8.6l-8.6-8.6L12 6z'] },
  // 收起导航（Lucide panel-left）
  sidebar: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M9 3v18'],
  },
  // 搜索（Lucide search）
  search: { viewBox: '0 0 24 24', stroke: true, paths: ['M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z', 'm21 21-4.3-4.3'] },
  // Carbon Renew（与 PC 端 AI 总结重新生成图标一致）
  renew: {
    viewBox: '0 0 32 32',
    paths: [
      'M12 10H6.78A11 11 0 0 1 27 16h2A13 13 0 0 0 6 7.68V4H4v8h8z',
      'M20 22h5.22A11 11 0 0 1 5 16H3a13 13 0 0 0 23 8.32V28h2v-8h-8z',
    ],
  },
  // 输入框放大 / 收起（Figma：对角两个折角）与发送（向上箭头）
  expand: { viewBox: '0 0 24 24', stroke: true, paths: ['M15 3h6v6', 'M9 21H3v-6'] },
  collapse: { viewBox: '0 0 24 24', stroke: true, paths: ['M20 10h-6V4', 'M4 14h6v6'] },
  send: { viewBox: '0 0 24 24', stroke: true, paths: ['M12 19V5', 'm5 12 7-7 7 7'] },
  // 上传：加号、照片、文件（Figma 移动端/输入框_上传）
  plus: { viewBox: '0 0 24 24', stroke: true, paths: ['M5 12h14', 'M12 5v14'] },
  image: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z',
      'M11 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
      'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21',
    ],
  },
  folder: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z',
    ],
  },
  'file-text': {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z',
      'M14 2v4a2 2 0 0 0 2 2h4',
      'M10 9H8',
      'M16 13H8',
      'M16 17H8',
    ],
  },
  link: {
    viewBox: '0 0 24 24',
    stroke: true,
    paths: [
      'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
      'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
    ],
  },
};

const props = withDefaults(defineProps<Props>(), { name: undefined, src: '', size: 16 });

// 当前矢量图标
const glyph = computed(() => (props.name ? GLYPHS[props.name] : null));
</script>

<style module lang="less">
.icon {
  display: inline-flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  line-height: 1;

  img,
  svg {
    display: block;
  }
}
</style>
