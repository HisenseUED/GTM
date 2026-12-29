/*
 * @Description: GTM 移动端通用组件类型
 */
import type { IOption } from '@chatbi/shared/types/gtm';

/** 筛选草稿：单选为字符串，多选为字符串数组 */
export type FilterDraft = Record<string, string | string[]>;

/** 筛选分组 */
export interface IFilterSection {
  key: string;
  title: string;
  options: IOption[];
  multiple?: boolean;
  max?: number;
  /** 是否支持关键字搜索（选项由页面按关键字远程加载，如型号） */
  searchable?: boolean;
  /** 搜索框占位文案 */
  searchPlaceholder?: string;
  /** 是否以独立搜索弹窗选择（右侧仅展示入口与已选项，适用于选项量大的型号） */
  popup?: boolean;
  /** 选项加载中 */
  loading?: boolean;
  /** 分组顶部的操作入口（如「新建活动」），点击后由页面处理 */
  actionLabel?: string;
  /** 当前分组变化时需要重置的分组及其默认值（如切换品类重置品类细分） */
  resets?: Record<string, string | string[]>;
}

/** 表格列 */
export interface IMobileColumn {
  key: string;
  title: string;
  width: number;
  /** 表头问号悬浮说明（点击问号弹出气泡） */
  tip?: string;
}
