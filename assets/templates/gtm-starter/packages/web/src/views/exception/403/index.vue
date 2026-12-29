<template>
  <a-result :class="$style.content" status="warning" :title="title">
    <template #subTitle>
      <div>{{ description }}</div>
      <div v-if="errorMsg" :class="$style.errorCode">{{ $t('exception403.errorCode', { code: errorMsg }) }}</div>
    </template>
    <template #extra>
      <NButton v-if="showRetryLogin" type="primary" @click="handleRetryLogin">
        {{ $t('exception403.retryLogin') }}
      </NButton>
      <NButton v-if="showClosePage" type="primary" @click="handleClosePage">
        {{ $t('exception403.closePage') }}
      </NButton>
      <NButton v-if="showBackHome" @click="handleBackHome">
        {{ $t('exception403.backHome') }}
      </NButton>
      <NButton v-if="showContactAdmin" @click="handleContactAdmin">
        {{ $t('exception403.contactAdmin') }}
      </NButton>
      <NButton v-if="showSwitchAccount" type="primary" @click="handleSwitchAccount">
        {{ $t('exception403.switchAccount') }}
      </NButton>
    </template>
  </a-result>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { NButton } from 'naive-ui';
import { t } from '@chatbi/shared/locales';
import { isQiankun, isSso } from '@chatbi/shared/constants/config';
import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper';
import {
  getSsoConfig,
  buildAuthorizeUrl,
  ssoLogout,
} from '@chatbi/shared/composables/useSsoAuth';

type Reason = 'sso' | 'feishu' | 'token' | 'forbidden' | 'noPermission' | 'default';

const route = useRoute();
const reason = computed<Reason>(() => {
  const r = (route.query.reason as string) || '';
  if (['sso', 'feishu', 'token', 'forbidden', 'noPermission', 'default'].includes(r)) {
    return r as Reason;
  }
  return 'default';
});
const errorMsg = computed(() => (route.query.errorMsg as string) || '');

const admins = (qiankunWindow.chatBIConfigs as any)?.contactInfo?.admins || '';

const title = computed(() => {
  switch (reason.value) {
    case 'sso':
      return t('exception403.ssoTitle');
    case 'feishu':
      return t('exception403.feishuTitle');
    case 'token':
      return t('exception403.tokenTitle');
    case 'forbidden':
      return t('exception403.forbiddenTitle');
    case 'noPermission':
      return t('exception403.noPermissionTitle');
    default:
      return t('exception403.defaultTitle');
  }
});

const description = computed(() => {
  switch (reason.value) {
    case 'sso':
      return t('exception403.ssoDesc');
    case 'feishu':
      return t('exception403.feishuDesc');
    case 'token':
      return t('exception403.tokenDesc');
    case 'forbidden':
      return t('exception403.forbiddenDesc');
    case 'noPermission':
      return t('exception403.noPermissionDesc');
    default:
      return t('exception403.defaultDesc');
  }
});

// 联系管理员：仅当 admins 非空时显示
const showContactAdmin = computed(() => !!admins);

// 重新登录：仅 SSO 失败显示（飞书/standalone 走自己的路径）
// 重新登录：仅独立模式（非 qiankun）+ SSO/default 显示
// qiankun 子应用模式登出/重登交主应用 goLogin，子应用 403 页不自提供跳转
const showRetryLogin = computed(
  () => !isQiankun && (reason.value === 'sso' || reason.value === 'default'),
);

// 关闭页面：仅飞书失败显示
const showClosePage = computed(() => reason.value === 'feishu');

// 返回首页：default 时显示
const showBackHome = computed(() => reason.value === 'default');

// 切换账号：仅独立模式（非 qiankun）+ SSO 场景 + 无项目权限时显示
// （与 showRetryLogin 一致，qiankun 子应用模式登出/重登交主应用 goLogin，子应用 403 页不自提供跳转；
//  ssoLogout 会 window.location.href 跳转，qiankun 容器内会整体跳走，违反架构约束）
const showSwitchAccount = computed(
  () => !isQiankun && isSso && reason.value === 'noPermission',
);

function handleRetryLogin(): void {
  // 走 ssoLogout：清业务 session → 跳 SSO 登出（清全局 session）→ 重新登录（用户需重新输密码）
  ssoLogout();
}

function handleClosePage(): void {
  const ttWin = (window as any).tt;
  if (ttWin && typeof ttWin.closeWindow === 'function') {
    ttWin.closeWindow();
  } else if (window.history.length > 1) {
    window.history.back();
  } else {
    window.close();
  }
}

function handleBackHome(): void {
  const config = getSsoConfig();
  if (config) {
    const callbackUrl = `${window.location.origin}${window.location.pathname}`;
    window.location.href = callbackUrl;
  } else {
    window.location.reload();
  }
}

async function handleSwitchAccount(): Promise<void> {
  // 走 ssoLogout：跳 sso.logoutUrl → nginx /logout → authorize 重新登录（可换账号）
  await ssoLogout();
}

function handleContactAdmin(): void {
  if (admins) {
    window.open(`mailto:${admins}`);
  }
}
</script>
<style module lang="less">
.content {
  border-top: none;
  min-width: @min-page-width;
  height: 100%;
}
.errorCode {
  margin-top: 8px;
  font-size: 12px;
  color: @text-color-light;
  font-family: monospace;
}
</style>
