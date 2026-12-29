/*
 * @Description: GTM 入口鉴权：复用 msc-front 登录态（与 detailgen 一致，Web / Mobile 共用）
 *   1. 同步 token（URL pangeaToken / Cookie pangeaToken → sessionStorage Access-Token）
 *   2. 调用 msc 用户信息接口校验登录态；无 token 时同样调用：
 *      SSO 模式后端返回 302 + SSO 地址 → 请求层跳转 SSO，登录后携带 pangeaToken 回跳（与 msc-front 一致）
 *      本地登录模式返回 401 → 请求层回 msc-front 登录页
 */
import { getMscUserInfoApi, getSsoSessionApi } from '../../api/gtm';
import { IS_GTM_DEMO, USE_GTM_MOCK } from '../../api/gtm/request';
import { useGtmStore } from '../../store/modules/gtm';
import { clearSsoReloginMark, getMscToken, syncMscToken } from '../../utils/gtm-auth';
import { setTrackingUser, trackEvent } from '../../utils/tracking';
import { EQtEvent, EQtLoginType } from '../../constants/tracking';

/**
 * 执行入口鉴权（需在 pinia 安装后调用）
 * @returns {Promise<boolean>} 是否已具备登录态
 */
export async function startMscAuth(): Promise<boolean> {
  // 设计演示模式：跳过登录校验，以演示用户进入
  if (IS_GTM_DEMO) {
    useGtmStore().setMscUser({
      loginName: 'demo',
      userName: '哈利',
      userId: 1,
      position: 'GTM产品经理',
      roleCodes: [],
    });
    // 用户区展示：姓名 + 品类标签 + 岗位（品类标签仅用于展示，不参与筛选）
    useGtmStore().setSsoSession({
      defaultCategory: '平板电视',
      roles: ['GTM产品经理'],
      categories: [],
      subCategories: [],
      brands: [],
      userId: 'demo',
    });
    return true;
  }
  const tokenBeforeSync = getMscToken();
  syncMscToken();
  // 同步后 token 与之前不同：本次是带新 token 从 SSO / msc 回到系统（刷新页面 token 不变，不会重复判定）
  const isFreshLogin = Boolean(getMscToken()) && getMscToken() !== tokenBeforeSync;
  // 本地开发 + mock：无登录态时以 mock 用户进入，便于调试页面
  if (!getMscToken() && import.meta.env.DEV && USE_GTM_MOCK) {
    console.warn('[gtm-auth] 未检测到 msc 登录态，使用 mock 用户进入');
    return true;
  }
  try {
    const user = await getMscUserInfoApi();
    useGtmStore().setMscUser(user);
    // 埋点：设置账号 ID（未开启埋点时内部直接忽略）
    setTrackingUser(user.loginName || '');
    // 埋点：SSO 登录成功（仅新登录上报一次）
    if (isFreshLogin) {
      trackEvent(EQtEvent.LoginSsoResult, { login_type: EQtLoginType.Sso }, 'OTHER');
    }
    // 登录会话（职位/品类）获取失败不阻断进入，职位回退 msc 用户信息
    try {
      useGtmStore().setSsoSession(await getSsoSessionApi());
    } catch (error) {
      console.error('[gtm-auth] 获取登录会话失败', error);
    }
    // 登录态有效：清除 SSO 重登标记，避免随后退出时被误判为重登循环
    clearSsoReloginMark();
    return true;
  } catch (error) {
    // 302 / 401 已由请求层跳转；其他异常（网关不可用等）不阻断挂载，页面内按模块提示
    if (!(error instanceof Error && error.message === '302')) {
      console.error('[gtm-auth] 获取 msc 登录用户失败', error);
    }
    return false;
  }
}
