/*
 * @Description: 移动端轻提示：除点赞成功外均为纯文字提示（Figma Toast轻提示），点赞成功带 24px 点赞图标
 */
import { showToast } from 'vant';
import likeFillIcon from '@/assets/gtm/like-fill.png';

/**
 * 点赞成功提示（唯一带图标的提示）
 * 图标使用设计稿导出的 72×72 位图（3 倍图），按 24px 显示
 */
export function showLikeToast(): void {
  showToast({
    message: '点赞成功',
    icon: likeFillIcon,
    iconSize: 24,
  });
}