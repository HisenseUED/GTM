/*
 * @Description: GTM 竞价策略助手业务常量与枚举
 */
import type {
  ChannelCode,
  ExportFormat,
  ICategoryNode,
  IOption,
  PeriodType,
  ProcessStatus,
  ShopType,
  WarnLevel,
} from '../types/gtm';

// 智能体名称
export const GTM_AGENT_NAME = 'GTM竞价策略助手';

// 路由名称
export const GTM_ROUTES = {
  chat: 'GtmChat',
  daily: 'GtmDailyWork',
  inspection: 'GtmPriceInspection',
  competitor: 'GtmCompetitorMonitor',
  keyModel: 'GtmKeyModel',
  launch: 'GtmLaunch',
  evidence: 'GtmEvidence',
  launchDetail: 'GtmLaunchDetail',
  adminFiles: 'GtmAdminFiles',
  history: 'GtmHistory',
  help: 'GtmHelp',
} as const;

// 盘古平台 GTM 菜单编码（按钮权限接口 listButtonsByMenuCodeForMicro 入参）
export const GTM_MENU_CODE = 'L0000';

// 盘古平台按钮编码（butCode）：控制功能页面与导出按钮
// TODO: 以下为占位编码，待盘古平台配置完成后替换为实际 butCode
export const GTM_PERMISSIONS = {
  daily: 'daily_work', // 每日重点工作（导航 + 页面访问）
  inspection: 'price_inspection', // 我品价格巡检（导航 + 页面访问）
  competitor: 'competitor_monitor', // 竞品价格监控（导航 + 页面访问）
  dailyExport: 'daily_export', // 每日重点工作 - 日报导出
  inspectionExport: 'inspection_export', // 我品价格巡检 - 导出报告
  competitorExport: 'competitor_export', // 竞品价格监控 - 导出报告
} as const;

/** 权限项 */
export type GtmPermissionKey = keyof typeof GTM_PERMISSIONS;

// 是否启用功能页面访问权限校验（暂时关闭：所有功能页面均可访问；恢复校验改为 true）
export const GTM_ENABLE_PAGE_PERMISSION = false;
// 受权限控制的功能页面（按导航顺序；新对话 / 历史对话 / 帮助中心不受控）
export const GTM_PAGE_PERMISSIONS: { route: string; permission: GtmPermissionKey }[] = [
  { route: GTM_ROUTES.daily, permission: 'daily' },
  { route: GTM_ROUTES.inspection, permission: 'inspection' },
  { route: GTM_ROUTES.competitor, permission: 'competitor' },
];

// 竞品证据链完整性校验项（PRD V1.1 5.4.3）
export const COMPETITOR_EVIDENCE_CHECKS = ['截图已转存·自有地址', '页面截图', '数据明细', '规则命中', '抓取时间戳'];

// 渠道选项
export const CHANNEL_OPTIONS: IOption<ChannelCode>[] = [
  { label: '全渠道', value: 'all' },
  { label: '京东', value: 'jd' },
  { label: '淘天', value: 'tmall' },
  { label: '抖音', value: 'douyin' },
  { label: '拼多多', value: 'pdd' },
];

// 渠道中文名 → 后端英文枚举（后端每日卡入参约定；未收录渠道如「淘天」直接传中文名，由后端按字典白名单校验）
export const CHANNEL_CODE_BY_NAME: Record<string, string> = {
  京东: 'jd',
  天猫: 'tmall',
  抖音: 'douyin',
  快手: 'ks',
  淘宝: 'taobao',
  苏宁易购: 'suning',
  拼多多: 'pdd',
};

// 品类与品类细分字典（未对接 master-data 的模块使用）
export const CATEGORY_TREE: ICategoryNode[] = [
  { label: '电视', value: '电视', children: ['平板电视'] },
  { label: '冰箱', value: '冰箱', children: ['冰箱', '冷柜', '冰吧'] },
  { label: '空调', value: '空调', children: ['家用空调'] },
  { label: '洗衣机', value: '洗衣机', children: ['洗衣机'] },
  {
    label: '厨卫',
    value: '厨卫',
    children: ['油烟机', '燃气灶', '消毒柜', '电热水器', '燃气热水器', '洗碗机', '嵌入式微蒸烤'],
  },
];

// 设计演示模式下 V1.1 功能全部开启
const DEMO_ON = import.meta.env.VITE_GTM_DEMO === 'true';
// 每日重点工作「重点产品」模块是否展示：后端接口暂未提供，先隐藏（后端就绪后改为 true，并接入真实接口）
export const SHOW_KEY_PRODUCTS = DEMO_ON;

// 我品价格巡检「底价维护」是否展示：后端接口暂未提供，先隐藏（后端就绪后改为 true，并接入真实接口）
export const SHOW_BASE_PRICE = DEMO_ON;
// 「重点产品表现」「竞品上新提醒」独立页面是否开放（V1.1 新增，后端接口未提供，仅设计演示模式开放）
export const SHOW_KEY_MODEL_PAGE = DEMO_ON;
export const SHOW_LAUNCH_PAGE = DEMO_ON;
// 每日重点工作「竞品上新提醒」模块是否展示（V1.1 新增，后端接口未提供，仅设计演示模式展示）
export const SHOW_NEW_PRODUCTS = DEMO_ON;

// 每日重点工作 / 我品价格巡检 / 竞品价格监控「AI 总结」模块是否展示：后端接口暂未提供，先隐藏（后端就绪后改为 true）
export const SHOW_AI_SUMMARY = DEMO_ON;
// 是否请求 dashboard/data-source 获取「数据来源」与数据更新时间（false 时不请求，展示默认文案）
export const SHOW_DATA_SOURCE = true;
// 「数据来源」默认文案（接口未提供或未返回时展示）
export const DEFAULT_DATA_SOURCE = {
  sources: '奥维云网（AVC）线上监测数据、全渠道价格巡检数据、竞品商品库',
  updateFrequency: '每2小时自动扫描更新',
};
// 数据来源固定前缀：所有页面的数据来源均以奥维云网线上监测数据开头
export const DATA_SOURCE_PREFIX = '奥维云网（AVC）线上监测数据';
// 各页面对应的数据来源表（dashboard/data-source 的 sourceKey）：competitor_price 竞品表 / self_price 我品表
export const DATA_SOURCE_KEYS: Record<string, string[]> = {
  daily: ['self_price', 'competitor_price'],
  inspection: ['self_price'],
  competitor: ['competitor_price'],
  competitorDetail: ['competitor_price'],
  keyModel: ['self_price'],
  launch: ['competitor_price'],
};

// 竞品「波动幅度」列头定义（PC / 移动端共用）
// 竞品「价差」列头定义（PC / 移动端共用）
export const PRICE_GAP_TIP = '竞品当前到手价 − 我品对标型号当前到手价；价差率 = 价差 ÷ 我品到手价，负值表示竞品更便宜';
export const FLUCTUATION_TIP =
  '该型号，在该渠道下，最低到手价的SKU的，期末对比期初的波动情况，如果选单日，则和前一日做对比';
// 冰箱颜色预置名称（仅前端演示 / 接口未就绪时使用；正式环境颜色候选项由后端返回）
export const PRESET_FRIDGE_COLORS = ['云砚灰444号', '云砚白445号', '凝月白459号', '星曜灰', '星曜灰456号', '星熠灰439号', '星陨灰444号'];
// 导出报告可选格式（PRD V1.1：仅 PDF / Word）
export const REPORT_FORMATS: ExportFormat[] = ['pdf', 'word'];
// 导出报告超时（毫秒）：PRD V1.1 要求 60s 未完成提示「导出失败，请稍后重试」
export const EXPORT_TIMEOUT = 60 * 1000;
// 导出明细单次最多取多少行（防止筛选范围过大拖垮浏览器）
export const EXPORT_MAX_ROWS = 10000;
// 导出为空 / 超限提示（PRD 5.1.4.4）
export const EXPORT_EMPTY_TIP = '无数据';
export const exportOverLimitTip = (total: number): string =>
  `结果共 ${total.toLocaleString('en-US')} 行，超过单次导出上限 ${EXPORT_MAX_ROWS.toLocaleString('en-US')} 行，请重试。`;
// 页面标识：每日重点工作 / 我品价格巡检 / 竞品价格监控
export type GtmNotePage = 'daily' | 'inspection' | 'competitor';
// 标题栏右侧「数据更新」备注（V1.0 小版本）；点击后滑到页面底部的数据更新时间模块
export const PAGE_UPDATE_NOTES: Record<GtmNotePage, string> = {
  daily: '我品数据10:00，20:00更新，竞品数据20:00更新',
  inspection: '我品数据10:00，20:00更新',
  competitor: '竞品数据20:00更新',
};
// 底部备注：奥维抽取数据时间 / 数据刷新时间（页面上用「、」连接，不带句号）
const AVC_EXTRACT_TIMES = ['10:00', '10:30', '11:00', '11:30', '20:00', '20:30', '21:00', '21:30'];
const AVC_REFRESH_TIMES = ['10:10', '10:40', '11:10', '11:40', '20:10', '20:40', '21:10', '21:40'];
export const AVC_SCHEDULE: Record<GtmNotePage, { extract: string[]; refresh: string[] }> = {
  daily: { extract: AVC_EXTRACT_TIMES, refresh: AVC_REFRESH_TIMES },
  inspection: { extract: AVC_EXTRACT_TIMES, refresh: AVC_REFRESH_TIMES },
  // 竞品数据仅 20 点后更新
  competitor: { extract: AVC_EXTRACT_TIMES.slice(4), refresh: AVC_REFRESH_TIMES.slice(4) },
};
// 每日重点工作 / 我品价格巡检 / 竞品价格监控「导出报告」按钮是否展示：后端接口暂未提供，先隐藏（后端就绪后改为 true）
export const SHOW_EXPORT = DEMO_ON;

// 我品价格异常「处理」（生成跟进任务）是否可用：后端 /inspection/process 暂未提供，先提示不弹窗（后端就绪后改为 true）
export const ENABLE_PROCESS = DEMO_ON;

// 全部选项值
export const ALL_VALUE = 'all';
// 竞品价格监控「价差范围」（PRD V1.1：单选 0%-5% / 5%-10% / 10%以上，按价差率绝对值）
export const PRICE_GAP_OPTIONS: IOption[] = [
  { label: '全部价差范围', value: ALL_VALUE },
  { label: '0%-5%', value: '0-5' },
  { label: '5%-10%', value: '5-10' },
  { label: '10%以上', value: '10+' },
];
// 「颜色筛选」仅冰箱品类展示（冰箱检测价格在颜色间价差较大，需颜色 + 型号联合筛选）
export const COLOR_FILTER_CATEGORY = '冰箱';
// 颜色筛选预设选项（支持搜索）
export const COLOR_OPTIONS: IOption[] = [
  { label: '全部颜色', value: ALL_VALUE },
  { label: '黑', value: '黑' },
  { label: '白', value: '白' },
  { label: '灰', value: '灰' },
];


// 时间周期选项
export const PERIOD_OPTIONS: IOption<PeriodType>[] = [
  { label: '今日', value: 'today' },
  { label: '昨日', value: 'yesterday' },
  { label: '近7天', value: 'last7' },
  { label: '近30天', value: 'last30' },
  { label: '自定义', value: 'custom' },
];

// 自定义时间最长跨度（天）
export const MAX_CUSTOM_RANGE_DAYS = 366;
// 竞品价格明细弹窗展示的最大天数：所选周期超过该天数时，点击价格明细改为下载 Excel
export const PRICE_DETAIL_MAX_DAYS = 30;
// 竞品价格明细分页条数：后端仅支持 15 / 30 / 50，超出按 15 处理
export const PRICE_DETAIL_PAGE_SIZES = [15, 30, 50];

// 预警等级配置
export const WARN_LEVEL_MAP: Record<WarnLevel, { label: string; type: 'error' | 'warning' | 'info' | 'success' }> = {
  serious: { label: '严重', type: 'error' },
  urgent: { label: '紧急', type: 'warning' },
  normal: { label: '一般', type: 'info' },
  ok: { label: '正常', type: 'success' },
};


// 预警等级筛选选项
export const WARN_LEVEL_OPTIONS: IOption<WarnLevel | 'all'>[] = [
  { label: '全部预警等级', value: 'all' },
  { label: '严重', value: 'serious' },
  { label: '紧急', value: 'urgent' },
  { label: '一般', value: 'normal' },
  { label: '正常', value: 'ok' },
];

// 状态判定规则说明
export const WARN_LEVEL_RULES: { level: WarnLevel; rule: string }[] = [
  { level: 'serious', rule: '到手价≤月度底价×95%' },
  { level: 'urgent', rule: '95%<到手价≤98%' },
  { level: 'normal', rule: '98%<到手价<月度底价' },
  { level: 'ok', rule: '到手价>月度底价' },
];

// 处理状态配置
export const PROCESS_STATUS_MAP: Record<
  ProcessStatus,
  { label: string; type: 'error' | 'warning' | 'default' | 'success' }
> = {
  pending: { label: '待处理', type: 'error' },
  processing: { label: '处理中', type: 'warning' },
  processed: { label: '已处理', type: 'success' },
  ignored: { label: '已忽略', type: 'default' },
};

// 处理状态筛选选项
export const PROCESS_STATUS_OPTIONS: IOption<ProcessStatus | 'all'>[] = [
  { label: '全部处理状态', value: 'all' },
  { label: '待处理', value: 'pending' },
  { label: '处理中', value: 'processing' },
  { label: '已处理', value: 'processed' },
  { label: '已忽略', value: 'ignored' },
];

// 我品价格巡检处理状态筛选选项：后端支持待处理、处理中、已处理、已忽略 4 个值
export const INSPECTION_PROCESS_STATUS_OPTIONS: IOption<ProcessStatus | 'all'>[] = PROCESS_STATUS_OPTIONS;

// 店铺类型名称
export const SHOP_TYPE_MAP: Record<ShopType, string> = {
  self: '自营',
  official: '官旗',
  brand: '品旗',
  merchant: '商家',
};

// 竞对品牌「全部」选项（品牌列表来自 competitor-monitor/brand-options，前端补在第一个；选中时列表接口不传 competitorBrand）
export const ALL_COMPETITOR_BRAND_OPTION: IOption = { label: '全部竞对品牌', value: ALL_VALUE };
// 竞对品牌 mock 选项（仅 mock 模式使用）
export const MOCK_COMPETITOR_BRANDS = ['TCL', '小米', '创维', '华为', '康佳'];


// 会话标题最大长度
export const SESSION_TITLE_MAX = 30;
// 会话置顶数量上限
export const SESSION_PIN_LIMIT = 20;
// 危险操作（删除等）主色
export const GTM_DANGER_COLOR = '#f53f3f';
// 竞品型号最多可选数量
export const MAX_COMPETITOR_MODELS = 5;

// 竞品调价高亮阈值（%）
export const ADJUST_HIGHLIGHT_THRESHOLD = 5;

// 首屏展示条数
export const FIRST_SCREEN_SIZE = 5;

// PC 表格最大高度（Figma：所有表格限高 400px，超出上下滚动）
export const TABLE_MAX_HEIGHT = 400;


// 分页配置
export const PAGE_SIZES = [15, 30, 50];
export const DEFAULT_PAGE_SIZE = 15;

// 导出格式选项
export const EXPORT_FORMAT_OPTIONS: { value: ExportFormat; label: string; desc: string }[] = [
  { value: 'pdf', label: 'PDF', desc: '适合正式汇报与归档' },
  { value: 'ppt', label: 'PPT', desc: '适合经营会议演示' },
  { value: 'word', label: 'Word', desc: '适合继续编辑' },
  { value: 'excel', label: 'Excel', desc: '附带图表底表与明细' },
];

// 导出内容范围
export const EXPORT_SCOPE_OPTIONS: IOption[] = [
  { label: '报告正文', value: 'content' },
  { label: '图表', value: 'chart' },
  { label: '数据明细', value: 'detail' },
  { label: 'AI生成说明', value: 'aiNote' },
];

// 反馈原因
export const FEEDBACK_REASONS: string[] = ['事实错误', '没有帮助', '答非所问', '缺少证据', '建议不可执行', '其他'];

// 反馈补充最大字数
export const FEEDBACK_REMARK_MAX = 200;

// 处理意见最大字数
export const PROCESS_OPINION_MAX = 500;

// AI 回答导出 Word 的文件名前缀
export const GTM_REPORT_FILE_PREFIX = 'GTM分析报告';
// 对话功能开关（V1.0：附件上传、生成报告、语音输入暂不开放）
export const CHAT_FEATURES = {
  attachment: false,
  report: false,
  voice: false,
};

// 移动端对话上传开关（V1.0 暂不开放：关闭时隐藏输入框“＋”入口，功能已实现，放开时改为 true）
export const CHAT_UPLOAD_ENABLED = DEMO_ON;

// 职位展示的优先角色关键字（小写匹配，靠前优先）：多角色时管理员、总经理优先于经理、专员等
export const GTM_PRIORITY_ROLE_KEYWORDS = ['管理员', 'admin', '总经理'];

// 对话限制
export const CHAT_LIMITS = {
  maxChars: 2000, // PRD 5.1.6：单条消息字符上限 2000
  maxFiles: 3,
  maxFileSize: 20 * 1024 * 1024,
  maxRetry: 3,
  copyTipDuration: 2000,
  timeout: 30 * 1000,
};

// 底价文件限制
export const BASE_PRICE_LIMITS = {
  maxSize: 10 * 1024 * 1024,
  maxRows: 5000,
  accept: '.xlsx',
};

// 统一提示文案
export const GTM_TIPS = {
  loadFailed: '数据加载失败，请刷新重试',
  syncTimeout: '数据同步超时，请稍后再试',
  exportFailed: '导出失败，请稍后重试',
  evidenceFailed: '证据加载失败，请刷新后重试',
  modalFailed: '加载失败，请刷新后重试',
  empty: '暂无数据',
  comingSoon: '该功能即将上线',
  metricEmpty: '无数据',
  aiInsufficient: '数据不足，暂无建议',
  noBasePrice: '未配置底价',
  noPagePermission: '您暂无该功能使用权限，请联系管理员开通 GTM 竞价策略助手访问权限',
  chatError: '运行错误，请重新尝试',
  retryLimit: '多次尝试失败，请稍后再试',
  copySuccess: '复制成功',
  copyFailed: '复制失败，请手动选择复制',
  reportDone: '报告已生成，开始下载',
  reportGenerating: '报告生成中，完成后将自动下载',
  processUnavailable: '处理功能暂未开放，敬请期待',
  reportFailed: '报告生成失败，请稍后重试',
  reportEmpty: '暂无可导出的回答内容',
  aiNote: '内容由 AI 生成',
  // PC 端对话回答下方的 AI 生成提示
  chatAiNote: '内容由AI生成',
  network: '当前网络不可用，请检查网络连接后重试',
  // 数据 / 接口异常（xxxx 为管理员联系方式占位）
  dataError: '数据获取异常，请稍后重试；若持续异常请信鸿联系管理员(xxxx)排查数据源；',
  // 无相关品类权限
  noCategoryPermission: '暂无权限，请联系管理员增加该品类的权限',
};

// 推荐问题（按品类细分，缺省使用电视）
export const RECOMMEND_QUESTIONS: Record<string, string[]> = {
  // 问题池：首页每次展示 3 个，点「换一换」轮换
  平板电视: [
    '海信 65E7Q 的用户卖点价值是什么？',
    '海信 65E7Q 的竞品是谁？',
    '当前最紧急的异常是什么？',
    '近 7 天哪些竞品降价幅度最大？',
    'TCL 65Q9L 的价格走势如何？',
    '哪些渠道出现了破价？',
  ],
};

// 欢迎语
export const CHAT_WELCOME = '思维未竟之处，策略已然成真';

// 输入框占位
// 回答后的会话视图占位符（PC）
export const CHAT_FOLLOWUP_PLACEHOLDER = '继续追问，或拉选回答文字进行引用追问...';
export const CHAT_PLACEHOLDER = '描述你想分析的竞品、经营或价格问题...';

// 帮助中心飞书文档地址（待业务提供，缺省为空时展示内置帮助）
export const HELP_DOC_URL = '';

// 帮助中心：功能操作指引（Web / Mobile 共用）
export const HELP_GUIDES: { title: string; desc: string }[] = [
  {
    title: '新建对话',
    desc: '用自然语言描述经营或价格问题，系统自动拆解任务并调用价格监控、异常预警、调价复盘等智能体。',
  },
  { title: '每日重点工作', desc: '每日开屏第一入口，聚合核心指标、价格违规概览、我品价格预警与竞品调价提醒。' },
  { title: '我品价格巡检', desc: '按渠道巡检我品到手价与月度底价，支持底价维护、活动筛查、证据链查看与处理闭环。' },
  { title: '竞品价格监控', desc: '对标我品与竞品到手价，追踪波动幅度，查看证据链与周期价格明细。' },
];

// 帮助中心：常见问题（Web / Mobile 共用）
export const HELP_FAQS: { q: string; a: string }[] = [
  {
    q: '为什么看不到其他品类的数据？',
    a: '系统按账号所属品类细分 + 品牌进行数据隔离，如需跨品类访问请联系管理员开通权限。',
  },
  {
    q: '预警等级是如何判定的？',
    a: '严重：到手价≤月度底价×95%；紧急：95%<到手价≤98%；一般：98%<到手价<月度底价；正常：到手价>月度底价。',
  },
  {
    q: '底价文件上传失败怎么办？',
    a: '请使用「下载模板」生成的 .xlsx 文件，确保必填列完整、型号已收录且同一品类细分+型号+渠道不重复，文件≤10MB、≤5000 行。',
  },
  { q: '数据多久更新一次？', a: '日常每日更新 2 次，大促期更新 4 次，页面底部展示最近一次成功同步时间。' },
];
