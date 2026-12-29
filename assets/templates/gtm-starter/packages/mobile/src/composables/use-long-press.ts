/*
 * @Description: 长按手势：按住超过 delay 触发回调；手指移动超过容差视为滚动并取消；长按后抑制紧随其后的 click
 */
import { ref } from 'vue';

// 手指移动容差（px）
const MOVE_TOLERANCE = 10;

export function useLongPress<T>(onLongPress: (payload: T) => void, delay = 500) {
  // 正在按压（长按计时中）的标识
  const pressingKey = ref('');
  let timer: ReturnType<typeof setTimeout> | null = null;
  let startX = 0;
  let startY = 0;
  // 本次按压是否已触发长按
  let triggered = false;

  /**
   * 取消计时
   */
  function cancel(): void {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    pressingKey.value = '';
  }

  /**
   * 开始按压
   * @param {string} key 标识
   * @param {T} payload 长按时回传的数据
   * @param {TouchEvent} event 触摸事件
   */
  function start(key: string, payload: T, event: TouchEvent): void {
    const touch = event.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;
    triggered = false;
    pressingKey.value = key;
    timer = setTimeout(() => {
      timer = null;
      triggered = true;
      pressingKey.value = '';
      onLongPress(payload);
    }, delay);
  }

  /**
   * 手指移动：超过容差视为滚动，取消长按
   * @param {TouchEvent} event 触摸事件
   */
  function move(event: TouchEvent): void {
    if (!timer) {
      return;
    }
    const touch = event.touches[0];
    if (Math.abs(touch.clientX - startX) > MOVE_TOLERANCE || Math.abs(touch.clientY - startY) > MOVE_TOLERANCE) {
      cancel();
    }
  }

  /**
   * 消费 click：长按触发后的那次 click 应被忽略
   * @returns {boolean} 本次 click 是否应忽略
   */
  function consumeClick(): boolean {
    const result = triggered;
    triggered = false;
    return result;
  }

  return { pressingKey, start, move, cancel, consumeClick };
}
