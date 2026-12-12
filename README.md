# pi-gpt-astra

A pixel-art welcome header for the [Pi coding agent](https://pi.dev): a transparent
portrait on the left, grouped system information on the right.

![preview](docs/preview.png)

## What you get

- **Portrait on the left** — drawn with half-block characters (`▀ ▄ █`), so it works
  in any terminal, including ones that support no image protocol at all.
  Transparent pixels stay transparent: your terminal background shows through.
- **Grouped panel on the right** — `MON / SYSTEM`, `STORAGE` and `SESSION`, with
  Nerd Font icons and the original palette.
- **Adapts to the window** — the portrait picks the largest frame that fits both the
  width left over by the panel and the height left over by Pi's editor.
- **Never breaks the TUI** — if anything fails (no PowerShell, missing assets), Pi's
  native startup header is kept instead.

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
