# The app icons of the web apps (2C Driver, 2C Board, 2C Broker, 2C Shipper, 2C Portal, 2C Checker, 2C Rider): the 2C logo (truck and 2C) over a band with the name of the app. Run: python3 make_icons.py
from PIL import Image, ImageDraw, ImageFont
import os
HERE = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(HERE, '2c-logo.png')      # the 2C Trucking logo
FONT = '/usr/share/fonts/opentype/inter/InterDisplay-Black.otf'
RED, INK, BLUE, GREEN = (217, 49, 36), (17, 17, 17), (30, 64, 175), (4, 120, 87)      # BLUE: 2C Broker, GREEN: 2C Shipper (MANU, December 14)
MAROON = (127, 29, 29)      # 2C Portal, the one log-in for every app (update 78)
ORANGE = (194, 65, 12)      # 2C Checker, the CY checker's app (update 85)
TEAL = (15, 118, 110)       # 2C Rider, the rider's app (update 99)
import sys
ONLY = sys.argv[1:]          # names to make, e.g. 2c-rider; none = all
logo = Image.open(LOGO).convert('RGBA').crop((0, 0, 1062, 506))
def icon(word, band, size=1024):
    im = Image.new('RGB', (size, size), (255, 255, 255)); d = ImageDraw.Draw(im)
    w = int(size * 0.88); h = int(w * logo.height / logo.width)
    lg = logo.resize((w, h), Image.LANCZOS)
    top = int(size * 0.075); im.paste(lg, ((size - w) // 2, top), lg)
    y0 = top + h + int(size * 0.045)
    d.rounded_rectangle((int(size * 0.06), y0, size - int(size * 0.06), size - int(size * 0.06)), radius=int(size * 0.07), fill=band)
    fs = int(size * 0.24)
    while True:
        f = ImageFont.truetype(FONT, fs); bb = d.textbbox((0, 0), word, font=f)
        if bb[2] - bb[0] <= size * 0.78: break
        fs -= 4
    bh = size - int(size * 0.06) - y0; tw, th = bb[2] - bb[0], bb[3] - bb[1]
    d.text(((size - tw) // 2 - bb[0], y0 + (bh - th) // 2 - bb[1]), word, font=f, fill=(255, 255, 255))
    return im
for name, word, band in [('2c-driver', 'DRIVER', RED), ('2c-board', 'BOARD', INK), ('2c-broker', 'BROKER', BLUE), ('2c-shipper', 'SHIPPER', GREEN), ('2c-portal', 'PORTAL', MAROON), ('2c-checker', 'CHECKER', ORANGE), ('2c-rider', 'RIDER', TEAL)]:
    if ONLY and name not in ONLY: continue
    big = icon(word, band)
    for s in (512, 192, 180, 32):
        big.resize((s, s), Image.LANCZOS).save(os.path.join(HERE, '%s-%d.png' % (name, s)), optimize=True)
print('ok')
