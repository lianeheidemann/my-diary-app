# Meu Diário

Protótipo responsivo de interface para um aplicativo de diário, inspirado nas referências visuais em modo claro e escuro.

## Como visualizar

Abra `index.html` em um navegador. O protótipo não exige instalação nem dependências.

## Padrão visual

Tamanhos de fonte, espaçamentos, bordas, cores e sombras ficam em `styles/tokens.css`. O guia de uso está em `DESIGN.md`. Telas novas usam só esses tokens, e `node scripts/check.js` acusa valores soltos.

## App Android (APK)

A pasta `android/` contém um app nativo mínimo (WebView) que empacota o `index.html` da raiz — não há cópia da interface para manter sincronizada.

- Baixe o APK pronto na aba **Releases** do repositório.
- Para gerar localmente (JDK 17+ e Android SDK 35): `cd android && ./gradlew assembleRelease`. O APK sai em `android/app/build/outputs/apk/release/app-release.apk`.
- O workflow `.github/workflows/android.yml` roda `scripts/check.js`, compila o APK e roda o lint a cada push; ao enviar uma tag `v*` ele anexa o APK ao release correspondente.
- Assinatura: por padrão usa a keystore de debug fixa em `android/app/debug.keystore` (senha pública `android`), para que versões novas instalem por cima das antigas. Para publicar na Play Store, defina `KEYSTORE_PATH`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` e `KEY_PASSWORD` com uma chave própria.

## Como lançar uma versão

1. Atualize o número em `VERSION` e em `<meta name="app-version">` do `index.html` (X.Y.Z: correção → Z, tela nova → Y, mudança grande → X).
2. Adicione a seção `## [X.Y.Z]` no `CHANGELOG.md`.
3. Rode `node scripts/check.js`, faça o commit e envie.
4. Crie a tag: `git tag vX.Y.Z && git push origin vX.Y.Z`. O workflow publica o release com o APK.

## Telas

- Início e registros recentes
- Novo registro
- Livro para folhear
- Notas
- Calendário
- Tags
- Favoritos
- Preferências de visualização

A navegação entre telas está conectada. O tema (claro/escuro) é lembrado entre aberturas e a estrela dos registros alterna o favorito na tela. Os demais campos e controles são demonstrativos; o protótipo não salva registros nem aplica filtros ou ordenações.
