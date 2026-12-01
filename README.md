# giovanisella.com.br

Site pessoal de Giovani Sella — jornalista, fotógrafo e produtor audiovisual.

Publicado em [giovanisella.com.br](https://giovanisella.com.br) via GitHub Pages.

## Estrutura

```
/
├── index.html            # Página inicial
├── 404.html              # Página de erro (servida pelo GitHub Pages em endereços inexistentes)
├── sobre.html            # Sobre
├── blog/
│   └── index.html        # Lista de posts (lida de posts/posts.json)
├── portfolio/
│   ├── index.html
│   ├── fotografia.html
│   ├── audiovisual.html
│   └── outros.html
├── curriculo/
│   └── index.html
├── convite-para-tcc/
│   └── index.html        # Endereço antigo: redireciona para /convite-tcc/
├── posts/
│   ├── posts.json        # Índice de posts (próprios e externos)
│   └── NNN-slug.html     # Um arquivo por post (o 004 é publicado em /convite-tcc/ via `permalink`)
└── assets/
    ├── css/style.css
    ├── js/script.js      # Hero, rodapé e lista de posts do blog
    └── img/
```

## Publicar um post

1. Criar `posts/NNN-slug.html` copiando um post existente.
2. Adicionar a entrada no topo de `posts/posts.json`.
3. Adicionar a URL no `sitemap.xml`.

Matérias publicadas em outros veículos entram só no `posts.json`, com `"externo": true`.
A GitHub Action `fetch-og-images` preenche a imagem de capa e faz commit no `master`,
então rode `git pull` antes de enviar alterações.

## Endereço personalizado de um post

O GitHub Pages processa o site com Jekyll. Para publicar um post em outro endereço sem
tirá-lo de `posts/`, coloque no topo do arquivo:

```
---
permalink: /endereco-desejado/
---
```

O `servidor_local.py` entende esse cabeçalho, então o endereço novo também funciona no teste local.

## Testar localmente

Os caminhos começam na raiz do site, então é preciso um servidor. Use o servidor do projeto,
que imita o GitHub Pages (endereços de `permalink`, página 404 e sem cache):

```bash
python3 servidor_local.py
```

Depois abra http://localhost:8000.

## Imagens

Fotos originais em alta resolução ficam em `assets/img/img comercial/` e
`assets/img/posts/`, que estão no `.gitignore`. Antes de usar uma delas no site,
reduza o tamanho (ex.: 2000 px no lado maior, JPG ~80%) e salve fora dessas pastas.

## Stack

HTML, CSS e JavaScript puros — sem frameworks, sem build step, sem dependências.

## Deploy

O site é servido diretamente pelo GitHub Pages. O domínio customizado está configurado no arquivo `CNAME`.

## Cache do CSS e do JS

Todas as páginas carregam `style.css?v=…` e `script.js?v=…`. Ao alterar um desses arquivos,
troque o valor de `v` em todas as páginas para que os navegadores baixem a versão nova
(senão podem misturar CSS novo com JS antigo, ou vice-versa).
