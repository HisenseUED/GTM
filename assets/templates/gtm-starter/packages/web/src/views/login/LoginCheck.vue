<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMessage } from 'naive-ui';
import { t } from '@chatbi/shared/locales';
import {
  getSsoConfig,
  buildAuthorizeUrl,
  completeSsoLogin,
  isSsoReloginLoop,
  markSsoRelogin,
} from '@chatbi/shared/composables/useSsoAuth';
import { redirectTo403 } from '@chatbi/shared/composables/useStandalone';
import { getWorkspaceProjectList } from '@chatbi/shared/api/workspace';
import { GTM_ROUTES } from '@chatbi/shared/constants/gtm';

const route = useRoute();
const router = useRouter();
const message = useMessage();

type Phase = 'loading' | 'failed';
const phase = ref<Phase>('loading');

function redirectToSsoAuthorize(redirect?: string): void {
  const config = getSsoConfig();
  if (!config) {
    message.error(t('loginCheck.configMissing'));
    return;
  }
  // 防循环：SSO 回来后探活又 401（cookie 仍失效）→ 30s 内命中 isSsoReloginLoop → 显示失败态，
  // 避免 探活401→redirectToSsoAuthorize→SSO→探活401 死循环
  if (isSsoReloginLoop()) {
    console.warn('[loginCheck] SSO relogin loop detected, show failure state');
    phase.value = 'failed';
    return;
  }
  markSsoRelogin();
  // 透传 redirect（探活 401 重登场景），使重登后回到原页面；不预编码，由 buildAuthorizeUrl 统一编码
  const redirectPart = redirect ? `&redirect=${redirect}` : '';
  const callbackUrl = `${window.location.origin}${window.location.pathname}#/loginCheck?from=sso${redirectPart}`;
  const finalUrl = buildAuthorizeUrl(config.authorizeUrl, callbackUrl);
  window.location.replace(finalUrl);
}

async function runLoginCheck(): Promise<void> {
  const config = getSsoConfig();
  if (!config) {
    console.error('[loginCheck] SSO_CONFIG_MISSING');
    redirectTo403({ reason: 'default', errorMsg: 'SSO_CONFIG_MISSING' });
    return;
  }

  // 1. 后端透传的 error 参数 → 直接显示失败态
  const errorParam = route.query.error as string | undefined;
  if (errorParam) {
    phase.value = 'failed';
    return;
  }

  // 2. 校验 from=sso
  const from = route.query.from as string | undefined;
  if (from !== 'sso') {
    console.warn('[loginCheck] accessed without from=sso, treating as invalid access');
    redirectToSsoAuthorize();
    return;
  }

  // 注：dataspherestudio 风格中 state 字段复用为前端 callbackUrl，
  // 不再做 CSRF 随机串校验（state 由后端透传回来，本身就是可信的前端地址）

  // 3.【dataspherestudio 风格】先调 projects 接口探活登录态
  //   GET /judataram/user/projects（与 dss 的 user/projects 同接口）；未登录 401 在 loginCheck 阶段由
  //   axios handleUnauthorized 静默 reject（不跳转、不弹通知），由此处 catch 分流到 SSO 登录
  try {
    await getWorkspaceProjectList();
  } catch (err: any) {
    // 仅 401（未登录）才走 SSO 登录；非 401（500/超时/网络）显示失败态，避免后端故障把全体用户推进 SSO 死循环
    // axios 401 在 loginCheck 阶段由 handleUnauthorized 静默处理并 reject 带 status:401 的 Error（见 axios.ts）
    const isUnauthorized = err?.status === 401 || err?.response?.status === 401;
    if (isUnauthorized) {
      console.warn('[loginCheck] not logged in (401), redirect to SSO authorize', err);
      redirectToSsoAuthorize(route.query.redirect as string | undefined);
      return;
    }
    console.error('[loginCheck] projects probe failed (non-401), show failure state to avoid SSO loop', err);
    phase.value = 'failed';
    return;
  }

  // 4. 已登录 → 登录成功回调：completeSsoLogin 初始化 store（userInfo → 权限 → workspace 选定 → store）
  try {
    await completeSsoLogin();
    // SSO 登出后重新登录会带 redirect（登出前页面 hash 路由）；首次登录无 redirect 走默认 newChat
    // 仅允许单 / 开头的内部 hash 路由回跳，挡住 //evil.com 与 /\evil.com（部分浏览器把 \ 规范化为 /），防开放重定向
    const redirect = route.query.redirect as string | undefined;
    const isSafeInternalPath =
      !!redirect &&
      redirect.startsWith('/') &&
      !redirect.startsWith('//') &&
      !redirect.includes('\\');
    if (isSafeInternalPath) {
      console.log('[loginCheck] login success, redirecting back to', redirect);
      router.replace(redirect);
    } else {
      console.log('[loginCheck] login success, redirecting to home');
      // GTM 默认进入每日重点工作
      router.replace({ name: GTM_ROUTES.daily });
    }
  } catch (err: any) {
    // 无可用项目权限 → 跳 403 页展示「切换账号」（不显示登录失败态）
    if (err?.message === 'noPermission') {
      console.warn('[loginCheck] no available project, redirect to 403 (noPermission)');
      redirectTo403({ reason: 'noPermission' });
      return;
    }
    // 其他错误（userInfo_failed/no_userName 等）不自动跳 SSO（SSO 已登录会立即回 callback，死循环）
    // 显示失败态：用户可看 vconsole 排查 getUserInfo 失败原因，或手动点「重新登录」
    console.error('[loginCheck] completeSsoLogin failed', err);
    phase.value = 'failed';
  }
}

onMounted(() => {
  runLoginCheck().catch((err) => {
    console.error('[loginCheck] uncaught error', err);
    redirectTo403({ reason: 'sso' });
  });
});
</script>

<template>
  <div :class="$style.wrapper">
    <template v-if="phase === 'loading'">
      <div :class="$style.loading">
        <div :class="$style.spinner" />
        <SvgImg class="icon" name="logo" :width="48" :height="40" />
        <p :class="$style.title">{{ $t('loginCheck.loadingTitle') }}</p>
        <p :class="$style.hint">{{ $t('loginCheck.loadingHint') }}</p>
      </div>
    </template>
    <template v-else>
      <div :class="$style.failed">
        <div :class="$style.errorIcon">✗</div>
        <p :class="$style.title">{{ $t('loginCheck.defaultFailTitle') }}</p>
        <p :class="$style.hint">{{ $t('loginCheck.defaultFailDesc') }}</p>
        <NButton type="primary" @click="redirectToSsoAuthorize">
          {{ $t('loginCheck.retryLogin') }}
        </NButton>
      </div>
    </template>
  </div>
</template>

<style module lang="less">
.wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: @min-page-width;
  height: 100%;
  background: #fff;
}

.loading,
.failed {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  text-align: center;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e5e7eb;
  border-top-color: #00aaa6;
  border-radius: 50%;
  animation: chatbi-spin 0.8s linear infinite;
}

.errorIcon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: #fee2e2;
  color: #dc2626;
  font-size: 28px;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
}

.title {
  font-size: 18px;
  font-weight: 600;
  color: #111827;
  margin: 8px 0 0;
}

.hint {
  font-size: 14px;
  color: #6b7280;
  margin: 0;
  max-width: 360px;
}

@keyframes chatbi-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
