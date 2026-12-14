
(() => {
  if (window.__tccInstalado) return;
  window.__tccInstalado = true;
  const TOPO = (window.top === window);
  const HOST_ID = '__tcc_host';
  // Os ouvintes abaixo são registrados antes de qualquer código do site (script de
  // inicialização) e na fase de captura da janela: assim o site não consegue bloquear
  // os cliques no painel nem o Shift + clique.

  function noPainel(ev) {
    const c = ev.composedPath ? ev.composedPath() : [];
    return c.some((el) => el && el.id === HOST_ID);
  }
  function linkDoEvento(ev) {
    const c = ev.composedPath ? ev.composedPath() : [];
    for (const el of c) if (el && el.tagName && el.tagName.toUpperCase() === 'A' && el.href) return el;
    return null;
  }

  // Teclado: primeiro os atalhos do painel; depois, teclas digitadas no painel não chegam ao site.
  window.addEventListener('keydown', (ev) => {
    if (window.__tccTecla && window.__tccTecla(ev)) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    if (noPainel(ev)) ev.stopImmediatePropagation();
  }, true);

  // Eventos dentro do painel não chegam ao site (a ação padrão, como digitar, continua).
  for (const tipo of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend',
                      'keyup', 'keypress', 'input', 'focusin', 'focusout', 'wheel', 'dblclick', 'contextmenu']) {
    window.addEventListener(tipo, (ev) => {
      if (noPainel(ev)) { ev.stopImmediatePropagation(); return; }
      if (ev.shiftKey && ['mousedown', 'pointerdown', 'mouseup', 'pointerup'].includes(tipo)) {
        ev.preventDefault(); ev.stopImmediatePropagation();   // Shift + clique não navega
      }
    }, true);
  }
  window.addEventListener('auxclick', (ev) => { if (ev.shiftKey && !noPainel(ev)) { ev.preventDefault(); ev.stopImmediatePropagation(); } }, true);

  window.addEventListener('click', async (ev) => {
    if (noPainel(ev)) {                       // cliques no painel: tratados aqui mesmo
      ev.stopImmediatePropagation();
      const c = ev.composedPath();
      const b = c.find((el) => el && el.dataset && el.dataset.a);
      if (b && window.__tccBotao) { ev.preventDefault(); window.__tccBotao(b); }
      return;
    }
    if (!ev.shiftKey) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const a = linkDoEvento(ev);
    if (!a) {
      if (TOPO) window.__tccAviso && window.__tccAviso('O ponto clicado não é um link. Abra a matéria e use "Registrar página atual" (Alt+P).');
      else window.top.postMessage({tcc: 'aviso', texto: 'O ponto clicado não é um link.'}, '*');
      return;
    }
    const r = a.getBoundingClientRect();
    const estado = await window.tccAcao({acao: 'link', url: a.href,
      texto: (a.innerText || a.textContent || a.title || '').trim(),
      x: Math.round(r.left + window.scrollX), y: Math.round(r.top + window.scrollY), pagina: location.href});
    if (TOPO) window.__tccRender && window.__tccRender(estado);
    else window.top.postMessage({tcc: 'atualizar'}, '*');
  }, true);

  if (!TOPO) return;

  window.addEventListener('message', (ev) => {
    if (!ev.data || !ev.data.tcc) return;
    if (ev.data.tcc === 'aviso') window.__tccAviso && window.__tccAviso(ev.data.texto);
    else window.__tccAtualizar && window.__tccAtualizar();
  });

  // ------------------------------------------------------------------ painel
  const MOTIVOS = ['Site fora do ar', 'Capa sem matérias', 'Menos de 10 matérias na capa', 'Outro'];
  let ui = null;                // elementos do painel
  let modo = null, motivo = '';
  let ultimos = [], versao = -1, primeiraVez = true;

  const acao = async (d) => { const e = await window.tccAcao(d); render(e); return e; };

  function montar() {
    if (document.getElementById(HOST_ID) || !document.documentElement) return;
    const host = document.createElement('div');
    host.id = HOST_ID;
    host.style.cssText = 'all:initial;position:fixed;top:8px;right:8px;z-index:2147483647;';
    document.documentElement.appendChild(host);
    const raiz = host.attachShadow({mode: 'open'});
    raiz.innerHTML = `
      <style>
        * { box-sizing:border-box; font-family: Arial, sans-serif; }
        .p { width:330px; max-height:90vh; overflow:auto; background:#fff; color:#111;
             border:2px solid #1f4e79; border-radius:8px; box-shadow:0 4px 16px rgba(0,0,0,.35);
             font-size:13px; line-height:1.35; }
        .t { background:#1f4e79; color:#fff; padding:6px 8px; display:flex; justify-content:space-between; align-items:center; }
        .t b { font-size:14px; }
        .c { padding:8px; }
        .cont { font-size:22px; font-weight:bold; margin:4px 0; }
        .ok { color:#1e7b34; }
        ol { margin:4px 0 6px 0; padding-left:22px; max-height:28vh; overflow:auto; }
        li { margin:2px 0; word-break:break-word; }
        li small { color:#666; }
        button { font-size:12px; margin:2px 2px 2px 0; padding:4px 7px; cursor:pointer;
                 border:1px solid #888; border-radius:4px; background:#f3f3f3; color:#111; }
        button.prim { background:#1e7b34; color:#fff; border-color:#1e7b34; font-weight:bold; }
        button.sel { background:#1f4e79; color:#fff; border-color:#1f4e79; }
        .msg { background:#fff2cc; border:1px solid #d6b656; padding:4px 6px; margin:4px 0; border-radius:4px; }
        .sub { color:#555; font-size:12px; }
        .min .c { display:none; }
        .p.min { width:auto; max-width:200px; }
        .p.min #tit { display:none; }
        #curto { display:none; font-weight:bold; margin-right:6px; }
        .p.min #curto { display:inline; }
        input { font-size:12px; width:100%; margin:2px 0; }
        .caixa { border:2px solid #d6b656; background:#fff2cc; padding:6px; margin:6px 0; border-radius:6px; display:none; }
        .caixa #cxt { font-weight:bold; margin-bottom:4px; }
        a { color:#1f4e79; }
      </style>
      <div class="p" id="p">
        <div class="t"><b id="tit">Seleção de links</b><b id="curto"></b>
          <span><button data-a="lado" title="Trocar o painel de lado">⇆</button><button data-a="min" id="min" title="Minimizar">–</button></span></div>
        <div class="c">
          <div id="veic"></div>
          <div class="cont" id="cont"></div>
          <div class="caixa" id="cx">
            <div id="cxt"></div>
            <div id="cxmot">
              ${MOTIVOS.map((m) => `<button data-a="motivo" data-v="${m}">${m}</button>`).join('')}
              <input id="motx" placeholder="Detalhe (opcional; obrigatório em 'Outro')">
            </div>
            <button data-a="cxok" id="cxok" class="prim">Confirmar</button><button data-a="cxno">Cancelar (Esc)</button>
          </div>
          <div id="msg"></div>
          <ol id="lista"></ol>
          <div id="conf"></div>
          <div>
            <button data-a="desf" title="Alt+Z">Desfazer último</button>
            <button data-a="pag" title="Alt+P">Registrar página atual</button>
            <button data-a="capa" title="Alt+H">Voltar à capa</button>
          </div>
          <div>
            <button data-a="menos">Concluir com menos de 10</button>
            <button data-a="pular">Pular veículo</button>
            <button data-a="ant">Refazer veículo anterior</button>
          </div>
          <div class="sub">Shift + clique registra o link. Clique normal navega.</div>
        </div>
      </div>`;
    const $ = (id) => raiz.getElementById(id);
    ui = {host, raiz, $};
    primeiraVez = true; versao = -1;
    acao({acao: 'estado'});
  }

  function aviso(t) {
    if (!ui) return;
    const m = ui.$('msg');
    m.innerHTML = t ? '<div class="msg"></div>' : '';
    if (t) m.firstChild.textContent = t;
  }
  window.__tccAviso = aviso;

  function salvarPainel() {
    window.tccAcao({acao: 'painel', min: ui.$('p').classList.contains('min'), esquerda: !!ui.host.style.left});
  }
  function aplicarPainel(pp) {
    ui.$('p').classList.toggle('min', !!pp.min);
    ui.$('min').textContent = pp.min ? '+' : '–';
    if (pp.esquerda) { ui.host.style.right = ''; ui.host.style.left = '8px'; }
    else { ui.host.style.left = ''; ui.host.style.right = '8px'; }
  }
  function abrirCaixa(m, texto, comMotivo) {
    modo = m; motivo = '';
    ui.$('cxt').textContent = texto; ui.$('motx').value = '';
    ui.raiz.querySelectorAll('[data-a="motivo"]').forEach((b) => b.classList.remove('sel'));
    ui.$('cxmot').style.display = comMotivo ? 'block' : 'none';
    ui.$('cx').style.display = 'block';
    ui.$('p').scrollTop = 0;
  }
  function fecharCaixa() { if (ui) ui.$('cx').style.display = 'none'; modo = null; }
  const caixaAberta = () => ui && ui.$('cx').style.display === 'block';

  function confirmarCaixa() {
    if (modo === 'anterior') { fecharCaixa(); aviso('Abrindo o veículo anterior…'); acao({acao: 'anterior'}); return; }
    const x = ui.$('motx').value.trim();
    if (!motivo || (motivo === 'Outro' && !x)) { aviso('Escolha o motivo (e escreva o detalhe, se for "Outro").'); return; }
    const texto = x ? (motivo === 'Outro' ? x : motivo + ': ' + x) : motivo;
    const qual = modo;
    fecharCaixa(); aviso('Salvando…');
    acao({acao: qual, motivo: texto});
  }

  window.__tccBotao = (b) => {
    const a = b.dataset.a;
    if (a === 'desf') acao({acao: 'desfazer'});
    else if (a === 'pag') acao({acao: 'pagina', url: location.href, texto: document.title, x: '', y: '', pagina: location.href});
    else if (a === 'capa') acao({acao: 'capa'});
    else if (a === 'ant') abrirCaixa('anterior', 'Refazer o veículo anterior? Os links dele ficam registrados como substituídos e ele é aberto de novo.', false);
    else if (a === 'menos') abrirCaixa('concluir_menos', 'Concluir este veículo com menos de 10 links. Motivo:', true);
    else if (a === 'pular') abrirCaixa('pular', 'Pular este veículo (nenhum link será usado). Motivo:', true);
    else if (a === 'motivo') {
      motivo = b.dataset.v;
      ui.raiz.querySelectorAll('[data-a="motivo"]').forEach((x) => x.classList.toggle('sel', x === b));
      if (motivo === 'Outro') ui.$('motx').focus();
    }
    else if (a === 'cxok') confirmarCaixa();
    else if (a === 'cxno') fecharCaixa();
    else if (a === 'confirmar') acao({acao: 'confirmar'});
    else if (a === 'min') { ui.$('p').classList.toggle('min'); ui.$('min').textContent = ui.$('p').classList.contains('min') ? '+' : '–'; salvarPainel(); }
    else if (a === 'lado') {
      if (ui.host.style.right) { ui.host.style.right = ''; ui.host.style.left = '8px'; }
      else { ui.host.style.left = ''; ui.host.style.right = '8px'; }
      salvarPainel();
    }
  };

  window.__tccTecla = (ev) => {
    if (!ui) return false;
    const alvo = ev.composedPath()[0];
    const digitando = alvo && (alvo.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(alvo.tagName));
    const k = (ev.key || '').toLowerCase();
    if (ev.altKey && !ev.ctrlKey && k === 'z') { acao({acao: 'desfazer'}); return true; }
    if (ev.altKey && !ev.ctrlKey && k === 'p') { window.__tccBotao({dataset: {a: 'pag'}}); return true; }
    if (ev.altKey && !ev.ctrlKey && k === 'h') { acao({acao: 'capa'}); return true; }
    if (ev.key === 'Escape' && caixaAberta()) { fecharCaixa(); return true; }
    if (ev.key === 'Enter' && caixaAberta() && (!digitando || alvo === ui.$('motx'))) { confirmarCaixa(); return true; }
    if (ev.key === 'Enter' && !digitando && !caixaAberta() && ui.$('conf').querySelector('button')) { acao({acao: 'confirmar'}); return true; }
    return false;
  };

  function render(e) {
    if (!e || !e.id || !ui) return;
    const $ = ui.$;
    versao = e.versao;
    ultimos = e.links;
    if (primeiraVez && e.painel) { aplicarPainel(e.painel); primeiraVez = false; }
    $('tit').textContent = `Veículo ${e.posicao} de ${e.total}  ·  concluídos ${e.concluidos}`;
    $('veic').innerHTML = '<b></b><br><span class="sub"></span><br><a target="_blank"></a>';
    $('veic').children[0].textContent = e.nome;
    $('veic').children[2].textContent = `${e.cidade} · id ${e.id}`;
    const lk = $('veic').children[4]; lk.textContent = e.site; lk.href = e.site;
    $('cont').textContent = `${e.links.length}/${e.n} links`;
    $('curto').textContent = `${e.links.length}/${e.n}` + (e.aguardando ? ' ✔ Enter' : '');
    $('cont').className = 'cont' + (e.links.length >= e.n ? ' ok' : '');
    $('lista').innerHTML = '';
    for (const l of e.links) {
      const li = document.createElement('li');
      li.textContent = (l.texto || '(sem texto)').slice(0, 90) + ' ';
      const s = document.createElement('small'); s.textContent = l.url; li.appendChild(s);
      $('lista').appendChild(li);
    }
    $('conf').innerHTML = '';
    if (e.ocupado) {
      $('conf').innerHTML = '<div class="msg">Salvando e abrindo o próximo veículo…</div>';
    } else if (e.aguardando) {
      const b = document.createElement('button'); b.className = 'prim'; b.dataset.a = 'confirmar';
      b.textContent = 'Confirmar os 10 links (Enter)';
      $('conf').appendChild(b);
    }
    aviso(e.mensagem);
    marcar(e.links);
  }
  window.__tccRender = render;
  window.__tccAtualizar = () => acao({acao: 'estado'});

  // números sobre as matérias registradas
  function marcar(links) {
    document.querySelectorAll('.__tcc_badge').forEach((b) => b.remove());
    document.querySelectorAll('[data-tcc-marcado]').forEach((a) => { a.style.outline = a.dataset.tccOutline || ''; delete a.dataset.tccMarcado; });
    const porUrl = new Map(links.map((l) => [l.url, l.ordem]));
    const feitos = new Set();
    for (const a of document.querySelectorAll('a[href]')) {
      const o = porUrl.get(a.href);
      if (!o || feitos.has(o)) continue;
      const r = a.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      feitos.add(o);
      const b = document.createElement('div');
      b.className = '__tcc_badge';
      b.textContent = o;
      b.style.cssText = `all:initial;position:absolute;z-index:2147483646;left:${Math.max(0, r.left + window.scrollX - 6)}px;` +
        `top:${Math.max(0, r.top + window.scrollY - 6)}px;background:#c00000;color:#fff;font:bold 15px Arial;` +
        'padding:2px 7px;border-radius:12px;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5);pointer-events:none;';
      document.documentElement.appendChild(b);
      if (!a.dataset.tccMarcado) { a.dataset.tccOutline = a.style.outline || ''; a.dataset.tccMarcado = '1'; }
      a.style.outline = '3px solid #c00000';
    }
  }

  function iniciar() {
    montar();
    // reposiciona os números se a página carregar mais conteúdo
    let t = null;
    if (document.body) new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => marcar(ultimos), 800); })
      .observe(document.body, {childList: true, subtree: true});
    // a cada 1,5 s: recria o painel se o site o remover e busca ações vindas do terminal
    setInterval(async () => {
      if (!document.getElementById(HOST_ID)) { ui = null; montar(); return; }
      try {
        const e = await window.tccAcao({acao: 'estado'});
        if (e && e.versao !== versao) render(e);
      } catch (err) { /* navegador fechando */ }
    }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
