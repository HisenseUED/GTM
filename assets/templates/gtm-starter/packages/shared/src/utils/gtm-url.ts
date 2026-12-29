/*
 * @Description: 外部链接安全校验：只放行 http / https 链接，避免 javascript: 等协议注入
 */

/**
 * 外链安全化：合法的 http(s) 链接原样返回，否则返回空字符串（页面只展示文字、不可点击）
 * @param {string | null | undefined} url 原始链接
 * @returns {string} 安全链接
 */
export function toSafeUrl(url: string | null | undefined): string {
  if (!url) {
    return '';
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch (error) {
    return '';
  }
}
