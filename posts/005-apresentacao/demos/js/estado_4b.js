// =============================================================================
// DEMONSTRAÇÃO da Etapa 4b — "cérebro" da ferramenta em JavaScript.
// Tradução da classe Estado, do laço principal (etapa4b_avaliacao_materias.py) e das
// regras de exclusão D, E, F e G (etapa4_comum.py). O painel (painel_4b_original.js)
// é o JavaScript ORIGINAL do script, sem mudança.
// 4 exemplos REAIS (Etapa 4 - conteúdos.csv), 1 matéria de cada veículo, um por categoria.
// Nada é gravado: o estado fica só nesta aba (sessionStorage).
// =============================================================================
(() => {
  const RAIZ = new URL('../', document.currentScript.src).href;          // pasta demos/
  if (window.__tccSecundaria) { window.tccAcao = async () => ({}); return; }   // abas extras: só o painel de datas

  const CL_ASSESSORIA = 'Não original (sem apuração além de informações da assessoria ou de agências de notícias)';
  const CL_COM_CREDITO = 'Não original (reproduzido integral ou parcialmente de outro veículo, com crédito)';
  const CL_SEM_CREDITO = 'Não original (reproduzido integral ou parcialmente de outro veículo, sem crédito)';
  const CL_ORIGINAL = 'Conteúdo original (apuração e escrita próprias)';
  const CLASSES = [CL_ASSESSORIA, CL_COM_CREDITO, CL_SEM_CREDITO, CL_ORIGINAL];
  const DATAS = ['Anterior ao corte', 'Nos últimos 30 dias', 'Data não identificada'];
  const NOTA = 'A classificação 1 não depende de o texto ser copiado: a matéria sem apuração própria nem entrevista '
    + '(que apenas reescreve ou resume informação de assessoria, órgão público ou agência) também é não original.';
  const CHAVE = 'tcc_demo_4b';

  const MATERIAS = window.DADOS_4B;   // exemplos reais (js/dados_4b.js)

  const br = (d) => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  let st = null;
  const salvar = () => sessionStorage.setItem(CHAVE, JSON.stringify(st));
  const doVeiculo = (vid) => st.conteudos.filter((m) => m.id_veiculo === vid);
  const vPorId = (vid) => st.veiculos.find((v) => v.id === vid);
  const materia = (ch) => doVeiculo((ch || st.atual)[0]).find((m) => m.ordem === (ch || st.atual)[1]);

  // --- regras (etapa4_comum.py)
  function situacaoData(m) {
    if (m.data_manual === 'Nos últimos 30 dias') return 'recente';
    if (m.data_manual === 'Anterior ao corte') return 'antiga';
    const d = (m.data_publicacao || '').slice(0, 10), c = m.data_corte || '';
    return d && c ? (d >= c ? 'recente' : 'antiga') : 'desconhecida';
  }
  const completa = (m, temRecente) => !!m.classificacao_manual && (!(!m.data_publicacao && !temRecente) || !!m.data_manual);
  function recalcular(vid) {
    const v = vPorId(vid), ms = doVeiculo(vid), n = ms.length, limite = n ? Math.ceil(n * 0.5) : 0;
    const sit = ms.map(situacaoData), temRecente = sit.includes('recente'), cl = ms.map((m) => m.classificacao_manual || '');
    const n1 = cl.filter((c) => c === CL_ASSESSORIA).length, n2 = cl.filter((c) => c === CL_COM_CREDITO).length,
          n3 = cl.filter((c) => c === CL_SEM_CREDITO).length;
    const d = n > 0 && sit.every((s) => s === 'antiga'), e = n > 0 && (n1 + n2) >= limite, f = n2 >= 2, g = n3 >= 1;
    const excluido = d || e || f || g, completas = ms.filter((m) => completa(m, temRecente)).length;
    const motivos = [['D', d], ['E', e], ['F', f], ['G', g]].filter((x) => x[1]).map((x) => x[0]);
    Object.assign(v, {nao_originais: n1 + n2, com_credito: n2, sem_credito: n3, limite_E: limite,
      situacao: excluido ? `excluído (${motivos.join(', ')})` : (completas === n && n > 0 ? 'avaliado' : 'em avaliação')});
  }

  function proximo() {
    for (const v of st.veiculos) {
      if (v.situacao !== 'em avaliação') continue;
      const ms = doVeiculo(v.id), temRecente = ms.some((m) => situacaoData(m) === 'recente');
      if (!temRecente) for (const m of ms) if (!m.data_publicacao && !m.data_manual) return [v.id, m.ordem, 'data'];
      for (const m of ms) if (!completa(m, temRecente)) return [v.id, m.ordem, 'classificar'];
    }
    return null;
  }

  st = JSON.parse(sessionStorage.getItem(CHAVE) || 'null');
  if (!st) {
    st = {veiculos: [], conteudos: [], atual: null, pilha: [], pendente: null, mensagem: '', painel: {min: false, esquerda: false}};
    MATERIAS.forEach((m, k) => {
      const vid = `${m.id}-${k + 1}`;   // exemplos do mesmo veículo viram "veículos" separados na demonstração
      st.veiculos.push({id: vid, nome_veiculo: m.nome_veiculo, cidade: m.cidade, data_corte: m.data_corte, situacao: 'em avaliação'});
      st.conteudos.push({id_veiculo: vid, nome_veiculo: m.nome_veiculo, ordem: '1', url_materia: RAIZ + `materias/${k + 1}.html`,
        data_publicacao: m.data_publicacao, fonte_data: m.fonte_data, data_corte: m.data_corte,
        classificacao_automatica: m.classificacao_automatica, correspondencia_pct: m.correspondencia_pct,
        primeiro_a_publicar: m.primeiro_a_publicar, parecida_nome_veiculo: m.parecida_nome_veiculo, parecida_ordem: m.parecida_ordem,
        parecida_url: m.parecida_local ? RAIZ + m.parecida_local : '', parecida_data: m.parecida_data,
        n_veiculos_texto_parecido: m.n_veiculos_texto_parecido, veiculos_texto_parecido: m.veiculos_texto_parecido,
        titulo: m.titulo, texto: m.texto, classificacao_pesquisa: m.classificacao_manual,
        classificacao_manual: '', data_manual: '', observacao: ''});
    });
    st.veiculos.forEach((v) => recalcular(v.id));
    st.atual = proximo();
  }

  function primeiroParagrafo(t) {
    const ls = (t || '').split('\n').map((l) => l.trim()).filter(Boolean);
    return ls.find((l) => l.split(/\s+/).length >= 12) || ls[0] || '';
  }

  function paraPainel() {
    if (!st.atual) return {fim: true, mensagem: 'Avaliação concluída. Pode fechar o navegador.', painel: st.painel, versao: 'fim'};
    const [vid, ordem, modo] = st.atual, v = vPorId(vid), m = materia(), ms = doVeiculo(vid);
    const temRecente = ms.some((x) => situacaoData(x) === 'recente');
    const dados = {
      id: vid, nome: v.nome_veiculo, cidade: v.cidade, modo, ordem: +ordem, n: ms.length, url: m.url_materia,
      data: br(m.data_publicacao), fonte_data: m.fonte_data, corte: br(v.data_corte),
      precisa_data: !m.data_publicacao && (!temRecente || !!m.data_manual), data_manual: m.data_manual,
      auto: m.classificacao_automatica, pct: m.correspondencia_pct, origem: m.primeiro_a_publicar,
      n_parecidos: m.n_veiculos_texto_parecido, lista_parecidos: m.veiculos_texto_parecido,
      parecida: m.parecida_url ? `${m.parecida_nome_veiculo} - matéria ${m.parecida_ordem}` : '', parecida_data: br(m.parecida_data),
      classe: m.classificacao_manual, obs: m.observacao, nao_originais: v.nao_originais, com_credito: v.com_credito,
      limite: v.limite_E, paragrafo: primeiroParagrafo(m.texto),
      restantes: st.veiculos.filter((x) => x.situacao === 'em avaliação').length, total_veiculos: st.veiculos.length,
      mensagem: st.mensagem, ocupado: st.pendente !== null, painel: st.painel, classes: CLASSES, datas: DATAS, nota: NOTA,
    };
    dados.versao = ['id', 'ordem', 'modo', 'classe', 'data_manual', 'mensagem', 'ocupado', 'nao_originais'].map((k) => dados[k]).join('|');
    return dados;
  }

  function registrar(campos) {
    const m = materia(), antigo = {};
    for (const c in campos) antigo[c] = m[c] || '';
    st.pilha.push([st.atual, antigo]);
    Object.assign(m, campos);
    recalcular(st.atual[0]);
  }
  function avancarSePronto() {
    const v = vPorId(st.atual[0]), m = materia(), temRecente = doVeiculo(v.id).some((x) => situacaoData(x) === 'recente');
    if (v.situacao !== 'em avaliação') { st.mensagem = `${v.nome_veiculo}: ${v.situacao}.`; st.pendente = ['proxima']; }
    else if (st.atual[2] === 'data' && m.data_manual) st.pendente = ['proxima'];
    else if (completa(m, temRecente)) st.pendente = ['proxima'];
    else if (m.classificacao_manual && !m.data_manual) st.mensagem = 'Marque também a data desta matéria (ela não tem data no HTML).';
  }

  function acao(d) {
    const a = d.acao;
    if (a === 'painel') { st.painel = {min: !!d.min, esquerda: !!d.esquerda}; return paraPainel(); }
    if (a === 'estado' || !st.atual) return paraPainel();
    if (st.pendente !== null) { st.mensagem = 'Aguarde: a ação anterior ainda está sendo processada.'; return paraPainel(); }
    st.mensagem = '';
    if (a === 'classe') {
      if (st.atual[2] === 'data') st.mensagem = 'Primeiro marque a data desta matéria.';
      else if (CLASSES.includes(d.valor)) {
        registrar({classificacao_manual: d.valor, observacao: (d.obs || '').trim()}); avancarSePronto();
      }
    } else if (a === 'data') {
      if (DATAS.includes(d.valor)) { registrar({data_manual: d.valor}); avancarSePronto(); }
    } else if (a === 'desfazer') {
      if (!st.pilha.length) st.mensagem = 'Nada para desfazer.';
      else {
        const [chave, antigo] = st.pilha.pop();
        Object.assign(materia(chave), antigo); recalcular(chave[0]); st.mensagem = 'Última marcação desfeita.';
        if (chave[0] !== st.atual[0] || chave[1] !== st.atual[1]) st.pendente = ['ir', chave]; else st.atual = chave;
      }
    } else if (a === 'texto') {                        // "Ver texto baixado": abre o texto numa aba nova
      const m = materia(), w = window.open('', '_blank');
      if (w) {
        w.document.title = 'Texto baixado - ' + m.nome_veiculo;
        w.document.body.style.cssText = 'font-family:Arial;max-width:800px;margin:20px auto;line-height:1.5';
        const cab = w.document.createElement('p'); cab.style.color = '#555'; cab.textContent = `${m.nome_veiculo} - matéria ${m.ordem}`;
        const txt = w.document.createElement('div'); txt.style.whiteSpace = 'pre-wrap'; txt.textContent = m.texto;
        w.document.body.append(cab, txt);
      }
    } else if (a === 'parecida') { const m = materia(); if (m.parecida_url) window.open(m.parecida_url, '_blank'); }
    else if (a === 'buscar') window.open('https://www.google.com/search?q=' + encodeURIComponent(primeiroParagrafo(materia().texto)), '_blank');
    else if (a === 'recarregar') location.reload();
    if (st.pendente) setTimeout(processar, 700);       // no original, o laço principal do Python faz isto
    return paraPainel();
  }

  function processar() {
    const p = st.pendente; st.pendente = null;
    st.atual = p[0] === 'ir' ? p[1] : proximo();
    salvar();
    if (st.atual) location.href = materia().url_materia;
    else location.href = RAIZ + 'fim.html?ferramenta=classificacao';
  }

  // se a página aberta não é a matéria atual (ex.: voltou no navegador), abre a certa
  if (st.atual && location.href.split('#')[0] !== materia().url_materia) { salvar(); location.replace(materia().url_materia); }
  window.tccAcao = async (d) => { const r = acao(d); salvar(); return r; };
})();
