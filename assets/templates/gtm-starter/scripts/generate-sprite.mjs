/**
 * 一次性脚本：将 Lottie 序列帧 PNG 合成为 CSS Sprite Sheet（水平条带）
 * 运行: node scripts/generate-sprite.mjs
 *
 * 采用单行水平布局（而非网格），因为 CSS steps() 动画对 background-position
 * 的插值是线性的。只有所有帧在同一行时，steps(N) 才能精确逐帧移动。
 *
 * awake: 148帧 → 8880×60px (148×60)
 * sleep:  75帧 → 4500×60px (75×60)
 */
import sharp from 'sharp';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { stat } from 'fs/promises';

const FRAME_W = 60;
const FRAME_H = 60;

const BASE = 'packages/shared/src/assets/robotJson';
const OUTPUT = 'packages/web/src/assets/robot';

/** 自然排序：img_0, img_1, ..., img_9, img_10, ... */
function naturalSort(a, b) {
  const numA = parseInt(a.match(/(\d+)/)?.[1] ?? '0', 10);
  const numB = parseInt(b.match(/(\d+)/)?.[1] ?? '0', 10);
  return numA - numB;
}

async function generateSprite(imagesDir, outputFile) {
  const files = (await readdir(imagesDir)).filter((f) => f.endsWith('.png')).sort(naturalSort);
  const count = files.length;
  const canvasW = count * FRAME_W;
  const canvasH = FRAME_H;

  console.log(`  输入: ${count} 张帧图 → 水平条带 ${canvasW}×${canvasH}px`);

  const composites = [];
  for (let i = 0; i < count; i++) {
    const imgBuffer = await readFile(join(imagesDir, files[i]));
    composites.push({
      input: imgBuffer,
      left: i * FRAME_W,
      top: 0,
    });
  }

  await sharp({
    create: {
      width: canvasW,
      height: canvasH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toFile(outputFile);

  const fileStat = await stat(outputFile);
  console.log(`  输出: ${outputFile} (${canvasW}×${canvasH}, ${(fileStat.size / 1024).toFixed(1)}KB)`);
}

console.log('=== 生成 awake sprite sheet ===');
await generateSprite(join(BASE, 'awake/images'), join(OUTPUT, 'awake-sprite.png'));

console.log('=== 生成 sleep sprite sheet ===');
await generateSprite(join(BASE, 'sleep/images'), join(OUTPUT, 'sleep-sprite.png'));

console.log('完成!');
