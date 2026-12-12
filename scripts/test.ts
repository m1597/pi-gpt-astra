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

process.exit(failed === 0 ? 0 : 1);
