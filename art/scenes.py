"""Wide editorial scenes."""
import dishes as D
from dishes import *
def group(fn, loc, rot=0, s=1):
    old = set(bpy.data.objects); fn(); new = [o for o in bpy.data.objects if o not in old]
    e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e); [setattr(o, 'parent', e) for o in new if not o.parent]; at(e, loc, (0, 0, rot), s)
def heat():  # one tomato, four temperatures
    for i, ch in enumerate((0, .28, .58, .95)):
        m = food(f'th{i}', '#cb1f0f', '#ad1209', 1.6, .13+.1*i, .02+.14*i, 7, .3, (.6, .1, .04), coat=.8-.15*i, char=ch, chscale=2.2)
        o = lathe('t', [(0, .14), (.12, .04), (.45, -.02), (.86, .25), (.98, .72), (.8, 1.22), (.42, 1.44), (.16, 1.4), (0, 1.32)], m, 160, 90, lambda p, a, t, i=i: [p[0]*(1+.028*math.cos(a*5)+fbm((p[0]+i*3, p[1], p[2]), 1.4+i*.6)*(.03+.055*i)), p[1]*(1+.028*math.cos(a*5)+fbm((p[0]+i*3, p[1], p[2]), 1.4+i*.6)*(.03+.055*i)), p[2]*(1-.035*i)])
        x = -3.6+i*2.4; at(o, (x, 0, .02), (0, 0, i*40)); 
        for k in range(5): leaf((x, 0, 1.37*(1-.035*i)), .52-.05*i, (0, 8-4*i, k*72+i*17), 'herb')
        tube('st', [(x, 0, 1.33*(1-.035*i)), (x+.03, 0, 1.55*(1-.035*i)), (x+.12, .02, 1.72*(1-.035*i))], .045, M('herb'), 10)
def embers():
    R = random.Random(2)
    for i in range(150):
        s = R.uniform(.35, .8); at(blob('e', (s, s*R.uniform(.6, 1), s*R.uniform(.5, .8)), M('ember' if R.random() < .72 else 'ash'), .22, 1.5, .55, 40, i), (R.uniform(-8, 8), R.uniform(-4, 6), R.uniform(-.2, .7)), [R.uniform(0, 360) for _ in range(3)])
def table():
    group(lambda: flatbread('tomato'), (-3.1, .9, 0), 20, .95); group(lambda: chunk_skewers('chicken'), (1.35, 1.5, 0), 18, .82); group(lambda: burger(), (.1, -1.35, 0), 0, .78)
    group(tomatoes, (-1.0, 3.2, 0), 0, .7); group(corn, (4.7, -.55, 0), -22, .82); group(fries, (-2.7, -2.0, 0), 0, .6); group(lambda: drink('blue'), (2.45, -1.75, 0), 40, .72)
    group(lambda: drink('lemonade'), (-5.3, -1.2, 0), 10, .72); group(cheesecake, (4.6, 2.7, 0), 20, .62); group(lambda: flatbread('onion'), (-5.4, 3.3, 0), 60, .8)
def layers():  # exploded burger
    z = 0; bun_bot(0); lettuce(.75, 1.22, 1); patty(1.15, 1.12, .3, seed=1); cheese(1.98, rot=25, drop=.7)
    for x, y in ((-.48, -.35), (.5, -.3), (.02, .52)): tomato_slice((x, y, 2.35), .55, (4, 6, rnd.uniform(0, 90)))
    for x, y, r in ((-.5, -.3, .5), (.45, -.35, .55), (.1, .4, .6)): onion_ring((x, y, 2.86), r, (6, -5, 0))
    lettuce(3.28, 1.12, 5, .8); bun_top(3.55)
S = {'heat': (heat, BLUSH, dict(cam=(0, -12, 2.4), look=(0, 0, .9), lens=42), (1920, 960)),
     'embers': (embers, '#1c0408', dict(cam=(0, -7, 4.2), look=(0, .6, .2), lens=48, keyp=14, fill=.05, dof=.9), (1920, 1200)),
     'table': (table, BLUSH, dict(cam=(0, -4.6, 13), look=(0, .55, 0), lens=44, keyp=1300, key=(-7, -2, 9)), (1920, 1200)),
     'layers': (layers, TOMATO, dict(cam=(0, -13, 3.2), look=(0, 0, 2.15), lens=76), (1200, 1500))}
if __name__ == '__main__':
    for n in sys.argv[1:]:
        fn, bg, c, res = S[n]; rnd.seed(8); fresh(); fn(); studio(bg, res=tuple(int(r*Q) for r in res), **c); shoot(f'{OUT}/scene-{n}.png', 44 if Q > .6 else 28)
