/*
 * @Description: 对话图片上传（PRD 5.1.3.16）：支持 jpg / png / webp，一次对话最多 10 张，
 *   单张 ≤ 10MB，单轮总大小 ≤ 40MB；图片仅当前会话有效，不入文件库，与表格文件数量互不占用
 */
import type { IGtmFileBrief } from '../types/gtm-files';
import { formatFileSize } from './gtm-files';

/** 图片最多张数 */
export const IMAGE_MAX_COUNT = 10;
/** 单张大小上限 */
export const IMAGE_MAX_SIZE = 10 * 1024 * 1024;
/** 单轮总大小上限 */
export const IMAGE_TOTAL_MAX = 40 * 1024 * 1024;
/** 支持的扩展名 */
export const IMAGE_ACCEPT = ['.jpg', '.jpeg', '.png', '.webp'];
/** 提示文案（PRD 5.1.3.16） */
export const IMAGE_TIPS = {
  type: '仅支持 jpg、png、webp 格式图片',
  size: '图片大小超过10MB，请重新上传',
  count: '最多同时上传 10 张图片',
  total: '单轮图片总大小不能超过 40MB，请减少图片数量或压缩后重试',
  fail: '图片上传失败，请重新上传',
};

/**
 * 是否图片文件（按扩展名 / MIME 判断）
 * @param {File} file 文件
 * @returns {boolean} 是否图片
 */
export function isImageFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return IMAGE_ACCEPT.some((ext) => lower.endsWith(ext)) || /^image\//.test(file.type);
}

/**
 * 校验单张图片：格式、大小
 * @param {File} file 图片
 * @returns {string} 错误文案，空串为通过
 */
export function validateImage(file: File): string {
  const lower = file.name.toLowerCase();
  if (!IMAGE_ACCEPT.some((ext) => lower.endsWith(ext))) {
    return IMAGE_TIPS.type;
  }
  return file.size > IMAGE_MAX_SIZE ? IMAGE_TIPS.size : '';
}

/**
 * 读取图片为预览地址（dataURL，刷新后随会话失效）
 * @param {File} file 图片
 * @returns {Promise<string>} dataURL；读取失败时 reject 上传失败提示
 */
export function readImageUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(IMAGE_TIPS.fail));
    reader.readAsDataURL(file);
  });
}

/**
 * 图片 → 消息摘要
 * @param {File} file 图片
 * @param {string} url 预览地址
 * @returns {IGtmFileBrief} 摘要
 */
export function toImageBrief(file: File, url: string): IGtmFileBrief {
  return {
    id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name,
    typeLabel: (file.name.split('.').pop() || 'IMG').toUpperCase(),
    sizeLabel: formatFileSize(file.size),
    kind: 'image',
    url,
    size: file.size,
  };
}

/**
 * 已选图片总大小
 * @param {IGtmFileBrief[]} images 图片
 * @returns {number} 字节数
 */
export function totalImageSize(images: IGtmFileBrief[]): number {
  return images.reduce((sum, item) => sum + (item.size || 0), 0);
}
