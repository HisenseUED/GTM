<template>
  <!-- 店铺跳转（PRD V1.1）：「店铺链接：」+ 品牌色店铺名 + 转发图标，点击打开店铺链接；无合法链接时只展示文字 -->
  <div v-if="shopName" :class="$style.row">
    <span :class="$style.label">{{ label }}</span>
    <a v-if="safeUrl" :href="safeUrl" target="_blank" rel="noopener noreferrer" :class="$style.link">
      {{ shopName }}<icon-share-internal :class="$style.icon" />
    </a>
    <span v-else :class="$style.text">{{ shopName }}</span>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端店铺跳转链接（我品价格详情、竞品证据链、竞品百科共用）
 */
import { computed } from 'vue';
import { IconShareInternal } from '@arco-design/web-vue/es/icon';
import { toSafeUrl } from '@chatbi/shared/utils/gtm-url';

interface Props {
  shopName?: string; // 链接文字（店铺名称或渠道）
  shopUrl?: string | null; // 店铺链接
  label?: string; // 前置标签
}

const props = withDefaults(defineProps<Props>(), { shopName: '', shopUrl: '', label: '店铺链接：' });
// 安全链接（只放行 http / https）
const safeUrl = computed(() => toSafeUrl(props.shopUrl));
</script>
<style module lang="less">
.row {
  display: flex;
  align-items: center;
  font-size: @gtm-font-14;
  line-height: 22px;
}
.label {
  flex-shrink: 0;
  color: @gtm-text-2;
}
// 品牌色链接
.link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  font-weight: 600;
  color: @gtm-primary;
  text-decoration: none;
}
.icon {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  margin-left: 2px;
  vertical-align: -2px;
}
.text {
  color: @gtm-text-1;
}
</style>
