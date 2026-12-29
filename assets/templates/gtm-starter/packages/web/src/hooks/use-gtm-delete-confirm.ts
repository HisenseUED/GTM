/*
 * @Description: 删除确认弹窗（Figma 511:60137 modal-confirm 警告态）：
 *   宽 400、圆角 8、内边距 24 32 32；标题固定「删除确认」+ 橙色警示图标；正文 14/22 由业务传入；
 *   按钮固定「取消」「确定」，确定为危险色主要按钮，右对齐，间距 8
 */
import { h, ref } from 'vue';
import { NButton, useDialog } from 'naive-ui';
import { IconExclamationCircleFill } from '@arco-design/web-vue/es/icon';
import { GTM_DANGER_COLOR } from '@chatbi/shared/constants/gtm';
import { BUTTON_OVERRIDES } from '@/hooks/use-gtm-theme';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';

/** 删除确认参数 */
export interface IDeleteConfirmOptions {
  /** 正文（文案由产品确定，如「确定删除「xxx」吗？删除后无法恢复。」） */
  content: string;
  /** 点击「确定」后的处理：返回 false 或抛错则保留弹窗，其余情况关闭 */
  onConfirm: () => Promise<boolean | void> | boolean | void;
}

// 按钮：与全局按钮一致（Dialog 内按钮不继承全局主题，需显式传入 BUTTON_OVERRIDES；不再单独设高度 / 内边距）
const BUTTON_THEME = BUTTON_OVERRIDES;
const BUTTON_STYLE = { margin: '0' };

// 弹窗外观（规范：宽 400、圆角 8、内边距 24 32 32）
const DIALOG_STYLE = { width: '400px', padding: '24px 32px 32px', borderRadius: '8px' };
// 标题行：图标 20 + 标题，间距 8，下内边距 16
const TITLE_STYLE = { display: 'flex', alignItems: 'center', gap: '8px', padding: '0 0 16px', margin: '0' };
// 正文：14 / 22，text-1
const CONTENT_STYLE = { margin: '0', fontSize: '14px', lineHeight: '22px', color: C.text1 };
// 底部：右对齐，上内边距 24，按钮间距 8
const ACTION_STYLE = { display: 'flex', justifyContent: 'flex-end', gap: '8px', padding: '24px 0 0', margin: '0' };

export function useGtmDeleteConfirm() {
  const dialog = useDialog();
  /**
   * 打开删除确认弹窗
   * @param {IDeleteConfirmOptions} options 参数
   */
  function confirmDelete(options: IDeleteConfirmOptions): void {
    // 确认处理中（防重复点击）
    const loading = ref(false);
    const instance = dialog.create({
      showIcon: false,
      closable: false,
      style: DIALOG_STYLE,
      titleStyle: TITLE_STYLE,
      contentStyle: CONTENT_STYLE,
      actionStyle: ACTION_STYLE,
      title: () => [
        h(IconExclamationCircleFill, { size: 20, style: { color: C.warning, flexShrink: 0 } }),
        h('span', { style: { fontSize: '16px', fontWeight: 600, lineHeight: '24px', color: C.text1 } }, '删除确认'),
      ],
      content: options.content,
      action: () => [
        h(
          NButton,
          { themeOverrides: BUTTON_THEME, style: BUTTON_STYLE, disabled: loading.value, onClick: () => instance.destroy() },
          () => '取消',
        ),
        h(
          NButton,
          {
            type: 'error',
            color: GTM_DANGER_COLOR,
            themeOverrides: BUTTON_THEME,
            style: BUTTON_STYLE,
            loading: loading.value,
            onClick: async () => {
              if (loading.value) {
                return;
              }
              loading.value = true;
              try {
                const result = await options.onConfirm();
                if (result !== false) {
                  instance.destroy();
                }
              } catch (error) {
                // 失败时保留弹窗，由业务自行提示
              } finally {
                loading.value = false;
              }
            },
          },
          () => '确定',
        ),
      ],
    });
  }
  return { confirmDelete };
}
