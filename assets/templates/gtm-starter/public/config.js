// (function (globalObj) {
//   // 挂载配置到全局对象
//   globalObj.chatBIConfigs = {
//     contactInfo: {
//       admins: '',
//     },
//     iframeUrls: {},
//     iframeMsgType: {
//       post: {},
//       receive: {},
//     },
//     externalLinks: {
//       chatBIOP: '/chatBIOP',
//     },
//   };
// })(window || {});
window.chatBIConfigs = {
  contactInfo: {
    admins: '',
  },
  iframeUrls: {},
  iframeMsgType: {
    post: {},
    receive: {},
  },
  externalLinks: {
    chatBIOP: '/chatBIOP',
  },
  navMenuIds: [120000000000, 120000000001],
  isLangGraphMode: true,
  source: 'JudData',
  // vconsole 调试面板开关（仅飞书 App H5 环境 source=feishuApp 生效）
  // 默认 false；调试时可改 true，或访问时 URL 加 ?vconsole=1 临时开启
  enableVConsole: false,
  // SSO 配置 — 运行时注入，部署时由运维按环境覆盖
  // 方案一（后端登录入口）：前端不直接跳 SSO authorize，而是跳后端 /auth/sso/login，
  // 后端生成 state 存 session/redis，302 到 SSO；回调时后端校验 state 防 CSRF，
  // 校验通过后取出 redirectUrl 再 302 回前端 loginCheck。
  // 占位符 {callbackUrl} 会被替换为前端回跳地址（如 https://xxx/#/loginCheck?from=sso）
  sso: {
    authorizeUrl:
      'https://sso.example.com/auth/sso/login?redirectUrl={callbackUrl}',
    logoutUrl:
      'https://sso.example.com/logout?redirect_url=https://sso.example.com/logout',
  },
  entrys: [
    {
      source: 'qiankun',
      entryList: {
        quickReport: {
          visible: true,
        },
        quickPredict: {
          visible: false,
        },
        quickReportForm: {
          visible: false,
        },
        myReports: {
          visible: true,
        },
        myMonitors: {
          visible: true,
        },
        myReportForms: {
          visible: false,
        },
        skills: {
          visible: true,
        },
        dataset: {
          visible: true,
        },
        // 大盘页面及接口由独立域名提供，仅 SSO / 飞书 App 入口可达
        dashboard: {
          visible: false,
        },
      },
    },
    {
      source: 'digitalizedStore',
      entryList: {
        quickReport: {
          visible: true,
        },
        quickPredict: {
          visible: false,
        },
        quickReportForm: {
          visible: false,
        },
        myReports: {
          visible: true,
        },
        myMonitors: {
          visible: false,
        },
        myReportForms: {
          visible: false,
        },
        skills: {
          visible: true,
        },
        dataset: {
          visible: true,
        },
        dashboard: {
          visible: false,
        },
      },
    },
    {
      source: 'feishuApp',
      entryList: {
        quickReport: { visible: true },
        quickPredict: { visible: false },
        quickReportForm: { visible: false },
        myReports: { visible: true },
        myMonitors: { visible: true },
        myReportForms: { visible: false },
        skills: { visible: true },
        dataset: { visible: true },
        // 飞书 App 入口可访问大盘（独立域名服务可达）
        dashboard: { visible: true },
      },
    },
    {
      // SSO 独立部署入口（与 qiankun 主平台入口配置一致）
      source: 'sso',
      entryList: {
        quickReport: { visible: true },
        quickPredict: { visible: false },
        quickReportForm: { visible: false },
        myReports: { visible: true },
        myMonitors: { visible: true },
        myReportForms: { visible: false },
        skills: { visible: true },
        dataset: { visible: true },
        // SSO 入口可访问大盘（独立域名服务可达）
        dashboard: { visible: true },
      },
    },
  ],
};
