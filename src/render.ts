import { readFileSync } from 'node:fs';
import type { SystemData } from './system.ts';

const RESET = '\x1b[0m';
const ink = (color: string, text: string) => `\x1b[38;2;${color}m${text}${RESET}`;

const CYAN = '148;226;213';
const BLUE = '137;180;250';
const PINK = '245;194;231';
const YELLOW = '249;226;175';
const WHITE = '205;214;244';
const GREEN = '166;227;161';

/** Portrait frame, keyed by character width. `▀` paints two source pixels per cell. */
export type Portraits = Record<string, string[]>;

const SIZES = [56, 52, 48, 44, 40, 36, 32, 28, 24, 20, 16];

export function loadPortraits(): Portraits {
	const url = new URL('../assets/portraits.json', import.meta.url);
	return JSON.parse(readFileSync(url, 'utf8')) as Portraits;
}

/** Keep ANSI sequences, cut the row after `cols` visible characters. */
export function clamp(text: string, cols: number): string {
	let out = '';
	let used = 0;
	for (let i = 0; i < text.length;) {
		if (text[i] === '\x1b') {
			const m = /^\x1b\[[0-9;]*m/.exec(text.slice(i));
			if (m) {
				out += m[0];
				i += m[0].length;
				continue;
			}
			i += 1;
			continue;
		}
		if (used >= cols) break;
		out += text[i];
		used += 1;
		i += 1;
	}
	return out + RESET;
}

/** Strip ANSI so a row can be measured in terminal columns. */
export function visible(text: string): number {
	return [...text.replace(/\x1b\[[0-9;]*m/g, '')].length;
}

/**
 * The right-hand panel: MON / SYSTEM, STORAGE, SESSION — the layout this
 * package has always drawn, with Nerd Font icons and the original palette.
 */
export function buildPanel(data: SystemData, shell: string): string[] {
	const KEY_WIDTH = 13;
	const rows: string[] = [];
	const line = (icon: string, key: string, value: string, color: string) => {
		const label = `│ ${icon} ${key}`;
		const pad = ' '.repeat(Math.max(1, KEY_WIDTH - (icon.length + key.length + 1)));
		rows.push(ink(color, label) + pad + ink(WHITE, value || ''));
	};

	rows.push(ink(CYAN, '╭─ MON / SYSTEM'));
	line('\ue62a', 'OS', data.os, CYAN);
	line('\uf4bc', 'CPU', data.cpu, BLUE);
	line('\uf4bb', 'GPU', data.gpu, BLUE);
	line('\uefc5', 'RAM', data.ram, PINK);
	line('◇', 'Display', data.display, BLUE);
	if (data.battery && data.battery !== '-') line('◇', 'Battery', data.battery, GREEN);

	if (data.disks.length > 0) {
		rows.push(ink(CYAN, '├─ STORAGE'));
		for (const disk of data.disks) line('◇', disk.name, disk.value, YELLOW);
	}

	rows.push(ink(CYAN, '├─ SESSION'));
	line('◇', 'Shell', shell, PINK);
	line('◇', 'Kernel', data.kernel, PINK);
	line('\uf017', 'Uptime', data.uptime, PINK);
	line('◇', 'Local', data.local, PINK);
	rows.push(ink(CYAN, '╰─'));
	return rows;
}

export interface RenderOptions {
	cols: number;
	rows: number;
	shell: string;
	data: SystemData;
	portraits: Portraits;
	raster?: { rows(count: number, available: number): { cols: number; lines: string[] } | undefined };
	/** Character width of the portrait, or `auto` to pick the largest that fits. */
	width?: number | 'auto';
}

/** Compose the portrait and the panel into header lines. */
export function renderWelcome(options: RenderOptions): string[] {
	const { cols, rows, shell, data, portraits } = options;
	const limit = Math.max(1, Math.floor(cols) - 1);
	const panel = buildPanel(data, shell).map((row) => clamp(row, limit));
	const side = limit >= 62 && rows >= 20;
	if (!side) return panel.slice(0, Math.max(3, rows - 1));

	const hd = options.raster?.rows(panel.length, limit - 48);
	if (hd) return panel.map((row, i) => hd.lines[i] + "   " + clamp(row, limit - hd.cols - 3));

	const byRows = 2 * Math.min(panel.length, Math.max(8, rows - 6));
	const byCols = Math.max(16, limit - 50);
	const maxWidth = options.width === undefined || options.width === 'auto'
		? Math.min(56, byRows, byCols)
		: Math.min(56, byRows, byCols, options.width);
	const size = SIZES.find((s) => s <= maxWidth) ?? 16;
	const portrait = portraits[String(size)];
	if (!portrait) return panel;

	const count = Math.max(portrait.length, panel.length);
	const artTop = Math.floor((count - portrait.length) / 2);
	const panelTop = Math.floor((count - panel.length) / 2);
	const composed = Array.from({ length: count }, (_, row) => {
		const left = portrait[row - artTop] ?? ' '.repeat(size);
		const right = panel[row - panelTop] ?? '';
		return clamp(`${left}   ${right}`, limit);
	});
	return composed.slice(0, Math.max(3, rows - 1));
}
