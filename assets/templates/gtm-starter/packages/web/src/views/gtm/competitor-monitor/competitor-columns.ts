/*
 * @Description: 竞品价格表格列配置
 * - 竞品价格监控（/api/v1/dashboard/competitor-monitor）：buildMonitorColumns，按时间周期切两套列
 * - 每日重点工作竞品调价提醒（/gtm/daily/competitor-adjusts）：buildDailyAdjustColumns，固定一套列
 */
import { h } from 'vue';
import { NButton, NIcon, NTooltip } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { Help } from '@vicons/carbon';
import { formatPercent, formatPrice, formatTime } from '@chatbi/shared/utils/gtm-format';
import { ADJUST_HIGHLIGHT_THRESHOLD, FLUCTUATION_TIP, PRICE_GAP_TIP } from '@chatbi/shared/constants/gtm';
import type { ICompetitorAdjust, IDailyCompetitorAdjust } from '@chatbi/shared/types/gtm';
import GtmTrendValue from '@/components/gtm/gtm-trend-value.vue';

/**
 * 是否超过高亮阈值
 * @param {number | null} value 波动幅度
 * @returns {boolean} 是否超过
 */
export function isAdjustHighlight(value: number | null): boolean {
  return value !== null && Math.abs(value) > ADJUST_HIGHLIGHT_THRESHOLD;
}

/**
 * 带问号悬浮说明的列头
 * @param {string} title 列名
 * @param {string} tip 说明
 * @param {string} className 样式类
 * @returns {() => VNode} 列头渲染函数
 */
function renderTipTitle(title: string, tip: string, className: string) {
  return () =>
    h('span', { class: className }, [
      title,
      h(NTooltip, { placement: 'top' }, { trigger: () => h(NIcon, { size: 14 }, () => h(Help)), default: () => tip }),
    ]);
}

/** 竞品价格监控明细列配置 */
export interface IMonitorColumnOptions {
  isPeriod: boolean; // 是否区间周期（近7天/近30天/自定义）
  hasColor: boolean; // 当页是否有带颜色的行（冰箱品类），有则在型号后增加「颜色」列
  linkClass: string; // 操作按钮样式类
  actionsClass: string; // 操作列容器样式类
  titleClass: string; // 带悬浮说明的列头样式类
  onDetail: (row: ICompetitorAdjust) => void; // 查看详情（证据链）
  onPriceDetail: (row: ICompetitorAdjust) => void; // 价格明细
}

/**
 * 构建竞品价格监控明细列：今日/昨日 9 列、近7天/近30天/自定义 11 列，两套互斥渲染
 * originalPrice / priceChangeTime / priceChangePct 为 null 时一律显示 --
 * @param {IMonitorColumnOptions} options 配置
 * @returns {DataTableColumns<ICompetitorAdjust>} 列
 */
export function buildMonitorColumns(options: IMonitorColumnOptions): DataTableColumns<ICompetitorAdjust> {
  const base: DataTableColumns<ICompetitorAdjust> = [
    { title: '品牌', key: 'brand', width: 90, ellipsis: { tooltip: true } },
    { title: '型号', key: 'model', minWidth: 160, ellipsis: { tooltip: true } },
    // V1.0 小版本：颜色列，位于型号之后
    ...(options.hasColor
      ? [
          {
            title: '颜色',
            key: 'color',
            width: 140,
            ellipsis: { tooltip: true },
            render: (row: ICompetitorAdjust) => row.color || '--',
          },
        ]
      : []),
    { title: '渠道', key: 'channel', width: 80, ellipsis: { tooltip: true } },
  ];
  // 波动幅度：1 位小数、正数带 +；上升红 / 下降蓝，超出高亮阈值时加粗（整行高亮由页面行样式处理）
  const fluctuation: DataTableColumns<ICompetitorAdjust>[number] = {
    title: renderTipTitle('波动幅度', FLUCTUATION_TIP, options.titleClass),
    key: 'fluctuation',
    width: 120,
    render: (row) =>
      h(GtmTrendValue, {
        value: row.fluctuation,
        text: formatPercent(row.fluctuation),
        bold: isAdjustHighlight(row.fluctuation),
      }),
  };
  const originPrice: DataTableColumns<ICompetitorAdjust>[number] = {
    title: '原价',
    key: 'originPrice',
    width: 100,
    ellipsis: { tooltip: true },
    render: (row) => formatPrice(row.originPrice),
  };
  const detailButton = (row: ICompetitorAdjust) =>
    h(
      NButton,
      { text: true, size: 'small', class: options.linkClass, onClick: () => options.onDetail(row) },
      () => '查看详情',
    );
  // V1.1 设计稿：所有时间范围统一一套列：品牌、型号、[颜色]、渠道、当前到手价、价差/价差率、原价、最高价、最低价、均价、波动幅度、操作
  // （V1.0 小版本：不含「调价周期」「调价时间」；冰箱品类增加「颜色」列）
  return [
    ...base,
    {
      title: '当前到手价',
      key: 'currentPrice',
      width: 130,
      ellipsis: { tooltip: true },
      render: (row) => formatPrice(row.currentPrice),
    },
    // PRD V1.1：价格追踪列表查看各竞品到手价、价差与趋势（价差范围筛选按此列的价差率）
    {
      title: renderTipTitle('价差/价差率', PRICE_GAP_TIP, options.titleClass),
      key: 'priceGap',
      width: 160,
      render: (row) =>
        row.priceGap === null || row.priceGap === undefined
          ? '--'
          : h('span', { title: row.ownModel ? `对标我品：${row.ownModel} ${formatPrice(row.ownPrice)}` : '' }, [
              h(GtmTrendValue, { value: row.priceGap, text: `${formatPrice(row.priceGap)}/` }),
              h(GtmTrendValue, { value: row.priceGapRate ?? null, text: formatPercent(row.priceGapRate) }),
            ]),
    },
    originPrice,
    { title: '最高价', key: 'maxPrice', width: 100, ellipsis: { tooltip: true }, render: (row) => formatPrice(row.maxPrice) },
    { title: '最低价', key: 'minPrice', width: 100, ellipsis: { tooltip: true }, render: (row) => formatPrice(row.minPrice) },
    { title: '均价', key: 'avgPrice', width: 100, ellipsis: { tooltip: true }, render: (row) => formatPrice(row.avgPrice) },
    fluctuation,
    {
      title: '操作',
      key: 'actions',
      width: 160,
      fixed: 'right',
      render: (row) =>
        h('div', { class: options.actionsClass }, [
          detailButton(row),
          h(
            NButton,
            { text: true, size: 'small', class: options.linkClass, onClick: () => options.onPriceDetail(row) },
            () => '价格明细',
          ),
        ]),
    },
  ];
}

/** 每日重点工作「竞品调价提醒」列配置 */
export interface IDailyAdjustColumnOptions {
  linkClass: string; // 操作按钮样式类
  titleClass: string; // 带悬浮说明的列头样式类
  modelClass: string; // 型号单元格容器样式类
  modelNameClass: string; // 型号名称样式类
  modelSpecClass: string; // 型号规格样式类
  onDetail: (row: IDailyCompetitorAdjust) => void; // 查看详情（列表数据直接构造证据链，不调接口）
}


/**
 * 构建每日重点工作「竞品调价提醒」列（不随时间周期变化，无价格明细）：
 * 品牌、型号、渠道、店铺名称、最低到手价、T-1到手价、日环比、日期、操作
 * @param {IDailyAdjustColumnOptions} options 配置
 * @returns {DataTableColumns<IDailyCompetitorAdjust>} 列
 */
export function buildDailyAdjustColumns(options: IDailyAdjustColumnOptions): DataTableColumns<IDailyCompetitorAdjust> {
  return [
    { title: '品牌', key: 'brand', width: 80, ellipsis: { tooltip: true } },
    {
      title: '型号',
      key: 'model',
      minWidth: 150,
      // 型号 + 核心规格（第二行灰字）
      render: (row) =>
        h('div', { class: options.modelClass }, [
          h('span', { class: options.modelNameClass, title: row.model }, row.model),
          row.spec ? h('span', { class: options.modelSpecClass, title: row.spec }, row.spec) : null,
        ]),
    },
    { title: '渠道', key: 'channel', width: 80, ellipsis: { tooltip: true } },
    { title: '店铺名称', key: 'shopName', minWidth: 160, ellipsis: { tooltip: true }, render: (row) => row.shopName || '--' },
    {
      title: renderTipTitle('最低到手价', '型号 × 渠道跨店铺取当日最低到手价', options.titleClass),
      key: 'currentPrice',
      width: 120,
      render: (row) => formatPrice(row.currentPrice),
    },
    { title: 'T-1到手价', key: 'originPrice', width: 100, render: (row) => formatPrice(row.originPrice) },
    {
      title: renderTipTitle('日环比', '日环比 =（当日到手价 − T-1到手价）÷ T-1到手价', options.titleClass),
      key: 'fluctuation',
      width: 100,
      // 上升红 / 下降蓝 / 不变默认色；超出高亮阈值时加粗
      render: (row) =>
        h(GtmTrendValue, {
          value: row.fluctuation,
          text: formatPercent(row.fluctuation),
          bold: isAdjustHighlight(row.fluctuation),
        }),
    },
    {
      title: '日期',
      key: 'captureTime',
      // 宽度刚好容纳 YYYY-MM-DD（含左右内边距），日期不换行
      width: 120,
      render: (row) =>
        h('span', { style: { whiteSpace: 'nowrap' } }, row.captureTime ? formatTime(row.captureTime, 'YYYY-MM-DD') : '--'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 90,
      fixed: 'right',
      render: (row) =>
        h(
          NButton,
          { text: true, size: 'small', class: options.linkClass, onClick: () => options.onDetail(row) },
          () => '查看详情',
        ),
    },
  ];
}
