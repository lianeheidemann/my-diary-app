# Código do My Diary

Esta pasta tem **todo o código** do app. É **um app só**: a interface é feita com tecnologia web (HTML, CSS e JavaScript) e o Android a mostra em tela cheia. Não existe uma "versão web" separada da "versão Android".

```
                 ┌──────────────────────────────┐
                 │  Interface (HTML + CSS + JS)  │  ← index.html, styles/, js/
                 └──────────────┬───────────────┘
            ┌───────────────────┴───────────────────┐
   no navegador (abrir index.html)        no celular (APK)
   para testar e gerar imagens            android/ empacota a mesma interface
```

## Como rodar

| O quê | Como |
|---|---|
| Ver no navegador | Abra `code/index.html` (não precisa instalar nada). |
| Verificar o padrão | `node code/scripts/check.js` |
| Rodar os testes | `cd code && npm install && npm test` |
| Gerar o APK | `cd code/android && ./gradlew assembleRelease` → `android/app/build/outputs/apk/release/app-release.apk` |

## Estrutura

```
code/
├── index.html            Esqueleto da página e ORDEM de carregamento dos scripts
├── manifest.webmanifest  Nome e ícone quando instalado pelo navegador
├── styles/
│   ├── tokens.css        Valores visuais: cores, fontes, espaçamentos, bordas (DESIGN.md)
│   └── app.css           Estilos das telas (só usa variáveis do tokens.css)
├── js/
│   ├── i18n.js           Todos os textos, em inglês (padrão) e português
│   ├── icons.js          Ícones SVG — I('nome')
│   ├── dates.js          Data de hoje e formatos de data no idioma atual
│   ├── store.js          Dados no aparelho (IndexedDB, reserva localStorage): registros, tags, fotos, backup
│   ├── components.js     Registro de telas (pages) e peças compartilhadas: cartão e lista de registros, aviso, diálogo, esc()
│   ├── pages/            Uma tela por arquivo: inicio, novo (criar/editar), registro (ver), notas, favoritos…
│   └── app.js            Navegação, cabeçalho, idioma e tema — carregado por último, liga tudo
├── assets/icon/          Logo (claro e escuro) e ícone usado como favicon
├── scripts/check.js      Verificação de padrão (valores soltos, textos nos 2 idiomas, versão)
├── tests/
│   ├── store.test.js     Testes da camada de dados
│   └── smoke.js          Abre todas as telas (celular/computador, EN/PT, escuro/claro)
├── package.json          Comandos npm (check, test) e a ferramenta de testes (Playwright)
└── android/              Projeto Android que empacota a interface no APK
```

## Como as peças se encaixam

1. O `index.html` carrega os scripts **nesta ordem**: `i18n` → `icons` → `dates` → `store` → `components` → `pages/*` → `app`.
   São scripts comuns (sem `import`), porque módulos não funcionam ao abrir o arquivo direto nem dentro do app Android.
2. Cada arquivo em `js/pages/` registra uma tela:
   ```js
   pages.notas = {
     title: 'notes.title',            // chave de texto (ou função do parâmetro da rota)
     sub: 'notes.sub',                // linha acima do título
     body: async (param) => entryList(await store.listEntries()),   // HTML; pode esperar o store
     actions: (param) => headerButtons.theme(),  // opcional: botões do cabeçalho
     back: '#inicio',                 // opcional: para onde o voltar leva
     mount: (param) => { /* opcional: liga cliques depois que a tela aparece */ },
   };
   ```
   Rotas com parâmetro: `#registro/<id>` chama `body('<id>')`.
3. O `app.js` olha o endereço (`#notas`, `#calendario`…), monta o cabeçalho e coloca o `body()` da tela no `<main>`.
   Trocar de idioma ou de tela chama `render()` de novo.

## Regras do dia a dia

- **Textos:** nunca escreva frases direto no código. Crie a chave em `js/i18n.js` nos dois idiomas e use `t('chave')`.
- **Visual:** nada de `px` ou cores `#...` soltos. Use `var(--token)` do `styles/tokens.css`. O `check.js` acusa.
- **Datas:** use `today()` e os formatos de `js/dates.js` (`dateMed`, `dateLong`…). Não monte datas à mão.
- **Dados:** use a API do `store` (`await store.listEntries()`, `saveEntry`, `listTags`, `saveImage`, `exportAll`…). Não acesse IndexedDB/localStorage direto. Mudou o formato? Aumente `SCHEMA_VERSION` e adicione uma migração em `MIGRATIONS`.
- **Tela nova:** crie `js/pages/<tela>.js`, adicione o `<script>` no `index.html` antes do `app.js`, coloque os estilos no `app.css` e a rota em `tests/smoke.js`.
- **Arquivo novo carregado pela página:** confira se a tarefa `copyWebAssets` do `android/app/build.gradle` o inclui no APK.

## O que é só do Android (`android/`)

- `MainActivity.java`: abre a interface em tela cheia, trata o botão voltar e respeita as barras do sistema. Pontes chamadas pela página (`window.AndroidApp`): `setTheme(tema)` e `saveFile(nome, tipo, conteúdo)` ("Salvar como" do sistema; responde em `window.onAndroidFileSaved(ok)`). Também abre o seletor de arquivos e a câmera para `<input type="file">`.
- `CameraPhotoProvider.java`: entrega ao app de câmera um arquivo temporário para a foto.
- `res/`: ícone do app (pena e livro sobre degradê rosa), cores das barras e o nome "My Diary".
- O Gradle copia `index.html`, `styles/`, `js/`, `assets/` e o manifest para dentro do APK a cada build.
- A versão do APK vem do arquivo `VERSION` na raiz do repositório.

## Mais detalhes

- Padrão visual e componentes: [`../DESIGN.md`](../DESIGN.md)
- Regras para assistentes de código: [`../AGENTS.md`](../AGENTS.md)
- Roteiro do que falta fazer: [`../docs/code/step-by-step.md`](../docs/code/step-by-step.md)
- Histórico de versões: [`../CHANGELOG.md`](../CHANGELOG.md)
