import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

// Indexed 480x480 CMD portrait. Each palette entry is an RGB percentage
// triple. Index zero is transparent. No terminal escapes in the asset.
let source;
function portrait() {
  if (source) return source;
  const raw = gunzipSync(readFileSync(new URL('../assets/portrait.idx.gz', import.meta.url)));
  const offset = raw.length - 480 * 480;
  if (offset !== 215 * 3) throw new Error('Invalid portrait');
  const colors = [''];
  for (let i = 0; i < offset; i += 3)
    colors.push('#' + colors.length + ';2;' + raw.subarray(i, i + 3).join(';'));
  return source = { pixels: raw.subarray(offset), colors };
}

function encode(bits) {
  let out = '';
  for (let i = 0; i < bits.length;) {
    let j = i + 1;
    while (j < bits.length && bits[j] === bits[i]) j++;
    if (j === bits.length && !bits[i]) break;
    const glyph = String.fromCharCode(63 + bits[i]);
    out += j - i > 3 ? '!' + (j - i) + glyph : glyph.repeat(j - i);
    i = j;
  }
  return out;
}

// Separate raster per text row so Pi can repaint or scroll any subset.
function strip(top, height, size) {
  const { pixels, colors } = portrait();
  const defined = new Set();
  const bands = [];
  for (let y = 0; y < height; y += 6) {
    const layers = new Map();
    for (let k = 0; k < 6 && y + k < height; k++) {
      const sy = Math.floor((top + y + k + .5) * 480 / size);
      for (let x = 0; x < size; x++) {
        const index = pixels[sy * 480 + Math.floor((x + .5) * 480 / size)];
        if (!index) continue;
        if (!layers.has(index)) layers.set(index, new Uint8Array(size));
        layers.get(index)[x] |= 1 << k;
      }
    }
    const lines = [];
    for (const [index, bits] of layers) {
      lines.push((defined.has(index) ? '#' + index : colors[index]) + encode(bits));
      defined.add(index);
    }
    bands.push(lines.join('$') || '?');
  }
  return '\x1bP0;1;0q"1;1;' + size + ';' + height + bands.join('-') + '\x1b\\';
}

let cached;
export function frame(count, width = 10, height = 20) {
  if (![count,width,height].every(n => Number.isInteger(n) && n > 0) ||
      count > 40 || height > 64 || count * height > 1024) return;
  const key = [count,width,height].join('-');
  if (key === cached?.key) return cached;
  const size = count * height;
  const cols = Math.ceil(size / width);
  const strips = Array.from({ length: count }, (_, i) => strip(i * height, height, size));
  return cached = { key, cols, strips };
}

/** Pi measures OSC as zero cells. Expand only complete, intact placeholders
 * at the terminal boundary, after Pi has clipped and positioned each row. */
export function attachRaster(tui, measure = true) {
  const terminal = tui.terminal;
  const original = terminal.write;
  const id = 'astra-' + Math.random().toString(36).slice(2);
  let width = 10, height = 20, active;
  const token = new RegExp('\\x1b\\]777;' + id + ';([0-9-]+);(\\d+)\\x07( +)([^\\r\\n]*\\r\\n)?', 'g');
  function write(data) {
    if (active && typeof data === 'string' && data.includes(id)) {
      data = data.replace(token, (_, key, row, spaces, tail = '') => {
        if (key !== active.key || spaces.length < active.cols || !active.strips[row]) return spaces + tail;
        // Pi replays the screen as CRLF text into scrollback on exit. A
        // 20px strip occupies four 6px Sixel bands. At the bottom margin
        // the last band can scroll the screen before Pi's own newline.
        // Let CRLF reserve the next row first, then paint one row above it.
        // Absolute-position TUI repaints have no CRLF and stay inline.
        if (tail) return spaces + tail + '\x1b7\x1b[1A' + active.strips[row] + '\x1b8';
        return '\x1b7' + active.strips[row] + '\x1b8\x1b[' + active.cols + 'C' + spaces.slice(active.cols);
      });
    }
    return original.call(terminal, data);
  }
  terminal.write = write;
  const unsubscribe = !measure ? undefined : tui.addInputListener?.(data => {
    const m = /^\x1b\[6;(\d+);(\d+)t$/.exec(data);
    if (m && +m[1] > 0 && +m[2] > 0) {
      height = +m[1]; width = +m[2];
      tui.requestRender();
    }
  });
  if (unsubscribe) terminal.write('\x1b[16t');
  return {
    rows(count, available) {
      if (Math.ceil(count * height / width) > available) return;
      try { active = frame(count, width, height); } catch { return; }
      if (!active) return;
      const cols = active.cols;
      return { cols, lines: active.strips.map((_, i) =>
        '\x1b]777;' + id + ';' + active.key + ';' + i + '\x07' + ' '.repeat(cols)) };
    },
    dispose() {
      unsubscribe?.();
      if (terminal.write === write) terminal.write = original;
    }
  };
}
