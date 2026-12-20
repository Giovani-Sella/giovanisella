// Monta a cena estática do convite (mesma geometria do post 004): transforms fixos,
// feixe de luz em polígono e título na tela em perspectiva.
(function () {
  const cena = document.querySelector('.convite-cena');
  const tela = cena.querySelector('.convite-cena__tela');
  const projetor = cena.querySelector('.convite-cena__projetor');
  const giovani = cena.querySelector('.convite-cena__giovani');
  const luz = cena.querySelector('.convite-cena__luz');
  const titulo = tela.querySelector('.convite-cena__titulo');

  const LENTE = { x: 0.60, topo: 0.43, base: 0.63 };
  const TELA_DIR = { x: 0.90, topo: 0.19, base: 0.79 };
  const TELA_INF_ESQ = { x: 0.10, y: 0.74 };
  const TECIDO = [[0.105, 0.172], [0.900, 0.078], [0.915, 0.888], [0.098, 0.866]];

  const estado = new Map();
  [tela, projetor, giovani].forEach(el => {
    const e = { tx: 0, ty: 0, r: +(el.dataset.r || 0), s: 1 };
    estado.set(el, e);
    el.style.transform = `rotate(${e.r}deg)`;
  });

  function ponto(el, fx, fy) {
    const { tx, ty, r, s } = estado.get(el);
    const w = el.offsetWidth, h = el.offsetHeight;
    const dx = (fx * w - w / 2) * s, dy = (fy * h - h) * s;
    const rad = r * Math.PI / 180;
    return [el.offsetLeft + w / 2 + tx + dx * Math.cos(rad) - dy * Math.sin(rad),
            el.offsetTop + h + ty + dx * Math.sin(rad) + dy * Math.cos(rad)];
  }

  function quadradoParaQuad(q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
    const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1;
    const g = (dx3 * dy2 - dx2 * dy3) / den, h = (dx1 * dy3 - dx3 * dy1) / den;
    return { a: x1 - x0 + g * x1, b: x3 - x0 + h * x3, c: x0, d: y1 - y0 + g * y1, e: y3 - y0 + h * y3, f: y0, g, h };
  }
  const aplicar = (m, u, v) => { const w = m.g * u + m.h * v + 1; return [(m.a * u + m.b * v + m.c) / w, (m.d * u + m.e * v + m.f) / w]; };

  function posicionarTitulo() {
    const W = tela.offsetWidth, H = tela.offsetHeight;
    const tecido = quadradoParaQuad(TECIDO.map(([x, y]) => [x * W, y * H]));
    const quad = [[0.1, 0.2], [0.9, 0.2], [0.9, 0.8], [0.1, 0.8]].map(([u, v]) => aplicar(tecido, u, v));
    const largura = Math.hypot(quad[1][0] - quad[0][0], quad[1][1] - quad[0][1]);
    const altura = Math.hypot(quad[3][0] - quad[0][0], quad[3][1] - quad[0][1]);
    titulo.style.width = largura + 'px';
    titulo.style.height = altura + 'px';
    const LINHAS = 5, span = titulo.firstElementChild;
    let fonte = altura / (LINHAS * 1.2);
    titulo.style.fontSize = fonte + 'px';
    while (fonte > 4 && (span.offsetHeight > altura + 0.5 || span.offsetWidth > largura + 0.5 || span.offsetHeight > LINHAS * fonte * 1.2 + 1)) {
      fonte *= 0.94; titulo.style.fontSize = fonte + 'px';
    }
    const m = quadradoParaQuad(quad);
    titulo.style.transform = 'matrix3d(' + [m.a / largura, m.d / largura, 0, m.g / largura, m.b / altura, m.e / altura, 0, m.h / altura, 0, 0, 1, 0, m.c, m.f, 0, 1].join(',') + ')';
  }

  function desenharLuz() {
    const pts = [ponto(projetor, LENTE.x, LENTE.topo), ponto(tela, TELA_DIR.x, TELA_DIR.topo), ponto(tela, TELA_DIR.x, TELA_DIR.base),
                 ponto(tela, TELA_INF_ESQ.x, TELA_INF_ESQ.y), ponto(projetor, LENTE.x, LENTE.base)];
    luz.style.clipPath = 'polygon(' + pts.map(([x, y]) => x.toFixed(1) + 'px ' + y.toFixed(1) + 'px').join(', ') + ')';
  }


  // ?camada=nome: mostra só essa camada, com fundo transparente (para montar o PSD)
  const camada = new URLSearchParams(location.search).get('camada');
  if (camada) {
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.querySelectorAll('[data-camada]').forEach(el => { el.style.visibility = el.dataset.camada === camada ? 'visible' : 'hidden'; });
  }

  function montar() { posicionarTitulo(); desenharLuz(); document.body.dataset.pronto = '1'; }
  Promise.all([document.fonts.ready, ...[...document.images].map(i => i.complete ? 0 : new Promise(r => i.onload = i.onerror = r))]).then(montar);
})();
