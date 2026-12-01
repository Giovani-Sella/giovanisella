"""Servidor de teste local que imita o GitHub Pages (Jekyll) no essencial.

- Páginas com `permalink:` no cabeçalho (front matter) são servidas nesse endereço.
- O cabeçalho `--- ... ---` é removido antes de enviar a página.
- Endereços inexistentes mostram o 404.html.

Uso:  python3 servidor_local.py   (abre em http://localhost:8000)
"""
import http.server
import os
import re
import sys

RAIZ = os.path.dirname(os.path.abspath(__file__))
PORTA = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
FRONT_MATTER = re.compile(r'\A---\r?\n(.*?)\r?\n---\r?\n', re.S)


def ler_front_matter(caminho):
    with open(caminho, encoding='utf-8') as f:
        texto = f.read()
    m = FRONT_MATTER.match(texto)
    return (m.group(1) if m else None), (texto[m.end():] if m else texto)


def mapear_permalinks():
    mapa = {}
    for pasta, subpastas, arquivos in os.walk(RAIZ):
        subpastas[:] = [d for d in subpastas if not d.startswith(('.', '_'))]
        for nome in arquivos:
            if nome.endswith('.html'):
                caminho = os.path.join(pasta, nome)
                fm, _ = ler_front_matter(caminho)
                m = fm and re.search(r'^permalink:\s*(\S+)', fm, re.M)
                if m:
                    mapa[m.group(1).rstrip('/')] = caminho
    return mapa


class Manipulador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=RAIZ, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')  # sempre a versão mais recente durante o teste
        super().end_headers()

    def enviar_html(self, caminho, status=200):
        _, corpo = ler_front_matter(caminho)
        dados = corpo.encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(dados)))
        self.end_headers()
        self.wfile.write(dados)

    def do_GET(self):
        rota = self.path.split('?')[0].split('#')[0]
        destino = mapear_permalinks().get(rota.rstrip('/'))
        if destino:
            if not rota.endswith('/'):
                self.send_response(301)
                self.send_header('Location', rota + '/')
                self.end_headers()
                return
            return self.enviar_html(destino)
        local = self.translate_path(self.path)
        if os.path.isdir(local):
            local = os.path.join(local, 'index.html')
        if local.endswith('.html') and os.path.isfile(local):
            return self.enviar_html(local)
        if not os.path.exists(self.translate_path(self.path)):
            return self.enviar_html(os.path.join(RAIZ, '404.html'), status=404)
        return super().do_GET()


if __name__ == '__main__':
    print(f'Servindo {RAIZ} em http://localhost:{PORTA}')
    http.server.ThreadingHTTPServer(('', PORTA), Manipulador).serve_forever()
