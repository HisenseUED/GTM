import dayjs from 'dayjs';
import advancedFormat from 'dayjs/plugin/advancedFormat';
import isoWeek from 'dayjs/plugin/isoWeek';
import { TIME_TYPE, DATE_FORMAT, type GranularityLabel } from './enum';

dayjs.extend(advancedFormat);
dayjs.extend(isoWeek);

/** 大盘默认粒度：按日 */
export const DASHBOARD_DEFAULT_GRANULARITY = TIME_TYPE.DAY.value;

/** 维度选择器默认值：空字符串代表"各xxx" */
export const DASHBOARD_DEFAULT_DIMENSION_VALUE = '';

/** 获取指定粒度的默认时间字符串 */
export function getDefaultTime(granularity: GranularityLabel): string {
  switch (granularity) {
    case TIME_TYPE.DAY.value:
      return dayjs().subtract(1, 'day').format(DATE_FORMAT[TIME_TYPE.DAY.value]);
    case TIME_TYPE.WEEK.value:
      return dayjs().startOf('isoWeek').subtract(1, 'week').format(DATE_FORMAT[TIME_TYPE.WEEK.value]);
    case TIME_TYPE.MONTH.value:
      return dayjs().startOf('month').subtract(1, 'month').format(DATE_FORMAT[TIME_TYPE.MONTH.value]);
    default:
      return dayjs().subtract(1, 'day').format(DATE_FORMAT[TIME_TYPE.DAY.value]);
  }
}

/** 大盘图标配置（普通态 + 激活态） */
export interface DashboardIconConfig {
  normal: string;
  active: string;
}

/** 大盘图标映射数组，按接口返回顺序对应 */
export const DASHBOARD_ICONS: DashboardIconConfig[] = [
  { normal: 'ico-BI-video', active: 'ico-BI-video-active' },
  { normal: 'ico-BI-child', active: 'ico-BI-child-active' },
  { normal: 'ico-BI-edu', active: 'ico-BI-edu-active' },
  { normal: 'ico-BI-PE', active: 'ico-BI-PE-active' },
  { normal: 'ico-BI-music', active: 'ico-BI-music-active' },
];

/** 兜底图标（超出预设数组时使用） */
export const FALLBACK_ICON: DashboardIconConfig = {
  normal: 'ico-BI-video',
  active: 'ico-BI-video-active',
};

/**
 * 获取大盘图标名
 * @param index - 菜单项在列表中的索引（用于按顺序映射图标）
 * @param isActive - 是否处于激活态
 * @returns 图标名称（对应 SvgImg 的 name prop）
 */
export function getDashboardIcon(index: number, isActive: boolean): string {
  const config = DASHBOARD_ICONS[index] ?? FALLBACK_ICON;
  return isActive ? config.active : config.normal;
}
