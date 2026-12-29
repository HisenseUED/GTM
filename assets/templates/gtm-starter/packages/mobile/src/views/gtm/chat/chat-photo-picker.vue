<template>
  <!-- 照片选择（演示）：模拟系统相册底部选择面板，内置几张价格 / 竞品截图，点选即可作为图片上传；也可「从相册选择」调用真实文件选择 -->
  <van-popup v-model:show="visible" position="bottom" round teleport="#gtmMobileLayout" :class="$style.popup">
    <header :class="$style.header">
      <button type="button" :class="$style.cancel" @click="visible = false">取消</button>
      <span :class="$style.title">照片</span>
      <button type="button" :class="$style.confirm" :disabled="!checked.length" @click="onConfirm">
        添加{{ checked.length ? `（${checked.length}）` : '' }}
      </button>
    </header>
    <p :class="$style.tip">演示相册 · 最多还可选择 {{ maxCount }} 张，支持 jpg、png、webp，单张不超过 10MB</p>
    <ul :class="$style.grid">
      <!-- 真实选择入口 -->
      <li :class="[$style.tile, $style.local]" @click="onPickLocal">
        <van-icon name="photograph" size="26" />
        <span>从相册选择</span>
      </li>
      <li v-for="item in SAMPLES" :key="item.id" :class="$style.tile" @click="toggle(item.id)">
        <img :src="item.url" :alt="item.name" :class="$style.img" />
        <span :class="[$style.badge, indexOf(item.id) > -1 && $style.badgeOn]">{{ indexOf(item.id) > -1 ? indexOf(item.id) + 1 : '' }}</span>
      </li>
    </ul>
  </van-popup>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端照片选择（演示）：内置 8 张演示截图，多选后以图片形式加入输入框；超出可选张数时提示
 */
import { ref, watch } from 'vue';
import { showToast } from 'vant';
import { IMAGE_TIPS } from '@chatbi/shared/utils/gtm-images';

/** 演示照片 */
export interface IDemoPhoto {
  id: string;
  name: string; // 文件名
  size: number; // 字节数
  url: string; // 预览地址
}
interface Props {
  maxCount: number; // 还可选择的张数
}
const props = defineProps<Props>();
const visible = defineModel<boolean>('show', { default: false });
const emit = defineEmits<{
  (e: 'confirm', photos: IDemoPhoto[]): void;
  (e: 'pick-local'): void;
}>();

/**
 * 生成一张演示截图（渐变底 + 白色卡片 + 迷你柱状图）
 * @param {string} title 卡片标题
 * @param {string} from 渐变起色
 * @param {string} to 渐变止色
 * @param {number[]} bars 柱高（0-100）
 * @returns {string} svg dataURL
 */
function makeSample(title: string, from: string, to: string, bars: number[]): string {
  const rects = bars
    .map((h, i) => `<rect x="${60 + i * 48}" y="${300 - h * 1.6}" width="30" height="${h * 1.6}" rx="6" fill="${to}" opacity="${0.55 + i * 0.07}"/>`)
    .join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
    `<rect width="400" height="400" fill="url(#g)"/>` +
    `<rect x="24" y="24" width="352" height="352" rx="24" fill="#fff" fill-opacity="0.94"/>` +
    `<text x="48" y="74" font-size="22" font-weight="600" fill="#1d2129" font-family="sans-serif">${title}</text>` +
    `<rect x="48" y="92" width="120" height="8" rx="4" fill="#e5e6eb"/>${rects}` +
    `<rect x="48" y="318" width="304" height="2" fill="#e5e6eb"/></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
const SAMPLES: IDemoPhoto[] = [
  { id: 'demo-1', name: 'IMG_0231.jpg', size: 1.4 * 1024 * 1024, url: makeSample('京东 · 65E7Q 价格', '#e8fffb', '#00aaa6', [58, 64, 52, 70, 46]) },
  { id: 'demo-2', name: 'IMG_0232.jpg', size: 2.1 * 1024 * 1024, url: makeSample('拼多多 · 百亿补贴', '#fff7e8', '#ff7d00', [40, 48, 72, 66, 80]) },
  { id: 'demo-3', name: 'IMG_0233.jpg', size: 1.8 * 1024 * 1024, url: makeSample('抖音直播间价格', '#ffece8', '#f53f3f', [60, 44, 38, 70, 58]) },
  { id: 'demo-4', name: 'IMG_0234.jpg', size: 2.6 * 1024 * 1024, url: makeSample('天猫 · 详情页截图', '#e8f3ff', '#165dff', [50, 56, 62, 54, 68]) },
  { id: 'demo-5', name: 'IMG_0235.jpg', size: 1.2 * 1024 * 1024, url: makeSample('TCL 65Q9L 降价', '#f5e8ff', '#722ed1', [76, 70, 62, 54, 46]) },
  { id: 'demo-6', name: 'IMG_0236.jpg', size: 2.9 * 1024 * 1024, url: makeSample('竞品参数对比', '#e8ffea', '#00b42a', [44, 60, 52, 66, 58]) },
  { id: 'demo-7', name: 'IMG_0237.jpg', size: 1.6 * 1024 * 1024, url: makeSample('渠道销量趋势', '#e8fffb', '#22bbb3', [30, 42, 55, 63, 78]) },
  { id: 'demo-8', name: 'IMG_0238.jpg', size: 2.3 * 1024 * 1024, url: makeSample('价格监控截图', '#f2f3f5', '#4e5969', [64, 52, 58, 46, 60]) },
];
// 已勾选（按勾选顺序）
const checked = ref<string[]>([]);
watch(visible, (value) => {
  if (value) {
    checked.value = [];
  }
});
const indexOf = (id: string): number => checked.value.indexOf(id);
/**
 * 勾选 / 取消勾选
 * @param {string} id 照片 ID
 */
function toggle(id: string): void {
  if (checked.value.includes(id)) {
    checked.value = checked.value.filter((item) => item !== id);
    return;
  }
  if (checked.value.length >= props.maxCount) {
    showToast(IMAGE_TIPS.count);
    return;
  }
  checked.value = [...checked.value, id];
}
/**
 * 调用真实文件选择
 */
function onPickLocal(): void {
  visible.value = false;
  emit('pick-local');
}
/**
 * 确认：按勾选顺序回传
 */
function onConfirm(): void {
  emit('confirm', checked.value.map((id) => SAMPLES.find((item) => item.id === id)).filter((item): item is IDemoPhoto => !!item));
  visible.value = false;
}
</script>
<style module lang="less">
.popup {
  top: auto;
  display: flex;
  flex-direction: column;
  max-height: 80vh;
  padding-bottom: env(safe-area-inset-bottom);
  background: @gtm-white;
}
.header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  height: 52px;
  padding: 0 16px;
}
.title {
  font-size: @gtm-font-16;
  font-weight: 600;
  color: @gtm-text-1;
}
.cancel,
.confirm {
  padding: 0;
  font-size: @gtm-font-14;
  background: none;
  border: none;
}
.cancel {
  color: @gtm-text-2;
}
.confirm {
  color: @gtm-primary;
  &:disabled {
    color: @gtm-text-4;
  }
}
.tip {
  margin: 0;
  padding: 0 16px 8px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 0 4px 12px;
  margin: 0;
  overflow-y: auto;
  list-style: none;
}
.tile {
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
  background: @gtm-fill-2;
}
.local {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: @gtm-font-12;
  color: @gtm-text-2;
}
.img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
// 右上角勾选序号圈
.badge {
  position: absolute;
  top: 6px;
  right: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 22px;
  height: 22px;
  font-size: @gtm-font-12;
  color: @gtm-white;
  background: rgba(0, 0, 0, 0.2);
  border: 1.5px solid @gtm-white;
  border-radius: 50%;
}
.badgeOn {
  background: @gtm-primary;
}
</style>
