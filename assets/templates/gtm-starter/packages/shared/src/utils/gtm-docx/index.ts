/*
 * @Description: 前端将 Markdown 文本导出为 Word（.docx）并下载，无第三方依赖，Web / Mobile 共用
 */
import dayjs from 'dayjs';
import { createZip } from '../zip';
import { markdownToWordBody } from './markdown';
import {
  CONTENT_TYPES_XML,
  DOCUMENT_RELS_XML,
  ROOT_RELS_XML,
  buildDocumentXml,
  buildStylesXml,
} from './xml';

// docx MIME 类型
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/**
 * Markdown 生成 docx 二进制
 * @param {string} markdown Markdown 文本
 * @returns {Blob} docx 文件
 */
export function buildDocxBlob(markdown: string): Blob {
  const zip = createZip([
    { name: '[Content_Types].xml', content: CONTENT_TYPES_XML },
    { name: '_rels/.rels', content: ROOT_RELS_XML },
    { name: 'word/document.xml', content: buildDocumentXml(markdownToWordBody(markdown)) },
    { name: 'word/styles.xml', content: buildStylesXml() },
    { name: 'word/_rels/document.xml.rels', content: DOCUMENT_RELS_XML },
  ]);
  return new Blob([zip], { type: DOCX_MIME });
}

/**
 * 触发浏览器下载
 * @param {Blob} blob 文件
 * @param {string} fileName 文件名
 */
function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // 延迟释放，避免部分浏览器尚未开始下载
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * 将 Markdown 内容导出为 Word 文档并下载
 * @param {string} markdown Markdown 文本
 * @param {string} baseName 文件名前缀（自动追加时间戳与 .docx 后缀）
 */
export function exportMarkdownToDocx(markdown: string, baseName: string): void {
  downloadBlob(buildDocxBlob(markdown), `${baseName}_${dayjs().format('YYYYMMDD_HHmmss')}.docx`);
}
