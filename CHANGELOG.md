# Changelog

Todas as mudanças relevantes do Meu Diário. Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

### Adicionado
- Versão web publicada no GitHub Pages (`.github/workflows/pages.yml`) a cada push na `main`.

## [1.6.0] - 2026-12-01

### Adicionado
- **Fotos nos registros**: botões galeria e câmera anexam até 10 fotos (reduzidas para no máximo 1600px), com miniaturas no formulário (com remover), na tela do registro (toque para ampliar) e um indicador nos cartões da lista. Um registro pode ter só fotos. Excluir o registro apaga as fotos; o backup as inclui.
- Android: exportar backup abre o "Salvar como" do sistema; campos de arquivo abrem o seletor do sistema (galeria/arquivos) e a câmera quando a página pede foto.
- **Backup**: em Configurações → Seus dados, exportar um arquivo `my-diary-backup-AAAA-MM-DD.json` (registros, tags e fotos) e importar de volta, com resumo e confirmação antes de substituir; arquivos inválidos ou de versão mais nova são recusados.
- Dados guardados em **IndexedDB** (com espaço para fotos), com migração automática do armazenamento anterior; se o IndexedDB não estiver disponível, continua no armazenamento antigo.
- Tela **Configurações** (engrenagem da tela inicial): tema, idioma, seus dados, segurança e lembrete (em breve) e versão.

## [1.5.0] - 2026-12-01

### Adicionado
- Registros de verdade (etapas 5–8): **salvar** um registro novo (data, título, texto) com aviso "Registro salvo"; Início, Notas e Favoritos mostram os registros guardados no aparelho, com tela de lista vazia; **ver** um registro (`#registro/<id>`), **editar** (`#novo/<id>`) e **excluir** com confirmação; a **estrela** favorita e fica salva.
- Componentes: aviso rápido (`toast`), diálogo de confirmação próprio (`confirmDialog`, funciona no Android), `entryList`/`entryCard` e `esc()` para mostrar texto digitado com segurança.
- Teste de telas cobre o fluxo completo de um registro (criar, ver, editar, favoritar, excluir, lista vazia).

### Alterado
- `js/app.js` reorganizado: cada tela declara os próprios botões do cabeçalho (`actions`), o destino do voltar (`back`) e pode carregar dados de forma assíncrona; rotas aceitam parâmetro (`#tela/<id>`).

## [1.4.0] - 2026-12-01

### Alterado
- Lista de registros: abaixo do título aparecem só o dia da semana e o ano (dia e mês já estão na caixa à esquerda).
- Datas reais: tela inicial, novo registro e calendário usam a data do aparelho (antes, fixa em 1º/12/2026). O calendário monta qualquer mês, inclusive os de 6 semanas.

### Adicionado
- `code/README.md` explicando a organização do código.
- Camada de dados `code/js/store.js` (registros, tags e configurações no aparelho, API assíncrona, `schemaVersion` e migrações), com testes em `code/tests/store.test.js`. Ainda não usada pelas telas.
- Teste de telas (`code/tests/smoke.js`, Playwright): abre as 8 rotas em 390px e 1280px, em inglês/português e tema escuro/claro; falha com erro de JS, arquivo não carregado ou rolagem horizontal. Roda no CI (`npm test` em `code/`).

## [1.3.2] - 2026-12-01

### Adicionado
- Release automático: a cada envio para a `main`, o CI publica o release `vX.Y.Z` (do arquivo `VERSION`) com o APK `MyDiary-vX.Y.Z.apk` e o texto desta seção do CHANGELOG, se ele ainda não existir.

### Alterado
- Código da interface separado em arquivos: `styles/app.css`, `js/icons.js`, `js/dates.js`, `js/components.js`, `js/app.js` e uma tela por arquivo em `js/pages/` (sem mudança visual). `check.js` passa a verificar esses arquivos.
- APK e artefato do GitHub passam a se chamar `MyDiary.apk` / `MyDiary-apk` (projeto Gradle `MyDiary`); releases com título "My Diary".
- Actions do CI atualizadas (checkout v7, setup-java v6, setup-gradle v6, upload-artifact v7), removendo os avisos de Node.js 20 obsoleto.

## [1.3.1] - 2026-12-01

### Corrigido
- Ícone adaptável Android agora reserva área segura para exibir a pena e o livro sem corte no launcher.

## [1.3.0] - 2026-12-01

### Alterado
- Modo escuro passa a ser o padrão na primeira abertura (navegador e Android, incluindo a tela de abertura e as barras do sistema); a escolha feita no botão de tema continua salva.

### Adicionado
- Imagens das interfaces no README (`docs/images/`).

## [1.2.1] - 2026-12-01

### Corrigido
- Logo do cabeçalho bem mais claro no modo escuro (`diary-icon-rosa-v3-2-dark.png`, rosa `#f9b4d3`); no modo claro continua a arte original.

## [1.2.0] - 2026-12-01

### Adicionado
- Interface em inglês por padrão ("My Diary"), com botão EN/PT no cabeçalho da tela inicial para trocar para português; a escolha fica salva.
- Textos centralizados em `code/js/i18n.js`; datas e calendário formatados no idioma escolhido.
- `check.js` confere se inglês e português têm as mesmas chaves de texto.

### Alterado
- Nome do app Android e do manifest web: "My Diary".

## [1.1.2] - 2026-12-01

### Alterado
- Paleta dos temas claro/escuro alinhada aos tons rosa-framboesa do ícone do app.
- Barras do sistema no Android usam as cores de fundo dos temas (`bg` / `bg_dark`).

## [1.1.1] - 2026-12-01

### Adicionado
- Roteiro de implementação em etapas: `docs/code/step-by-step.md`.

### Alterado
- Código (interface web, Android e scripts) movido para a pasta `code/`.
- Novas artes de marca: `diary-icon-rosa-v3-2.png` como logo da interface; `diary-icon-rosa-v3-1.png` como favicon/manifest e base do ícone do app Android (pena e livro brancos sobre degradê rosa, com versão monocromática para ícones temáticos).
- Branch de desenvolvimento passa a se chamar `develop`; `main` recebe as versões integradas.

## [1.1.0] - 2026-12-01

### Adicionado
- Padrão visual em `styles/tokens.css`: cores, escala de fontes, espaçamentos, raios, bordas, sombras e tamanhos.
- Componentes base reutilizáveis: `.card`, `.btn`, `.btn-primary`, `.btn-icon`, `.chip`.
- Guia `DESIGN.md` e instruções para assistentes em `AGENTS.md` / `CLAUDE.md`.
- Versionamento: arquivo `VERSION` como fonte única, versão exibida no app, verificação `scripts/check.js` no CI.

### Alterado
- Todo o CSS do `index.html` passou a usar os tokens (pequenos ajustes de 1–2px para unificar tamanhos).
- Atalhos da tela inicial em 3 colunas no desktop.

### Corrigido
- App Android: conteúdo ficava por baixo da barra de status e dos botões de navegação do sistema (Android 15+).

## [1.0.0] - 2026-12-01

### Adicionado
- App Android (WebView) que empacota o `index.html`, com tema sincronizado às barras do sistema e botão voltar.
- Workflow de CI que compila o APK, roda o lint e anexa o APK a releases de tags `v*`.

### Alterado
- Telas de celular alinhadas às imagens de referência (cabeçalho com marca, botão voltar, barras do editor, controles do livro, opções de visualização).

### Corrigido
- Rolagem horizontal no celular causada por títulos longos de registros.
- Ícone de configurações quebrado e símbolos de tema/folha mal renderizados.
- Estrela de favorito navegava para o livro em vez de marcar o registro.
- Tema claro/escuro agora é lembrado.
