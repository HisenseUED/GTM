/*
 * @Description: 文件库（演示）：个人上传的 xlsx / csv，本地存储，最多保留最新 10 个；
 *   单文件 ≤ 20MB，单次最多 3 个
 */
import { computed, ref } from 'vue';
import type { IGtmFile, IGtmFileBrief } from '../types/gtm-files';

/** 文件库上限 */
export const FILE_LIB_MAX = 10;
/** 单次上传 / 单条消息最多文件数 */
export const FILE_UPLOAD_MAX = 3;
/** 单文件大小上限 */
export const FILE_SIZE_MAX = 20 * 1024 * 1024;
/** 支持的扩展名 */
export const FILE_ACCEPT = ['.xlsx', '.csv'];
/** 提示文案 */
export const FILE_TIPS = {
  size: '上传不能超过 20MB 文件',
  type: '仅支持xlsx、csv格式文件',
  count: `单次最多上传${FILE_UPLOAD_MAX}个文件，请先移除一个文件后再上传`,
  libFull: `文件库最多保留 ${FILE_LIB_MAX} 个最新文件，超出将自动删除最旧文件`,
};

const STORAGE_KEY = 'gtm-file-library-v2';
const DAY = 24 * 3600 * 1000;

/**
 * 演示种子文件
 * @returns {IGtmFile[]} 种子
 */
function seedFiles(): IGtmFile[] {
  const now = Date.now();
  return [
    {
      id: 'seed-1',
      name: '竞品价格明细_2026Q2.xlsx',
      size: 1.2 * 1024 * 1024,
      uploadedAt: now - 2 * 3600 * 1000,
      sheet: 'Sheet1',
      columns: ['日期', '品牌', '型号', '渠道', '到手价', '销量'],
      rows: [
        ['2026-04-01', 'TCL', '65Q9L', '京东', '4299', '1280'],
        ['2026-04-01', '海信', '65E7Q', '京东', '3999', '1560'],
        ['2026-04-01', '小米', 'S Pro 65', '天猫', '4199', '980'],
        ['2026-04-02', '创维', '65A5D', '拼多多', '3699', '720'],
        ['2026-04-02', '华为', '智慧屏 V5', '天猫', '4999', '410'],
      ],
      rowCount: 3860,
    },
    {
      id: 'seed-2',
      name: '渠道销量汇总.csv',
      size: 286 * 1024,
      uploadedAt: now - DAY,
      sheet: '—',
      columns: ['月份', '渠道', '品类', '销量', '销额'],
      rows: [
        ['2026-03', '京东', '电视', '52000', '2.1亿'],
        ['2026-03', '天猫', '电视', '48000', '1.9亿'],
        ['2026-03', '线下', '电视', '31000', '1.4亿'],
        ['2026-04', '京东', '电视', '55000', '2.2亿'],
        ['2026-04', '天猫', '电视', '50500', '2.0亿'],
      ],
      rowCount: 612,
    },
    {
      id: 'seed-3',
      name: '促销活动排期.xlsx',
      size: 468 * 1024,
      uploadedAt: now - 3 * DAY,
      sheet: '排期',
      columns: ['活动名称', '开始日期', '结束日期', '渠道', '补贴力度'],
      rows: [
        ['618 预热', '2026-05-20', '2026-06-17', '京东', '满 3000 减 300'],
        ['618 大促', '2026-06-18', '2026-06-18', '天猫', '直降 500'],
        ['周末秒杀', '2026-05-30', '2026-05-31', '拼多多', '百亿补贴'],
        ['以旧换新', '2026-04-01', '2026-06-30', '全渠道', '国补 15%'],
        ['新品首发', '2026-05-08', '2026-05-15', '官网', '赠音响'],
      ],
      rowCount: 48,
    },
    {
      id: 'seed-4',
      name: '重点产品底价清单_12月.xlsx',
      size: 356 * 1024,
      uploadedAt: now - 5 * DAY,
      sheet: '底价',
      columns: ['品类', '品牌', '型号', '月度底价', '生效月份'],
      rows: [
        ['电视', '海信', '65E7Q', '3499', '2026-12'],
        ['电视', '海信', '75E8N', '5299', '2026-12'],
        ['冰箱', '海信', 'BCD-521WSPZM', '3899', '2026-12'],
        ['空调', '海信', 'KFR-35GW', '2299', '2026-12'],
        ['洗衣机', '海信', 'XQG100', '1999', '2026-12'],
      ],
      rowCount: 126,
    },
    {
      id: 'seed-5',
      name: '电商平台价格截图索引.csv',
      size: 912 * 1024,
      uploadedAt: now - 6 * DAY,
      sheet: '—',
      columns: ['日期', '平台', '店铺', '型号', '到手价', '截图链接'],
      rows: [
        ['2026-12-18', '京东', '海信官方旗舰店', '65E7Q', '3699', 'https://img.example.com/jd-001.png'],
        ['2026-12-18', '天猫', 'TCL官方旗舰店', '65Q9L', '4199', 'https://img.example.com/tm-002.png'],
        ['2026-12-18', '拼多多', '小米官方店', 'S Pro 65', '3999', 'https://img.example.com/pdd-003.png'],
        ['2026-12-19', '抖音', '创维官方旗舰店', '65A5D', '3599', 'https://img.example.com/dy-004.png'],
        ['2026-12-19', '京东', '华为智选', '智慧屏 V5', '4899', 'https://img.example.com/jd-005.png'],
      ],
      rowCount: 5420,
    },
    {
      id: 'seed-6',
      name: '冰箱品类竞品对标表.xlsx',
      size: 724 * 1024,
      uploadedAt: now - 8 * DAY,
      sheet: '对标',
      columns: ['我品型号', '竞品品牌', '竞品型号', '容量(L)', '能效', '到手价'],
      rows: [
        ['BCD-521WSPZM', '美的', 'BCD-525WKPZM', '525', '一级', '3799'],
        ['BCD-521WSPZM', '海尔', 'BCD-509WGHTD', '509', '一级', '4299'],
        ['BCD-632WFK', '西门子', 'KA92NV', '592', '一级', '6999'],
        ['BCD-470WTDGVBPI', '容声', 'BCD-502WD', '502', '一级', '3299'],
        ['BCD-470WTDGVBPI', '格力', 'BCD-480', '480', '二级', '2899'],
      ],
      rowCount: 214,
    },
    {
      id: 'seed-7',
      name: '近30天分渠道销量.xlsx',
      size: 1.8 * 1024 * 1024,
      uploadedAt: now - 10 * DAY,
      sheet: '销量',
      columns: ['日期', '渠道', '品类', '品牌', '销量', '销售额'],
      rows: [
        ['2026-11-24', '京东', '电视', '海信', '8200', '3120万'],
        ['2026-11-24', '天猫', '电视', '海信', '7600', '2890万'],
        ['2026-11-24', '京东', '电视', 'TCL', '6900', '2650万'],
        ['2026-11-25', '天猫', '冰箱', '海信', '3100', '1210万'],
        ['2026-11-25', '线下', '空调', '海信', '2800', '860万'],
      ],
      rowCount: 9873,
    },
    {
      id: 'seed-8',
      name: '价格异常处理记录.csv',
      size: 138 * 1024,
      uploadedAt: now - 12 * DAY,
      sheet: '—',
      columns: ['SKU', '渠道', '异常等级', '到手价', '月度底价', '处理状态'],
      rows: [
        ['65E7Q-JD-01', '京东', '严重', '3199', '3499', '已整改'],
        ['75E8N-TM-02', '天猫', '一般', '5199', '5299', '处理中'],
        ['KFR-35GW-PDD', '拼多多', '严重', '1999', '2299', '待处理'],
        ['XQG100-DY-01', '抖音', '一般', '1949', '1999', '已整改'],
        ['BCD-521-JD-03', '京东', '严重', '3599', '3899', '处理中'],
      ],
      rowCount: 87,
    },
    {
      id: 'seed-9',
      name: '竞品新品清单_Q4.xlsx',
      size: 530 * 1024,
      uploadedAt: now - 14 * DAY,
      sheet: '新品',
      columns: ['上市日期', '品牌', '型号', '品类', '首发价', '对我品影响'],
      rows: [
        ['2026-12-02', '美的', 'BCD-525WKPZM', '冰箱', '3799', '高'],
        ['2026-12-05', 'TCL', '75Q10L', '电视', '5499', '高'],
        ['2026-12-08', '小米', 'S Pro 85', '电视', '6999', '中'],
        ['2026-12-10', '海尔', 'EG100HB', '洗衣机', '2699', '低'],
        ['2026-12-12', '格力', 'KFR-26GW', '空调', '1999', '中'],
      ],
      rowCount: 63,
    },
  ];
}

/**
 * 读取本地文件库
 * @returns {IGtmFile[]} 文件列表（新→旧）
 */
function load(): IGtmFile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as IGtmFile[];
    }
  } catch (error) {
    // 本地数据损坏时回退到种子
  }
  return seedFiles();
}

// 文件库（新→旧）
const files = ref<IGtmFile[]>(load());

/**
 * 持久化
 */
function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(files.value));
  } catch (error) {
    // 本地存储不可用时仅保留内存数据
  }
}

/**
 * 解析 CSV 首部（演示：仅取表头与前 5 行）
 * @param {string} text 文本
 * @returns {{ columns: string[]; rows: string[][]; rowCount: number }} 结果
 */
function parseCsv(text: string): { columns: string[]; rows: string[][]; rowCount: number } {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  const split = (line: string): string[] => line.split(',').map((cell) => cell.trim().replace(/^"|"$/g, ''));
  return {
    columns: lines[0] ? split(lines[0]) : [],
    rows: lines.slice(1, 6).map(split),
    rowCount: Math.max(lines.length - 1, 0),
  };
}

/**
 * 校验文件
 * @param {File} file 文件
 * @returns {string} 错误文案，空串为通过
 */
export function validateFile(file: File): string {
  const lower = file.name.toLowerCase();
  if (!FILE_ACCEPT.some((ext) => lower.endsWith(ext))) {
    return FILE_TIPS.type;
  }
  if (file.size > FILE_SIZE_MAX) {
    return FILE_TIPS.size;
  }
  return '';
}

/**
 * 文件库
 * @returns {object} 文件列表与操作
 */
export function useGtmFiles() {
  const list = computed(() => files.value);
  /**
   * 上传文件到文件库（超过 10 个自动删除最旧）
   * @param {File[]} input 已通过校验的文件
   * @returns {Promise<IGtmFile[]>} 新增的文件
   */
  async function addFiles(input: File[]): Promise<IGtmFile[]> {
    const added: IGtmFile[] = [];
    for (const file of input) {
      const isCsv = file.name.toLowerCase().endsWith('.csv');
      let parsed = { columns: ['列A', '列B', '列C'], rows: [] as string[][], rowCount: 0 };
      if (isCsv && file.size < 5 * 1024 * 1024) {
        parsed = parseCsv(await file.text());
      }
      added.push({
        id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        size: file.size,
        uploadedAt: Date.now(),
        sheet: isCsv ? '—' : 'Sheet1',
        ...parsed,
      });
    }
    files.value = [...added.reverse(), ...files.value].slice(0, FILE_LIB_MAX);
    persist();
    return added;
  }
  /**
   * 删除文件
   * @param {string} id 文件 ID
   */
  function removeFile(id: string): void {
    files.value = files.value.filter((item) => item.id !== id);
    persist();
  }
  return { list, addFiles, removeFile };
}

/**
 * 文件大小展示
 * @param {number} size 字节
 * @returns {string} 如 1.2 MB
 */
export function formatFileSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${(size / 1024 / 1024).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

/**
 * 文件库文件 → 消息展示用摘要
 * @param {IGtmFile} file 文件
 * @returns {IGtmFileBrief} 摘要
 */
export function toFileBrief(file: IGtmFile): IGtmFileBrief {
  return {
    id: file.id,
    name: file.name,
    typeLabel: (file.name.split('.').pop() || 'FILE').toUpperCase(),
    sizeLabel: formatFileSize(file.size),
  };
}

/**
 * 按前几行样例推断列类型（number / date / string）
 * @param {IGtmFile} file 文件
 * @param {number} index 列下标
 * @returns {'number' | 'date' | 'string'} 类型
 */
export function inferColumnType(file: IGtmFile, index: number): 'number' | 'date' | 'string' {
  const values = file.rows.map((row) => String(row[index] ?? '').trim()).filter(Boolean);
  if (!values.length) {
    return 'string';
  }
  if (values.every((value) => /^\d{4}[-/]\d{1,2}([-/]\d{1,2})?$/.test(value))) {
    return 'date';
  }
  return values.every((value) => /^-?[\d,]+(\.\d+)?%?$/.test(value)) ? 'number' : 'string';
}

/**
 * 样例值：取前 3 个不重复的非空值，用 / 连接
 * @param {IGtmFile} file 文件
 * @param {number} index 列下标
 * @returns {string} 样例值
 */
export function sampleOfColumn(file: IGtmFile, index: number): string {
  const values = file.rows.map((row) => String(row[index] ?? '').trim()).filter(Boolean);
  const unique = Array.from(new Set(values)).slice(0, 3);
  return unique.length ? unique.join(' / ') : '—';
}

/**
 * 文件扩展名（大写）
 * @param {string} name 文件名
 * @returns {string} 如 XLSX
 */
export function fileExtOf(name: string): string {
  return (name.split('.').pop() || '').toUpperCase();
}

/**
 * 上传时间展示
 * @param {number} time 时间戳
 * @returns {string} yyyy-MM-dd HH:mm
 */
export function formatFileTime(time: number): string {
  const date = new Date(time);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
