/*
 * @Description: 文件库类型（个人 Excel / CSV，仅自己可见）
 */

/** 文件库文件 */
export interface IGtmFile {
  id: string; // 文件 ID
  name: string; // 文件名
  size: number; // 字节数
  uploadedAt: number; // 上传时间戳
  sheet: string; // 使用的工作表（仅第一个）
  columns: string[]; // 表头（表结构）
  rows: string[][]; // 预览数据（前 5 行）
  rowCount: number; // 数据总行数
}

/** 消息中展示的文件摘要 */
export interface IGtmFileBrief {
  id: string; // 文件 ID
  name: string; // 文件名
  typeLabel: string; // 类型标签（扩展名大写）
  sizeLabel: string; // 大小文案
  kind?: 'file' | 'image'; // 类型：表格文件（默认）/ 图片
  url?: string; // 图片预览地址（仅图片，仅当前会话有效）
  size?: number; // 字节数（图片校验单轮总大小用）
}
