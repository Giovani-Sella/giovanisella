# giovanisella.com.br

Site pessoal de Giovani Sella — jornalista, fotógrafo e produtor audiovisual.

Publicado em [giovanisella.com.br](https://giovanisella.com.br) via GitHub Pages.

## Estrutura

```
/
├── index.html            # Página inicial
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
├── posts/
│   ├── posts.json        # Índice de posts (próprios e externos)
│   └── NNN-slug.html     # Um arquivo por post
└── assets/
    ├── css/style.css
    ├── js/script.js      # Hero, rodapé, lista de posts, galeria e lightbox
    └── img/
```

## Publicar um post

1. Criar `posts/NNN-slug.html` copiando um post existente.
2. Adicionar a entrada no topo de `posts/posts.json`.
3. Adicionar a URL no `sitemap.xml`.

Matérias publicadas em outros veículos entram só no `posts.json`, com `"externo": true`.
A GitHub Action `fetch-og-images` preenche a imagem de capa e faz commit no `master`,
então rode `git pull` antes de enviar alterações.

## Testar localmente

Os caminhos começam na raiz do site, então é preciso um servidor:

```bash
python3 -m http.server 8000
```

## Imagens

Fotos originais em alta resolução ficam em `assets/img/img comercial/` e
`assets/img/posts/`, que estão no `.gitignore`. Antes de usar uma delas no site,
reduza o tamanho (ex.: 2000 px no lado maior, JPG ~80%) e salve fora dessas pastas.

## Stack

HTML, CSS e JavaScript puros — sem frameworks, sem build step, sem dependências.

## Deploy

O site é servido diretamente pelo GitHub Pages. O domínio customizado está configurado no arquivo `CNAME`.
