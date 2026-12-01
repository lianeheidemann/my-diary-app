<h1 align="center">My Diary (Meu Diário)</h1>

<p align="center">
  <a href="https://github.com/lianeheidemann/my-diary-app/actions/workflows/android.yml?query=branch%3Adevelop"><img alt="Build Android — develop" src="https://img.shields.io/github/actions/workflow/status/lianeheidemann/my-diary-app/android.yml?branch=develop&style=for-the-badge&logo=githubactions&logoColor=white&label=Build%20develop"></a>
  <a href="https://github.com/lianeheidemann/my-diary-app/actions/workflows/android.yml?query=branch%3Amain"><img alt="Build Android — main" src="https://img.shields.io/github/actions/workflow/status/lianeheidemann/my-diary-app/android.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=Build%20main"><br></a>
  <a href="https://github.com/lianeheidemann/my-diary-app/blob/develop/VERSION"><img alt="Versão atual do app" src="https://img.shields.io/badge/vers%C3%A3o-1.4.0-D63384?style=for-the-badge&logo=semver&logoColor=white"></a>
  <img alt="Android com WebView" src="https://img.shields.io/badge/Android-WebView-3DDC84?style=for-the-badge&logo=android&logoColor=white">
  <img alt="Idiomas inglês e português" src="https://img.shields.io/badge/EN-English%20%7C%20PT--BR-7C3AED?style=for-the-badge">
  <img alt="Protótipo de interface" src="https://img.shields.io/badge/status-prot%C3%B3tipo-64748B?style=for-the-badge">
</p>

Interface em inglês e modo escuro por padrão, com botões na tela inicial para trocar para português (EN/PT) e para o tema claro.

![Telas no celular, modo escuro: início, novo registro, livro e visualização](docs/images/screens-dark.png)

<details>
<summary>Modo claro e versão para computador</summary>

![Telas no celular, modo claro](docs/images/screens-light.png)

![Tela inicial no computador, modo escuro](docs/images/desktop-dark.png)

</details>

Protótipo responsivo de interface para um aplicativo de diário, inspirado nas referências visuais em modo claro e escuro.

## Como visualizar

Como o código está organizado: [`code/README.md`](code/README.md).

Abra `code/index.html` em um navegador. O protótipo não exige instalação nem dependências.

## Padrão visual

Tamanhos de fonte, espaçamentos, bordas, cores e sombras ficam em `code/styles/tokens.css`. O guia de uso está em `DESIGN.md`. Telas novas usam só esses tokens, e `node code/scripts/check.js` acusa valores soltos.

## App Android (APK)

A pasta `code/android/` contém um app nativo mínimo (WebView) que empacota o `code/index.html` — não há cópia da interface para manter sincronizada.

- Baixe o APK pronto na aba **Releases** do repositório.
- Para gerar localmente (JDK 17+ e Android SDK 35): `cd code/android && ./gradlew assembleRelease`. O APK sai em `code/android/app/build/outputs/apk/release/app-release.apk`.
- O workflow `.github/workflows/android.yml` roda `code/scripts/check.js`, compila o APK e roda o lint a cada push; na `main`, publica o release da versão com o APK.
- Assinatura: por padrão usa a keystore de debug fixa em `code/android/app/debug.keystore` (senha pública `android`), para que versões novas instalem por cima das antigas. Para publicar na Play Store, defina `KEYSTORE_PATH`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` e `KEY_PASSWORD` com uma chave própria.

## Branches

- `develop`: desenvolvimento do dia a dia.
- `main`: recebe o `develop` quando uma etapa ou versão está pronta.

## Como lançar uma versão

1. Atualize o número em `VERSION` e em `<meta name="app-version">` do `code/index.html` (X.Y.Z: correção → Z, tela nova → Y, mudança grande → X).
2. Mova o conteúdo de `## [Não lançado]` do `CHANGELOG.md` para `## [X.Y.Z] - data`.
3. Rode `node code/scripts/check.js`, faça o commit e envie para o `develop`.
4. Leve o `develop` para a `main`. O workflow cria sozinho o release `vX.Y.Z` com o APK `MyDiary-vX.Y.Z.apk` e o texto do CHANGELOG (aba **Releases**).

Se o release da versão já existir, nada é sobrescrito. Para trocar o APK de um release existente, use **Actions → Android APK → Run workflow** na `main` e marque "substituir APK".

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
