# Kontaktbögen aus pruefung/bilder: python3 tools/kontakt.py [ende|mitte] [szene ...]
import sys, glob, os, re, json
from PIL import Image, ImageDraw
art = sys.argv[1] if len(sys.argv) > 1 else 'ende'
only = sys.argv[2:]
files = sorted(glob.glob(f'pruefung/bilder/*-{art}.png'))
# Reihenfolge der Szenen aus dem letzten Prüfbericht
order = list(dict.fromkeys(r['id'] for r in json.load(open('pruefung/bericht.json'))))
def key(f):
    m = re.match(r'(.+)-(\d+)-', os.path.basename(f)); return (order.index(m[1]) if m[1] in order else 99, int(m[2]))
files = sorted([f for f in files if not only or re.match(r'(.+)-\d+-', os.path.basename(f))[1] in only], key=key)
W, H, C = 640, 360, 3
for n in range(0, len(files), 12):
    chunk = files[n:n+12]
    rows = (len(chunk) + C - 1) // C
    sheet = Image.new('RGB', (C * W + (C-1)*8, rows * (H + 30)), (40, 40, 44))
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(chunk):
        im = Image.open(f).convert('RGB').resize((W, H))
        x, y = (i % C) * (W + 8), (i // C) * (H + 30)
        sheet.paste(im, (x, y + 30))
        d.text((x + 6, y + 8), os.path.basename(f)[:-4], fill=(255, 200, 120))
    p = f'pruefung/bogen-{art}-{n//12+1}.png'; sheet.save(p); print(p)
