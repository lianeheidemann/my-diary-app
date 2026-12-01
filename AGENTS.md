# Instruções para assistentes de código

Projeto: **Meu Diário**, protótipo de interface de diário (pt-BR) em um único `index.html`, empacotado como app Android em `android/`.

## Roteiro
- Roteiro: `docs/code/step-by-step.md`. Implementar uma etapa por pedido, tocando só os arquivos listados nela, e marcar [x] ao concluir.

## Padrão visual (obrigatório)
- Todo valor visual vem de `styles/tokens.css`. Não escreva `px` ou cores `#...` soltos no `index.html` — use `var(--token)`. Se faltar um valor, crie o token em `styles/tokens.css` e documente em `DESIGN.md`.
- Siga `DESIGN.md`: escala de fontes, espaçamentos, raios, componentes base (`.card`, `.btn`, `.btn-primary`, `.btn-icon`, `.chip`, `.field`) e o checklist de tela nova.
- Telas novas devem seguir o estilo das existentes e funcionar em 390px e 1280px, nos temas claro e escuro.
- Textos da interface em português do Brasil.

## Versionamento
- Versão semântica no arquivo `VERSION` (fonte única) e em `<meta name="app-version">` do `index.html` — os dois devem ser iguais.
- Toda mudança visível ganha uma entrada em `CHANGELOG.md`: correção → PATCH, tela/componente novo → MINOR, mudança incompatível → MAJOR.
- O Android lê `VERSION` para `versionName`/`versionCode`.

## Antes de concluir
- `node scripts/check.js` (tokens + versão) sem erros.
- Para o APK: `cd android && ./gradlew assembleRelease lint` (lint com 0 avisos).
- O `index.html` e `styles/` são copiados para o APK pelo Gradle; arquivos novos que a página carrega precisam entrar na tarefa `copyWebAssets` de `android/app/build.gradle`.
