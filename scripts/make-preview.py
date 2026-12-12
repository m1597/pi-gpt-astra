from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import subprocess, json, re

pkg = Path(r'D:\Documents\deepseek-harness\pi-miku-welcome')
out = subprocess.run(
    ['node', '--experimental-transform-types', '-e',
     "import('./src/render.ts').then(async m=>{const s=await import('./src/system.ts');"
     "const art=m.loadPortraits();process.stdout.write(JSON.stringify(m.renderWelcome({cols:120,rows:30,shell:'Pi',data:s.readSystem(),portraits:art})))})"],
    cwd=pkg, capture_output=True, text=True, encoding='utf8')
rows = json.loads(out.stdout)
font_path = 'C:/Users/35368/AppData/Local/Microsoft/Windows/Fonts/CaskaydiaCoveNerdFontMono-Regular.ttf'
font = ImageFont.truetype(font_path, 17)
CW, CH = 9, 18
img = Image.new('RGB', (120 * CW, (len(rows) + 2) * CH), '#1e1e2e')
d = ImageDraw.Draw(img)
Q = {'▘': 1, '▝': 2, '▖': 4, '▗': 8, '▀': 3, '▄': 12, '▌': 5, '▐': 10, '▞': 6, '▚': 9,
     '▛': 7, '▜': 11, '▙': 13, '▟': 14, '█': 15}
for y, line in enumerate(rows):
    x = 0
    fg, bg = (205, 214, 244), None
    for tok in re.split(r'(\x1b\[[0-9;]*m)', line):
        if not tok:
            continue
        m = re.fullmatch(r'\x1b\[([0-9;]*)m', tok)
        if m:
            vals = [int(v) for v in m.group(1).split(';') if v]
            i = 0
            while i < len(vals):
                if vals[i] == 0:
                    fg, bg = (205, 214, 244), None
                elif vals[i] in (38, 48) and i + 4 < len(vals) and vals[i + 1] == 2:
                    c = tuple(vals[i + 2:i + 5])
                    if vals[i] == 38:
                        fg = c
                    else:
                        bg = c
                    i += 4
                i += 1
            continue
        for ch in tok:
            if 0xE000 <= ord(ch) <= 0xF8FF:
                ch = '·'
            if x >= 120:
                break
            px, py = x * CW, y * CH
            if bg:
                d.rectangle((px, py, px + CW - 1, py + CH - 1), fill=bg)
            if ch in Q:
                qm = Q[ch]
                for bit, (dx, dy) in zip((1, 2, 4, 8), ((0, 0), (1, 0), (0, 1), (1, 1))):
                    if qm & bit:
                        x0, y0 = px + dx * CW // 2, py + dy * CH // 2
                        d.rectangle((x0, y0, x0 + CW // 2 - 1, y0 + CH // 2 - 1), fill=fg)
            elif ch != ' ':
                d.text((px, py), ch, fill=fg, font=font)
            x += 1
(pkg / 'docs').mkdir(exist_ok=True)
img.save(pkg / 'docs' / 'preview.png')
print('preview', img.size, 'lines', len(rows))
