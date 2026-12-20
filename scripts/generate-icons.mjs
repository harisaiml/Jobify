import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const outputDirectory = join(process.cwd(), "public");
const lime = [196, 240, 77];
const ink = [0, 0, 0];

function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

function png(size) {
  const border = Math.max(10, Math.round(size * 0.07));
  const pixels = Buffer.alloc((size * 3 + 1) * size);
  const blocks = [
    [0.27, 0.24, 0.18, 0.16],
    [0.57, 0.24, 0.16, 0.16],
    [0.57, 0.39, 0.16, 0.26],
    [0.40, 0.55, 0.33, 0.16],
    [0.40, 0.54, 0.16, 0.19],
  ];
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 3 + 1);
    pixels[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const isBorder = x < border || y < border || x >= size - border || y >= size - border;
      const inMark = blocks.some(([left, top, width, height]) => x >= left * size && x < (left + width) * size && y >= top * size && y < (top + height) * size);
      const color = isBorder || inMark ? ink : lime;
      const offset = row + 1 + x * 3;
      pixels[offset] = color[0];
      pixels[offset + 1] = color[1];
      pixels[offset + 2] = color[2];
    }
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

await mkdir(outputDirectory, { recursive: true });
for (const [filename, size] of [["icon.png", 192], ["apple-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512]]) {
  await writeFile(join(outputDirectory, filename), png(size));
}

const faviconPng = png(64);
const iconHeader = Buffer.alloc(22);
iconHeader.writeUInt16LE(0, 0);
iconHeader.writeUInt16LE(1, 2);
iconHeader.writeUInt16LE(1, 4);
iconHeader[6] = 64;
iconHeader[7] = 64;
iconHeader.writeUInt16LE(1, 10);
iconHeader.writeUInt16LE(32, 12);
iconHeader.writeUInt32LE(faviconPng.length, 14);
iconHeader.writeUInt32LE(22, 18);
await writeFile(join(outputDirectory, "favicon.ico"), Buffer.concat([iconHeader, faviconPng]));
