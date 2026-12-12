# pi-gpt-astra

A responsive welcome header for the [Pi coding agent](https://pi.dev): a transparent
portrait on the left, grouped system information on the right.

![Half-block fallback preview](docs/preview.png)

## What you get

- **HD portrait** in Sixel-capable Windows Terminal. The artwork uses the
  same indexed colors as the CMD welcome image. Its height follows the
  system panel (17 rows with a battery and three disks).
- **Compact fallback** using half-block characters for narrow windows
  and other terminals. The screenshot above shows the character version.
- **Grouped system information** with Nerd Font icons and the original palette.

Set `ASTRA_SIXEL=0` for older Windows Terminal versions or hosts that
filter graphics. Set `ASTRA_SIXEL=1` to enable it in other Sixel terminals.
To use the CMD preset (10 × 20 pixels per cell) even when the launcher omits
`WT_SESSION`, put `{"sixel":true}` in `~/.pi/agent/pi-gpt-astra.json`.
The environment variable takes precedence over the file.
If a long startup listing pushes the header off screen, set
`"quietStartup": "header"` in Pi settings.

## Requirements

- Pi 1.5+ on **Windows** (system information is read through WMI/PowerShell).
- A [Nerd Font](https://www.nerdfonts.com/font-downloads) for the panel icons.
  Without one the icons render as boxes; the layout still works.

## Install

```bash
pi install git:github.com/m1597/pi-gpt-astra
```

Try it for a single session without installing:

```bash
pi -e git:github.com/m1597/pi-gpt-astra
```

## Uninstall

```bash
pi remove git:github.com/m1597/pi-gpt-astra
```

## How it works

| File | Role |
| --- | --- |
| `src/index.ts` | Extension entry: installs the header on `session_start`, restores on shutdown |
| `src/sixel.mjs` | Expands intact row placeholders at terminal write time and restores the writer on shutdown |
| `assets/portrait.idx.gz` | 215 RGB percentage triples followed by 480 × 480 palette indices, zero for transparency |
| `src/render.ts` | Portrait frames, the grouped panel, width/height fitting |
| `src/system.ts` | Reads system information through PowerShell, cached for 60 s |
| `scripts/collect-system-info.ps1` | WMI query, emits one compressed JSON object |
| `assets/portraits.json` | Pre-rendered portrait frames at 16–56 characters wide |

The header is a plain `ctx.ui.setHeader()` component, so it scrolls away with the
conversation and never captures input.

## Credits

- Panel layout adapted from Scott McKendry's MIT-licensed
  [Windots](https://github.com/scottmckendry/Windots) fastfetch config.
- Portrait artwork: the author's own asset.

## License

MIT
