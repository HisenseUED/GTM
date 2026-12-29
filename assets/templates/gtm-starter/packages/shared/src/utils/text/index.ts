import { getDictByKey } from '../../api/finance';

function isJSON(str: string): boolean {
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}
function arrayToMap<T extends { value: string; label: string }>(arr: T[]): Record<string, string> {
  return arr.reduce((acc, item) => {
    acc[item.value] = isJSON(item.label) ? JSON.parse(item.label) : item.label;
    return acc;
  }, {} as Record<string, string>);
}

const keys = [
  'serviceTitle',
  'dataRangeText',
  'dataRangeTime',
  'dateExplain',
  'dateExplainTable',
  'dataRangeMetrics',
  'dataRangeDimension',
  'dataSources',
  'fastAsk',
];

type TopicType = '1' | '2' | '3';
type DictItem = { value: string; label: string };
type DictData = Record<string, DictItem[]>;
interface DictResponse {
  data: DictData;
}
const dictPromise = getDictByKey({ keys })
  .then((res: DictResponse) => {
    console.log('getDictByKey', res);
    const dictMaps: Record<string, Record<string, string>> = {};
    // 确保res和res.data存在
    if (!res || !res.data || res.code !== 200) {
      return {};
    }
    keys.forEach((key) => {
      // 确保res.data[key]存在且是数组
      dictMaps[key] = arrayToMap(res.data[key] || []);
    });

    const textMap = {
      service: {
        title: dictMaps.serviceTitle,
        subTitle: {
          '1': '您可以问我利润收入、营销总额等数据问题',
          '2': '',
          '3': '您可以问我利润收入、营销总额等数据问题',
        },
      },
      dataRangeText: dictMaps.dataRangeText,
      dataRangeTime: dictMaps.dataRangeTime,
      dateExplain: {
        '1': dictMaps.dateExplain['1'],
        '2': dictMaps.dateExplain['2'],
        '3': dictMaps.dateExplain['3'],
        table: dictMaps.dateExplainTable,
      },
      dataRangeMetrics: dictMaps.dataRangeMetrics,
      dataRangeDimension: dictMaps.dataRangeDimension,
      dataSources: dictMaps.dataSources,
      fastAsk: dictMaps.fastAsk,
    };

    return {
      serviceTitle: textMap.service.title,
      serviceSubTitle: textMap.service.subTitle,
      dataRangeText: textMap.dataRangeText,
      dataRangeTime: textMap.dataRangeTime,
      dateExplain: textMap.dateExplain,
      dateExplainTable: textMap.dateExplain.table,
      dataRangeMetrics: textMap.dataRangeMetrics,
      dataRangeDimension: textMap.dataRangeDimension,
      dataSources: textMap.dataSources,
      fastAsk: textMap.fastAsk,
    };
  })
  .catch((error) => {
    console.error('获取字典数据失败:', error);
    // 错误时返回空对象
    return {};
  });

export default dictPromise;
