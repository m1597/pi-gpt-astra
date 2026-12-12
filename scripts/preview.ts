import { renderWelcome, loadPortraits } from '../src/render.ts';
import { readSystem } from '../src/system.ts';

const cols = Number(process.env.COLS ?? 120);
const rows = Number(process.env.ROWS ?? 30);
const lines = renderWelcome({
	cols,
	rows,
	shell: 'Pi',
	data: readSystem(),
	portraits: loadPortraits(),
});
process.stdout.write(`\n${lines.join('\n')}\n`);
