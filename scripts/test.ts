import { renderWelcome, loadPortraits, visible } from '../src/render.ts';
import { readSystem } from '../src/system.ts';

const portraits = loadPortraits();
const data = readSystem();
let failed = 0;

for (const [cols, rows] of [[120, 30], [100, 30], [80, 24], [60, 20], [40, 15]] as const) {
	const lines = renderWelcome({ cols, rows, shell: 'Pi', data, portraits });
	const tooWide = lines.filter((line) => visible(line) > cols);
	const bottom = lines.some((line) => line.includes('╰─'));
	const ok = tooWide.length === 0 && (rows < 18 || bottom) && lines.length <= Math.max(rows - 1, 3);
	if (!ok) failed += 1;
	console.log(
		`${cols}x${rows}: lines=${lines.length} maxWidth=${Math.max(...lines.map(visible))} ` +
		`panel=${bottom} overflow=${tooWide.length} ${ok ? 'ok' : 'FAIL'}`,
	);
}

import assert from 'node:assert/strict';
import { attachRaster, frame } from '../src/sixel.mjs';
import { buildPanel } from '../src/render.ts';

const sample = { ...data, battery: '100%', disks: Array.from('CDE', name => ({name, value: '1 GB'})) };
assert.equal(buildPanel(sample, 'Pi').length, 17);
let sent = '';
const write = (s: string) => { sent = s; };
const terminal = { write };
const raster = attachRaster({ terminal });
const hd = renderWelcome({cols:120, rows:30, shell:'Pi', data:sample, portraits, raster});
assert.equal(hd.length, 17);
assert.equal(frame(17)?.cols, 34);
terminal.write(hd.join('\r\n'));
assert.equal(sent.split('\x1bP0;1;0q"1;1;340;20').length - 1, 17);
assert(!sent.includes(']777;'));
assert(sent.includes('╰─'));
terminal.write(hd[4]);
assert.equal(sent.split('\x1bP').length - 1, 1);
assert(!renderWelcome({cols:70, rows:24, shell:'Pi', data:sample, portraits, raster}).join('').includes(']777;'));
raster.dispose();
assert.equal(terminal.write, write);
const preset = attachRaster({ terminal, addInputListener: () => assert.fail('CMD preset must skip size probing') }, false);
assert.equal(preset.rows(17, 71)?.cols, 34);
preset.dispose();
console.log('Sixel: 17 rows, 34 columns, isolated row redraw and fallback ok');
process.exitCode = failed === 0 ? 0 : 1;
