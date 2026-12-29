/*
 * @Description: 引用追问文本编解码（PRD 5.1.3.12；同步自 Hilnsight）：
 *   发送时把被引用的 AI 回复拼到问题前（每行加「> 」前缀，空行分隔），展示时拆回引用块 + 正文
 */
/** 拆分结果 */
export interface IQuoteSplit {
  quote: string; // 被引用文本（无引用为空）
  body: string; // 用户本次提问正文
}
/**
 * 拼接引用追问文本
 * @param {string} quote 被引用文本
 * @param {string} body 用户输入
 * @returns {string} 发送文本
 */
export function joinQuote(quote: string, body: string): string {
  const quoted = quote
    .trim()
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');
  return `${quoted}\n\n${body}`;
}
/**
 * 拆分引用追问文本
 * @param {string} text 消息文本
 * @returns {IQuoteSplit} 引用与正文
 */
export function splitQuote(text: string): IQuoteSplit {
  const match = /^((?:> .*(?:\n|$))+)\n?([\s\S]*)$/.exec(text);
  if (!match) {
    return { quote: '', body: text };
  }
  const quote = match[1]
    .split('\n')
    .filter((line) => line.startsWith('> '))
    .map((line) => line.slice(2))
    .join('\n');
  return { quote, body: match[2] };
}
