/**
 * 图表数据处理工具函数
 * 抽取自 dataUtil.ts 中与图表渲染相关的方法：图表数据格式化、dataset 构建、
 * 图表类型判断、图表高度计算、dataZoom 范围计算等
 */
import { CHART_TYPE } from '@chatbi/shared/constants/enum';
import cloneDeep from 'lodash/cloneDeep';

// ========================
// 类型定义
// ========================

/** 图表字段配置（与 data 每一列一一对应） */
export interface Field {
  alias: string;
  role: string;
  type?: string;
  format?: {
    dateFormat?: string;
    suffix?: string;
    formattedSuffix?: string;
  };
}

/** 图表系列项 */
interface BaseSeries {
  name: string;
  suffix: string;
}

/** dataZoom 定位结果：百分比模式或索引模式 */
export interface ZoomRange {
  /** 百分比模式（PC / line 图表） */
  start?: number;
  end?: number;
  /** 索引模式（移动端 bar/h-bar，精确控制可见数量） */
  startValue?: number;
  endValue?: number;
}

// ========================
// 图表数据格式化
// ========================

/**
 * 统一格式化图表数据和字段单位（处理单位换算、数值格式化）
 * @param fields 字段配置（与data列一一对应）
 * @param data 原始二维数组数据
 * @returns { formattedData: Number | String[][], formattedFields: Field[] } 处理后的数据和字段
 */
export function formatdataTofixed(
  fields: Array<Field>,
  data: any[][],
): { formattedData: any[][]; formattedFields: Field[] } {
  // 深拷贝fields避免修改原数据
  const formattedFields = cloneDeep(fields);
  // 深拷贝data作为格式化后的基础数据
  const formattedData = cloneDeep(data);

  // 步骤1：按单位分组，收集每个单位对应的字段索引和数据
  const unitGroups: Record<string, { fieldIndexes: number[]; values: number[] }> = {};

  // 遍历所有字段，筛选出measure类型（指标字段），维度字段（如日期）不处理
  fields.forEach((field, fieldIndex) => {
    if (field.role !== 'measure') return; // 跳过维度字段

    // 获取原始单位，无format或suffix时记为空字符串
    const originalSuffix = field.format?.suffix || '';
    if (!unitGroups[originalSuffix]) {
      unitGroups[originalSuffix] = { fieldIndexes: [], values: [] };
    }
    unitGroups[originalSuffix].fieldIndexes.push(fieldIndex);

    // 收集该字段下的所有有效数值（排除空字符串、null、undefined）
    data.forEach((row) => {
      const value = row[fieldIndex];
      if (value !== '' && value !== null && value !== undefined && !isNaN(Number(value))) {
        unitGroups[originalSuffix].values.push(Number(value));
      }
    });
  });

  // 步骤2：处理每个单位组的数据和字段
  Object.entries(unitGroups).forEach(([originalSuffix, group]) => {
    const { fieldIndexes, values } = group;
    if (values.length === 0) return; // 无有效数据，跳过处理

    // 找到该组最小数值
    const minVal = Math.min(...values);
    let newSuffix = originalSuffix;
    let conversionFactor = 1; // 数值换算系数
    // 规则1：处理人民币分,元单位
    const CURRENCY_KEYWORDS = ['人民币'];
    const UNIT_KEYWORDS = ['分', '元'];
    const hasValidUnit = UNIT_KEYWORDS.some((keyword) => originalSuffix.includes(keyword));
    const hasCurrency = CURRENCY_KEYWORDS.some((keyword) => originalSuffix.includes(keyword));
    const isValid = hasValidUnit && hasCurrency;
    if (isValid) {
      // 分转元：所有数据除以100
      conversionFactor = originalSuffix.includes('分') ? 100 : 1;
      // 处理浮点数精度问题
      const minValYuan = Number((minVal / conversionFactor).toFixed(4)); // 最小数值转元后的值，保留4位小数
      // 元转万/亿
      const result = calculateUnitConversion(minValYuan, '元');
      conversionFactor *= result.factor;
      newSuffix = result.suffix;
    }
    // 规则2：处理百分比/百分位单位
    else if (originalSuffix.includes('百分位') || originalSuffix.includes('%')) {
      // 数值乘以100，单位统一为%
      conversionFactor = 1 / 100;
      newSuffix = '%';
    }
    // 规则3：其他单位或无单位
    else {
      // 基于最小值判断是否转万/亿
      const result = calculateUnitConversion(minVal, originalSuffix);
      conversionFactor = result.factor;
      newSuffix = result.suffix;
    }

    // 步骤3：应用换算规则到data和fields
    // 更新字段的格式化单位
    fieldIndexes.forEach((fieldIndex) => {
      if (!formattedFields[fieldIndex].format) {
        formattedFields[fieldIndex].format = {};
      }
      formattedFields[fieldIndex].format.formattedSuffix = newSuffix;
    });

    // 更新数据：换算数值并保留两位小数
    formattedData.forEach((row) => {
      fieldIndexes.forEach((fieldIndex) => {
        let value = row[fieldIndex];
        // 空值处理（如示例中的""）：百分比单位保留空值但单位已转%，其他保留原值
        if (value === '' || value === null || value === undefined) return;

        // 转换为数值并换算
        let numValue = Number(value);
        numValue = numValue / conversionFactor;
        // 保留两位小数（四舍五入）
        row[fieldIndex] = parseFloat(numValue.toFixed(2));
      });
    });
  });

  return { formattedData, formattedFields };
}

/**
 * 计算单位换算
 * @param value 数值
 * @param baseSuffix 基础后缀
 * @returns { factor: number, suffix: string } 换算系数和新后缀
 */
function calculateUnitConversion(value: number, baseSuffix: string): { factor: number; suffix: string } {
  let factor = 1;
  let suffix = baseSuffix;
  const absValue = Math.abs(value);
  if (absValue >= 100000000) {
    // 超过1亿
    factor = 100000000;
    suffix = `亿${baseSuffix || ''}`;
  } else if (absValue >= 10000) {
    // 超过1万
    factor = 10000;
    suffix = `万${baseSuffix || ''}`;
  }
  return { factor, suffix };
}

// ========================
// 图表数据解析
// ========================

/**
 * 处理 ECharts 图表数据，输出二维数组格式的 dataset（高性能、易理解）
 * @param fields 字段配置数组，包含维度(dimension)和指标(measure)
 * @param data 原始数据数组，二维数组格式
 * @returns dataset ECharts 可用的二维数组数据集
 * @returns seriesMeasures ECharts 系列数据集
 */
export function getChartData(
  fields: Array<Field>,
  data: any[][],
  chartType: string,
): [(string | number)[][], Array<BaseSeries>] {
  // 空数据直接返回空数组，避免后续处理报错
  if (!data.length || !fields.length) return [[], []];

  // 1. 分离维度/指标字段，缓存索引（提升性能，避免重复查找）
  const dimensionFields = fields.filter((f) => f.role === 'dimension');
  const measureFields = fields.filter((f) => f.role === 'measure');
  const dimensionIndexes = dimensionFields.map((f) => fields.findIndex((item) => item.alias === f.alias));
  const measureIndexes = measureFields.map((f) => fields.findIndex((item) => item.alias === f.alias));
  let seriesMeasures: BaseSeries[] = [];
  // 2. 分析每个维度的枚举值数量（用Set高效去重，时间复杂度O(n)）
  const dimensionValueStats = dimensionFields.map((field, idx) => {
    const dimIndex = dimensionIndexes[idx];
    const uniqueValues = new Set(data.map((row) => row[dimIndex]));
    return {
      alias: field.alias,
      index: dimIndex,
      uniqueCount: uniqueValues.size,
      uniqueValues: Array.from(uniqueValues),
    };
  });

  // 3. 筛选出枚举值数量>1的有效维度
  const effectiveDims = dimensionValueStats.filter((dim) => dim.uniqueCount > 1);

  // 4. 分场景处理数据
  let dataset: any[][] = [];
  // 场景1：单维度/多维度但有效维度≤1（以主维度为类目轴，指标为系列）
  if (effectiveDims.length <= 1) {
    // 确定主维度（优先有效维度，无则取第一个维度）
    const mainDim =
      effectiveDims[0] || (chartType === 'top' ? dimensionValueStats.slice(-1)[0] : dimensionValueStats[0]); //排名问题，取第最后一个维度
    // 构建表头：主维度别名 + 所有指标别名
    const header = [mainDim.alias, ...measureFields.map((f) => f.alias)];
    dataset.push(header);

    // 处理数据行：主维度值 + 所有指标值
    data.forEach((row) => {
      const dataRow = [row[mainDim.index]];
      measureIndexes.forEach((idx) => dataRow.push(row[idx]));
      dataset.push(dataRow);
    });
    seriesMeasures = measureFields.map((f) => {
      return {
        name: f.alias,
        suffix: f.format?.formattedSuffix || '',
      };
    });
  }

  // 场景2：双有效维度 + 单指标（以第一个有效维度为类目轴，第二个为系列分组）
  else if (effectiveDims.length === 2 && measureFields.length === 1) {
    const [categoryDim, seriesDim] = effectiveDims; // 类目轴维度、系列分组维度
    const measureIndex = measureIndexes[0]; // 唯一指标的索引
    const seriesValues = seriesDim.uniqueValues; // 系列分组的所有唯一值（如腾讯、爱奇艺）

    // 构建表头：类目轴别名 + 所有系列值
    const header = [categoryDim.alias, ...seriesValues];
    dataset.push(header);

    // 用Map分组聚合数据（O(n)复杂度，避免嵌套循环）
    const groupedMap = new Map<string, Record<string, any>>();
    data.forEach((row) => {
      const categoryVal = row[categoryDim.index]; // 类目值（如2025-08-01）
      const seriesVal = row[seriesDim.index]; // 系列值（如腾讯）
      const measureVal = row[measureIndex]; // 指标值（如4.12）

      // 初始化分组项：类目值为key，值为{类目值: xxx, 系列1: undefined, 系列2: undefined...}
      if (!groupedMap.has(categoryVal)) {
        const initObj: Record<string, any> = { [categoryDim.alias]: categoryVal };
        seriesValues.forEach((val) => (initObj[val] = undefined));
        groupedMap.set(categoryVal, initObj);
      }

      // 赋值当前系列的指标值
      const groupItem = groupedMap.get(categoryVal)!;
      groupItem[seriesVal] = measureVal;
    });

    // 将Map转换为数据行（按系列顺序排列值）
    groupedMap.forEach((item) => {
      const dataRow = [item[categoryDim.alias]];
      seriesValues.forEach((val) => dataRow.push(item[val]));
      dataset.push(dataRow);
    });
    seriesMeasures =
      dataset.length > 0 && dataset[0].length > 1
        ? dataset[0].slice(1).map((item) => {
            return {
              name: item,
              suffix: measureFields.length ? measureFields[0].format?.formattedSuffix || '' : '',
            };
          })
        : [];
  }
  return [dataset, seriesMeasures];
}

/**
 * 获取默认展示的系列
 * 输入 dimens 维度数组
 */
export function getSelected(dimens: (string | number)[]) {
  if (!dimens) return null;
  let selected: any = {};
  for (let i = 1; i < dimens.length; i++) {
    if (i === 1) {
      selected[dimens[1]] = true;
    } else {
      selected[dimens[i]] = false;
    }
  }
  return selected;
}

// 获取数据坐标轴索引
export function getYAxisIndex(item: Field, uniq_units: string[]) {
  let yAxisIndex: number = 0;
  if (uniq_units.length > 1 && item.format?.suffix === uniq_units[1]) {
    yAxisIndex = 1;
  }
  return yAxisIndex;
}

// 获取饼图数据，渲染实际（没有实际值则饼图切换按钮置灰）
// 没有实际值，则为多系列单指标（实际值）
export function getPieData(dataset) {
  if (dataset.length === 0) return [];
  if (dataset[0].length < 2) return [];
  let index = dataset[0].findIndex((item) => item.includes('实际值')); //多指标,渲染实际值
  if (index === -1) {
    index = 1;
  } //多系列单指标，渲染第一个系列的数据
  return dataset.map((row) => {
    return [row[0], row[index]];
  });
}

// ========================
// 图表类型判断
// ========================

// 图表类型判断相关函数
export function computeChartType(data) {
  let type = data.chartType || CHART_TYPE.TABLE;
  if (data?.chartType === CHART_TYPE.TOP) {
    type = CHART_TYPE.H_BAR; //类型是top,展示横向柱图
  } else if (data.rows.length === 1) {
    if (data?.chartType === CHART_TYPE.LINE && data.dimensions.length) {
      type = CHART_TYPE.LINE; //趋势图只有一行，展示line
    } else {
      type = CHART_TYPE.CARD; //row只有一行，展示指标卡
    }
  } else {
    if (data?.chartType === CHART_TYPE.TOP) {
      type = CHART_TYPE.TABLE; //类型是top1的,都展示表格
    } else {
      type = data?.chartType;
    }
  }
  return type;
}

// 检查是否是图表类型
export function isChart(type: string) {
  return [CHART_TYPE.BAR, CHART_TYPE.H_BAR, CHART_TYPE.LINE, CHART_TYPE.PIE].includes(type);
}

// 检查是否能够展示为图表
export function chartShowCheck(data, dimensions: any, measures: any) {
  let temp: Map<any, any> = new Map();
  let type: string = '';
  let chartShowFlag: boolean = true; //初始化默认是可以展示图表的
  if (!measures.length) {
    chartShowFlag = false; //没有指标，不展示图表
  }

  if (!dimensions.length) {
    chartShowFlag = false; //没有维度，不展示图表
  }
  dimensions.forEach((dim, dimIndex) => {
    temp[dim.alias] = [];
    data?.formatNumRows?.forEach((row, rowIndex) => {
      temp[dim.alias].push(row[dimIndex]);
    });
    temp[dim.alias] = [...new Set(temp[dim.alias])];
  });
  const eachDimenNum = Object.values(temp).map((arr) => arr.length);
  const count = eachDimenNum.filter((item) => item > 1).length; // 数量超过1的维度的个数
  if (measures.length > 1) {
    //多指标，多维度，除了第一个维度（category),不能有任何维度的数量超过1，否则展示表格，不能展示图表
    if (count > 1) {
      type = CHART_TYPE.TABLE;
      chartShowFlag = false;
    }
  }
  //单指标多维度，最多只能有2个维度的数量超过1，否则展示表格，不能展示图表
  if (measures.length === 1) {
    if (count > 2) {
      type = CHART_TYPE.TABLE;
      chartShowFlag = false;
    }
  }
  return chartShowFlag;
}

/**
 * 判断数据是否可以展示为饼图
 * @param {Object} data - 包含fields和rows的数据源对象
 * @returns {boolean} - true表示可以展示为饼图，false表示不可以
 */
export function pieShowCheck(fields: Field[], rows: String | Number[][]) {
  if (fields.length === 0 || rows.length === 0) return false;
  // 步骤1：查找alias中包含"实际值"的字段索引
  const targetIndex = fields.findIndex((field) => (field.alias || '').includes('实际值'));

  // 未找到包含"实际值"的字段，直接返回false
  if (targetIndex === -1) {
    return false;
  }

  // 步骤2：检查该列所有数据是否无负值
  return (
    Array.isArray(rows) &&
    rows.every(
      (row) =>
        row.length > targetIndex &&
        typeof row[targetIndex] === 'number' &&
        !isNaN(row[targetIndex]) &&
        row[targetIndex] >= 0,
    )
  );
}

// ========================
// 图表高度与 dataZoom
// ========================

/** 移动端 bar/h-bar 索引模式 dataZoom 默认可见类别数 */
const MOBILE_VISIBLE_CATEGORY_COUNT = 5;

/** PC 端 bar/h-bar 默认可见类别数：超过此值时 dataZoom 限制窗口为前 30 个类别，柱宽统一为 30 天时的基准 */
export const PC_DEFAULT_VISIBLE_CATEGORY_COUNT = 30;

/** 根据数据量和平台计算 dataZoom 范围 */
export function getZoomEnd(chartType: string, dataset: (string | number)[][], platform?: 'pc' | 'mobile'): ZoomRange {
  if (!dataset.length) return { start: 0, end: 100 };
  const dataCount = dataset.length - 1;
  const measureCount = dataset[0].length - 1;
  if (dataCount <= 0 || measureCount <= 0) return { start: 0, end: 100 };

  // bar/h-bar：移动端用索引模式精确显示前 5 个类别，PC 端超过 30 天限制窗口
  if (chartType === 'bar' || chartType === 'h-bar') {
    if (platform === 'mobile') {
      // endValue 是窗口末端的数据索引，最大不超过最后一个数据索引 dataCount - 1，避免窗口越界出现空行
      return { startValue: 0, endValue: Math.min(MOBILE_VISIBLE_CATEGORY_COUNT - 1, dataCount - 1) };
    }
    // PC 端：数据量超过默认可见类别数时，限制窗口展示前 30 个类别（横向滑动查看更多）
    if (dataCount > PC_DEFAULT_VISIBLE_CATEGORY_COUNT) {
      const end = ((PC_DEFAULT_VISIBLE_CATEGORY_COUNT - 1) / (dataCount - 1)) * 100;
      return { start: 0, end };
    }
    return { start: 0, end: 100 };
  }

  // line 默认展示天数由数据量动态计算（百分比模式）
  const zoomEnd = 3000 / (dataCount * measureCount) || 100;
  return { start: 0, end: Math.min(zoomEnd, 100) };
}

/** h-bar 图表固定高度（px）：PC 端通过滚动条浏览全量数据，移动端通过 dataZoom 纵向滑动查看更多 */
const HBAR_CHART_HEIGHT_PC = 800;
const HBAR_CHART_HEIGHT_MOBILE = 320;

// 根据数据获取图表的高度
export function setChartHeight(type: string, data: (string | number)[][], platform: 'pc' | 'mobile' = 'pc') {
  let chartHeight = `${HBAR_CHART_HEIGHT_MOBILE}px`;
  if (type === 'bar' || type === 'line') {
    // 柱状图和折线图高度 320px
    chartHeight = `${HBAR_CHART_HEIGHT_MOBILE}px`;
  } else if (type === 'pie') {
    // 饼图高度 256px
    chartHeight = '256px';
  } else if (type === 'h-bar') {
    if (platform === 'mobile') {
      // 移动端 h-bar 固定高度 320px，通过 dataZoom 纵向滑动查看更多
      chartHeight = `${HBAR_CHART_HEIGHT_MOBILE}px`;
    } else {
      // PC 端 h-bar 固定高度 800px，通过滚动条浏览全量数据
      chartHeight = `${HBAR_CHART_HEIGHT_PC}px`;
    }
  }
  return chartHeight;
}
