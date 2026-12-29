/**
 * 从 API 响应字符串中提取 CosmicBiPayload JSON 字符串
 *
 * API GET /chat-bi/ai/dataToChart/:id 直接返回字符串：
 *   "<cosmic-bi>{"title":"...","fields":[...]}</cosmic-bi>"
 *
 * 本函数提取中间内容并还原可能的双层 JSON 转义，
 * 返回 JSON 字符串（不做 JSON.parse），由 CosmicBiData 内部通过 str2Json 解析。
 */

import { str2Json } from '@chatbi/shared/utils/dataResolve/dataUtil';

const OPEN_TAG = '<cosmic-bi>';
const CLOSE_TAG = '</cosmic-bi>';

/**
 * 从 API 响应中提取图表数据 JSON 字符串
 *
 * @param raw - API 返回的原始字符串，格式为 "<cosmic-bi>{...}</cosmic-bi>"
 * @returns JSON 字符串（可直接传给 CosmicBiData :data prop）
 * @throws Error 当提取失败或数据无效时
 */
export function extractCosmicBiPayload(raw: string): string {
  if (typeof raw !== 'string' || !raw) {
    throw new Error('extractCosmicBiPayload: 输入为空或非字符串');
  }

  // 用 indexOf 定位标签（避免正则 ReDoS）
  const start = raw.indexOf(OPEN_TAG);
  if (start === -1) {
    throw new Error('extractCosmicBiPayload: 未找到 <cosmic-bi> 开标签');
  }

  const contentStart = start + OPEN_TAG.length;
  const end = raw.indexOf(CLOSE_TAG, contentStart);
  if (end === -1) {
    throw new Error('extractCosmicBiPayload: 未找到 </cosmic-bi> 闭标签');
  }

  let content = raw.slice(contentStart, end).trim();
  if (!content) {
    throw new Error('extractCosmicBiPayload: <cosmic-bi> 标签内容为空');
  }

  // 尝试还原双层 JSON 转义
  // 后端可能将 chart 对象 stringify 后嵌入，导致引号被转义为 \"
  // JSON.parse('"' + content + '"') 可以还原一层转义
  try {
    const unescaped = JSON.parse('"' + content + '"');
    if (typeof unescaped === 'string') {
      content = unescaped;
    }
  } catch {
    // 无需额外反转义（单层编码），保持原样
  }

  // 验证 content 是有效 JSON（str2Json 返回对象表示有效）
  const parsed = str2Json(content);
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('extractCosmicBiPayload: 内容不是有效 JSON 对象');
  }

  return content;
}
