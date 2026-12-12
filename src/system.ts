import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export interface SystemData {
	os: string;
	cpu: string;
	gpu: string;
	ram: string;
	display: string;
	battery: string;
	kernel: string;
	uptime: string;
	local: string;
	disks: { name: string; value: string }[];
}

const SCRIPT = fileURLToPath(new URL('../scripts/collect-system-info.ps1', import.meta.url));

let cached: { at: number; data: SystemData } | undefined;

const FALLBACK: SystemData = {
	os: 'Windows',
	cpu: '-',
	gpu: '-',
	ram: '-',
	display: '-',
	battery: '-',
	kernel: '-',
	uptime: '-',
	local: '-',
	disks: [],
};

/**
 * Read the grouped system information shown on the right of the welcome screen.
 * PowerShell is used because WMI is the only reliable source for all fields on
 * Windows; results are cached for a minute so repeated Pi starts stay fast.
 */
export function readSystem(force = false): SystemData {
	if (!force && cached && Date.now() - cached.at < 60_000) return cached.data;
	let data = FALLBACK;
	try {
		const result = spawnSync(
			'powershell.exe',
			['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', SCRIPT],
			{ encoding: 'utf8', timeout: 8000, windowsHide: true },
		);
		const parsed = JSON.parse(String(result.stdout ?? '').trim()) as Partial<SystemData>;
		if (parsed && parsed.os) {
			data = {
				...FALLBACK,
				...parsed,
				disks: Array.isArray(parsed.disks) ? parsed.disks : [],
			} as SystemData;
		}
	} catch {
		/* keep the fallback: the header is decoration and must never throw */
	}
	cached = { at: Date.now(), data };
	return data;
}
