# Padrão visual — Meu Diário

Todos os valores visuais vivem em **`code/styles/tokens.css`**. Telas e componentes novos usam **somente** essas variáveis: nada de `px` ou cores (`#...`) soltos em `code/index.html`, `code/styles/app.css` ou `code/js/`. O comando `node code/scripts/check.js` (também roda no CI) acusa qualquer valor fora do padrão.

> Precisa de um valor que não existe? Adicione um token em `code/styles/tokens.css` (com comentário de uso) e documente aqui — não escreva o número direto no componente.

## Tokens

### Cores
| Token | Uso |
|---|---|
| `--bg` | Fundo da página |
| `--surface` | Cartões, painéis, campos, botões |
| `--surface-2` | Superfície secundária: barra de ferramentas, caixa de data, hover de navegação |
| `--ink` | Texto principal |
| `--muted` | Texto secundário, ícones inativos, placeholders |
| `--line` | Bordas e divisórias |
| `--accent` / `--accent-2` | Cor da marca (ativo, links, foco) / segunda cor do gradiente e hover de borda |
| `--accent-soft` | Fundo de item ativo ou selecionado |
| `--on-accent` | Texto/ícone sobre `--accent` ou `--gradient-accent` |
| `--gradient-accent` | Fundo de botão primário e atalho principal |
| `--danger` | Ações destrutivas e erros |
| `--paper*`, `--leaf*` | Exclusivos do livro (iguais nos dois temas) |

O tema **escuro é o padrão** (`<html data-theme="dark">`); o claro é opcional pelo botão de tema. O tema escuro redefine as mesmas variáveis em `[data-theme=dark]`. Componentes nunca testam o tema — só usam as variáveis.

### Paleta da marca

A identidade usa os rosas-framboesa e rosas claros do ícone: o tema claro combina fundos com leve tom rosado, superfícies brancas e acentos em framboesa; o tema escuro usa fundos ameixa e acentos rosa mais luminosos. Os tokens `--paper*` e `--leaf*` também acompanham essa paleta sem perder a leitura confortável da página do livro.

### Tipografia
| Token | px | Uso |
|---|---|---|
| `--text-2xs` | 10 | Rótulos da barra inferior |
| `--text-xs` | 11 | Legendas, metadados, rótulos em caixa alta |
| `--text-sm` | 13 | Labels, links, chips, títulos de cartão |
| `--text-base` | 15 | Corpo de texto (padrão do `body`) |
| `--text-md` | 17 | Título de seção, texto do livro |
| `--text-lg` | 21 | Marca, título de página no celular |
| `--text-xl` | 28 | Data do livro, título de página (mínimo no desktop) |
| `--text-2xl` | 36 | Título de página no desktop |

Pesos: `--weight-regular` 400 · `--weight-medium` 500 · `--weight-semibold` 650 (botões, labels, links) · `--weight-bold` 700 · `--weight-heading` 720 (títulos).
Entrelinhas: `--leading-tight` 1.2 (títulos) · `--leading-normal` 1.5 · `--leading-relaxed` 1.75 (texto longo).
Fontes: `--font-sans` (interface) e `--font-serif` (somente o livro).

### Espaçamento (base 4px)
`--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-5` 20 · `--space-6` 24 · `--space-8` 32 · `--space-10` 40 · `--space-12` 48 · `--space-16` 64 · `--space-24` 96

Referência rápida:
- Dentro de um componente (ícone ↔ texto): `--space-2`
- Entre itens de uma lista/grade: `--space-3` (celular `--space-2`)
- Padding de cartão: `--space-4`–`--space-5`; de painel: `--space-6` (celular `--space-4`)
- Entre seções da página: `--space-8`–`--space-10`

### Raios, bordas e sombras
| Token | Uso |
|---|---|
| `--radius-sm` (8) | Botões de ferramenta, dias do calendário |
| `--radius-md` (12) | Botões, campos, itens de navegação, caixa de data |
| `--radius-lg` (16) | Cartões: atalho, registro, opção |
| `--radius-xl` (20) | Painéis e janelas (`.card`) |
| `--radius-pill` / `--radius-round` | Chips / avatares e botões circulares |
| `--border` | Borda padrão de tudo (1px `--line`) |
| `--border-strong` | Item selecionado (2px `--accent`) |
| `--shadow-md` | Painéis; `--shadow-accent` em botões primários |
| `--focus-ring` / `--selected-ring` | Foco de campo / item selecionado |

### Tamanhos
- Controles: `--control-h` 44 (botões, campos, botões de ícone — alvo de toque mínimo) e `--control-h-sm` 36 (ferramentas do editor).
- Ícones: `--icon-xs` 14 · `--icon-sm` 18 (dentro de botões) · `--icon-md` 20 (padrão) · `--icon-lg` 24 (cartões) · `--icon-xl` 32 (marca).
- Layout: `--content-max`, `--sidebar-w`, `--reading-max`, `--card-min-h`, `--option-min-h`, `--editor-min-h`, `--book-min-h`, `--nav-pad-bottom`.

### Breakpoints
CSS não aceita variáveis em `@media`, então são fixos:
- `max-width: 980px` — some a barra lateral, aparece a barra inferior.
- `max-width: 650px` — celular: grades de 3/2 colunas, títulos menores, padding menor.

Sempre teste em **390px** (celular) e **1280px** (desktop), nos temas **claro e escuro**.

## Componentes base
Use estas classes antes de criar uma nova:

| Classe | O que é |
|---|---|
| `.card` (alias `.panel`) | Janela/painel: superfície, borda, `--radius-xl`, sombra. Some `.card-pad` para padding |
| `.btn` | Botão secundário com borda |
| `.btn-primary` (alias `.primary`) | Botão principal com gradiente |
| `.btn-icon` (alias `.icon-btn`) | Botão quadrado só com ícone; some `.btn-round` para circular |
| `.chip` (alias `.tag-chip`) | Etiqueta arredondada; `.selected` para ativa |
| `.field` + `label` + `.input`/`select`/`textarea` | Campo de formulário; `.field-ico` para ícone à esquerda |
| `.form-stack` | Pilha vertical de campos |
| `.section-head` | Título de seção + link à direita |
| `.entries` + `.entry` | Lista de registros |
| `.text-link` | Link de texto em destaque |
| `.simple-empty` + `.empty-icon` | Estado vazio de uma lista (use `entryList(lista, {title, hint})`, que já monta) |
| `toast(msg)` | Aviso rápido no rodapé, some sozinho ("Registro salvo") |
| `confirmDialog({message, confirmLabel, danger})` | Confirmação antes de ação destrutiva; devolve `Promise<boolean>`. Não use `confirm()`/`alert()`: não aparecem no Android |
| `.field-error` | Mensagem de erro abaixo de um campo |
| `photoGrid(ids)` + `hydratePhotos(el)` | Miniaturas de fotos (toque amplia em `.lightbox`); `{removable:true}` mostra o botão remover |
| `resizeImage(file)` | Reduz a foto (máx. `PHOTO_MAX_SIDE`) antes de guardar |
| `tf('chave', {valor})` | Texto do i18n com valores (`{n} fotos`) |
| `.visually-hidden` | Esconde um elemento (ex.: `<input type="file">` aberto por um `<label>`) sem tirá-lo dos leitores de tela |

Texto digitado pela pessoa sempre passa por `esc()` antes de ir para o HTML.

## Logo
O logo (pena + livro) tem duas versões em `code/assets/icon/`: `diary-icon-rosa-v3-2.png` (tema claro) e `diary-icon-rosa-v3-2-dark.png` (tema escuro, rosa claro `#f9b4d3`). Use as duas `<img>` com as classes `logo-light` / `logo-dark`; o CSS mostra a certa conforme o tema. Não use a imagem como `mask` em CSS: o WebView do Android bloqueia máscaras carregadas de arquivo local.

## Ícones
SVG 24×24, traço (`stroke`) de `--icon-stroke` (1.8), cantos arredondados, sem preenchimento. Ficam no objeto `icon` de `code/js/icons.js` e são inseridos com `I('nome')`. Cor sempre via `currentColor`.

## Textos e idiomas
- Inglês é o idioma padrão; português (pt-BR) é escolhido pelo botão EN/PT na tela inicial (salvo em `localStorage`).
- Todo texto vem de `code/js/i18n.js` com `t('chave')` (ou `data-i18n="chave"` em HTML fixo). Cada chave existe em `en` e `pt`; `check.js` acusa se faltar.
- Frases curtas; maiúscula só na primeira palavra ("New entry" / "Novo registro").
- Datas com os helpers de formatação (`Intl`), nunca montadas à mão.

## Checklist para uma tela nova
1. Crie `code/js/pages/<tela>.js` com `pages.<tela>={title,sub,body}`, carregue-o no `code/index.html` antes de `js/app.js` (e adicione na navegação, se precisar). Estilos da tela vão em `code/styles/app.css`.
2. Monte com os componentes base acima; estilos novos só com tokens; textos novos em `code/js/i18n.js` (en + pt).
3. `node code/scripts/check.js` sem erros.
4. Confira em 390px e 1280px, claro e escuro, sem rolagem horizontal.
5. Atualize `VERSION` e `CHANGELOG.md` (veja README → "Como lançar uma versão").
