"""Salva no próprio site as imagens de capa dos posts do blog.

Para cada post de posts/posts.json:
  - se a capa já é um arquivo do site (/assets/img/capas/...) e ele existe, não faz nada;
  - se a capa é um link de outro site, baixa a imagem para assets/img/capas/;
  - se é matéria externa sem capa (ou o link da capa quebrou), busca o og:image
    da página da matéria e baixa essa imagem.
O link original fica guardado em "imagem_original", para referência.

Uso: python3 .github/scripts/salvar_capas.py  (a partir da raiz do repositório)
"""
import json
import os
import re
import subprocess
import sys
from urllib.parse import urljoin, urlparse

RAIZ = os.environ.get('RAIZ_SITE', '.')
POSTS = os.path.join(RAIZ, 'posts', 'posts.json')
PASTA = os.path.join(RAIZ, 'assets', 'img', 'capas')
PREFIXO = '/assets/img/capas/'
UA = 'Mozilla/5.0 (compatible; Twitterbot/1.0)'
LIMITE = 8 * 1024 * 1024  # 8 MB

EXTENSOES = {
    'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
    'image/gif': 'gif', 'image/avif': 'avif',
}


def baixar_pagina(url):
    r = subprocess.run(['curl', '-s', '-L', '--max-time', '20', '-A', UA, url],
                       capture_output=True, text=True, errors='replace')
    return r.stdout


def achar_og_image(url):
    html = baixar_pagina(url)
    m = (re.search(r'<meta\s+property="og:image"\s+content="([^"]+)"', html) or
         re.search(r'<meta\s+content="([^"]+)"\s+property="og:image"', html))
    return urljoin(url, m.group(1).replace('&amp;', '&')) if m else None


def tipo_pelos_bytes(caminho):
    with open(caminho, 'rb') as f:
        c = f.read(16)
    if c.startswith(b'\xff\xd8\xff'):
        return 'jpg'
    if c.startswith(b'\x89PNG'):
        return 'png'
    if c[:4] == b'RIFF' and c[8:12] == b'WEBP':
        return 'webp'
    if c[:6] in (b'GIF87a', b'GIF89a'):
        return 'gif'
    if c[4:12] in (b'ftypavif', b'ftypavis'):
        return 'avif'
    return None


def nome_base(post):
    """Nome do arquivo a partir do endereço do post (último trecho do caminho)."""
    caminho = urlparse(post['url']).path.rstrip('/')
    nome = caminho.split('/')[-1] or 'post'
    nome = re.sub(r'\.html?$', '', nome)
    nome = re.sub(r'[^a-z0-9-]+', '-', nome.lower()).strip('-')
    return nome[:80].rstrip('-') or 'post'


def baixar_imagem(url, destino_sem_ext):
    """Baixa a imagem e devolve o caminho final (com extensão) ou None."""
    tmp = destino_sem_ext + '.baixando'
    r = subprocess.run(['curl', '-s', '-L', '--fail', '--max-time', '30', '-A', UA,
                        '--max-filesize', str(LIMITE), '-o', tmp, '-w', '%{content_type}', url],
                       capture_output=True, text=True)
    if r.returncode != 0 or not os.path.exists(tmp) or os.path.getsize(tmp) == 0:
        if os.path.exists(tmp):
            os.remove(tmp)
        return None
    tipo = r.stdout.split(';')[0].strip().lower()
    ext = tipo_pelos_bytes(tmp) or EXTENSOES.get(tipo)
    if not ext:  # não é imagem (página de erro, por exemplo)
        os.remove(tmp)
        return None
    final = f'{destino_sem_ext}.{ext}'
    os.replace(tmp, final)
    return final


def eh_local(imagem):
    return bool(imagem) and imagem.startswith(PREFIXO)


def main():
    with open(POSTS, encoding='utf-8') as f:
        bruto = f.read()
    posts = json.loads(bruto)
    os.makedirs(PASTA, exist_ok=True)
    usados = set()
    mudou = False

    for post in posts:
        imagem = post.get('imagem')
        base = nome_base(post)
        while base in usados:
            base += '-2'
        usados.add(base)

        if eh_local(imagem) and os.path.exists(os.path.join(RAIZ, imagem.lstrip('/'))):
            continue
        if not imagem and not post.get('externo'):
            continue  # post interno sem capa: nada a fazer

        print(f'Capa de: {post["titulo"][:70]}')
        destino = os.path.join(PASTA, base)
        candidatos = []
        if imagem and not eh_local(imagem):
            candidatos.append(imagem)
        if post.get('imagem_original') and post['imagem_original'] not in candidatos:
            candidatos.append(post['imagem_original'])
        salvo = origem = None
        for url in candidatos:
            salvo = baixar_imagem(url, destino)
            if salvo:
                origem = url
                break
        if not salvo and post.get('externo'):
            og = achar_og_image(post['url'])
            if og:
                salvo = baixar_imagem(og, destino)
                origem = og if salvo else None
        if not salvo:
            print('  não foi possível baixar a imagem; capa mantida como está')
            continue

        # Remove versões antigas com outra extensão
        for ext in set(EXTENSOES.values()):
            antigo = f'{destino}.{ext}'
            if antigo != salvo and os.path.exists(antigo):
                os.remove(antigo)
        post['imagem'] = PREFIXO + os.path.basename(salvo)
        post['imagem_original'] = origem
        mudou = True
        print(f'  salva em {post["imagem"]}')

    if mudou:
        with open(POSTS, 'w', encoding='utf-8') as f:
            f.write(json.dumps(posts, ensure_ascii=False, indent=2) + ('\n' if bruto.endswith('\n') else ''))
        print('posts.json atualizado.')
    else:
        print('Nenhuma alteração necessária.')


if __name__ == '__main__':
    sys.exit(main())
