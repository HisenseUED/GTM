/*
 * @Description: 数据来源转换（纯函数）：后端 dashboard/data-source 按页面取对应数据表，转为页面底部数据来源信息
 */
import dayjs from 'dayjs';
import { DATA_SOURCE_KEYS, DATA_SOURCE_PREFIX, DEFAULT_DATA_SOURCE } from '../constants/gtm';
import type { IApiDataSource, IDataSourceInfo } from '../types/gtm';

/**
 * 后端数据来源转页面数据来源
 * - 来源文案：固定以「奥维云网（AVC）线上监测数据」开头，后接页面对应数据表的 description，用「、」拼接；均无时使用默认文案
 * - 更新时间：页面对应数据表中最近的 lastUpdateTime，均无时为 null（页面显示 --）
 * @param {IApiDataSource | null} data 后端数据来源
 * @param {string} page 页面标识（daily / inspection / competitor / competitorDetail）
 * @returns {IDataSourceInfo} 页面数据来源
 */
export function mapDataSource(data: IApiDataSource | null, page: string): IDataSourceInfo {
  const keys = DATA_SOURCE_KEYS[page] || [];
  const items = (data?.sources || []).filter((item) => keys.includes(item.sourceKey));
  const descriptions = items.map((item) => item.description).filter(Boolean);
  const sources = descriptions.length
    ? [DATA_SOURCE_PREFIX, ...descriptions].join('、')
    : DEFAULT_DATA_SOURCE.sources;
  const times = items
    .map((item) => (item.lastUpdateTime ? dayjs(item.lastUpdateTime).valueOf() : NaN))
    .filter((value) => !Number.isNaN(value));
  return {
    sources,
    updateFrequency: DEFAULT_DATA_SOURCE.updateFrequency,
    syncTime: times.length ? Math.max(...times) : null,
  };
}
