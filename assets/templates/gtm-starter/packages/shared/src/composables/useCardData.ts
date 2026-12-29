import { ref, computed } from 'vue';
import { removeLabelPrefix, getExplain, type ExplainPayload } from '@chatbi/shared/composables/useDataResolve';
import { DERIVATION_GROUP_RULES } from '@chatbi/shared/constants/enum';

/** 附加指标项 */
export interface AdditionalItem {
  label: string;
  title: string;
  value: string;
  trend: string;
}

/** 卡片数据源结构 */
export interface CardDataSource {
  title: string;
  total: string;
  unit: string;
  additional: AdditionalItem[];
}

/**
 * 指标卡数据逻辑 composable
 * 从 charts/Card.vue 抽取，供 web 端和移动端卡片组件共用
 *
 * @param rawData - str2Json 解析后的卡片数据（含 fields/rows/formatRows 等）
 * @param emit - 组件 emit 函数，用于触发 show-explain 事件
 */
export function useCardData(rawData: any, emit: (event: 'show-explain', payload: ExplainPayload) => void) {
  const dataSource = ref<Partial<CardDataSource>>({});

  if (rawData) {
    getData(rawData);
  }

  /** 主数据处理函数 */
  function getData(data: any) {
    const measureFields = data.fields?.filter((field: any) => field.role === 'measure') || [];
    if (measureFields.length === 0) return;

    // 处理第一个指标（标题 + 总值）
    const firstField = measureFields[0];
    const firstFieldIndex = data.fields.findIndex((field: any) => field === firstField);
    dataSource.value.title = firstField.alias;
    const numStr = (data.formatRows?.[0]?.[firstFieldIndex]) || null;
    const total = removeUnit('' + numStr);
    const suffix = numStr ? numStr.replace(total, '') : '';
    dataSource.value.total = (numStr && total) || '--';
    dataSource.value.unit = (numStr && suffix) || '';

    // 处理剩余指标，生成 additional 数组
    const additional = measureFields.slice(1).map((field: any) => {
      const fieldIndex = data.fields.findIndex((f: any) => f === field);
      const unit = (data.formatRows?.[0]?.[fieldIndex]) || null;
      const processedLabel = removeLabelPrefix(field.alias);
      return {
        label: processedLabel,
        title: field.alias,
        value: unit ? data.formatRows[0][fieldIndex] : '--',
        trend: getTrend(data, field, fieldIndex, unit),
      };
    });

    dataSource.value.additional = sortByLabel(additional);
  }

  /** 按关键词排序附加指标 */
  function sortByLabel(arr: AdditionalItem[]): AdditionalItem[] {
    const order = ['同期', '同比', '上期', '环比', '计划', '完成率'];
    return arr.slice().sort((a, b) => {
      const aIndex = order.findIndex((key) => a.label.includes(key));
      const bIndex = order.findIndex((key) => b.label.includes(key));
      return (aIndex === -1 ? order.length : aIndex) - (bIndex === -1 ? order.length : bIndex);
    });
  }

  /** 判断趋势方向 */
  function getTrend(data: any, field: any, fieldIndex: number, unit: string | null): string {
    const fuxiangIndex = [
      '研发费用率',
      '销售费用率,',
      '管理费用率',
      '期间费用率',
      '应收账款周转天数',
      '存货周转天数',
      '超期款_考核口径',
      '存货问题资金_考核口径',
    ];
    let trend = '';
    const aliasName = field?.alias;
    if (!aliasName) return '';

    const common = containsTargetValue(aliasName, ['实际', '计划', '同期', '上期']);
    if (common) {
      return 'no-arrow-color';
    }

    if (aliasName.includes('销售收入') && aliasName.includes('完成率')) {
      return data.rows[0][fieldIndex] > 1 ? 'up-no-arrow' : 'down-no-arrow';
    }

    const colorMesaure = containsTargetValue(aliasName, ['同比', '环比', '完成率']);
    if (colorMesaure) {
      const prefix = field.format?.prefix;
      if (!prefix) {
        if (aliasName.includes('同比') || aliasName.includes('环比')) {
          trend =
            data.formatRows[0][fieldIndex] == '--'
              ? ''
              : unit
              ? data.formatRows[0][fieldIndex][0] == '-'
                ? 'down'
                : 'up'
              : '';
        }
        if (aliasName.includes('完成率')) {
          trend = data.rows[0][fieldIndex] > 1 ? 'up-no-arrow' : 'down-no-arrow';
        }
      }
      if (containsTargetValue(prefix, ['减亏', '增利,', '增加', '上升', '改善'])) {
        trend = containsTargetValue(field.alias, fuxiangIndex) ? 'down' : 'up';
      }
      if (containsTargetValue(prefix, ['减利', '增亏', '减少', '下降', '恶化'])) {
        trend = containsTargetValue(field.alias, fuxiangIndex) ? 'up' : 'down';
      }
      if (prefix == '持平') {
        trend = 'flat';
      }
      return trend;
    }

    trend =
      data.formatRows[0][fieldIndex] == '--'
        ? ''
        : unit
        ? data.formatRows[0][fieldIndex][0] == '-'
          ? 'down'
          : ''
        : '';
    return trend;
  }

  /** 判断字符串是否包含目标值列表中的任一项 */
  function containsTargetValue(str: string | undefined, targetValues: string[]): boolean {
    if (!str) return false;
    return targetValues.some((value) => str.includes(value));
  }

  /** 分组附加指标数据 */
  function groupAdditionalData(additional: AdditionalItem[] | undefined): AdditionalItem[][] {
    if (!additional || !Array.isArray(additional)) return [];
    const remaining = [...additional];
    const groups: AdditionalItem[][] = [];

    DERIVATION_GROUP_RULES.forEach((rule) => {
      const group: AdditionalItem[] = [];
      rule.forEach((label) => {
        const index = remaining.findIndex((item) => item.label === label);
        if (index !== -1) {
          group.push(remaining.splice(index, 1)[0]);
        }
      });
      if (group.length === rule.length) {
        groups.push(group);
      }
    });

    remaining.forEach((item) => {
      groups.push([item]);
    });
    return groups;
  }

  /** 计算分组后的数据 */
  const groupedAdditional = computed(() => {
    return groupAdditionalData(dataSource.value.additional || []);
  });

  /** 去除数值中的单位后缀 */
  function removeUnit(str: string): string {
    // 完全避免正则，循环提取开头的数字部分（含逗号、小数点）
    let end = 0;
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if ((c >= '0' && c <= '9') || c === ',' || c === '.') {
        end = i + 1;
      } else {
        break;
      }
    }
    const numPart = str.slice(0, end);
    // 使用 split/join 替代 replace 正则，彻底消除正则使用
    return numPart ? numPart.split('%').join('') : str.split('%').join('');
  }

  /** 分离数字前缀，返回 [前缀, 数值] */
  function splitNumberPrefix(item: AdditionalItem): [string, string] {
    const str = item.value;
    // 完全避免正则，使用循环查找第一个数字位置，彻底消除 S5852 回溯风险
    let digitStart = -1;
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (c >= '0' && c <= '9') {
        digitStart = i;
        break;
      }
    }
    if (digitStart === -1) {
      return ['', str];
    }

    const unit = str.slice(0, digitStart);
    let value = str.slice(digitStart);
    if (item.trend === 'up') {
      value = '+' + value;
    } else if (item.trend === 'down') {
      value = '-' + value;
    }
    return [unit, value];
  }

  /** 显示标题解释 */
  const showTitleExplain = () => {
    if (dataSource.value.title) {
      const [title, content] = getExplain(dataSource.value.title, 0);
      emit('show-explain', { title, content });
    }
  };

  /** 显示指标项解释 */
  const showItemExplain = (item: AdditionalItem, type: number) => {
    const [title, content] = getExplain(item.title, type);
    emit('show-explain', { title, content });
  };

  return {
    dataSource,
    groupedAdditional,
    splitNumberPrefix,
    showTitleExplain,
    showItemExplain,
  };
}
