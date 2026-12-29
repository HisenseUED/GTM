<template>
  <!-- 对话框（Figma 55:23163）：单行为胶囊，内容超过一行展开为上输入、下操作栏 -->
  <div
    ref="rootRef"
    :class="[
      $style.sender,
      (expanded || quote || hasAttach) && $style.expanded,
      hasAttach && $style.hasFiles,
      dragging && $style.dragging,
    ]"
    @dragenter.prevent="dragging = true"
    @dragover.prevent="dragging = true"
    @dragleave="handleDragLeave"
    @drop.prevent="handleDrop"
  >
    <!-- 已选文件：输入框内上方的文件卡片（同智能投放助手），悬停显示 ✕ -->
    <div v-if="hasAttach" :class="$style.attach">
      <button v-if="stripPrev" type="button" :class="[$style.stripArrow, $style.stripPrev]" aria-label="上一页" @click="pageStrip(-1)">
        <icon-left :size="14" />
      </button>
      <!-- 一行排列：图片为圆角缩略图（悬浮显示文件名），表格文件为圆角卡片；悬浮出现深色 × 移除；过多时左右翻页 -->
      <div ref="stripRef" :class="$style.attachRow" @scroll="updateStrip">
        <div v-for="img in images" :key="img.id" :class="$style.imgTile" :title="img.name">
          <img :src="img.url" :alt="img.name" :class="$style.imgThumb" />
          <button type="button" :class="$style.remove" :aria-label="`移除 ${img.name}`" @click="removeImage(img.id)">
            <icon-close :size="12" />
          </button>
        </div>
        <div v-for="file in attachments" :key="file.id" :class="$style.fileCard">
          <span :class="$style.fileIconBox"><icon-file :size="20" /></span>
          <span :class="$style.fileInfo">
            <span :class="$style.fileName" :title="file.name">{{ file.name }}</span>
            <span :class="$style.fileMeta">{{ file.typeLabel }} · {{ file.sizeLabel }}</span>
          </span>
          <button type="button" :class="$style.remove" :aria-label="`移除 ${file.name}`" @click="removeAttachment(file.id)">
            <icon-close :size="12" />
          </button>
        </div>
      </div>
      <button v-if="stripNext" type="button" :class="[$style.stripArrow, $style.stripNext]" aria-label="下一页" @click="pageStrip(1)">
        <icon-right :size="14" />
      </button>
    </div>
    <!-- 输入区 -->
    <div :class="$style.content" :style="{ '--quote-indent': `${quoteIndent}px` }">
      <!-- 引用（PRD 5.1.3.12，同步自智能投放助手）：灰色胶囊内嵌在输入框首行，后面直接接着输入 -->
      <gtm-quote-chip
        v-if="quote"
        ref="quoteChipRef"
        :class="$style.quoteChip"
        :text="quoteInline"
        removable
        @remove="emit('clear-quote')"
      />
      <textarea
        ref="textareaRef"
        v-model="text"
        rows="1"
        :class="[$style.textarea, quote && $style.quoted]"
        :placeholder="placeholder || CHAT_PLACEHOLDER"
        :maxlength="CHAT_LIMITS.maxChars"
        aria-label="输入问题"
        @keydown="handleKeydown"
        @input="handleInput"
        @paste="handlePaste"
      />
    </div>

    <!-- 操作栏：+ 上传 / 发送 / 停止 -->
    <div :class="$style.actions">
      <!-- 加号按钮与添加菜单同属一个定位容器：菜单始终贴着触发按钮弹出 -->
      <div :class="$style.plusWrap">
        <button
          type="button"
          :class="[$style.roundBtn, $style.plusBtn]"
          aria-label="添加文件"
          :aria-expanded="menuOpen"
          @click="toggleMenu"
        >
          <icon-plus :size="20" />
        </button>
          <!-- 添加菜单：本地上传 / 文件库（悬停向右展开最近文件） -->
          <div v-if="menuOpen" :class="$style.menu" role="menu">
            <button type="button" :class="[$style.menuItem, $style.menuItemTall]" role="menuitem" @click="chooseLocal">
              <icon-upload :size="16" :class="$style.menuIcon" />
              <span :class="$style.menuText">
                <span :class="$style.menuLabel">上传文件</span>
                <span :class="$style.menuSub">图片/Excel/CSV</span>
              </span>
            </button>
            <div :class="$style.sub">
              <button type="button" :class="$style.menuItem" role="menuitem">
                <icon-folder :size="16" :class="$style.menuIcon" />
                <span :class="$style.menuLabel">文件库</span>
                <icon-right :size="14" :class="$style.menuArrow" />
              </button>
              <div :class="$style.flyout">
                <button
                  v-for="file in libFiles"
                  :key="file.id"
                  type="button"
                  :class="$style.flyoutItem"
                  :title="file.name"
                  :disabled="isSelected(file.id)"
                  @click="addFromLib(file)"
                >
                  <icon-file :size="16" :class="$style.menuIcon" />
                  <span :class="$style.flyoutName">{{ file.name }}</span>
                </button>
                <p v-if="!libFiles.length" :class="$style.flyoutEmpty">文件库为空</p>
              </div>
            </div>
          </div>
      </div>
      <!-- 已发送（生成中）：停止 -->
      <button
        v-if="generating"
        type="button"
        :class="[$style.roundBtn, $style.sendBtn]"
        aria-label="停止生成"
        @click="emit('stop')"
      >
        <n-icon :size="20"><stop-filled-alt /></n-icon>
      </button>
      <!-- 未输入为灰色禁用，输入后为深色可发送 -->
      <button
        v-else
        type="button"
        :class="[$style.roundBtn, $style.sendBtn]"
        aria-label="发送"
        :disabled="!canSend"
        @click="handleSend"
      >
        <n-icon :size="20"><arrow-up /></n-icon>
      </button>
    </div>
    <input
      ref="fileInputRef"
      type="file"
      multiple
      :accept="[...FILE_ACCEPT, ...IMAGE_ACCEPT].join(',')"
      :class="$style.hidden"
      @change="handlePick"
    />
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 对话输入框（Figma 55:23163）：默认 / 输入 / 多行展开 / 最大高度 320 / 已发送（停止）；
 *   Enter 发送、Shift+Enter 换行、300 字限制
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { NIcon, useMessage } from 'naive-ui';
import { ArrowUp, StopFilledAlt } from '@vicons/carbon';
import {
  IconClose,
  IconFile,
  IconFolder,
  IconLeft,
  IconPlus,
  IconRight,
  IconUpload,
} from '@arco-design/web-vue/es/icon';
import type { IGtmFile, IGtmFileBrief } from '@chatbi/shared/types/gtm-files';
import {
  FILE_ACCEPT,
  FILE_TIPS,
  FILE_UPLOAD_MAX,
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
import { CHAT_LIMITS, CHAT_PLACEHOLDER } from '@chatbi/shared/constants/gtm';
import GtmQuoteChip from '@/components/gtm/gtm-quote-chip.vue';

interface Props {
  generating: boolean; // 是否正在生成
  quote?: string; // 引用：被引用的 AI 回复文本
  placeholder?: string; // 占位符（默认 CHAT_PLACEHOLDER）
}

// 单行文本高度（16px 字号 × 1.5 行高）
const SINGLE_LINE_HEIGHT = 24;
// 引用胶囊与首行输入之间的间距
const QUOTE_GAP = 6;

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'send', text: string, files?: IGtmFileBrief[]): void;
  (e: 'stop'): void;
  (e: 'clear-quote'): void;
}>();

const message = useMessage();
// 根节点（点击外部关闭菜单）
const rootRef = ref<HTMLElement | null>(null);
// 隐藏的文件选择框
const fileInputRef = ref<HTMLInputElement | null>(null);
// 已选文件
const attachments = ref<IGtmFileBrief[]>([]);
// 已选图片（仅当前会话有效，不入文件库）
const images = ref<IGtmFileBrief[]>([]);
const hasAttach = computed(() => attachments.value.length > 0 || images.value.length > 0);
// 附件变化后更新翻页按钮
watch(
  () => attachments.value.length + images.value.length,
  () => nextTick(() => updateStrip()),
);
// 拖拽进入输入框时边框高亮
const dragging = ref(false);
// 缩略图条：左右翻页
const stripRef = ref<HTMLElement | null>(null);
const stripPrev = ref(false);
const stripNext = ref(false);
// 添加菜单 / 文件库面板
const menuOpen = ref(false);
const { list: libFiles, addFiles } = useGtmFiles();
// 原生输入框
const textareaRef = ref<HTMLTextAreaElement | null>(null);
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
// 是否展开为多行形态（内容超过一行后展开，清空后恢复单行）
const expanded = ref(false);

// 是否允许发送：非空白且未在生成（生成中输入框仍可编辑）
const canSend = computed(() => !!text.value.trim() && !props.generating);

onMounted(() => {
  textareaRef.value?.focus();
  document.addEventListener('mousedown', handleOutside);
});
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleOutside);
});
/**
 * 点击输入框外部：关闭菜单与文件库
 * @param {MouseEvent} event 鼠标事件
 */
function handleOutside(event: MouseEvent): void {
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
    menuOpen.value = false;
  }
}
/**
 * 打开 / 关闭添加菜单
 */
function toggleMenu(): void {
  menuOpen.value = !menuOpen.value;
}
/**
 * 选择本地文件
 */
function chooseLocal(): void {
  menuOpen.value = false;
  fileInputRef.value?.click();
}
/**
 * 文件是否已选
 * @param {string} id 文件 ID
 * @returns {boolean} 是否已选
 */
function isSelected(id: string): boolean {
  return attachments.value.some((item) => item.id === id);
}
/**
 * 追加已选文件（单条消息最多 3 个）
 * @param {IGtmFileBrief[]} files 文件
 */
function appendAttachments(files: IGtmFileBrief[]): void {
  const room = FILE_UPLOAD_MAX - attachments.value.length;
  if (files.length > room) {
    message.warning(FILE_TIPS.count);
  }
  attachments.value = [...attachments.value, ...files.slice(0, Math.max(room, 0))];
}
/**
 * 文件库中选择
 * @param {IGtmFile} file 文件
 */
function addFromLib(file: IGtmFile): void {
  menuOpen.value = false;
  appendAttachments([toFileBrief(file)]);
}
/**
 * 本地选择 / 拖入 / 粘贴后：图片走图片逻辑，其余文件走表格文件逻辑
 * @param {File[]} picked 文件
 */
async function ingest(picked: File[]): Promise<void> {
  const imgFiles = picked.filter(isImageFile);
  const otherFiles = picked.filter((file) => !isImageFile(file));
  if (imgFiles.length) {
    await addImages(imgFiles);
  }
  if (otherFiles.length) {
    await addTableFiles(otherFiles);
  }
}
/**
 * 追加图片：逐张校验格式 / 大小 / 数量，读取预览地址
 * @param {File[]} files 图片
 */
async function addImages(files: File[]): Promise<void> {
  for (const file of files) {
    const error = validateImage(file);
    if (error) {
      message.error(error);
      continue;
    }
    if (images.value.length >= IMAGE_MAX_COUNT) {
      message.warning(IMAGE_TIPS.count);
      break;
    }
    try {
      images.value = [...images.value, toImageBrief(file, await readImageUrl(file))];
    } catch (error) {
      message.error(error instanceof Error ? error.message : IMAGE_TIPS.fail);
    }
  }
  nextTick(updateStrip);
}
/**
 * 追加表格文件：校验、入库、加入已选
 * @param {File[]} picked 文件
 */
async function addTableFiles(picked: File[]): Promise<void> {
  const valid: File[] = [];
  picked.forEach((file) => {
    const error = validateFile(file);
    if (error) {
      message.error(error);
    } else {
      valid.push(file);
    }
  });
  const room = FILE_UPLOAD_MAX - attachments.value.length;
  if (valid.length > room) {
    message.warning(FILE_TIPS.count);
  }
  if (!valid.length || room <= 0) {
    return;
  }
  const added = await addFiles(valid.slice(0, room));
  appendAttachments(added.map(toFileBrief));
}
/**
 * 文件选择框变更
 * @param {Event} event 变更事件
 */
async function handlePick(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const picked = Array.from(input.files || []);
  input.value = '';
  await ingest(picked);
}
/**
 * 拖拽离开输入框（仅离开根节点时取消高亮）
 * @param {DragEvent} event 拖拽事件
 */
function handleDragLeave(event: DragEvent): void {
  if (!rootRef.value?.contains(event.relatedTarget as Node | null)) {
    dragging.value = false;
  }
}
/**
 * 拖入文件：松手即加入待发送列表
 * @param {DragEvent} event 拖拽事件
 */
async function handleDrop(event: DragEvent): Promise<void> {
  dragging.value = false;
  await ingest(Array.from(event.dataTransfer?.files || []));
}
/**
 * 输入框内粘贴截图（Ctrl+V）：粘贴板中有图片时加入图片列表
 * @param {ClipboardEvent} event 粘贴事件
 */
async function handlePaste(event: ClipboardEvent): Promise<void> {
  const files = Array.from(event.clipboardData?.files || []).filter((file) => /^image\//.test(file.type));
  if (!files.length) {
    return;
  }
  event.preventDefault();
  await addImages(files);
}
/**
 * 移除已选图片
 * @param {string} id 图片 ID
 */
function removeImage(id: string): void {
  images.value = images.value.filter((item) => item.id !== id);
  nextTick(updateStrip);
}
/**
 * 更新缩略图条左右翻页按钮
 */
function updateStrip(): void {
  const el = stripRef.value;
  stripPrev.value = !!el && el.scrollLeft > 1;
  stripNext.value = !!el && el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
}
/**
 * 缩略图条翻页
 * @param {number} dir 方向：-1 上一页 / 1 下一页
 */
function pageStrip(dir: number): void {
  stripRef.value?.scrollBy({ left: dir * (stripRef.value.clientWidth - 40), behavior: 'smooth' });
}
/**
 * 移除已选文件
 * @param {string} id 文件 ID
 */
function removeAttachment(id: string): void {
  attachments.value = attachments.value.filter((item) => item.id !== id);
}

/**
 * 根据内容调整输入框高度，并判断是否需要展开为多行形态
 */
function resize(): void {
  const el = textareaRef.value;
  if (!el) {
    return;
  }
  el.style.height = 'auto';
  // 内容为空：恢复单行胶囊
  if (!text.value) {
    expanded.value = false;
  } else if (el.scrollHeight > SINGLE_LINE_HEIGHT) {
    // 超过一行：展开（展开后宽度变大也不再收起，避免来回跳动）
    expanded.value = true;
  }
  el.style.height = `${el.scrollHeight}px`;
}

/**
 * 输入：达到上限提示，并重新计算高度
 */
function handleInput(): void {
  if (text.value.length >= CHAT_LIMITS.maxChars) {
    message.warning(`单条消息最多 ${CHAT_LIMITS.maxChars} 个字符`);
  }
  // 展开 / 收起会改变宽度，等布局更新后再量一次
  resize();
  nextTick(resize);
}

/**
 * 键盘：Enter 发送，Shift+Enter 换行，输入法组合中不发送
 * @param {KeyboardEvent} event 键盘事件
 */
function handleKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) {
    return;
  }
  event.preventDefault();
  if (props.generating) {
    message.warning('正在生成中，请先停止后再发送');
    return;
  }
  handleSend();
}

/**
 * 发送并清空输入框
 */
function handleSend(): void {
  if (!canSend.value) {
    return;
  }
  // 单轮图片总大小校验（发送时）
  if (totalImageSize(images.value) > IMAGE_TOTAL_MAX) {
    message.error(IMAGE_TIPS.total);
    return;
  }
  const all = [...attachments.value, ...images.value];
  emit('send', text.value.trim(), all.length ? all : undefined);
  text.value = '';
  attachments.value = [];
  images.value = [];
  nextTick(resize);
}

/**
 * 外部填充输入框
 * @param {string} value 文本
 */
function fill(value: string): void {
  text.value = value.slice(0, CHAT_LIMITS.maxChars);
  textareaRef.value?.focus();
  nextTick(resize);
}

defineExpose({ fill });
</script>

<style module lang="less">
// 对话框配色（Figma）
@sender-text: @gtm-chat-text;
@sender-placeholder: @gtm-text-3;
@sender-btn-dark: @gtm-text-1;
@sender-btn-disabled: @gtm-border-3;
@sender-expanded-border: rgba(0, 0, 0, 0.08);
// 多行输入区最大高度：320 - 上下内边距 24 - 操作栏 56 - 边框 2
@sender-textarea-max: 238px;

// 单行（默认 / 输入）：胶囊，输入 | 发送 同一行
.sender {
  // 叠在上方失败提示条之上，盖住提示条下沿
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-areas: "plus content send";
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  max-height: 320px;
  padding: 10px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 9999px;
  box-shadow:
    0 8px 10px -6px rgba(226, 240, 238, 0.6),
    0 20px 25px -5px rgba(226, 240, 238, 0.6);
  transition: border-color 0.2s;
}

// 多行（输入多行 / 最大高度）：上输入，下操作栏（发送靠右）
.expanded {
  grid-template-areas:
    "content content"
    "plus send";
  grid-template-columns: auto minmax(0, 1fr);
  gap: 8px 0;
  padding: 16px 10px 10px;
  border-color: @sender-expanded-border;
  border-radius: 24px;

  .content {
    padding: 0 10px;
  }
}

// 带文件：文件行在最上方
.hasFiles {
  grid-template-areas:
    "files files"
    "content content"
    "plus send";
}
// 附件区（图片缩略图条 + 文件卡片）
.attach {
  position: relative;
  grid-area: files;
  min-width: 0;
  padding: 0 10px;
}
// 附件一行排列：缩略图 + 文件卡片，超出横向滚动
.attachRow {
  display: flex;
  gap: 12px;
  align-items: center;
  // 上边距 = 左边距（输入框内边距 + 附件区内边距 = 21）
  padding: 4px 0 2px;
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
}
.dragging {
  border-color: @gtm-primary;
  box-shadow: 0 0 0 3px rgba(0, 170, 166, 0.15);
}
// 图片缩略图：76 方块大圆角，只展示图片
.imgTile {
  position: relative;
  // 高度与文件卡片一致（40 图标 + 上下内边距 20 + 边框 2），宽度同比缩小为方形
  flex: 0 0 62px;
  width: 62px;
  height: 62px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 12px;
  &:hover .remove {
    opacity: 1;
  }
}
.imgThumb {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 11px;
}
// 文件卡片（同智能投放助手）：图标方块 + 名称 + 类型 · 大小，悬停显示 ✕
.fileCard {
  position: relative;
  display: flex;
  flex: 0 0 auto;
  gap: 10px;
  align-items: center;
  box-sizing: border-box;
  width: 240px;
  max-width: 100%;
  height: 62px;
  padding: 10px 32px 10px 12px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 12px;
  transition: box-shadow 0.15s;
  &:hover {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    .remove {
      opacity: 1;
    }
  }
}
.fileIconBox {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  color: @gtm-text-2;
  background: @gtm-fill-2;
  border-radius: 8px;
}
.fileInfo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.fileName {
  overflow: hidden;
  font-size: @gtm-font-14;
  font-weight: 500;
  color: @sender-text;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.fileMeta {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
// 移除：图片与文件共用，右上角内部的深灰圆形 ×，悬浮出现
.remove {
  position: absolute;
  top: 4px;
  right: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: @gtm-white;
  cursor: pointer;
  background: @gtm-gray-6;
  border: 2px solid @gtm-white;
  border-radius: 50%;
  opacity: 0;
  transition: opacity 0.15s;
}
.stripArrow {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: @gtm-text-1;
  cursor: pointer;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 50%;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  transform: translateY(-50%);
}
.stripPrev {
  left: 2px;
}
.stripNext {
  right: 2px;
}
.plusWrap {
  position: relative;
  grid-area: plus;
  justify-self: start;
}
.hidden {
  display: none;
}
// 添加菜单：浮在输入框上方左侧
.menu {
  position: absolute;
  bottom: calc(100% + 8px);
  left: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 200px;
  padding: 6px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}
.menuItem,
.flyoutItem {
  display: flex;
  gap: 10px;
  align-items: center;
  width: 100%;
  height: 40px;
  padding: 0 10px;
  font-size: @gtm-font-14;
  color: @sender-text;
  cursor: pointer;
  background: none;
  border: none;
  border-radius: 8px;
  transition: background 0.15s;
  &:hover:not(:disabled) {
    background: @gtm-fill-2;
  }
  &:disabled {
    cursor: default;
    opacity: 0.5;
  }
}
.menuIcon {
  flex-shrink: 0;
  color: @gtm-text-2;
}
.menuLabel {
  flex: 1;
  text-align: left;
}
// 带副标题的菜单项：标题 + 灰色说明两行
.menuItemTall {
  height: 56px;
}
.menuText {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  text-align: left;
}
.menuText .menuLabel {
  flex: none;
  line-height: 22px;
}
.menuSub {
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
}
.menuArrow {
  flex-shrink: 0;
  color: @gtm-text-3;
}
.sub {
  position: relative;
  &:hover .flyout {
    display: block;
  }
}
.flyout {
  position: absolute;
  bottom: -6px;
  left: 100%;
  z-index: 1;
  display: none;
  min-width: 240px;
  max-width: 300px;
  padding: 6px;
  margin-left: 4px;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}
.flyoutName {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.flyoutEmpty {
  padding: 10px;
  margin: 0;
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}
.content {
  position: relative;
  display: flex;
  grid-area: content;
  min-width: 0;
  padding: 0 8px;
}
// 引用胶囊：绝对定位在输入框首行开头，textarea 首行用 text-indent 让出位置
.quoteChip {
  position: absolute;
  top: 0;
  left: 10px;
  z-index: 2;
}
.quoted {
  text-indent: var(--quote-indent, 0);
}
.textarea {
  display: block;
  width: 100%;
  max-height: @sender-textarea-max;
  padding: 0;
  overflow-y: auto;
  font-family: inherit;
  font-size: @gtm-font-16;
  font-weight: 400;
  line-height: 24px;
  color: @sender-text;
  resize: none;
  background: transparent;
  border: none;
  outline: none;
  .custom-scrollbar();
  &::placeholder {
    font-weight: 400;
    color: @sender-placeholder;
    opacity: 0.72;
  }
}
// 操作栏子元素直接参与外层网格布局
.actions {
  display: contents;
}
// 圆形图标按钮：内边距 8 + 图标 20 = 36（Figma .prompt-input-btn）
.roundBtn {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 8px;
  color: @sender-text;
  background: transparent;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: background-color 0.2s;
  &:hover {
    background: @gtm-fill-2;
  }
}
// 发送 / 停止：深色底白色图标，未输入时灰色禁用
.sendBtn {
  grid-area: send;
  justify-self: end;
  color: @gtm-white;
  background: @sender-btn-dark;
  &:hover {
    background: @sender-btn-dark;
    opacity: 0.85;
  }
  &:disabled {
    cursor: not-allowed;
    background: @sender-btn-disabled;
    opacity: 1;
  }
}
</style>
