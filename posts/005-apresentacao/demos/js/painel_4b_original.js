
(() => {
  if (window.__tccInstalado || window.top !== window) return;
  window.__tccInstalado = true;
  const HOST_ID = '__tcc4_host';
  const DATAS_ID = '__tcc4_datas';
  const noPainel = (ev) => (ev.composedPath ? ev.composedPath() : []).some((el) => el && (el.id === HOST_ID || el.id === DATAS_ID));

  window.addEventListener('keydown', (ev) => {
    if (window.__tccTecla && window.__tccTecla(ev)) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    if (noPainel(ev)) ev.stopImmediatePropagation();
  }, true);
  for (const tipo of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend',
                      'keyup', 'keypress', 'input', 'focusin', 'focusout', 'wheel', 'dblclick', 'contextmenu']) {
    window.addEventListener(tipo, (ev) => { if (noPainel(ev)) ev.stopImmediatePropagation(); }, true);
  }
  window.addEventListener('click', (ev) => {
    if (!noPainel(ev)) return;
    ev.stopImmediatePropagation();
    const b = ev.composedPath().find((el) => el && el.dataset && (el.dataset.a || el.dataset.d));
    if (b && b.dataset.d && window.__tccDatasBotao) { ev.preventDefault(); window.__tccDatasBotao(b.dataset.d); }
    else if (b && window.__tccBotao) { ev.preventDefault(); window.__tccBotao(b); }
  }, true);

  // ------------------------------------------------------------------ painel de datas
  // Aparece em toda página aberta neste navegador (matéria, matéria parecida, buscas, outros
  // sites). Lê a data de publicação e de alteração nos metadados da página e mostra no
  // horário de Brasília. Não grava nada: é só para consulta.
  const META_PUB = ['article:published_time', 'og:published_time', 'datepublished', 'pubdate',
                    'publishdate', 'date', 'dc.date.issued', 'dc.date', 'sailthru.date', 'parsely-pub-date'];
  const META_MOD = ['article:modified_time', 'og:updated_time', 'datemodified', 'last-modified',
                    'dc.date.modified', 'revised'];
  function metaValor(nomes) {
    for (const el of document.querySelectorAll('meta')) {
      const k = (el.getAttribute('property') || el.getAttribute('name') || el.getAttribute('itemprop') || '').toLowerCase();
      if (nomes.includes(k) && el.getAttribute('content')) return [el.getAttribute('content'), 'metadado ' + k];
    }
    return null;
  }
  function jsonld(chave) {
    const busca = (o) => {
      if (!o || typeof o !== 'object') return null;
      if (Array.isArray(o)) { for (const x of o) { const r = busca(x); if (r) return r; } return null; }
      if (typeof o[chave] === 'string') return o[chave];
      for (const v of Object.values(o)) { const r = busca(v); if (r) return r; }
      return null;
    };
    for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
      try { const r = busca(JSON.parse(s.textContent)); if (r) return [r, 'JSON-LD ' + chave]; } catch (err) {}
    }
    return null;
  }
  function formatar(valor) {
    const v = (valor || '').trim();
    const temHora = /\d{1,2}:\d{2}/.test(v);
    const temFuso = /(Z|[+-]\d{2}:?\d{2})$/.test(v);
    if (temHora && temFuso) {
      const d = new Date(v.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
      if (!isNaN(d)) return d.toLocaleString('pt-BR', {timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium'}) + ' (Brasília)';
    }
    const m = v.match(/(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}:\d{2}(?::\d{2})?))?/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}` + (m[4] ? ` ${m[4]} (sem fuso no site)` : '');
    return v;
  }
  function lerDatas() {
    const pub = metaValor(META_PUB) || jsonld('datePublished')
      || (() => { const t = document.querySelector('time[datetime]'); return t ? [t.getAttribute('datetime'), 'marcação <time>'] : null; })();
    const mod = metaValor(META_MOD) || jsonld('dateModified');
    return {pub, mod};
  }
  let datasUi = null, datasMin = false;
  window.__tccDatasBotao = (d) => {
    if (d === 'min') { datasMin = !datasMin; atualizarDatas(); }
  };
  function montarDatas() {
    if (document.getElementById(DATAS_ID) || !document.documentElement) return;
    const host = document.createElement('div');
    host.id = DATAS_ID;
    host.style.cssText = 'all:initial;position:fixed;bottom:8px;left:8px;z-index:2147483647;';
    document.documentElement.appendChild(host);
    const raiz = host.attachShadow({mode: 'open'});
    raiz.innerHTML = `<style>
        * { box-sizing:border-box; font-family: Arial, sans-serif; }
        .d { width:300px; background:#fffef5; color:#111; border:2px solid #7f6000; border-radius:8px;
             box-shadow:0 3px 12px rgba(0,0,0,.3); font-size:12px; line-height:1.4; }
        .t { background:#7f6000; color:#fff; padding:4px 8px; display:flex; justify-content:space-between; align-items:center; font-weight:bold; }
        .c { padding:6px 8px; } .sub { color:#666; font-size:11px; } b { font-size:13px; }
        button { font-size:11px; padding:1px 6px; cursor:pointer; border:1px solid #fff; background:transparent; color:#fff; border-radius:3px; }
        .min .c { display:none; } .d.min { width:auto; }
      </style>
      <div class="d" id="d"><div class="t"><span>Datas desta página</span><button data-d="min" id="bm">–</button></div>
      <div class="c" id="c"></div></div>`;
    datasUi = {host, raiz, $: (id) => raiz.getElementById(id)};
    atualizarDatas();
  }
  function atualizarDatas() {
    if (!datasUi) return;
    const {pub, mod} = lerDatas();
    const c = datasUi.$('c');
    datasUi.$('d').classList.toggle('min', datasMin);
    datasUi.$('bm').textContent = datasMin ? '+' : '–';
    const linha = (rot, x) => x
      ? `<div>${rot}: <b></b><br><span class="sub"></span></div>`
      : `<div>${rot}: <span class="sub">não encontrada nos metadados</span></div>`;
    c.innerHTML = linha('Publicação', pub) + linha('Alteração', mod) +
      '<div class="sub">Lido dos metadados da página. Se não houver, confira a data no texto.</div>';
    const divs = c.querySelectorAll(':scope > div');
    if (pub) { divs[0].querySelector('b').textContent = formatar(pub[0]); divs[0].querySelector('.sub').textContent = pub[1] + ': ' + pub[0]; }
    if (mod) { divs[1].querySelector('b').textContent = formatar(mod[0]); divs[1].querySelector('.sub').textContent = mod[1] + ': ' + mod[0]; }
  }

  let ui = null, versao = null, primeira = true;
  const acao = async (d) => { const e = await window.tccAcao(d); render(e); return e; };

  function montar() {
    if (document.getElementById(HOST_ID) || !document.documentElement) return;
    const host = document.createElement('div');
    host.id = HOST_ID;
    host.style.cssText = 'all:initial;position:fixed;top:8px;right:8px;z-index:2147483647;display:none;';
    document.documentElement.appendChild(host);
    const raiz = host.attachShadow({mode: 'open'});
    raiz.innerHTML = `
      <style>
        * { box-sizing:border-box; font-family: Arial, sans-serif; }
        .p { width:360px; max-height:94vh; overflow:auto; background:#fff; color:#111; border:2px solid #1f4e79;
             border-radius:8px; box-shadow:0 4px 16px rgba(0,0,0,.35); font-size:13px; line-height:1.35; }
        .t { background:#1f4e79; color:#fff; padding:6px 8px; display:flex; justify-content:space-between; align-items:center; }
        .c { padding:8px; }
        .sub { color:#555; font-size:12px; }
        .bloco { border:1px solid #ddd; border-radius:6px; padding:6px; margin:6px 0; }
        .auto { font-weight:bold; font-size:14px; }
        .inedito { background:#e2f0d9; } .parcial { background:#fff2cc; } .copiado { background:#f8cbad; } .semtexto { background:#eee; }
        button { font-size:12px; margin:2px 2px 2px 0; padding:5px 7px; cursor:pointer; border:1px solid #888;
                 border-radius:4px; background:#f3f3f3; color:#111; text-align:left; }
        button.cl { display:block; width:100%; }
        button.sel { background:#1f4e79; color:#fff; border-color:#1f4e79; }
        button.dt { background:#fff2cc; border-color:#d6b656; }
        .msg { background:#fff2cc; border:1px solid #d6b656; padding:4px 6px; margin:4px 0; border-radius:4px; }
        .alerta { color:#c00000; font-weight:bold; }
        .nota { font-size:11px; color:#444; background:#f4f4f4; border-left:3px solid #1f4e79; padding:4px 6px; margin:4px 0; }
        input { font-size:12px; width:100%; margin:2px 0; }
        .min .c { display:none; } .p.min { width:auto; max-width:220px; } .p.min #tit { display:none; }
        #curto { display:none; font-weight:bold; margin-right:6px; } .p.min #curto { display:inline; }
      </style>
      <div class="p" id="p">
        <div class="t"><b id="tit">Avaliação das matérias</b><b id="curto"></b>
          <span><button data-a="lado" title="Trocar o painel de lado">⇆</button><button data-a="min" id="min">–</button></span></div>
        <div class="c">
          <div id="cab"></div>
          <div id="msg"></div>
          <div class="bloco" id="datas"></div>
          <div class="bloco" id="auto"></div>
          <div id="cont" class="sub"></div>
          <div id="classes"></div>
          <input id="obs" placeholder="Observação (opcional; vai junto com a classificação)">
          <div>
            <button data-a="texto">Ver texto baixado</button>
            <button data-a="parecida" id="bpar">Abrir matéria parecida</button>
            <button data-a="buscar">Buscar 1º parágrafo no Google</button>
          </div>
          <div><button data-a="desfazer" title="Alt+Z">Desfazer</button><button data-a="recarregar">Recarregar matéria</button></div>
          <div class="sub">Atalhos: Alt+1 a Alt+4 (classificações), Alt+Z (desfazer).</div>
        </div>
      </div>`;
    ui = {host, raiz, $: (id) => raiz.getElementById(id)};
    primeira = true; versao = null;
    acao({acao: 'estado'});
  }

  function aviso(t) { const m = ui.$('msg'); m.innerHTML = t ? '<div class="msg"></div>' : ''; if (t) m.firstChild.textContent = t; }
  function salvarPainel() { window.tccAcao({acao: 'painel', min: ui.$('p').classList.contains('min'), esquerda: !!ui.host.style.left}); }
  function aplicarPainel(pp) {
    ui.$('p').classList.toggle('min', !!pp.min); ui.$('min').textContent = pp.min ? '+' : '–';
    if (pp.esquerda) { ui.host.style.right = ''; ui.host.style.left = '8px'; } else { ui.host.style.left = ''; ui.host.style.right = '8px'; }
  }

  let ultimo = null;
  function copiar(t) {
    if (!t) return;
    const fallback = () => {
      const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;left:-9999px;top:0';
      ui.raiz.appendChild(x); x.select(); try { document.execCommand('copy'); } catch (err) {} x.remove();
    };
    try { navigator.clipboard.writeText(t).catch(fallback); } catch (err) { fallback(); }
  }
  window.__tccBotao = (b) => {
    const a = b.dataset.a;
    if (a === 'classe') acao({acao: 'classe', valor: b.dataset.v, obs: ui.$('obs').value});
    else if (a === 'data') acao({acao: 'data', valor: b.dataset.v});
    else if (a === 'buscar') { copiar(ultimo && ultimo.paragrafo); acao({acao: 'buscar'}); }
    else if (['desfazer', 'texto', 'parecida', 'recarregar'].includes(a)) acao({acao: a});
    else if (a === 'min') { ui.$('p').classList.toggle('min'); ui.$('min').textContent = ui.$('p').classList.contains('min') ? '+' : '–'; salvarPainel(); }
    else if (a === 'lado') {
      if (ui.host.style.right) { ui.host.style.right = ''; ui.host.style.left = '8px'; } else { ui.host.style.left = ''; ui.host.style.right = '8px'; }
      salvarPainel();
    }
  };
  window.__tccTecla = (ev) => {
    if (!ui || !ultimo || !ultimo.id || !ev.altKey || ev.ctrlKey) return false;
    const k = (ev.key || '').toLowerCase();
    if (k === 'z') { acao({acao: 'desfazer'}); return true; }
    const n = parseInt(k, 10);
    if (n >= 1 && n <= ultimo.classes.length && ultimo.modo === 'classificar') {
      acao({acao: 'classe', valor: ultimo.classes[n - 1], obs: ui.$('obs').value}); return true;
    }
    return false;
  };

  function render(e) {
    if (!ui) return;
    if (!e || (!e.id && !e.fim)) { ui.host.style.display = 'none'; return; }
    ui.host.style.display = '';
    ultimo = e; versao = e.versao;
    if (primeira && e.painel) { aplicarPainel(e.painel); primeira = false; }
    const $ = ui.$;
    if (e.fim) { $('cab').textContent = ''; aviso(e.mensagem); ['datas', 'auto', 'cont', 'classes'].forEach((i) => $(i).innerHTML = ''); return; }
    $('tit').textContent = `Veículos em avaliação: ${e.restantes} de ${e.total_veiculos}`;
    $('curto').textContent = `${e.ordem}/${e.n}`;
    $('cab').innerHTML = '<b></b><br><span class="sub"></span>';
    $('cab').children[0].textContent = e.nome;
    $('cab').children[2].textContent = `${e.cidade} · id ${e.id} · matéria ${e.ordem} de ${e.n}`;
    // datas
    const d = $('datas');
    d.innerHTML = '';
    const l1 = document.createElement('div');
    l1.innerHTML = e.data ? 'Publicação: <b></b> <span class="sub"></span>' : '<span class="alerta">Sem data no HTML</span>';
    if (e.data) { l1.children[0].textContent = e.data; l1.children[1].textContent = '(' + e.fonte_data + ')'; }
    d.appendChild(l1);
    const l2 = document.createElement('div'); l2.className = 'sub'; l2.textContent = `Corte dos 30 dias: ${e.corte}`; d.appendChild(l2);
    if (e.precisa_data) {
      const rot = {'Anterior ao corte': `Anterior a ${e.corte}`, 'Nos últimos 30 dias': 'Nos últimos 30 dias', 'Data não identificada': 'Data não identificada'};
      for (const v of e.datas) {
        const b = document.createElement('button'); b.className = 'dt' + (e.data_manual === v ? ' sel' : '');
        b.dataset.a = 'data'; b.dataset.v = v; b.textContent = rot[v]; d.appendChild(b);
      }
      if (e.modo === 'data') { const x = document.createElement('div'); x.className = 'sub';
        x.textContent = 'Este veículo ainda não tem matéria comprovadamente recente: marque primeiro as datas.'; d.appendChild(x); }
    }
    // comparação automática
    const au = $('auto');
    const cls = {'Texto inédito': 'inedito', 'Parcialmente inédito': 'parcial', 'Copiado': 'copiado'}[e.auto] || 'semtexto';
    au.className = 'bloco ' + cls;
    au.innerHTML = '<div class="auto"></div><div class="sub"></div><div class="sub"></div><div class="sub"></div>';
    au.children[0].textContent = 'Comparação automática: ' + (e.auto || '—') + (e.pct !== '' ? ` (${e.pct}%)` : '');
    au.children[1].textContent = e.parecida ? `Mais parecida: ${e.parecida}` + (e.parecida_data ? ` (${e.parecida_data})` : '') : '';
    au.children[2].textContent = e.origem ? `Publicou primeiro (só informação): ${e.origem}` : '';
    au.children[3].textContent = e.n_parecidos && e.n_parecidos !== '0'
      ? `Texto parecido em ${e.n_parecidos} veículo(s): ${e.lista_parecidos}` : '';
    $('bpar').style.display = e.parecida ? '' : 'none';
    $('cont').textContent = `Não originais (1+2): ${e.nao_originais}, sai com ${e.limite} · com crédito (2): ${e.com_credito}, sai com 2 · sem crédito (3): sai com 1`;
    // classificações
    const c = $('classes'); c.innerHTML = '';
    if (e.modo === 'classificar') {
      e.classes.forEach((v, i) => {
        const b = document.createElement('button'); b.className = 'cl' + (e.classe === v ? ' sel' : '');
        b.dataset.a = 'classe'; b.dataset.v = v; b.textContent = `${i + 1}. ${v}`;
        if (i === 0) b.title = e.nota;
        c.appendChild(b);
      });
      const nota = document.createElement('div'); nota.className = 'nota'; nota.textContent = 'Nota: ' + e.nota;
      c.appendChild(nota);
    }
    if ($('obs').dataset.para !== e.id + '-' + e.ordem) { $('obs').value = e.obs || ''; $('obs').dataset.para = e.id + '-' + e.ordem; }
    aviso(e.ocupado ? 'Salvando e abrindo a próxima matéria…' : e.mensagem);
  }

  function iniciar() {
    montarDatas();
    setInterval(() => { if (!document.getElementById(DATAS_ID)) { datasUi = null; montarDatas(); } else atualizarDatas(); }, 3000);
    montar();
    setInterval(async () => {
      if (!document.getElementById(HOST_ID)) { ui = null; montar(); return; }
      try { const e = await window.tccAcao({acao: 'estado'}); if (e && e.versao !== versao) render(e); } catch (err) {}
    }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
