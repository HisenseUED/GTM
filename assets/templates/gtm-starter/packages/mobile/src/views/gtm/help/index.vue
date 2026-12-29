<template>
  <div :class="$style.page">
    <!-- 优先嵌入飞书文档 -->
    <iframe v-if="HELP_DOC_URL" :src="HELP_DOC_URL" title="GTM竞价策略助手帮助文档" :class="$style.frame" />
    <div v-else :class="$style.body">
      <gtm-section title="功能操作指引">
        <article v-for="guide in HELP_GUIDES" :key="guide.title" :class="$style.guide">
          <h3 :class="$style.guideTitle">{{ guide.title }}</h3>
          <p :class="$style.text">{{ guide.desc }}</p>
        </article>
      </gtm-section>
      <gtm-section title="常见问题">
        <van-collapse v-model="activeFaqs" :border="false">
          <van-collapse-item v-for="faq in HELP_FAQS" :key="faq.q" :title="faq.q" :name="faq.q">
            <p :class="$style.text">{{ faq.a }}</p>
          </van-collapse-item>
        </van-collapse>
      </gtm-section>
      <gtm-section title="意见反馈">
        <p :class="$style.text">使用中遇到问题或有改进建议，可在对话回答下方点击「无用」提交反馈，或联系系统管理员。</p>
      </gtm-section>
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端帮助中心：配置飞书文档地址时以 iframe 嵌入，否则展示内置操作指引与 FAQ
 */
import { ref } from 'vue';
import { HELP_DOC_URL, HELP_FAQS, HELP_GUIDES } from '@chatbi/shared/constants/gtm';
import GtmSection from '@/components/gtm/gtm-section.vue';

defineOptions({ name: 'GtmHelp' });

// 展开的常见问题
const activeFaqs = ref<string[]>([]);
</script>

<style module lang="less">
.page {
  height: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.frame {
  width: 100%;
  height: 100%;
  border: none;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
}

.guide {
  padding: 10px 12px;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-8;

  & + & {
    margin-top: 8px;
  }
}

.guideTitle {
  margin: 0 0 4px;
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}

.text {
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
}
</style>
