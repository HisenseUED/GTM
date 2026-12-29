<template>
  <a-config-provider :prefix-cls="ANT_PREFIX">
    <n-config-provider class="h-full" :theme-overrides="GTM_THEME_OVERRIDES" :locale="zhCN" :date-locale="dateZhCN">
      <naive-provider>
        <router-view />
      </naive-provider>
    </n-config-provider>
  </a-config-provider>
</template>

<script setup lang="ts">
/*
 * @Description: 应用根组件：UI 主题与全局 Provider（认证流程由 main.ts 入口调度）
 */
import { NConfigProvider, dateZhCN, zhCN } from 'naive-ui';
import { ConfigProvider as AConfigProvider } from '@jhkfe/ant-design-vue';
import NaiveProvider from '@/components/common/NaiveProvider/index.vue';
import { GTM_THEME_OVERRIDES } from '@/hooks/use-gtm-theme';
import { ANT_PREFIX } from '@chatbi/shared/constants/config';
</script>
