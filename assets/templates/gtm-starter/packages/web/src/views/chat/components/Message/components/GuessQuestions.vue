<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useSkillStore } from '@chatbi/shared/store';
import { useChat } from '@/views/chat/hooks/useChat';
import { QUICK_OPTION_TYPES, MAX_DISPLAY_QUESTIONS } from '@chatbi/shared/constants/enum';
import { isLangGraphMode } from '@chatbi/shared/constants/config';

interface Props {
  questions: string[];
  uuid: string;
  /** 样式变体：prologue-开场白卡片内（灰底问题条）；answer-回答消息流内（白底问题条） */
  variant?: 'prologue' | 'answer';
}
const props = withDefaults(defineProps<Props>(), { variant: 'answer' });
const emit = defineEmits<{
  (e: 'submit', payload: { content: string; skills?: string[] }, type: number): void;
}>();

const { getReplying } = useChat();
const skillStore = useSkillStore();

const changeItIndex = ref(0);
// 滚动窗口取模轮询，最多展示 MAX_DISPLAY_QUESTIONS 条（同 Prologue）
const displayQuestions = computed(() => {
  const total = props.questions.length;
  if (total === 0) return [];
  const result: string[] = [];
  for (let i = 0; i < Math.min(MAX_DISPLAY_QUESTIONS, total); i++) {
    result.push(props.questions[(changeItIndex.value + i) % total]);
  }
  return result;
});
const showChangeIt = computed(() => props.questions.length > MAX_DISPLAY_QUESTIONS);
const handleChangeIt = () => {
  changeItIndex.value += MAX_DISPLAY_QUESTIONS;
};
// 数据源变化（如 Prologue 切换快捷类型）时重置轮询索引
watch(
  () => props.questions,
  () => {
    changeItIndex.value = 0;
  },
);

function handleSubmit(content: string) {
  if (!getReplying(props.uuid)) {
    // 猜你想问的问题，LangGraph 模式携带已选技能（与 VoiceInput 发送逻辑一致）
    const skills = isLangGraphMode ? skillStore.selectedSkillsNameArr : [];
    const payload = skills.length ? { content, skills } : { content };
    emit('submit', payload, QUICK_OPTION_TYPES.GUESS);
  }
}
</script>

<template>
  <div class="guess-questions" :class="variant">
    <div class="guess-title">猜您想问：</div>
    <ul class="question-list">
      <li v-for="(question, index) in displayQuestions" :key="index" @click="handleSubmit(question)">
        {{ question }}
      </li>
    </ul>
    <div class="change-it" v-if="showChangeIt" @click="handleChangeIt">
      <SvgImg class="default-img" name="ico-change-it" :size="14" />
      <SvgImg class="hover-img" name="ico-change-it-green" :size="14" />
      <span>换一批</span>
    </div>
  </div>
</template>

<style scoped lang="less">
.guess-questions {
  display: flex;
  flex-direction: column;
  .guess-title {
    font-size: 14px;
    line-height: 20px;
  }
}
.question-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  padding: 0px;
  align-self: stretch;
  color: @text-color-light;
  li {
    display: block;
    width: fit-content;
    max-width: 100%; /* 防止溢出 */
    font-size: 14px;
    line-height: 20px;
    border-radius: 8px;
    word-wrap: break-word;
    overflow-wrap: break-word;
    word-break: break-all;
    white-space: normal;
    cursor: pointer;
  }
}
/* 回答消息流内：白底问题条 + hover 变绿 */
.guess-questions.answer {
  gap: 8px;
  margin-top: 12px;
  .guess-title {
    color: @text-color-light;
  }
  .question-list {
    gap: 8px;
    li {
      padding: 10px 16px;
      background: #ffffff;
      &:hover {
        color: @hisense-green;
      }
    }
  }
}
/* 开场白卡片内：灰底问题条 */
.guess-questions.prologue {
  gap: 9px;
  .guess-title {
    color: #000000;
  }
  .question-list {
    gap: 9px;
    li {
      padding: 8px 12px;
      background: @content-background;
    }
  }
}
.change-it {
  cursor: pointer;
  width: 70px;
  display: flex;
  align-items: center;
  .default-img {
    display: inline-block;
  }
  .hover-img {
    display: none;
  }
  span {
    margin-left: 8px;
    font-size: 14px;
    line-height: 20px;
    color: @text-color-light;
  }
  &:hover {
    .default-img {
      display: none;
    }
    .hover-img {
      display: inline-block;
    }
    span {
      color: @hisense-green;
    }
  }
}
</style>
