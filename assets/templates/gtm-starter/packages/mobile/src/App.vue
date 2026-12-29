<template>
  <van-config-provider
    :theme-vars="GTM_VANT_THEME"
    class="mobile-app"
  >
    <router-view />
  </van-config-provider>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 移动端根组件：Vant 主题（对齐 Figma 设计 token），鉴权由 main.ts 入口完成
 */
import type { ConfigProviderThemeVars } from 'vant';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';

// Vant 主题变量（取自设计 token：主色 primary-5、文字 text-1 / 2 / 3、填充 fill-1）
const GTM_VANT_THEME: ConfigProviderThemeVars = {
  primaryColor: C.primary5,
  textColor: C.text1,
  textColor2: C.text2,
  textColor3: C.text3,
  background: C.fill1,
  background2: C.white,
  borderColor: C.border2,
  dangerColor: C.danger,
  warningColor: C.warning,
  successColor: C.success,
  buttonDefaultBackground: C.fill2,
  buttonDefaultBorderColor: C.fill2,
  buttonRadius: '8px',
  navBarBackground: C.white,
  navBarIconColor: C.text1,
  navBarTitleTextColor: C.text1,
  tagRadius: '4px',
  popupRoundRadius: '16px',
};
</script>

<style>
.mobile-app {
  height: 100%;
}
</style>
