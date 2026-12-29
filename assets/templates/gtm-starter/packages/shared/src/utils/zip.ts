/*
 * @Description: 极简 ZIP 打包（仅存储、不压缩），用于在浏览器端生成 docx 等 OOXML 文件，无第三方依赖
 */

/** ZIP 条目 */
export interface IZipEntry {
  name: string; // 文件路径（UTF-8）
  content: string; // 文本内容（UTF-8）
}

// 文本编码器
const encoder = new TextEncoder();
// CRC32 查表缓存
let crcTable: Uint32Array | null = null;

/**
 * 获取 CRC32 查表
 * @returns {Uint32Array} 256 项查表
 */
function getCrcTable(): Uint32Array {
  if (crcTable) {
    return crcTable;
  }
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  crcTable = table;
  return table;
}

/**
 * 计算 CRC32
 * @param {Uint8Array} bytes 数据
 * @returns {number} 校验值（无符号 32 位）
 */
function crc32(bytes: Uint8Array): number {
  const table = getCrcTable();
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * 转为 DOS 日期时间
 * @param {Date} date 日期
 * @returns {{ time: number; day: number }} DOS 时间 / 日期
 */
function toDosDateTime(date: Date): { time: number; day: number } {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

/**
 * 打包为 ZIP（method=0 仅存储）
 * @param {IZipEntry[]} entries 条目列表
 * @returns {Uint8Array} ZIP 二进制
 */
export function createZip(entries: IZipEntry[]): Uint8Array {
  const { time, day } = toDosDateTime(new Date());
  const files = entries.map((entry) => {
    const data = encoder.encode(entry.content);
    return { nameBytes: encoder.encode(entry.name), data, crc: crc32(data) };
  });
  const localSize = files.reduce((sum, file) => sum + 30 + file.nameBytes.length + file.data.length, 0);
  const centralSize = files.reduce((sum, file) => sum + 46 + file.nameBytes.length, 0);
  const out = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(out.buffer);
  const offsets: number[] = [];
  let pos = 0;

  // 本地文件头 + 数据
  files.forEach((file) => {
    offsets.push(pos);
    view.setUint32(pos, 0x04034b50, true);
    view.setUint16(pos + 4, 20, true); // 解压所需版本
    view.setUint16(pos + 6, 0x0800, true); // 通用标志：文件名为 UTF-8
    view.setUint16(pos + 8, 0, true); // 压缩方法：仅存储
    view.setUint16(pos + 10, time, true);
    view.setUint16(pos + 12, day, true);
    view.setUint32(pos + 14, file.crc, true);
    view.setUint32(pos + 18, file.data.length, true);
    view.setUint32(pos + 22, file.data.length, true);
    view.setUint16(pos + 26, file.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true); // 扩展字段长度
    out.set(file.nameBytes, pos + 30);
    out.set(file.data, pos + 30 + file.nameBytes.length);
    pos += 30 + file.nameBytes.length + file.data.length;
  });

  // 中央目录
  const centralStart = pos;
  files.forEach((file, index) => {
    view.setUint32(pos, 0x02014b50, true);
    view.setUint16(pos + 4, 20, true); // 创建版本
    view.setUint16(pos + 6, 20, true); // 解压所需版本
    view.setUint16(pos + 8, 0x0800, true);
    view.setUint16(pos + 10, 0, true);
    view.setUint16(pos + 12, time, true);
    view.setUint16(pos + 14, day, true);
    view.setUint32(pos + 16, file.crc, true);
    view.setUint32(pos + 20, file.data.length, true);
    view.setUint32(pos + 24, file.data.length, true);
    view.setUint16(pos + 28, file.nameBytes.length, true);
    view.setUint32(pos + 42, offsets[index], true); // 本地文件头偏移
    out.set(file.nameBytes, pos + 46);
    pos += 46 + file.nameBytes.length;
  });

  // 中央目录结束记录
  view.setUint32(pos, 0x06054b50, true);
  view.setUint16(pos + 8, files.length, true);
  view.setUint16(pos + 10, files.length, true);
  view.setUint32(pos + 12, centralSize, true);
  view.setUint32(pos + 16, centralStart, true);
  return out;
}
