/*
 * @Description: QuickTracking 埋点事件编码与枚举值
 */

/** 埋点事件编码（需与 QT 控制台埋点方案中的事件编码一致） */
export enum EQtEvent {
  /** 登录页（页面浏览）：跳转 SSO 登录前上报 */
  LoginPage = 'hivision_login_pg',
  /** SSO 登录成功（自定义事件）：携带新 token 回到系统并校验通过后上报 */
  LoginSsoResult = 'hivision_login_sso_result',
}

/** 登录方式（事件属性 login_type 的取值） */
export enum EQtLoginType {
  /** SSO 单点登录 */
  Sso = 'sso',
}

/** 登录页页面标题 */
export const QT_LOGIN_PAGE_TITLE = '登录页';
