"""Generates the illustrated page backgrounds in code/assets/backgrounds/ (watercolor-like SVG)."""
import math, random, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'code', 'assets', 'backgrounds')
os.makedirs(OUT, exist_ok=True)

def f(v): return ('%.1f' % v).rstrip('0').rstrip('.')

WC = '''<filter id="wc" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="{seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="{scale}" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="0.35"/></filter>'''

def svg(w, h, defs, body, seed=3, scale=5):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<defs>{WC.format(seed=seed, scale=scale)}{defs}</defs><g filter="url(#wc)">{body}</g></svg>')

def grad(id_, inner, outer, mid=None):
    stops = f'<stop offset="0" stop-color="{inner}"/>' + (f'<stop offset=".55" stop-color="{mid}"/>' if mid else '') + f'<stop offset="1" stop-color="{outer}"/>'
    return f'<radialGradient id="{id_}" cx=".5" cy=".85" r=".9">{stops}</radialGradient>'

def lgrad(id_, a, b):
    return f'<linearGradient id="{id_}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'

# ---------- shapes ----------
def leaf(x, y, length, width, angle, fill, rib=None, op=.9):
    p = f'M0 0Q{f(width)} {f(-length*.45)} 0 {f(-length)}Q{f(-width)} {f(-length*.45)} 0 0Z'
    r = f'<path d="M0 0L0 {f(-length*.85)}" stroke="{rib}" stroke-width=".8" fill="none" opacity=".5"/>' if rib else ''
    return f'<g transform="translate({f(x)} {f(y)}) rotate({f(angle)})" opacity="{op}"><path d="{p}" fill="{fill}"/>{r}</g>'

def sprig(x, y, length, angle, n, leaf_len, leaf_w, fill, stem, rib=None, op=.9, tip=True):
    out = [f'<g transform="translate({f(x)} {f(y)}) rotate({f(angle)})">',
           f'<path d="M0 0Q{f(length*.08)} {f(-length*.5)} 0 {f(-length)}" stroke="{stem}" stroke-width="1.4" fill="none" opacity=".8"/>']
    for i in range(n):
        t = (i + 1) / (n + 1)
        side = 1 if i % 2 else -1
        out.append(leaf(length*.04*math.sin(t*3), -length*t, leaf_len*(1-t*.35), leaf_w*(1-t*.3), side*(48 - t*10), fill, rib, op))
    if tip: out.append(leaf(0, -length, leaf_len*.7, leaf_w*.7, 0, fill, rib, op))
    out.append('</g>')
    return ''.join(out)

def round_sprig(x, y, length, angle, n, r, fill, stem, op=.75):
    """Eucalyptus-like branch with round leaves (gold sprigs)."""
    out = [f'<g transform="translate({f(x)} {f(y)}) rotate({f(angle)})" opacity="{op}">',
           f'<path d="M0 0Q{f(length*.1)} {f(-length*.5)} 0 {f(-length)}" stroke="{stem}" stroke-width="1.2" fill="none"/>']
    for i in range(n):
        t = (i + 1) / (n + 1)
        for side in (-1, 1):
            rr = r * (1 - t * .4)
            out.append(f'<ellipse cx="{f(side*rr*1.3)}" cy="{f(-length*t)}" rx="{f(rr*.55)}" ry="{f(rr*1.25)}" fill="{fill}" transform="rotate({side*40} {f(side*rr*1.3)} {f(-length*t)})"/>')
    out.append(f'<ellipse cx="0" cy="{f(-length-r*.6)}" rx="{f(r*.6)}" ry="{f(r*.75)}" fill="{fill}"/></g>')
    return ''.join(out)

def flower5(x, y, r, grad_id, center, dots, rot=0, n=5, op=.92, petal_w=.62):
    out = [f'<g transform="translate({f(x)} {f(y)}) rotate({f(rot)})" opacity="{op}">']
    for i in range(n):
        a = 360 / n * i
        out.append(f'<ellipse cx="0" cy="{f(-r*.55)}" rx="{f(r*petal_w*.62)}" ry="{f(r*.55)}" fill="url(#{grad_id})" transform="rotate({f(a)})"/>')
    out.append(f'<circle r="{f(r*.2)}" fill="{center}"/>')
    for i in range(7):
        a = i * 2 * math.pi / 7
        out.append(f'<circle cx="{f(math.cos(a)*r*.17)}" cy="{f(math.sin(a)*r*.17)}" r="{f(r*.035+.4)}" fill="{dots}"/>')
    out.append('</g>')
    return ''.join(out)

def pointed_flower(x, y, r, grad_id, center, rot=0, n=7, op=.9):
    out = [f'<g transform="translate({f(x)} {f(y)}) rotate({f(rot)})" opacity="{op}">']
    for i in range(n):
        a = 360 / n * i
        out.append(f'<path d="M0 0Q{f(r*.38)} {f(-r*.5)} 0 {f(-r)}Q{f(-r*.38)} {f(-r*.5)} 0 0Z" fill="url(#{grad_id})" transform="rotate({f(a)})"/>')
    out.append(f'<circle r="{f(r*.16)}" fill="{center}"/></g>')
    return ''.join(out)

def rose(x, y, r, outer, mid, deep, op=.95, rot=0):
    out = [f'<g transform="translate({f(x)} {f(y)}) rotate({f(rot)})" opacity="{op}">',
           f'<circle r="{f(r)}" fill="{outer}"/>']
    for i in range(5):                                   # outer petals
        a = i * 72
        out.append(f'<ellipse cx="0" cy="{f(-r*.62)}" rx="{f(r*.55)}" ry="{f(r*.45)}" fill="{outer}" transform="rotate({a})"/>')
    out.append(f'<circle r="{f(r*.72)}" fill="{mid}"/>')
    for k, (rr, sw) in enumerate([(.6, 1.6), (.45, 1.5), (.3, 1.4), (.17, 1.3)]):   # swirl
        a0 = k * 70
        out.append(f'<path d="M{f(r*rr)} 0A{f(r*rr)} {f(r*rr)} 0 1 1 {f(-r*rr*.6)} {f(-r*rr*.8)}" stroke="{deep}" stroke-width="{sw}" fill="none" opacity=".7" stroke-linecap="round" transform="rotate({a0})"/>')
    out.append(f'<circle r="{f(r*.12)}" fill="{deep}"/></g>')
    return ''.join(out)

def bud(x, y, r, fill, angle, stem, sepal):
    return (f'<g transform="translate({f(x)} {f(y)}) rotate({f(angle)})"><path d="M0 0L0 {f(r*2.2)}" stroke="{stem}" stroke-width="1"/>'
            f'<ellipse cx="0" cy="0" rx="{f(r*.75)}" ry="{f(r)}" fill="{fill}"/>'
            f'<path d="M{f(-r*.7)} {f(r*.3)}Q0 {f(r*1.6)} {f(r*.7)} {f(r*.3)}" fill="{sepal}"/></g>')

# ---------- 1. ocean: fish and bubbles at the bottom ----------
def fish(x, y, s, flip=False, rot=0, body='#f59a7a', belly='#ffd1bd', fin='#ee7f63'):
    sx = -s if flip else s
    return (f'<g transform="translate({f(x)} {f(y)}) rotate({f(rot)}) scale({f(sx)} {f(s)})">'
            f'<path d="M-14 0C-22 -9 -30 -12 -34 -10C-30 -4 -30 4 -34 10C-30 12 -22 9 -14 0Z" fill="{fin}" opacity=".9"/>'   # tail
            f'<path d="M-15 1C-11 -12 6 -16 18 -7C23 -3 23 4 18 7C6 15 -11 12 -15 1Z" fill="{body}"/>'
            f'<path d="M-10 4C-2 11 10 11 17 6C10 7 -1 7 -10 4Z" fill="{belly}" opacity=".9"/>'
            f'<path d="M-2 -11C2 -19 8 -19 11 -12Z" fill="{fin}" opacity=".85"/>'                                             # top fin
            f'<path d="M0 4C3 9 7 10 9 8C6 6 3 5 0 4Z" fill="{fin}"/>'
            f'<circle cx="11" cy="-2" r="4.2" fill="#fffaf5"/><circle cx="12.2" cy="-1.6" r="2.3" fill="#3a2a2a"/><circle cx="12.9" cy="-2.4" r=".8" fill="#fff"/>'
            f'<path d="M18 3Q20 4 21 3" stroke="#b5523f" stroke-width=".9" fill="none" stroke-linecap="round"/></g>')

def ocean():
    W, H = 400, 165
    defs = (lgrad('sea1', '#7cc2b8', '#a6d8d0') + lgrad('sea2', '#68b5ab', '#93cdc4'))
    body = [f'<path d="M0 52Q50 40 100 50T200 48T300 46T400 42V{H}H0Z" fill="url(#sea1)" opacity=".5"/>',
            f'<path d="M0 88Q60 74 120 85T240 82T400 76V{H}H0Z" fill="url(#sea2)" opacity=".45"/>',
            f'<path d="M0 128Q70 116 140 126T280 123T400 118V{H}H0Z" fill="#5aa79d" opacity=".3"/>']
    # light streaks on the waves
    for (x, y, w) in [(40, 60, 50), (170, 56, 40), (300, 53, 60), (90, 95, 40), (250, 91, 55), (350, 132, 30)]:
        body.append(f'<path d="M{x} {y}q{w/2} -5 {w} 0" stroke="#e8f7f4" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"/>')
    fishes = [(30, 52, .8, False, -8), (120, 95, .65, True, 6), (205, 40, .55, False, 4), (300, 88, .9, True, -5),
              (360, 140, .7, False, 10), (60, 150, 1.0, False, -4), (180, 160, .75, True, 8), (250, 196, .85, False, -6),
              (95, 205, .6, True, 0), (385, 205, .95, True, -10), (150, 128, .45, False, 12), (330, 30, .45, True, -6)]
    for x, y, s, fl, r in fishes:
        body.append(fish(x, 22 + y * .62, s * .9, fl, r))
    rnd = random.Random(7)
    for i in range(26):
        x, y, r = rnd.uniform(5, 395), rnd.uniform(14, 160), rnd.uniform(1.5, 4.5)
        body.append(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="none" stroke="#f2fbf9" stroke-width="1" opacity=".75"/>')
    return svg(W, H, defs, ''.join(body), seed=5, scale=3)

# ---------- 2. scattered watercolor flowers (tile) ----------
def petals():
    W, H = 300, 420
    defs = (grad('pk', '#e79aa6', '#f7cdd2', '#efb2bb') + grad('yl', '#e6c868', '#f6e3a5') + lgrad('gr', '#93ab8e', '#b9cbb2'))
    b = []
    pale = .55
    b.append(f'<g opacity="{pale}">')
    b.append(flower5(150, 260, 34, 'pk', '#d9b44c', '#8a5a3a', rot=12))
    b.append(rose(70, 110, 20, '#f1dd8c', '#e8cc6c', '#c9a843', op=.9))
    b.append(rose(255, 330, 18, '#f1dd8c', '#e8cc6c', '#c9a843', op=.9, rot=40))
    b.append(sprig(240, 120, 95, 35, 8, 22, 7, 'url(#gr)', '#8fa58a', '#6f8a6a'))
    b.append(leaf(40, 30, 38, 9, 160, 'url(#gr)', '#6f8a6a'))
    b.append(leaf(70, 400, 34, 8, -120, 'url(#gr)', '#6f8a6a'))
    b.append(leaf(285, 40, 30, 9, 200, '#e8d07a', '#c2a54e'))
    b.append(leaf(30, 330, 36, 9, 30, '#e8d07a', '#c2a54e'))
    # stem with pink buds
    for (x, y, a) in [(60, 210, 60), (200, 40, -70)]:
        b.append(f'<g transform="translate({x} {y}) rotate({a})"><path d="M0 0Q30 -4 70 -2" stroke="#a3b59b" stroke-width="1.3" fill="none"/>')
        for k, (bx, by, ba) in enumerate([(70, -2, 0), (55, -12, -30), (40, 8, 30), (30, -10, -40)]):
            b.append(f'<ellipse cx="{bx}" cy="{by}" rx="5.5" ry="7.5" fill="url(#pk)" transform="rotate({ba} {bx} {by})"/>')
            b.append(f'<path d="M{bx*.6} {by*.3}L{bx} {by}" stroke="#a3b59b" stroke-width="1"/>')
        b.append('</g>')
    # berry clusters
    rnd = random.Random(11)
    for (cx, cy) in [(260, 210), (120, 360), (20, 160)]:
        for i in range(6):
            b.append(f'<ellipse cx="{f(cx+rnd.uniform(-16,16))}" cy="{f(cy+rnd.uniform(-14,14))}" rx="4" ry="5.5" fill="#f0b8c0" transform="rotate({rnd.randint(-40,40)} {cx} {cy})"/>')
    b.append(flower5(20, 420, 22, 'pk', '#d9b44c', '#8a5a3a', rot=-20))   # crosses the tile edge (wraps)
    b.append(flower5(320, 0, 22, 'pk', '#d9b44c', '#8a5a3a', rot=-20))
    b.append('</g>')
    return svg(W, H, defs, ''.join(b), seed=9, scale=4)

# ---------- 3. rose bouquets in two corners, gold sprigs in the others ----------
def rose_bouquet():
    W = H = 260
    defs = lgrad('lf', '#557a52', '#86a77c')
    b = []
    for (x, y, l, a) in [(150, 60, 70, -100), (130, 95, 80, -150), (205, 120, 70, 160), (210, 50, 60, -40), (110, 40, 55, -70), (170, 140, 60, 140)]:
        b.append(sprig(x, y, l, a, 5, 20, 7, 'url(#lf)', '#4f6e4b', '#3d5a3a', op=.9))
    for (x, y, l, a) in [(120, 120, 45, -130), (230, 90, 40, 100)]:
        b.append(round_sprig(x, y, l, a, 4, 4, '#3f5e3c', '#3f5e3c', op=.8))
    b.append(rose(172, 74, 40, '#f6c9cf', '#eea7b2', '#c9566e'))
    b.append(rose(226, 122, 31, '#f9d6da', '#f2b9c2', '#d06f83', rot=60))
    b.append(rose(122, 116, 27, '#f8d0d6', '#efafba', '#c95d74', rot=120))
    for (x, y, a) in [(230, 45, 20), (100, 70, -30), (250, 160, 30), (140, 150, -10)]:
        b.append(bud(x, y, 7, '#e58c9d', a, '#4f6e4b', '#557a52'))
    return W, H, defs, ''.join(b)

def gold_sprigs():
    W, H = 160, 260
    b = [round_sprig(30, 260, 230, 8, 13, 9, '#e6c595', '#d9b27a', op=.55),
         round_sprig(30, 200, 120, 40, 7, 8, '#ecd0a6', '#d9b27a', op=.5),
         round_sprig(14, 150, 110, -12, 7, 7, '#efd8b4', '#d9b27a', op=.45)]
    return W, H, '', ''.join(b)

# ---------- 4. watercolor garden: coral and blue flowers with teal leaves ----------
def garden_cluster(seed, blue=True):
    W = H = 260
    rnd = random.Random(seed)
    defs = (grad('co', '#e98c7d', '#fbd3c6', '#f4ad9c') + grad('pe', '#f3a99b', '#fde1d8') +
            grad('bl', '#4f68b8', '#a9b8e8', '#7d93d6') + lgrad('tl', '#7fc1ae', '#b8e2d6'))
    b = []
    for i in range(7):
        b.append(sprig(rnd.uniform(10, 120), rnd.uniform(10, 120), rnd.uniform(70, 120), rnd.uniform(60, 200), 5, 24, 8, 'url(#tl)', '#7ab3a1', '#5c9a87', op=.8))
    for i in range(3):     # seed sprigs
        x, y, a = rnd.uniform(60, 160), rnd.uniform(40, 150), rnd.uniform(80, 180)
        b.append(f'<g transform="translate({f(x)} {f(y)}) rotate({f(a)})"><path d="M0 0Q8 -20 4 -45" stroke="#7a8f5a" stroke-width="1" fill="none"/>'
                 + ''.join(f'<circle cx="{f(4+(k%2)*6-3)}" cy="{f(-12-k*8)}" r="2.4" fill="#6d7f45"/>' for k in range(4)) + '</g>')
    b.append(flower5(40, 40, 62, 'co', '#f6d36b', '#b3262f', rot=rnd.uniform(0, 70), op=.82, petal_w=.75))
    b.append(flower5(118, 22, 40, 'pe', '#f6d36b', '#b3262f', rot=rnd.uniform(0, 70), op=.8, petal_w=.75))
    b.append(flower5(28, 130, 38, 'pe', '#f6d36b', '#b3262f', rot=rnd.uniform(0, 70), op=.8, petal_w=.75))
    if blue:
        b.append(pointed_flower(150, 70, 38, 'bl', '#2c3555', rot=rnd.uniform(0, 50), op=.8))
    return W, H, defs, ''.join(b)

def placed(W, H, defs, body, transform, seed):
    return svg(W, H, defs, f'<g transform="{transform}">{body}</g>', seed=seed, scale=5)

files = {'ocean.svg': ocean(), 'petals.svg': petals()}
W, H, d, body = rose_bouquet()
files['roses-tr.svg'] = svg(W, H, d, body, seed=2)
files['roses-bl.svg'] = placed(W, H, d, body, f'translate({W} {H}) rotate(180)', 4)
W, H, d, body = gold_sprigs()
files['gold-tl.svg'] = placed(W, H, d, body, f'translate(0 {H}) scale(1 -1)', 6)
files['gold-br.svg'] = placed(W, H, d, body, f'translate({W} 0) scale(-1 1)', 8)
W, H, d, body = garden_cluster(1, True)
files['garden-tl.svg'] = svg(W, H, d, body, seed=1)
W, H, d, body = garden_cluster(2, True)
files['garden-tr.svg'] = placed(W, H, d, body, f'translate({W} 0) scale(-1 1)', 3)
W, H, d, body = garden_cluster(3, False)
files['garden-bl.svg'] = placed(W, H, d, body, f'translate(0 {H}) scale(1 -1)', 5)
W, H, d, body = garden_cluster(4, True)
files['garden-br.svg'] = placed(W, H, d, body, f'translate({W} {H}) scale(-1 -1)', 7)
for name, content in files.items():
    open(os.path.join(OUT, name), 'w').write(content + '\n')
    print(name, len(content))
