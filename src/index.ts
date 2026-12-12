import type { ExtensionAPI } from '@earendil-works/pi-coding-agent';
import { loadPortraits, renderWelcome } from './render.ts';
import { readSystem } from './system.ts';

/**
 * pi-gpt-astra — pixel-art welcome header.
 *
 * Left: a transparent portrait drawn with half-block characters, so it works in
 * any terminal without an image protocol. Right: the grouped MON / SYSTEM,
 * STORAGE and SESSION panel. The header is decoration: every failure falls back
 * to Pi's native startup header instead of throwing into the render loop.
 */
export default function piGptAstra(pi: ExtensionAPI): void {
	pi.on('session_start', (_event, ctx) => {
		if (ctx.mode !== 'tui') return;
		try {
			const portraits = loadPortraits();
			ctx.ui.setHeader((tui) => ({
				render(width: number): string[] {
					return renderWelcome({
						cols: width || tui.terminal.columns,
						rows: tui.terminal.rows,
						shell: 'Pi',
						data: readSystem(),
						portraits,
					});
				},
				invalidate(): void {
					/* the header is static apart from terminal size */
				},
			}));
		} catch (error) {
			ctx.ui.notify(`pi-gpt-astra: ${error instanceof Error ? error.message : String(error)}`, 'warning');
		}
	});

	pi.on('session_shutdown', (_event, ctx) => {
		try {
			ctx.ui.setHeader(undefined);
		} catch {
			/* shutdown must never fail */
		}
	});
}
