<template>
  <div :class="[$style.wrap, $style[size]]">
    <n-empty :theme-overrides="themeOverrides">
      <template #icon>
        <img
          :src="iconSrc"
          :class="$style.icon"
          alt=""
          aria-hidden="true"
        />
      </template>
      <span :class="$style.text">{{ description || GTM_TIPS.empty }}</span>
    </n-empty>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 通用空状态（基于 n-empty 改造，对齐 Figma 组件 117:72394 / 99:51929）
 * small：48px 灰色图标 + text-4 文案，用于图表 / 表格 / 列表
 * large：140×142 插画 + text-3 文案，用于工作总览等大面板
 */
import { computed } from 'vue';
import { NEmpty } from 'naive-ui';
import type { EmptyProps } from 'naive-ui';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import emptyIcon from '@/assets/gtm/empty.svg';
import emptyIllustration from '@/assets/gtm/gtm-empty-illustration.png';

interface Props {
  size?: 'small' | 'large'; // 规格
  description?: string; // 文案，默认「暂无数据」
}

const props = withDefaults(defineProps<Props>(), { size: 'small', description: '' });

// 图标尺寸（设计稿：小号 48px，大号插画区 142px）
const ICON_SIZE = { small: '48px', large: '142px' };

// 图标资源
const iconSrc = computed(() => (props.size === 'large' ? emptyIllustration : emptyIcon));
// n-empty 主题覆盖：仅调整图标尺寸，文案样式由本组件控制
const themeOverrides = computed<EmptyProps['themeOverrides']>(() => ({
  iconSizeMedium: ICON_SIZE[props.size],
  fontSizeMedium: '14px',
}));
</script>

<style module lang="less">
.wrap {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
}

.small {
  padding: 12px 16px;

  .text {
    line-height: 22px;
    color: @gtm-text-4;
  }

  // 设计稿图标与文案间距 4px（n-empty 默认 8px）
  :global(.n-empty .n-empty__icon + .n-empty__description) {
    margin-top: 4px;
  }
}

.large {
  padding: 8px 16px;

  .icon {
    width: 140px;
    height: 131px;
  }

  .text {
    line-height: 24px;
    color: @gtm-text-3;
  }

  // 设计稿插画与文案间距 16px
  :global(.n-empty .n-empty__icon + .n-empty__description) {
    margin-top: 16px;
  }
}

.icon {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.text {
  font-size: @gtm-font-14;
}
</style>
