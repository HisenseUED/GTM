/*
 * @Description: AI 追问：带着预置问题跳转对话页并自动发送（与 Web 端一致）
 */
import { useRouter } from 'vue-router';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { GTM_ROUTES } from '@chatbi/shared/constants/gtm';

export function useGtmAsk() {
  const router = useRouter();
  const gtmStore = useGtmStore();

  /**
   * 跳转对话页并预置问题
   * @param {string} question 问题
   */
  function askAi(question: string): void {
    gtmStore.setPendingQuestion(question);
    router.push({ name: GTM_ROUTES.chat });
  }

  return { askAi };
}
