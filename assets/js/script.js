// Contador de visitas e cliques (GoatCounter: open source, sem cookies).
// Painel: https://giovanisella.goatcounter.com — não conta acessos em localhost.
// Cliques: elementos com data-goatcounter-click aparecem no painel como eventos.
(function () {
  const gc = document.createElement('script');
  gc.async = true;
  gc.src = 'https://gc.zgo.at/count.js';
  gc.dataset.goatcounter = 'https://giovanisella.goatcounter.com/count';
  document.head.appendChild(gc);
})();

const hero = document.querySelector('section.hero');
if (hero) {
  const path = window.location.pathname;
  const navLinks = [
    { href: '/blog/',        label: 'Blog' },
    { href: '/curriculo/',   label: 'Currículo' },
    { href: '/portfolio/',   label: 'Portfólio' },
    { href: '/sobre.html',   label: 'Sobre' },
  ];
  const nav = navLinks
    .map(({ href, label }) => {
      const ativo = path.startsWith(href) ? ' class="ativo"' : '';
      return `<a href="${href}"${ativo}>${label}</a>`;
    })
    .join('\n          ');
  hero.innerHTML = `
    <div class="hero__inner">
      <div>
        <p class="hero__eyebrow">Site pessoal</p>
        <h1 class="hero__titulo"><a href="/" style="color:inherit;text-decoration:none;">Giovani Sella</a></h1>
        <p class="hero__bio">
          Jornalista formado pela UFPR.
          Pesquiso financiamento do jornalismo nativo-digital independente, sou fotógrafo, jornalista de dados e produzo audiovisual
          pela <a href="https://pererecriativa.com.br" target="_blank" rel="noopener">Pererê Criativa</a>.
        </p>
        <nav class="hero__acoes" aria-label="Navegação rápida">
          ${nav}
        </nav>
      </div>
    </div>
  `;
}

const footer = document.querySelector('footer.footer');
if (footer) {
  footer.innerHTML = `
    <div class="footer__inner">
      <span class="footer__nome">Giovani Sella</span>
      <ul class="footer__links">
        <li><a href="https://www.instagram.com/giovani.sella/" target="_blank" rel="noopener">Instagram</a></li>
        <li><a href="https://wa.me/5543988272639" target="_blank" rel="noopener">WhatsApp</a></li>
        <li><a href="https://www.linkedin.com/in/giovani-pereira-sella-948725197/" target="_blank" rel="noopener">LinkedIn</a></li>
        <li><a href="https://github.com/Giovani-Sella" target="_blank" rel="noopener">GitHub</a></li>
        <li><a href="https://substack.com/@giovanisella" target="_blank" rel="noopener">Substack</a></li>
      </ul>
      <p class="footer__copy">© 2026 Giovani Sella</p>
    </div>
  `;
}

function formatarData(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

function renderPost(p) {
  const tags = (p.tags || []).join(',');
  const extAttr = p.externo ? ' target="_blank" rel="noopener"' : '';
  const thumb = p.imagem ? `<img class="post-item__thumb" src="${p.imagem}" alt="" loading="lazy">` : '';
  return `<a class="post-item${p.imagem ? ' post-item--com-thumb' : ''}" href="${p.url}"${extAttr} data-tags="${tags}">
    <time class="post-item__data" datetime="${p.data}">${formatarData(p.data)}</time>
    <div>
      <span class="post-item__cat">${p.categoria}</span>
      <h3 class="post-item__titulo">${p.titulo}</h3>
      <p class="post-item__desc">${p.descricao}</p>
    </div>
    ${thumb}
  </a>`;
}

function carregarThumbsOG(lista) {
  lista.querySelectorAll('img.post-item__thumb').forEach(img => {
    if (img.complete && img.naturalWidth) {
      img.classList.add('carregada');
    } else {
      img.onload = () => img.classList.add('carregada');
      img.onerror = () => img.closest('.post-item')?.classList.remove('post-item--com-thumb');
    }
  });
}

const lista = document.querySelector('.posts-lista[data-posts]');
if (lista) {
  const limite = lista.dataset.posts;
  fetch('/posts/posts.json', { cache: 'no-cache' }) // sempre confere se a lista mudou
    .then(r => r.json())
    .then(posts => {
      const items = limite === 'all' ? posts : posts.slice(0, Number(limite));
      lista.innerHTML = items.map(renderPost).join('');
      carregarThumbsOG(lista);

      const filtrosEl = document.querySelector('.posts-filtros');
      if (filtrosEl) {
        const TAGS_OCULTAS = ['Jornal Plural'];
        const todasTags = [...new Set(items.flatMap(p => p.tags || []))].filter(t => !TAGS_OCULTAS.includes(t)).sort();
        if (todasTags.length > 0) {
          filtrosEl.innerHTML = `<button class="filtro-btn ativo" data-tag="todos">Todos</button>`
            + todasTags.map(t => `<button class="filtro-btn" data-tag="${t}">${t}</button>`).join('');
          filtrosEl.querySelectorAll('.filtro-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              filtrosEl.querySelectorAll('.filtro-btn').forEach(b => b.classList.remove('ativo'));
              btn.classList.add('ativo');
              const tag = btn.dataset.tag;
              lista.querySelectorAll('.post-item').forEach(item => {
                const itemTags = item.dataset.tags ? item.dataset.tags.split(',') : [];
                item.style.display = tag === 'todos' || itemTags.includes(tag) ? '' : 'none';
              });
            });
          });
        }
      }
    })
    .catch(() => {
      lista.innerHTML = '<p>Erro ao carregar posts.</p>';
    });
}
