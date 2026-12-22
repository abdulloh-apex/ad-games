"""Makes the small app icons from assets/brand/ad.svg: the black AD mark on a plain gold tile (no white background), with the holiday hat. Run: python3 tools/brand.py"""
import cairosvg, io, os, re
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); D = re.search(r' d="([^"]+)"', open(A + '/brand/ad.svg').read()).group(1)
HAT = '<g transform="translate(74 -4) scale(.66)"><path fill="#d9232f" d="M30 158 66 56 114 14 176 8 198 30 194 48 150 52 124 94 176 134Z"/><path fill="#a3121d" d="M66 148 78 88 104 40 122 46 98 92 98 146Z"/><rect x="-2" y="124" width="232" height="38" rx="19" transform="rotate(-11 114 143)" fill="#fbfbfd"/><circle cx="213" cy="39" r="25" fill="#fbfbfd"/></g>'
def icon(size, hat=True, r=56, plain=False):
    mark = f'<g transform="translate(26 {104 if hat else 74}) scale(.6)"><g transform="translate(-51 -47)"><path fill="#0c0d10" fill-rule="evenodd" d="{D}"/></g></g>'
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84d"/><stop offset="1" stop-color="#f6b40c"/></linearGradient></defs><rect width="256" height="256" rx="{r}" fill="url(#g)"/>{mark}{"<g transform=\'translate(-62 28)\'>" + HAT + "</g>" if hat else ""}</svg>'
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode(), output_width=size))).convert('RGBA')
if __name__ == '__main__':
    icon(256).save(A + '/logo-xmas.png'); icon(64).save(A + '/favicon-xmas.png'); icon(256, False).save(A + '/logo.png')
