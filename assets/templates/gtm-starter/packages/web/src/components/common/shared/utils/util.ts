/**
 * ═════════════════════════════════════════════════
 * MIGRATION RECORD
 * ═════════════════════════════════════════════════
 *
 * [MIGRATION - 2026-03-11]
 * Source: datagovernance / integration-management / dataplan
 * Reason: 同步子包中的最新公共代码到共享包
 *
 * Added Functions:
 * - transformBigNumber: JSON 大整数转换 (from datagovernance & integration-management)
 * - transformBigNumberToString: JSON 大整数转字符串 (from datagovernance & integration-management)
 * - getLabelByValue: 映射对象按值获取标签 (from datagovernance)
 * - getValueByLabel: 映射对象按标签获取值 (from datagovernance)
 * - downloadFile: 文件下载 (from datagovernance)
 * - openBrowser: 新窗口打开URL (from datagovernance)
 * - extractVariables: 提取模板变量 (from integration-management)
 * - replaceTemplateVariables: 替换模板变量 (from integration-management)
 * - stringToArray: 字符串转数组 (from integration-management)
 *
 * [HISTORY]
 * 2026-03-11: 从三个子包同步最新公共代码
 *
 * ═════════════════════════════════════════════════
 */
import { cloneDeep } from 'lodash';
interface TreeNode {
  children?: TreeNode[];
  [key: string]: unknown;
}
export const flattenData = (data: TreeNode[]): TreeNode[] => {
  const arr: TreeNode[] = [];
  cloneDeep(data)?.forEach((item: TreeNode) => {
    if (item.children) {
      const childrenArr = flattenData(item.children);
      arr.push(...childrenArr);
    }
    delete item.children;
    arr.push(item);
  });
  return arr;
};

/**
 * 从映射对象中根据值获取标签
 * @param value 值
 * @param map 映射对象
 * @returns 标签
 */
export const getLabelByValue = (
  value: unknown,
  map: Record<string, { value: unknown; label: string }>,
): string | undefined => {
  const data = Object.values(map).find((item) => item.value === value);
  return data?.label;
};
