"""Build self-contained photo cards; run from the repository root with CairoSVG installed."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess
import re
import base64
import cairosvg

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
PHOTOS = {
    'clinicflow': ('1763070282928-fe1135165d6d', 'https://unsplash.com/photos/1QcLbPi3S7Y', 'Abdulai Sayni'),
    'patinlibre': ('1732852092974-94edc906c88b', 'https://unsplash.com/photos/ZnKeJA9fO-8', 'Zoshua Colah'),
    'montreal': ('1789442311250-c5f4c7d44556', 'https://unsplash.com/photos/cjwJ4r-jGLA', 'Mathias Reding'),
    'tether': ('1743796055651-41c743ff2465', 'https://unsplash.com/photos/4GD9RphwnZA', 'Carter Hightower'),
    'nicoblocks': ('1690458775954-ad2ed96a5511', 'https://unsplash.com/photos/18S99tiJ1Y4', 'Richard Heinen'),
    'megascans': ('1754232932031-936d20c18864', 'https://unsplash.com/photos/A7Im5h0dX9I', 'Diego Romeo'),
}

def build(item):
    name, (photo, _, _) = item
    background = ASSETS / 'backgrounds' / f'{name}.jpg'
    background.parent.mkdir(exist_ok=True)
    if not background.exists():
        subprocess.run(['curl', '-L', '--fail', '--retry', '2', '--max-time', '40', '-sS',
            f'https://images.unsplash.com/photo-{photo}?w=1000&h=640&fit=crop&q=85', '-o', str(background)], check=True)
    # Keep the existing typography and layout, and bake the photograph into a PNG
    # so GitHub does not need to load external images from inside an SVG.
    source = (ASSETS / f'showcase-{name}-dark.svg').read_text()
    source = source.replace('<defs>', '<defs><linearGradient id="photoShade" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#081324" stop-opacity=".83"/><stop offset=".6" stop-color="#081324" stop-opacity=".72"/><stop offset="1" stop-color="#081324" stop-opacity=".38"/></linearGradient>')
    marker = '<rect x="1" y="1" width="408" height="252" rx="18" fill="#111b2c"/>'
    if marker not in source:
        raise ValueError(f'Unexpected card structure: {name}')
    data = base64.b64encode(background.read_bytes()).decode()
    source = source.replace(marker, marker + f'<image x="1" y="1" width="408" height="252" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,{data}"/><rect x="1" y="1" width="408" height="252" fill="url(#photoShade)"/>')
    source = source.replace('#b3c1d3', '#e0e8f3')
    source = re.sub(r'text\{font-family:[^}]+}', 'text{font-family:DejaVu Sans}', source)
    # High-resolution raster assets look sharp at the original 410px display width.
    cairosvg.svg2png(bytestring=source.encode(), write_to=str(ASSETS / f'showcase-{name}-photo.png'), scale=2)
    print(f'Built {name}', flush=True)

if __name__ == '__main__':
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(build, PHOTOS.items()))
    credits = '# Card photography\n\nProject-themed imagery, not application screenshots. Photos used under the [Unsplash License](https://unsplash.com/license).\n\n'
    credits += '\n'.join(f'- **{name}**: [{author}]({page})' for name, (_, page, author) in PHOTOS.items()) + '\n'
    (ASSETS / 'backgrounds' / 'CREDITS.md').write_text(credits)
