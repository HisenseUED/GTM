/*
 * @Description: 每日重点工作「管理重点产品」：与重点产品表现共用型号字典（品类 / 细分 / 品牌 / 核心分类）和同一套弹窗，
 *   每日重点工作的型号不带品牌（如 65E7Q），字典名称带品牌（如 海信 65E7Q），此处负责两者互转与保存（最多 KEY_PRODUCT_MAX 个）
 */
import { ref } from 'vue';
import { KEY_PRODUCT_MAX, getKeyModelOptionsApi, saveKeyProductModelsApi } from '../../api/gtm';
import type { IKeyModelOption } from '../../types/gtm-pages';

export function useKeyProductManage() {
  // 型号字典
  const options = ref<IKeyModelOption[]>([]);
  /**
   * 加载型号字典（已加载则跳过）
   * @returns {Promise<void>} 完成
   */
  async function loadOptions(): Promise<void> {
    if (options.value.length) {
      return;
    }
    try {
      options.value = await getKeyModelOptionsApi();
    } catch (error) {
      options.value = [];
    }
  }
  /**
   * 型号（不带品牌）转字典名称（带品牌）；字典中没有的型号忽略
   * @param {string[]} models 型号
   * @returns {string[]} 字典名称
   */
  function toNames(models: string[]): string[] {
    return models
      .map((model) => options.value.find((item) => item.name === model || item.name.endsWith(` ${model}`))?.name)
      .filter((name): name is string => !!name);
  }
  /**
   * 字典名称（带品牌）转型号（不带品牌）
   * @param {string[]} names 字典名称
   * @returns {string[]} 型号
   */
  function toModels(names: string[]): string[] {
    return names.map((name) => name.replace(/^\S+\s+/, ''));
  }
  /**
   * 保存所选重点产品
   * @param {string[]} names 字典名称
   * @returns {Promise<void>} 完成
   */
  async function save(names: string[]): Promise<void> {
    await saveKeyProductModelsApi(toModels(names));
  }
  return { options, max: KEY_PRODUCT_MAX, loadOptions, toNames, toModels, save };
}
