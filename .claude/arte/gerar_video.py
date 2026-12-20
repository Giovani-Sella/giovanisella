"""Gera vídeo em loop com o stop-motion da cena do convite (tela, luz, projetor, Giovani, papel caindo).

uso: python3 gerar_video.py <config.json> <pasta_camadas> <gif_papel> <saida.mp4|previa.png> [t_previa]

As camadas (PNG transparentes, tamanho do quadro) vêm da página HTML com ?camada=textos|tela|titulo-tela|projetor|giovani.
config.json: tamanho [W,H], escala (px por px CSS), duracao (s), caixas {tela|projetor|giovani: [left, top, width] em px CSS},
largura_cena, papel_altura (fração de H), papel_x {esq,dir}, papel_y {esq,dir}, quedas [[início_s, "esq"|"dir"], ...], semente.
"""
import json, math, random, subprocess, sys
from PIL import Image, ImageChops, ImageDraw, ImageSequence

CFG_PATH, D, GIF, SAIDA = sys.argv[1:5]
CFG = json.load(open(CFG_PATH))
W, H = CFG['tamanho']; ESC = CFG.get('escala', 2); DUR = CFG.get('duracao', 20.0); FPS = 25
FUNDO = (248, 248, 246)

def camada(n): return Image.open(f'{D}/{n}.png').convert('RGBA')

ASPECTO = {'tela': 1156 / 1200, 'projetor': 627 / 900, 'giovani': 1400 / 595}
caixas = {k: tuple(x * ESC for x in (v[0], v[1], v[2], v[2] * ASPECTO[k])) for k, v in CFG['caixas'].items()}
img = {'tela': Image.alpha_composite(camada('tela'), camada('titulo-tela')),
       'projetor': camada('projetor'), 'giovani': camada('giovani')}
textos = camada('textos')

# Mesmos pontos e amplitudes do site (posts/004-convite-para-tcc.html)
LENTE = (0.60, 0.43, 0.63); TELA_DIR = (0.90, 0.19, 0.79); TELA_INF_ESQ = (0.10, 0.74)
AMP = {'tela': (1.12, 0.0084, 0.0175), 'projetor': (2.8, 0.028, 0.0105), 'giovani': (1.54, 0.0175, 0.014)}
LARG_CENA = CFG.get('largura_cena', 700) * ESC

def parametros(el, e):
    x, y, w, h = caixas[el]
    ox, oy = x + w / 2, y + h                        # origem: centro da base (como no CSS)
    r = math.radians(e['r']); c, s = math.cos(r) * e['s'], math.sin(r) * e['s']
    return ox, oy, c, s, e['tx'], e['ty']

def ponto(el, e, fx, fy):
    x, y, w, h = caixas[el]
    ox, oy, c, s, tx, ty = parametros(el, e)
    dx, dy = x + fx * w - ox, y + fy * h - oy
    return ox + tx + dx * c - dy * s, oy + ty + dx * s + dy * c

def transformar(el, e):
    ox, oy, c, s, tx, ty = parametros(el, e)
    det = c * c + s * s; a, b = c / det, s / det
    X0, Y0 = ox + tx, oy + ty
    coef = (a, b, ox - a * X0 - b * Y0, -b, a, oy + b * X0 - a * Y0)   # inversa do afim
    return img[el].transform((W, H), Image.AFFINE, coef, resample=Image.BICUBIC)

# Degradê da luz: amarelo (30%) -> vermelho (16%), horizontal
grad = Image.new('RGBA', (W, 1))
for x in range(W):
    t = x / (W - 1)
    grad.putpixel((x, 0), (round(255 - 33 * t), round(228 - 118 * t), round(120 - 20 * t), round(255 * (0.3 - 0.14 * t))))
grad = grad.resize((W, H))

def luz(est):
    pts = [ponto('projetor', est['projetor'], LENTE[0], LENTE[1]),
           ponto('tela', est['tela'], TELA_DIR[0], TELA_DIR[1]),
           ponto('tela', est['tela'], TELA_DIR[0], TELA_DIR[2]),
           ponto('tela', est['tela'], *TELA_INF_ESQ),
           ponto('projetor', est['projetor'], LENTE[0], LENTE[2])]
    m = Image.new('L', (W * 2, H * 2)); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in pts], fill=255)
    m = m.resize((W, H), Image.LANCZOS)
    c = grad.copy(); c.putalpha(ImageChops.multiply(grad.getchannel('A'), m))
    return c

# Papel caindo (GIF original de fundo branco): "darker" faz o branco sumir no fundo da página
alt = round(H * CFG.get('papel_altura', 1.0))
papel = []
for fr in ImageSequence.Iterator(Image.open(GIF)):
    f = fr.convert('RGB').crop((0, 2, fr.width, fr.height - 2))
    papel.append(f.resize((round(f.width * alt / f.height), alt), Image.LANCZOS))
DUR_PAPEL = len(papel) * 0.04
quedas = CFG.get('quedas', [])
PX, PY = CFG.get('papel_x', {'esq': -90, 'dir': 90}), CFG.get('papel_y', {'esq': 0, 'dir': 0})

def desenhar_papel(base, t):
    for ini, lado in quedas:
        dt = (t - ini) % DUR
        if dt >= DUR_PAPEL: continue
        f = papel[min(int(dt / 0.04), len(papel) - 1)]
        if lado == 'dir': f = f.transpose(Image.FLIP_LEFT_RIGHT)
        x = PX['esq'] if lado == 'esq' else W - f.width + PX['dir']; y = PY[lado]
        reg = base.crop((x, y, x + f.width, y + f.height))
        base.paste(ImageChops.darker(reg, f), (x, y))

rnd = random.Random(CFG.get('semente', 912))
estados = [{el: {'tx': rnd.uniform(-1, 1) * mov * LARG_CENA, 'ty': rnd.uniform(-1, 1) * mov * LARG_CENA * 0.6,
                 'r': rnd.uniform(-1, 1) * rot, 's': 1 + rnd.uniform(-1, 1) * esc}
            for el, (rot, esc, mov) in AMP.items()} for _ in range(round(DUR / 0.8))]
_cache = {}
def cena(i):
    if i not in _cache:
        est = estados[i]; c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        c.alpha_composite(transformar('tela', est['tela'])); c.alpha_composite(luz(est))
        c.alpha_composite(transformar('projetor', est['projetor'])); c.alpha_composite(transformar('giovani', est['giovani']))
        c.alpha_composite(textos)
        _cache.clear(); _cache[i] = c
    return _cache[i]

def quadro(t):
    base = Image.new('RGB', (W, H), FUNDO); desenhar_papel(base, t)
    b = base.convert('RGBA'); b.alpha_composite(cena(int(t / 0.8) % len(estados)))
    return b.convert('RGB')

if SAIDA.endswith('.png'):
    quadro(float(sys.argv[5]) if len(sys.argv) > 5 else 2.0).save(SAIDA); sys.exit()

n = round(DUR * FPS)
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                       '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p',
                       '-movflags', '+faststart', SAIDA], stdin=subprocess.PIPE)
for k in range(n):
    ff.stdin.write(quadro(k / FPS).tobytes())
ff.stdin.close(); ff.wait(); print('ok', SAIDA)
