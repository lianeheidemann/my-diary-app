# Instruções para assistentes de código

Projeto: **My Diary (Meu Diário)**, protótipo de interface de diário, empacotado como app Android em `code/android/`.

Estrutura da interface (`code/`): `index.html` (esqueleto e ordem dos scripts) · `styles/tokens.css` (valores) · `styles/app.css` (estilos) · `js/i18n.js` (textos) · `js/icons.js` · `js/dates.js` · `js/components.js` (registro `pages` e componentes) · `js/pages/<tela>.js` (uma tela por arquivo) · `js/app.js` (roteador, cabeçalho, idioma, tema; carregado por último). Scripts comuns, sem módulos ES (não funcionam via `file://` nem no WebView). Todo o código fica em `code/`; documentação, `VERSION` e `CHANGELOG.md` na raiz.

## Branches
- Trabalhe no branch `develop`; a `main` recebe o `develop` quando uma etapa ou versão está pronta.
- `assets/` na raiz guarda material de referência (imagens de interface, variações de ícone). Arquivos usados pelo app ficam em `code/assets/`.

## Roteiro
- Roteiro: `docs/code/step-by-step.md`. Implementar uma etapa por pedido, tocando só os arquivos listados nela, e marcar [x] ao concluir.

## Padrão visual (obrigatório)
- Todo valor visual vem de `code/styles/tokens.css`. Não escreva `px` ou cores `#...` soltos em `code/index.html`, `code/styles/app.css` ou `code/js/` — use `var(--token)`. Se faltar um valor, crie o token em `code/styles/tokens.css` e documente em `DESIGN.md`.
- Siga `DESIGN.md`: escala de fontes, espaçamentos, raios, componentes base (`.card`, `.btn`, `.btn-primary`, `.btn-icon`, `.chip`, `.field`) e o checklist de tela nova.
- Telas novas devem seguir o estilo das existentes e funcionar em 390px e 1280px, nos temas claro e escuro.
- Idiomas: inglês é o padrão e português (pt-BR) é alternativo. Nenhum texto fixo no HTML/JS: toda frase nova vira uma chave em `code/js/i18n.js`, nos dois idiomas (`en` e `pt`), usada com `t('chave')` ou `data-i18n`. Datas via `fmt()`/`Intl`, nunca escritas à mão.

## Versionamento
- Versão semântica no arquivo `VERSION` (fonte única) e em `<meta name="app-version">` do `code/index.html` — os dois devem ser iguais.
- Toda mudança visível ganha uma entrada em `CHANGELOG.md`: correção → PATCH, tela/componente novo → MINOR, mudança incompatível → MAJOR.
- O Android lê `VERSION` para `versionName`/`versionCode`.
- Releases são automáticos: ao chegar na `main`, o CI cria o release `vX.Y.Z` com o APK se ele ainda não existir. Para um novo release, aumente `VERSION` (e a seção no CHANGELOG).

## Antes de concluir
- `node code/scripts/check.js` (tokens + versão) sem erros.
- `cd code && npm test` (teste de telas) sem erros.
- Para o APK: `cd code/android && ./gradlew assembleRelease lint` (lint com 0 avisos).
- `code/index.html`, `code/styles/`, `code/js/`, `code/assets/` e `code/manifest.webmanifest` são copiados para o APK pelo Gradle; arquivos novos que a página carrega precisam entrar na tarefa `copyWebAssets` de `code/android/app/build.gradle`.
