<!--
 * @Author: GTM
 * @Date: 2026-11-03 11:25:44
 * @LastEditors: GTM
 * @LastEditTime: 2026-11-18 14:39:25
 * @FilePath: \gtm-competition-helper-web\packages\web\src\views\gtm\chat\chat-welcome.vue
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
-->
<template>
  <div :class="$style.welcome">
    <!-- 顶部：欢迎语（设计稿 SVG） -->
    <div :class="$style.head">
      <img :class="$style.title" :src="titleUrl" :alt="CHAT_WELCOME" />
    </div>

    <!-- 输入区 + 推荐问题 -->
    <div :class="$style.sender">
      <slot name="sender" />
      <!-- 推荐问题 + 换一换（换一换跟随最后一个问题，间距一致） -->
      <chat-question-list :questions="questions" @ask="emit('ask', $event)">
        <n-tooltip v-if="canRefresh" placement="top">
          <template #trigger>
            <button type="button" :class="$style.refresh" aria-label="换一换" @click="emit('refresh')">
              <icon-refresh :size="16" />
            </button>
          </template>
          换一换
        </n-tooltip>
      </chat-question-list>
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 新建对话欢迎态（Figma 1:2175）：欢迎语 + 居中输入框 + 固定 3 个推荐问题（点击即发送，防连点）
 */
import { NTooltip } from 'naive-ui';
import { IconRefresh } from '@arco-design/web-vue/es/icon';
import { CHAT_WELCOME } from '@chatbi/shared/constants/gtm';
import titleUrl from '@/assets/gtm/chatTitle.svg';
import ChatQuestionList from './chat-question-list.vue';

interface Props {
  questions: string[]; // 推荐问题
  canRefresh?: boolean; // 是否显示换一换
}

defineProps<Props>();
const emit = defineEmits<{
  (e: 'ask', question: string): void;
  (e: 'refresh'): void;
}>();

</script>

<style module lang="less">
.welcome {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 36px;
  width: 100%;

  // 背景光晕（Figma 182:82906）：宽 900 径向渐变，水平居中；
  // 顶部高出内容 184px，底部止于推荐问题标签的上边框（标签高 8 + 20 + 8 + 边框 2 = 38px）
  &::before {
    position: absolute;
    top: -184px;
    bottom: 38px;
    left: 50%;
    z-index: 0;
    width: 900px;
    transform: translateX(-50%);
    content: "";
    pointer-events: none;
    background: radial-gradient(ellipse 450px 220px at 50% 60%, rgba(204, 251, 241, 0.35) 0%, rgba(204, 251, 241, 0) 100%);
  }
}

.head,
.sender {
  position: relative;
  z-index: 1;
}

.head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.title {
  display: block;
  width: 550px;
  max-width: 100%;
  height: auto;
}

// 换一换：36 圆形描边按钮
.refresh {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  color: @gtm-text-2;
  cursor: pointer;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 50%;
  transition: background 0.15s;
  &:hover {
    background: @gtm-fill-1;
  }
}
.sender {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
}
</style>
