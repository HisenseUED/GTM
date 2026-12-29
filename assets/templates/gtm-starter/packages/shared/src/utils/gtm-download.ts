/*
 * @Description: 浏览器文件下载工具
 */
import dayjs from 'dayjs';

/**
 * 触发 Blob 下载
 * @param {Blob} blob 文件内容
 * @param {string} fileName 文件名（含扩展名）
 */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 导出报告默认报告名（PRD V1.1）：GTM + 模块名 + _YYMMDD，如「GTM每日重点工作_261222」
 * @param {string} moduleName 模块名称
 * @returns {string} 报告名
 */
export function buildReportFileName(moduleName: string): string {
  return `GTM${moduleName}_${dayjs().format('YYMMDD')}`;
}

/**
 * 给异步任务加超时：超时后以 Error('timeout') 拒绝
 * @param {Promise<T>} task 任务
 * @param {number} ms 超时毫秒
 * @returns {Promise<T>} 结果
 */
export function withTimeout<T>(task: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([task, timeout]).finally(() => {
    if (timer) {
      clearTimeout(timer);
    }
  });
}
