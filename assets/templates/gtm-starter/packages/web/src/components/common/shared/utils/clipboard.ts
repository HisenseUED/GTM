import { message } from '@jhkfe/ant-design-vue';
import { getI18n } from '@chatbi/shared/locales';
// import copy from 'copy-to-clipboard';

export const copyTextToClipboard = async (text: string): Promise<void> => {
  const i18n = getI18n();
  const t = i18n?.global.t || ((key: string) => key);

  if (!text) {
    message.warning(t('common.message.empty'));
    return;
  }
  // if (copy(text)) {
  //   message.success(t('common.message.success'));
  // } else {
  //   message.error(t('common.message.fail'));
  // }
};
