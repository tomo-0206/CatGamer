"""Regenerate the code-drawn app icons. Requires Pillow; normal builds do not."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent / 'icons'
ROOT.mkdir(exist_ok=True)
image = Image.new('RGB', (1024, 1024), '#466951')
d = ImageDraw.Draw(image)
d.polygon([(274, 492), (266, 232), (454, 370)], fill='#e6cb68')
d.polygon([(570, 370), (758, 232), (750, 492)], fill='#e6cb68')
d.ellipse((254, 344, 770, 778), fill='#e6cb68')
d.polygon([(303, 419), (302, 301), (394, 372)], fill='#b39842')
d.polygon([(630, 372), (722, 301), (721, 419)], fill='#b39842')
d.rounded_rectangle((392, 506, 420, 560), radius=14, fill='#334b3d')
d.rounded_rectangle((604, 506, 632, 560), radius=14, fill='#334b3d')
d.polygon([(491, 592), (533, 592), (512, 614)], fill='#334b3d')
d.arc((466, 592, 512, 644), 0, 95, fill='#334b3d', width=9)
d.arc((512, 592, 558, 644), 85, 180, fill='#334b3d', width=9)
for a, b in [((314, 572), (374, 584)), ((310, 614), (372, 606)), ((650, 584), (710, 572)), ((652, 606), (714, 614))]:
    d.line([a, b], fill='#b39842', width=9)
for name, size in [('icon-192.png', 192), ('icon-512.png', 512), ('icon-maskable-512.png', 512), ('apple-touch-icon.png', 180)]:
    image.resize((size, size), Image.Resampling.LANCZOS).save(ROOT / name, optimize=True)
print('Generated 4 opaque PNG icons')
