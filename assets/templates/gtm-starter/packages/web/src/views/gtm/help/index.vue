<template>
  <gtm-page title="帮助中心" desc="功能操作指引、常见问题与意见反馈">
    <!-- 优先嵌入飞书文档 -->
    <iframe v-if="HELP_DOC_URL" :src="HELP_DOC_URL" title="GTM竞价策略助手帮助文档" :class="$style.frame" />
    <template v-else>
      <gtm-section title="功能操作指引" bordered>
        <div :class="$style.guides">
          <article v-for="guide in GUIDES" :key="guide.title" :class="$style.guide">
            <h3 :class="$style.guideTitle">{{ guide.title }}</h3>
            <p :class="$style.guideDesc">{{ guide.desc }}</p>
          </article>
        </div>
      </gtm-section>
      <gtm-section title="常见问题" bordered>
        <n-collapse>
          <n-collapse-item v-for="faq in FAQS" :key="faq.q" :title="faq.q" :name="faq.q">
            <p :class="$style.answer">{{ faq.a }}</p>
          </n-collapse-item>
        </n-collapse>
      </gtm-section>
      <gtm-section title="意见反馈" bordered>
        <p :class="$style.answer">
          使用中遇到问题或有改进建议，可在对话回答下方点击「无用」提交反馈，或联系系统管理员。
        </p>
      </gtm-section>
    </template>
  </gtm-page>
</template>

<script setup lang="ts">
/*
 * @Description: 帮助中心：配置飞书文档地址时以 iframe 嵌入，否则展示内置操作指引与 FAQ
 */
import { NCollapse, NCollapseItem } from 'naive-ui';
import { HELP_DOC_URL, HELP_FAQS as FAQS, HELP_GUIDES as GUIDES } from '@chatbi/shared/constants/gtm';
import GtmPage from '@/components/gtm/gtm-page.vue';
import GtmSection from '@/components/gtm/gtm-section.vue';

defineOptions({ name: 'GtmHelp' });
</script>

<style module lang="less">
.frame {
  width: 100%;
  height: calc(100vh - 140px);
  border: none;
}

.guides {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.guide {
  padding: 12px 16px;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-8;
}

.guideTitle {
  margin: 0 0 4px;
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}

.guideDesc,
.answer {
  margin: 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
}
</style>
