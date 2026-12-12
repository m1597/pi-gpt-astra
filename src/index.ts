import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { ExtensionAPI } from '@earendil-works/pi-coding-agent';
import { loadPortraits, renderWelcome } from './render.ts';
import { readSystem } from './system.ts';
import { attachRaster } from './sixel.mjs';

function localSixel(): boolean | undefined {
	try {
		const dir = process.env.PI_CODING_AGENT_DIR || join(homedir(), '.pi', 'agent');
		const config = JSON.parse(readFileSync(join(dir, 'pi-gpt-astra.json'), 'utf8'));
		if (typeof config.sixel === 'boolean') return config.sixel;
	} catch { /* Missing or invalid local preference: use terminal detection. */ }
	return undefined;
}

export default function piGptAstra(pi: ExtensionAPI): void {
	let dispose: (() => void) | undefined;
	pi.on('session_start', (_event, ctx) => {
		if (ctx.mode !== 'tui') return;
		try {
			const portraits = loadPortraits();
			const override = process.env.ASTRA_SIXEL;
			const forced = override === '1' ? true : override === '0' ? false : localSixel();
			const hd = forced ?? (Boolean(process.env.WT_SESSION) && !process.env.TMUX);
			ctx.ui.setHeader((tui) => {
				dispose?.();
				const raster = hd ? attachRaster(tui, forced !== true) : undefined;
				dispose = raster?.dispose;
				return {
					render(width: number): string[] {
						return renderWelcome({
							cols: width || tui.terminal.columns, rows: tui.terminal.rows,
							shell: 'Pi', data: readSystem(), portraits, raster,
						});
					},
					invalidate() {},
				};
			});
		} catch (error) {
			dispose?.();
			ctx.ui.notify(`pi-gpt-astra: ${error instanceof Error ? error.message : String(error)}`, 'warning');
		}
	});
	pi.on('session_shutdown', (_event, ctx) => {
		dispose?.();
		dispose = undefined;
		ctx.ui.setHeader(undefined);
	});
}
