/*
 * @Description: 我品价格巡检接口（巡检明细、AI 总结、活动、底价维护、处理/忽略）
 */
import dayjs from 'dayjs';
import { BASE_PRICE_LIMITS, EXPORT_MAX_ROWS, PRESET_FRIDGE_COLORS } from '../../constants/gtm';
import {
  buildActivityForm,
  buildInspectionQuery,
  groupRowsByModelChannel,
  mapActivity,
  mapInspectionEvidence,
  mapInspectionRow,
  mapInspectionStat,
} from '../../utils/gtm-inspection';
import type {
  IActivity,
  IActivityForm,
  IAiSummary,
  IApiActivity,
  IApiEvidence,
  IApiInspectionPage,
  IApiInspectionSummary,
  IBasePriceUploadResult,
  IBasePriceVersion,
  IEvidenceDetail,
  IInspectionFilter,
  IInspectionPage,
  IInspectionRow,
  IOption,
  IProcessForm,
} from '../../types/gtm';
import { ignoreWarningApi } from './daily';
import { demoShopNames } from './demo-api';
import { basePriceVersions, inspectionTable } from './mock-data';
import { USE_GTM_MOCK, gtmRequest, mockFail, mockSuccess, unwrap } from './request';

// GTM 后端我品价格巡检接口前缀
const INSPECTION_URL_PREFIX = '/gtm/gtm-backed/gtm/inspection';

// 底价模板表头
export const BASE_PRICE_TEMPLATE_HEADERS = ['品类', '品类细分', '品牌', '型号', '渠道', '月度底价（元）', '生效日期'];

/**
 * 获取巡检 AI 总结
 * @param {IInspectionFilter} filter 筛选条件
 * @returns {Promise<IAiSummary>} AI 总结
 */
export function getInspectionSummaryApi(filter: IInspectionFilter): Promise<IAiSummary> {
  if (USE_GTM_MOCK) {
    return unwrap(
      mockSuccess<IAiSummary>(
        {
          generatedAt: Date.now(),
          cards: [
            {
              key: 'serious',
              label: '重点风险',
              title: '严重破价',
              tagType: 'error',
              content: '今日发现 2 项严重破价，集中于拼多多与抖音渠道。',
              points: [
                '65E7Q 拼多多官旗：券后 ¥4,899，低于底价 ¥300（-5.8%）',
                '65E7Q 抖音商家直播间：到手 ¥4,899，低于底价 ¥300（-5.8%）',
                '趋势：严重违规数较昨日 +1，需立即响应',
              ],
            },
            {
              key: 'urgent',
              label: '紧急风险',
              title: '紧急违规',
              tagType: 'warning',
              content: '3 项紧急违规，需 24h 内核查处理。',
              points: [
                '65E7Q 抖音官旗：直播间 ¥5,050，低于底价 ¥149（-2.9%）',
                '65E7Q 淘天商家专营店：到手 ¥5,049，低于底价 ¥150（-2.9%）',
                '75E8N Pro 抖音官旗：¥6,750，低于底价 ¥249（-3.6%）',
              ],
            },
            {
              key: 'normal',
              label: '一般风险',
              title: '价格预警',
              tagType: 'info',
              content: '4 项一般/提示，需持续观察。',
              points: [
                '65E7Q 淘天官旗：-¥49（-0.9%），优惠券叠用',
                '65E7Q 拼多多品旗：-¥100（-1.9%），平台补贴叠加',
                '整体违规率：0.52%，较昨日 +0.05pct',
              ],
            },
          ],
          suggestions: [
            '立即处理 联系拼多多渠道商，24h 内恢复官旗合规价格',
            '重点核查 抖音渠道促销活动合规性，排查商家直播间授权',
            '策略调整 评估 65E7Q 月度底价是否需下调应对竞品降价',
            '长期优化 完善商家价格监控体系，建立分级预警机制',
          ],
          followUps: ['拼多多破价处理方案', 'TCL降价影响评估', '新品竞品卖点对比？'],
        },
        900,
      ),
    );
  }
  // 后端 inspection/summary 为表头统计，AI 总结接口待后端提供，路径暂定 ai-summary
  return unwrap(gtmRequest<IAiSummary>({ url: `${INSPECTION_URL_PREFIX}/ai-summary`, method: 'post', data: filter }));
}

/**
 * 获取巡检明细分页，并同时取表头统计（后端明细与统计是两个接口）
 * 后端按等级排序，这里在当页内按型号、渠道重排，供前端合并单元格
 * @param {IInspectionFilter} filter 筛选条件
 * @param {number} pageNum 页码
 * @param {number} pageSize 每页条数（后端仅支持 15 / 30 / 50）
 * @returns {Promise<IInspectionPage>} 分页结果
 */
export async function getInspectionPageApi(
  filter: IInspectionFilter,
  pageNum: number,
  pageSize: number,
): Promise<IInspectionPage> {
  const query = buildInspectionQuery(filter);
  const [page, summary] = await Promise.all([
    unwrap(
      gtmRequest<IApiInspectionPage>({
        url: `${INSPECTION_URL_PREFIX}/page`,
        method: 'post',
        data: { ...query, page: pageNum, pageSize },
      }),
    ),
    unwrap(gtmRequest<IApiInspectionSummary>({ url: `${INSPECTION_URL_PREFIX}/summary`, method: 'post', data: query })),
  ]);
  return {
    list: groupRowsByModelChannel((page.rows || []).map(mapInspectionRow)),
    total: page.total,
    pageNum: page.page,
    pageSize: page.pageSize,
    stat: mapInspectionStat(summary),
    dataUpdatedAt: summary.dataUpdatedAt,
  };
}

/**
 * 忽略巡检预警（与每日重点工作「我品价格预警」共用同一忽略接口）
 * @param {string} id 预警键（明细行的 id，原样传回）
 * @returns {Promise<void>} 完成
 */
export async function ignoreInspectionApi(id: string): Promise<void> {
  await ignoreWarningApi(id);
}

/**
 * 获取我品价格证据链（每日重点工作我品价格预警、巡检明细共用）
 * @param {string} id 明细行 id
 * @returns {Promise<IEvidenceDetail>} 证据链
 */
export async function getInspectionEvidenceApi(id: string): Promise<IEvidenceDetail> {
  const data = await unwrap(
    gtmRequest<IApiEvidence>({ url: `${INSPECTION_URL_PREFIX}/evidence`, method: 'post', data: { id } }),
  );
  return mapInspectionEvidence(data);
}

/**
 * 发起价格异常处理（生成跟进任务，后端暂未提供，仍走 mock）
 * @param {string} id 记录 ID
 * @param {IProcessForm} form 处理表单
 * @returns {Promise<null>} 结果
 */
export function processInspectionApi(id: string, form: IProcessForm): Promise<null> {
  if (USE_GTM_MOCK) {
    const row = inspectionTable.find((item) => item.id === id);
    if (row) {
      row.status = 'processing';
    }
    return unwrap(mockSuccess(null, 600));
  }
  return unwrap(gtmRequest<null>({ url: '/gtm/gtm-backed/inspection/process', method: 'post', data: { id, ...form } }));
}

/**
 * 获取活动期间列表（当前用户可见的启用活动，按创建时间倒序）
 * @returns {Promise<IActivity[]>} 活动
 */
export async function getActivitiesApi(): Promise<IActivity[]> {
  const list = await unwrap(gtmRequest<IApiActivity[]>({ url: `${INSPECTION_URL_PREFIX}/activities`, method: 'post' }));
  return (list || []).map(mapActivity);
}

/**
 * 获取新建活动的型号候选
 * @param {{ productGroup: string; midClass?: string; keyword?: string; limit?: number }} params 查询条件
 * @returns {Promise<string[]>} 型号列表（去重，按字母序）
 */
export function getActivityModelsApi(params: {
  productGroup: string;
  midClass?: string;
  keyword?: string;
  limit?: number;
}): Promise<string[]> {
  return unwrap(gtmRequest<string[]>({ url: `${INSPECTION_URL_PREFIX}/activity-models`, method: 'post', data: params }));
}

/**
 * 新建活动期间
 * @param {IActivityForm} form 活动表单
 * @returns {Promise<IActivity>} 新活动（后端仅返回 activityId，其余取自表单）
 */
export async function createActivityApi(form: IActivityForm): Promise<IActivity> {
  const data = buildActivityForm(form);
  const { activityId } = await unwrap(
    gtmRequest<{ activityId: string }>({ url: `${INSPECTION_URL_PREFIX}/activity`, method: 'post', data }),
  );
  return mapActivity({
    activityId,
    name: data.name,
    productGroup: data.productGroup,
    midClass: data.midClass,
    startDate: data.startDate,
    endDate: data.endDate,
    modelCount: data.models.length,
  });
}

/**
 * 获取底价历史版本
 * @returns {Promise<IBasePriceVersion[]>} 版本列表
 */
export function getBasePriceVersionsApi(): Promise<IBasePriceVersion[]> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess(basePriceVersions.map((item) => ({ ...item }))));
  }
  return unwrap(gtmRequest<IBasePriceVersion[]>({ url: '/gtm/gtm-backed/base-price/versions', method: 'get' }));
}

/**
 * 生成下一个底价版本号 BP{yyyy}{seq:03d}
 * @returns {string} 版本号
 */
function nextVersionNo(): string {
  const year = dayjs().format('YYYY');
  const seq = basePriceVersions.filter((item) => item.version.startsWith(`BP${year}`)).length + 1;
  return `BP${year}${String(seq).padStart(3, '0')}`;
}

/**
 * 上传底价文件（事务性校验，任一行错误则整体不导入）
 * @param {File} file 底价文件
 * @returns {Promise<IBasePriceUploadResult>} 上传结果
 */
export async function uploadBasePriceApi(file: File): Promise<IBasePriceUploadResult> {
  if (USE_GTM_MOCK) {
    if (!file.name.toLowerCase().endsWith(BASE_PRICE_LIMITS.accept) || file.size > BASE_PRICE_LIMITS.maxSize) {
      await mockFail('文件格式不正确，请上传Excel文件');
      throw new Error('文件格式不正确，请上传Excel文件');
    }
    // 约定：文件名包含 error 时模拟校验失败，便于前端联调错误展示
    if (file.name.toLowerCase().includes('error')) {
      return unwrap(
        mockSuccess<IBasePriceUploadResult>(
          {
            success: false,
            errors: [
              { row: 3, reason: '型号为空' },
              { row: 8, reason: '同一品类细分+型号+渠道重复' },
              { row: 12, reason: '型号未收录：65X99Z' },
            ],
            version: null,
          },
          800,
        ),
      );
    }
    const version: IBasePriceVersion = {
      id: nextVersionNo(),
      version: nextVersionNo(),
      category: '电视',
      subCategory: '平板电视',
      effectiveDate: dayjs().format('YYYY-MM-DD'),
      enabled: true,
      uploader: '哈利',
      uploadTime: Date.now(),
    };
    // 原启用版本自动置为禁用
    basePriceVersions.forEach((item) => {
      item.enabled = false;
    });
    basePriceVersions.unshift(version);
    return unwrap(mockSuccess<IBasePriceUploadResult>({ success: true, errors: [], version }, 800));
  }
  const formData = new FormData();
  formData.append('file', file);
  return unwrap(gtmRequest<IBasePriceUploadResult>({ url: '/gtm/gtm-backed/base-price/upload', method: 'post', data: formData }));
}

/**
 * 启用/禁用底价版本（仅允许一个版本启用）
 * @param {string} id 版本 ID
 * @param {boolean} enabled 是否启用
 * @returns {Promise<null>} 结果
 */
export function toggleBasePriceApi(id: string, enabled: boolean): Promise<null> {
  if (USE_GTM_MOCK) {
    basePriceVersions.forEach((item) => {
      if (enabled) {
        // 启用：当前版本启用，其余禁用
        item.enabled = item.id === id;
      } else if (item.id === id) {
        // 禁用：仅禁用当前版本
        item.enabled = false;
      }
    });
    return unwrap(mockSuccess(null));
  }
  return unwrap(gtmRequest<null>({ url: '/gtm/gtm-backed/base-price/toggle', method: 'post', data: { id, enabled } }));
}

/**
 * 删除底价版本
 * @param {string} id 版本 ID
 * @returns {Promise<null>} 结果
 */
export function deleteBasePriceApi(id: string): Promise<null> {
  if (USE_GTM_MOCK) {
    const index = basePriceVersions.findIndex((item) => item.id === id);
    if (index > -1) {
      basePriceVersions.splice(index, 1);
    }
    return unwrap(mockSuccess(null));
  }
  return unwrap(gtmRequest<null>({ url: '/gtm/gtm-backed/base-price/delete', method: 'post', data: { id } }));
}

/**
 * 下载底价版本文件
 * @param {string} id 版本 ID
 * @returns {Promise<Blob>} 文件
 */
export async function downloadBasePriceApi(id: string): Promise<Blob> {
  if (USE_GTM_MOCK) {
    await mockSuccess(null, 300);
    const content = `${BASE_PRICE_TEMPLATE_HEADERS.join(
      ',',
    )}\n电视,平板电视,海信,65E7Q,京东,4999,2026-09-09\n（${id} mock 数据）`;
    return new Blob([`\ufeff${content}`], { type: 'text/csv;charset=utf-8' });
  }
  const res = await gtmRequest<Blob>({
    url: '/gtm/gtm-backed/base-price/download',
    method: 'get',
    params: { id },
    responseType: 'blob',
  });
  return res as unknown as Blob;
}

/**
 * 获取巡检店铺名称下拉选项（V1.0 小版本新增，接口路径与入参待后端确认）
 * @param {{ keyword?: string; productGroup?: string; limit?: number }} params 查询条件
 * @returns {Promise<IOption[]>} 店铺选项（value 为店铺名称）
 */
export function getInspectionShopOptionsApi(
  params: { keyword?: string; productGroup?: string; limit?: number } = {},
): Promise<IOption[]> {
  if (USE_GTM_MOCK) {
    const names = demoShopNames(params.productGroup, params.keyword);
    return unwrap(mockSuccess<IOption[]>(names.map((name) => ({ label: name, value: name })), 200));
  }
  return unwrap(gtmRequest<string[]>({ url: `${INSPECTION_URL_PREFIX}/shop-options`, method: 'post', data: params })).then(
    (list) => (list || []).map((name) => ({ label: name, value: name })),
  );
}

// 导出时分页拉取的每页条数（后端仅支持 15 / 30 / 50）
const EXPORT_PAGE_SIZE = 50;

/**
 * 获取所选筛选范围内的全部巡检明细（导出明细用，逐页拉取，上限 EXPORT_MAX_ROWS）
 * @param {IInspectionFilter} filter 筛选条件
 * @returns {Promise<{ rows: IInspectionRow[]; truncated: boolean; total: number }>} 明细、是否超过单次上限（超过则不拉取明细）与命中总数
 */
export async function getInspectionExportRowsApi(
  filter: IInspectionFilter,
): Promise<{ rows: IInspectionRow[]; truncated: boolean; total: number }> {
  const query = buildInspectionQuery(filter);
  const rows: IInspectionRow[] = [];
  let total = 0;
  let pageNum = 1;
  do {
    const page = await unwrap(
      gtmRequest<IApiInspectionPage>({
        url: `${INSPECTION_URL_PREFIX}/page`,
        method: 'post',
        data: { ...query, page: pageNum, pageSize: EXPORT_PAGE_SIZE },
      }),
    );
    total = page.total;
    // 命中数超过单次导出上限：不再继续拉取，由页面提示缩小范围（PRD 5.1.4.4）
    if (total > EXPORT_MAX_ROWS) {
      return { rows: [], truncated: true, total };
    }
    rows.push(...(page.rows || []).map(mapInspectionRow));
    pageNum += 1;
    // 防止后端返回空页导致死循环
    if (!page.rows?.length) {
      break;
    }
  } while (rows.length < Math.min(total, EXPORT_MAX_ROWS));
  return { rows, truncated: false, total };
}

/**
 * 获取巡检颜色下拉选项（冰箱品类；V1.0 小版本新增，接口路径与入参待后端确认）
 * @param {{ productGroup?: string }} params 查询条件
 * @returns {Promise<string[]>} 颜色名称列表
 */
export function getInspectionColorOptionsApi(params: { productGroup?: string } = {}): Promise<string[]> {
  if (USE_GTM_MOCK) {
    return unwrap(mockSuccess<string[]>([...PRESET_FRIDGE_COLORS], 200));
  }
  return unwrap(gtmRequest<string[]>({ url: `${INSPECTION_URL_PREFIX}/color-options`, method: 'post', data: params }));
}
