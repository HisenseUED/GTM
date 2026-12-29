<template>
  <div>
    <!-- 输入框（Figma 移动端/输入框）：单行为胶囊；多行为上文本下操作栏，最高 180，超出滚动，右上角可放大 -->
    <div :class="[$style.composer, (isMulti || quote) && $style.multi, uploadEnabled && $style.hasPlus, attachments.length > 0 && $style.hasFiles]">
      <!-- 已选附件 -->
      <!-- 设计稿：附件为 200 宽卡片，横向滑动查看；左侧文件图标，右上角小圆形移除按钮 -->
      <ul v-if="attachments.length" :class="$style.files">
        <!-- 图片：与 PC 一致，76 方块圆角缩略图，右上角深灰圆形 × -->
        <li
          v-for="item in attachments"
          :key="item.id"
          :class="item.brief.kind === 'image' && item.brief.url ? $style.imgTile : $style.file"
        >
          <template v-if="item.brief.kind === 'image' && item.brief.url">
            <img :src="item.brief.url" :alt="item.name" :class="$style.imgThumb" />
            <button type="button" :class="$style.remove" :aria-label="`移除 ${item.name}`" @click="removeAttachment(item.id)">
              <van-icon name="cross" size="12" />
            </button>
          </template>
          <template v-else>
            <span :class="$style.fileIcon"><gtm-icon name="file-text" :size="24" /></span>
            <span :class="$style.fileInfo">
              <span :class="$style.fileName">{{ item.name }}</span>
              <span :class="$style.fileMeta">{{ formatFileSize(item.size) }} {{ formatFileTime(item.uploadedAt) }}</span>
            </span>
            <button type="button" :class="$style.remove" aria-label="移除附件" @click="removeAttachment(item.id)">
              <van-icon name="cross" size="12" />
            </button>
          </template>
        </li>
      </ul>
      <button v-if="showExpand" type="button" :class="$style.expandBtn" aria-label="放大输入框" @click="openExpanded">
        <gtm-icon name="expand" :size="20" />
      </button>
      <!-- 文本区：占位符单独渲染，保证单行不换行（超出省略） -->
      <div
        :class="[$style.field, reserveExpand && $style.withExpand]"
        :style="{ '--quote-indent': `${quoteIndent}px` }"
      >
        <!-- 引用（PRD 5.1.3.12，同步自智能投放助手）：灰色胶囊内嵌在输入框首行，后面直接接着输入 -->
        <gtm-quote-chip
          v-if="quote"
          ref="quoteChipRef"
          :class="$style.quoteChip"
          :text="quoteInline"
          removable
          @remove="emit('clear-quote')"
        />
        <span v-if="!text && !composing" :class="[$style.placeholder, quote && $style.quoted]">{{ CHAT_PLACEHOLDER }}</span>
        <textarea
          ref="textareaRef"
          v-model="text"
          rows="1"
          :maxlength="CHAT_LIMITS.maxChars"
          enterkeyhint="send"
          aria-label="输入问题"
          :class="[$style.textarea, quote && $style.quoted]"
          @keydown="handleKeydown"
          @input="handleInput"
          @compositionstart="composing = true"
          @compositionend="composing = false"
          @blur="composing = false"
        />
      </div>
      <div :class="$style.bar">
        <!-- 上传入口：点击弹出底部来源选择（本地文件 / 文件库） -->
        <button
          v-if="uploadEnabled"
          type="button"
          aria-label="添加附件"
          :class="[$style.plus, sourceOpen && $style.plusOpen]"
          :aria-expanded="sourceOpen"
          @click="sourceOpen = !sourceOpen"
        >
          <gtm-icon name="plus" :size="24" />
        </button>
        <!-- 生成中切换为停止 -->
        <button
          v-if="generating"
          type="button"
          aria-label="停止生成"
          :class="$style.action"
          @click="emit('stop')"
        >
          <span :class="$style.stopIcon" />
        </button>
        <button v-else type="button" aria-label="发送" :class="$style.action" :disabled="!canSend" @click="handleSend">
          <gtm-icon name="send" :size="20" />
        </button>
      </div>
    </div>

    <!-- 来源面板（Figma）：「+」展开后在输入框下方显示两张等宽卡片（图标 + 文案），再点「×」收起 -->
    <div v-if="sourceOpen" :class="$style.sources">
      <button
        v-for="item in SOURCE_ACTIONS"
        :key="item.key"
        type="button"
        :class="$style.source"
        @click="handleSourceSelect(item)"
      >
        <gtm-icon :name="item.icon" :size="20" />
        <span>{{ item.name }}</span>
      </button>
    </div>
    <input ref="fileInput" type="file" :accept="fileAccept" multiple hidden @change="handlePicked" />
    <input ref="photoInput" type="file" :accept="IMAGE_ACCEPT.join(',')" multiple hidden @change="handlePicked" />
    <chat-photo-picker
      v-model:show="photoOpen"
      :max-count="IMAGE_MAX_COUNT - attachments.filter((item) => item.brief.kind === 'image').length"
      @confirm="addDemoPhotos"
      @pick-local="photoInput?.click()"
    />
    <chat-file-picker
      v-model:show="libraryOpen"
      :max-count="FILE_UPLOAD_MAX - fileCount()"
      @confirm="addLibraryFiles"
      @manage="goAdmin"
    />

    <!-- 放大输入（Figma：清空 + 收起，全屏文本区，底部发送） -->
    <van-popup
      v-model:show="expanded"
      position="bottom"
      round
      teleport="#gtmMobileLayout"
      :class="$style.fullPopup"
    >
      <div :class="$style.fullHead">
        <button type="button" :class="$style.clear" @click="handleClear">清空</button>
        <button type="button" :class="$style.collapseBtn" aria-label="收起输入框" @click="expanded = false">
          <gtm-icon name="collapse" :size="20" />
        </button>
      </div>
      <textarea
        ref="fullTextareaRef"
        v-model="text"
        :maxlength="CHAT_LIMITS.maxChars"
        :placeholder="CHAT_PLACEHOLDER"
        aria-label="输入问题"
        :class="$style.fullTextarea"
        @input="handleInput"
      />
      <div :class="$style.fullBar">
        <button
          v-if="generating"
          type="button"
          aria-label="停止生成"
          :class="$style.action"
          @click="emit('stop')"
        >
          <span :class="$style.stopIcon" />
        </button>
        <button v-else type="button" aria-label="发送" :class="$style.action" :disabled="!canSend" @click="handleSend">
          <gtm-icon name="send" :size="20" />
        </button>
      </div>
    </van-popup>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端对话输入区（Figma 移动端/输入框）：2000 字限制、Enter 发送、生成中切换停止；
 *   文本高度自适应，整体最高 180，超出滚动；达到 3 行后右上角出现放大入口，可全屏输入；
 *   上传：「+」弹出来源选择（本地文件 / 文件库；文件库页右上角「管理」进入管理中心），不支持图片；语音输入暂不开放
 */
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { showDialog, showToast } from 'vant';
import { CHAT_LIMITS, CHAT_PLACEHOLDER, CHAT_UPLOAD_ENABLED, GTM_ROUTES } from '@chatbi/shared/constants/gtm';
import type { IGtmFile, IGtmFileBrief } from '@chatbi/shared/types/gtm-files';
import {
  FILE_ACCEPT,
  FILE_SIZE_MAX,
  FILE_TIPS,
  FILE_UPLOAD_MAX,
  formatFileSize,
  formatFileTime,
  toFileBrief,
  useGtmFiles,
  validateFile,
} from '@chatbi/shared/utils/gtm-files';
import {
  IMAGE_ACCEPT,
  IMAGE_MAX_COUNT,
  IMAGE_TIPS,
  IMAGE_TOTAL_MAX,
  isImageFile,
  readImageUrl,
  toImageBrief,
  totalImageSize,
  validateImage,
} from '@chatbi/shared/utils/gtm-images';
import GtmIcon from '@/components/gtm/gtm-icon.vue';
import GtmQuoteChip from '@/components/gtm/gtm-quote-chip.vue';
import ChatFilePicker from './chat-file-picker.vue';
import ChatPhotoPicker from './chat-photo-picker.vue';
import type { IDemoPhoto } from './chat-photo-picker.vue';

interface Props {
  generating: boolean; // 是否正在生成
  quote?: string; // 引用：被引用的 AI 回复文本
}

interface IAttachmentItem {
  id: string; // 文件库中的文件 ID
  name: string; // 文件名
  size: number; // 字节数
  uploadedAt: number; // 上传时间
  brief: IGtmFileBrief; // 消息展示摘要
}

// 文本行高（px）
const LINE_HEIGHT = 24;
// 引用胶囊与首行输入之间的间距
const QUOTE_GAP = 6;
// 出现放大入口的最小内容高度（3 行）
const EXPAND_MIN_HEIGHT = LINE_HEIGHT * 3;
// 文本区最大高度：整体 180（border-box）= 边框 2 + 上内边距 16 + 文本 + 间距 8 + 操作栏 40 + 下内边距 8（放大入口占 24）
const MAX_TEXT_HEIGHT = 106;
const MAX_TEXT_HEIGHT_WITH_EXPAND = 82;
// 已选附件行占用高度（卡片高 72 + 间距 8，整体上限同步放宽到 220）
const FILES_ROW_HEIGHT = 40;
// 附件来源选项
const SOURCE_ACTIONS: { name: string; key: string; icon: 'link' | 'folder' | 'image' }[] = [
  { name: '照片', key: 'photo', icon: 'image' },
  { name: '本地文件', key: 'local', icon: 'link' },
  { name: '文件库', key: 'library', icon: 'folder' },
];

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'send', text: string, files: IGtmFileBrief[]): void;
  (e: 'stop'): void;
  (e: 'clear-quote'): void;
}>();

// 是否开放上传
const uploadEnabled = CHAT_UPLOAD_ENABLED;
// 文件选择可接受的格式
// 本地文件：表格 + 图片（图片走图片逻辑）
const fileAccept = [...FILE_ACCEPT, ...IMAGE_ACCEPT].join(',');
const router = useRouter();
const { addFiles } = useGtmFiles();

// 输入文本
const text = ref('');
// 引用胶囊：展示文本（换行压成空格）、宽度 → 输入框首行缩进
const quoteChipRef = ref<{ $el: HTMLElement } | null>(null);
const quoteIndent = ref(0);
const quoteInline = computed(() => (props.quote || '').replace(/\s+/g, ' ').trim());
watch(
  () => props.quote,
  async (quote) => {
    if (!quote) {
      quoteIndent.value = 0;
      return;
    }
    await nextTick();
    quoteIndent.value = (quoteChipRef.value?.$el?.offsetWidth ?? 0) + QUOTE_GAP;
  },
  { immediate: true },
);
// 是否正在输入法组合输入（组合期间 v-model 尚未更新，需隐藏占位符，避免遮挡拼音）
const composing = ref(false);
// 文本区 / 放大输入的文本区
const textareaRef = ref<HTMLTextAreaElement | null>(null);
const fullTextareaRef = ref<HTMLTextAreaElement | null>(null);
// 文本内容高度
const contentHeight = ref(LINE_HEIGHT);
// 是否多行布局（一旦进入多行保持到清空，避免宽度变化导致布局来回跳）
const multiline = ref(false);
// 是否全屏放大
const expanded = ref(false);
// 已选附件
const attachments = ref<IAttachmentItem[]>([]);
// 来源选择 / 文件库列表页
const sourceOpen = ref(false);
const libraryOpen = ref(false);
// 隐藏的本地文件选择框
const fileInput = ref<HTMLInputElement | null>(null);
const photoInput = ref<HTMLInputElement | null>(null);
// 照片选择（演示相册）
const photoOpen = ref(false);

// 是否允许发送
const canSend = computed(() => !!text.value.trim() && !props.generating);
// 是否多行布局（有附件时也使用多行布局）
const isMulti = computed(() => multiline.value || attachments.value.length > 0);
// 是否展示放大入口
const showExpand = computed(() => isMulti.value && contentHeight.value >= EXPAND_MIN_HEIGHT);
// 文本区最大高度
// 放大入口是否占用文本区上方空间：带引用时入口位于引用卡片右侧，不再占文本区空间
const reserveExpand = computed(() => showExpand.value && !props.quote);
const maxTextHeight = computed(() => {
  const base = reserveExpand.value ? MAX_TEXT_HEIGHT_WITH_EXPAND : MAX_TEXT_HEIGHT;
  return base - (attachments.value.length ? FILES_ROW_HEIGHT : 0);
});

watch(text, () => nextTick(resize));

// 放大后自动聚焦并把光标放到末尾（弹出键盘）；收起后重新计算高度
watch(expanded, (value) => {
  nextTick(() => {
    if (value) {
      const el = fullTextareaRef.value;
      el?.focus();
      el?.setSelectionRange(text.value.length, text.value.length);
    } else {
      resize();
    }
  });
});
watch(() => attachments.value.length, () => nextTick(resize));

onMounted(resize);

/**
 * 按内容自适应文本区高度（超过最大高度后内部滚动）
 */
function resize(): void {
  const el = textareaRef.value;
  if (!el) {
    return;
  }
  el.style.height = 'auto';
  contentHeight.value = el.scrollHeight;
  if (!text.value) {
    multiline.value = false;
  } else if (el.scrollHeight > LINE_HEIGHT + 4 || text.value.includes('\n')) {
    multiline.value = true;
  }
  const nextHeight = Math.min(el.scrollHeight, maxTextHeight.value);
  el.style.height = `${nextHeight}px`;
  // 仅内容超过最大高度时才出现滚动条，避免单行时因亚像素误差出现滚动条
  el.style.overflowY = el.scrollHeight - nextHeight > 1 ? 'auto' : 'hidden';
}

/**
 * 输入变化：达到上限时提示
 */
function handleInput(): void {
  if (text.value.length >= CHAT_LIMITS.maxChars) {
    showToast(`单条消息最多 ${CHAT_LIMITS.maxChars} 个字符`);
  }
}

/**
 * 键盘：Enter 发送（软键盘"发送"键），输入法组合中不发送
 * @param {KeyboardEvent} event 键盘事件
 */
function handleKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) {
    return;
  }
  event.preventDefault();
  if (props.generating) {
    showToast('正在生成中，请先停止后再发送');
    return;
  }
  handleSend();
}

/**
 * 打开放大输入
 */
function openExpanded(): void {
  expanded.value = true;
}

/**
 * 清空输入
 */
function handleClear(): void {
  text.value = '';
}

/**
 * 选择附件来源
 * @param {{ key?: string }} action 选项
 */
function handleSourceSelect(action: { key?: string }): void {
  sourceOpen.value = false;
  if (action.key === 'photo') {
    photoOpen.value = true;
  } else if (action.key === 'local') {
    fileInput.value?.click();
  } else if (action.key === 'library') {
    libraryOpen.value = true;
  }
}
/**
 * 文件库页点「管理」：关闭文件库并进入管理中心
 */
function goAdmin(): void {
  libraryOpen.value = false;
  router.push({ name: GTM_ROUTES.adminFiles });
}

/**
 * 当前附件总大小（字节）
 * @returns {number} 总大小
 */
function totalSize(): number {
  return attachments.value.filter((item) => item.brief.kind !== 'image').reduce((sum, item) => sum + item.size, 0);
}

/**
 * 加入附件（去重）：数量 ≤ 3、总大小 ≤ 20MB
 * @param {IGtmFile} file 文件库文件
 * @returns {boolean} 是否加入成功
 */
function pushAttachment(file: IGtmFile): boolean {
  if (attachments.value.some((item) => item.id === file.id)) {
    return true;
  }
  if (fileCount() >= FILE_UPLOAD_MAX) {
    showToast(FILE_TIPS.count);
    return false;
  }
  if (totalSize() + file.size > FILE_SIZE_MAX) {
    showToast(FILE_TIPS.size);
    return false;
  }
  attachments.value.push({ id: file.id, name: file.name, size: file.size, uploadedAt: file.uploadedAt, brief: toFileBrief(file) });
  return true;
}

/**
 * 本地文件选择完成：逐个校验后入文件库并加入附件
 * @param {Event} event change 事件
 * @returns {Promise<void>} 完成
 */
async function handlePicked(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const picked = Array.from(input.files || []);
  // 允许重复选择同一文件
  input.value = '';
  // 图片走图片逻辑，其余走表格文件逻辑
  const imgFiles = picked.filter(isImageFile);
  if (imgFiles.length) {
    await addImages(imgFiles);
  }
  const valid = picked
    .filter((file) => !isImageFile(file))
    .filter((file) => {
      const error = validateFile(file);
      if (error) {
        notifyRule(error);
      }
      return !error;
    });
  const saved = await addFiles(valid);
  for (const file of saved) {
    if (!pushAttachment(file)) {
      break;
    }
  }
}
/**
 * 加入演示相册中选择的照片
 * @param {IDemoPhoto[]} photos 照片
 */
function addDemoPhotos(photos: IDemoPhoto[]): void {
  photos.forEach((photo) => {
    const brief: IGtmFileBrief = {
      id: `${photo.id}-${Date.now()}`,
      name: photo.name,
      typeLabel: 'JPG',
      sizeLabel: formatFileSize(photo.size),
      kind: 'image',
      url: photo.url,
      size: photo.size,
    };
    attachments.value.push({ id: brief.id, name: photo.name, size: photo.size, uploadedAt: Date.now(), brief });
  });
}
/**
 * 当前已选表格文件数（图片不占文件名额）
 * @returns {number} 数量
 */
function fileCount(): number {
  return attachments.value.filter((item) => item.brief.kind !== 'image').length;
}
/**
 * 上传不合规：弹出「上传限制」并提示如何正确上传
 * @param {string} reason 不合规原因
 */
function notifyRule(reason: string): void {
  showDialog({
    title: '上传限制',
    message: `${reason}\n正确上传方式：图片支持 jpg、png、webp，单张不超过 10MB，最多 10 张；表格支持 xlsx、csv，单文件不超过 20MB，最多 3 个。`,
    confirmButtonText: '我知道了',
    confirmButtonColor: C.primary6,
  });
}
/**
 * 追加图片：逐张校验格式 / 大小 / 数量，读取预览地址
 * @param {File[]} files 图片
 */
async function addImages(files: File[]): Promise<void> {
  for (const file of files) {
    const error = validateImage(file);
    if (error) {
      notifyRule(error);
      continue;
    }
    if (attachments.value.filter((item) => item.brief.kind === 'image').length >= IMAGE_MAX_COUNT) {
      notifyRule(IMAGE_TIPS.count);
      break;
    }
    try {
      const brief = toImageBrief(file, await readImageUrl(file));
      attachments.value.push({ id: brief.id, name: file.name, size: file.size, uploadedAt: Date.now(), brief });
    } catch (err) {
      showToast(err instanceof Error ? err.message : IMAGE_TIPS.fail);
    }
  }
}
/**
 * 从文件库选择：依次加入附件（超出数量 / 大小上限则停止）
 * @param {IGtmFile[]} files 文件库文件
 */
function addLibraryFiles(files: IGtmFile[]): void {
  for (const file of files) {
    if (!pushAttachment(file)) {
      break;
    }
  }
}
/**
 * 移除已选附件
 * @param {string} id 附件 ID
 */
function removeAttachment(id: string): void {
  attachments.value = attachments.value.filter((item) => item.id !== id);
}

/**
 * 发送并清空输入框
 */
function handleSend(): void {
  if (!canSend.value) {
    return;
  }
  // 单轮图片总大小校验（发送时）
  if (totalImageSize(attachments.value.map((item) => item.brief).filter((brief) => brief.kind === 'image')) > IMAGE_TOTAL_MAX) {
    showToast(IMAGE_TIPS.total);
    return;
  }
  emit('send', text.value.trim(), attachments.value.map((item) => item.brief));
  text.value = '';
  attachments.value = [];
  expanded.value = false;
}
</script>

<style module lang="less">
// 单行：胶囊（高 56），文本区与操作按钮同一行
.composer {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  max-height: 180px;
  padding: 8px 8px 8px 20px;
  background: @gtm-white;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 28px;
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.08);
}


// 有“＋”入口时左侧内边距收窄
.hasPlus {
  padding-left: 8px;
}

// 多行：文本在上，操作栏在下
.multi {
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  padding: 16px 12px 8px 20px;
  border-radius: 24px;
}

.hasPlus.multi {
  padding-left: 12px;
}

// 文本区容器：占位符覆盖层与文本区重叠
.field {
  position: relative;
  flex: 1;
  min-width: 0;
}

// 占位符单行显示，超出省略
.placeholder {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  overflow: hidden;
  font-size: @gtm-font-16;
  font-weight: 400;
  line-height: 24px;
  color: @gtm-text-4;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}

.textarea {
  display: block;
  width: 100%;
  max-height: 106px;
  margin: 0;
  padding: 0;
  overflow: hidden;
  font-size: @gtm-font-16;
  line-height: 24px;
  color: @gtm-text-1;
  resize: none;
  background: transparent;
  border: none;
  outline: none;
  -webkit-overflow-scrolling: touch;
}

// 放大入口出现时，文本区下移为其留位
.withExpand {
  margin-top: 24px;
}

.expandBtn {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: @gtm-text-2;
  background: transparent;
  border: none;
}

// 操作栏：单行时融入同一行（“＋”在最左，发送在最右）；多行时位于底部
.bar {
  display: contents;
}

.multi .bar {
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  align-items: center;
}

.plus {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  order: -1;
  width: 40px;
  height: 40px;
  padding: 0;
  color: @gtm-text-1;
  background: transparent;
  border: none;
}

.multi .plus {
  order: 0;
}

// 发送 / 停止（Figma：深色圆按钮 40；不可用为浅灰）
.action {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  margin-left: auto;
  color: @gtm-white;
  background: @gtm-text-1;
  border: none;
  border-radius: 50%;

  &:disabled {
    background: mix(@gtm-border-3, @gtm-fill-3);
  }
}

.stopIcon {
  width: 14px;
  height: 14px;
  background: @gtm-white;
  border-radius: 3px;
}

// 已选附件（Figma 移动端/输入框_上传，1:1）：
// 组成 = 附件区（上 12 / 左右 12）→ 文本区（上 16 / 下 8 / 左右 20）→ 操作栏（四周 10）；卡片横向滑动
.composer.hasFiles {
  gap: 0;
  max-height: 232px;
  padding: 0;
  overflow: hidden;
  border-radius: 24px;
}
.composer.hasFiles .field {
  padding: 16px 20px 8px;
}
.composer.hasFiles .placeholder {
  top: 16px;
  right: 20px;
  left: 20px;
}
.composer.hasFiles .bar {
  padding: 10px;
}
.composer.hasFiles .plus,
.composer.hasFiles .action {
  width: 36px;
  height: 36px;
}
.files {
  display: flex;
  flex-shrink: 0;
  gap: 8px;
  padding: 12px 12px 0;
  margin: 0;
  overflow-x: auto;
  list-style: none;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  &::-webkit-scrollbar {
    display: none;
  }
}

.file {
  position: relative;
  display: flex;
  flex: 0 0 264px;
  align-items: center;
  gap: 12px;
  box-sizing: border-box;
  width: 264px;
  height: 72px;
  padding: 13px 29px 13px 13px;
  background: @gtm-white;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: @gtm-radius-12;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
}

// 文件图标：44 方块，浅灰底，圆角 8
.fileIcon {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  width: 44px;
  height: 44px;
  color: @gtm-text-2;
  background: rgba(0, 0, 0, 0.04);
  border-radius: @gtm-radius-8;
}

// 文件名（上）+ 大小 时间（下）：名称 16 加粗，副标题 14 灰
.fileInfo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.imgTile {
  position: relative;
  // 高度与右侧文件卡片一致（72），宽度同比缩小为方形
  flex: 0 0 72px;
  width: 72px;
  height: 72px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}
.imgThumb {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 11px;
}

.fileName {
  font-size: @gtm-font-14;
  font-weight: 600;
  line-height: 22px;
  color: @gtm-chat-text;
  .text-ellipsis();
}
.fileMeta {
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
  .text-ellipsis();
}
// 移除：图片与文件共用，右上角内部的深灰圆形 ×（与 PC 一致）
.remove {
  position: absolute;
  top: 4px;
  right: 4px;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: @gtm-white;
  background: @gtm-gray-6;
  border: 2px solid @gtm-white;
  border-radius: 50%;
}

// 「+」展开时旋转成「×」
.plusOpen {
  transform: rotate(45deg);
}

// 来源面板：两张等宽卡片，fill-2 底，圆角 8，图标 20 + 文案 14
.sources {
  display: flex;
  gap: 16px;
  padding: 12px 12px 0;
}
.source {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 8px;
  padding: 12px 0;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
  background: @gtm-fill-2;
  border: none;
  border-radius: @gtm-radius-8;
}

// 放大输入（Figma）：挂在布局容器内（跟随可视视口，键盘弹起时发送按钮仍在键盘上方），
// 顶部让出菜单栏，其上为遮罩，圆角面板
.fullPopup {
  top: calc(60px + env(safe-area-inset-top));
  display: flex;
  flex-direction: column;
  height: auto;
}

.fullHead {
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  align-items: center;
  height: 52px;
  padding: 0 16px;
}

.clear {
  padding: 0;
  font-size: @gtm-font-16;
  color: @gtm-text-3;
  background: transparent;
  border: none;
}

.collapseBtn {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: @gtm-text-2;
  background: transparent;
  border: none;
}

.fullTextarea {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: 0 16px;
  font-size: @gtm-font-16;
  line-height: 24px;
  color: @gtm-text-1;
  resize: none;
  background: transparent;
  border: none;
  outline: none;
  -webkit-overflow-scrolling: touch;

  &::placeholder {
    color: @gtm-text-4;
  }
}

.fullBar {
  display: flex;
  flex-shrink: 0;
  justify-content: flex-end;
  padding: 8px 16px calc(8px + env(safe-area-inset-bottom));
}
// 引用胶囊：绝对定位在输入框首行开头，文本区首行用 text-indent 让出位置
.quoteChip {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
}
.quoted {
  text-indent: var(--quote-indent, 0);
}
</style>
