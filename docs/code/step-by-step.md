# Passo a passo de implementação

Caminhos de arquivos abaixo são relativos à pasta `code/` (exceto CHANGELOG.md, que fica na raiz).

Peça **uma etapa por vez**: "Implemente a etapa N do docs/code/step-by-step.md".
Regras de toda etapa: seguir AGENTS.md/DESIGN.md · textos novos em `js/i18n.js` (en + pt) · tocar só os arquivos listados · `node code/scripts/check.js` e teste de telas passando · entrada em `CHANGELOG.md` (seção Não lançado) · commit único · marcar [x] aqui.

## Já concluído (antes do roteiro)
- [x] Correções iniciais da interface e alinhamento às imagens de referência (1.0.0).
- [x] App Android (WebView) e CI que compila o APK e roda o lint (1.0.0).
- [x] Padrão visual `styles/tokens.css`, `DESIGN.md`, `AGENTS.md`/`CLAUDE.md` e versionamento com `VERSION` + `CHANGELOG.md` (1.1.0).
- [x] Conteúdo do app sem sobrepor as barras do Android 15 (1.1.0).
- [x] Código movido para `code/`; branches `develop` e `main` (1.1.1).
- [x] Interface em inglês por padrão, com botão EN/PT e textos em `js/i18n.js` (1.2.0).
- [x] Logo claro no modo escuro (1.2.1).
- [x] Modo escuro como padrão e imagens das telas no README (1.3.0).
- [x] APK e artefato chamados `MyDiary`; actions do CI atualizadas (não lançado).

## Fase 0 — Fundação (sem mudança visual)
- [x] 1. **Separar arquivos.** Mover CSS para `styles/app.css` e JS para `js/icons.js`, `js/app.js` (roteador/topbar) e `js/pages/<tela>.js` (uma por tela). Gradle copia `js/`; check.js lê `styles/app.css`. Arquivos: index.html, styles/, js/, build.gradle, scripts/check.js.
- [x] 2. **Teste de telas.** `tests/smoke.js` (Playwright): abre cada rota em 390px e 1280px, falha com erro de JS ou rolagem horizontal. Rodar no CI. Arquivos: tests/, workflow, package.json.
- [x] 3. **Camada de dados.** `js/store.js` com API assíncrona: registros, tags e configurações em localStorage, com `schemaVersion`. Na primeira abertura, grava os registros de exemplo atuais. Nenhuma tela usa ainda. Arquivos: js/store.js, index.html.
- [x] 4. **Datas.** `js/dates.js` (hoje, formatos en/pt, dias do mês). Trocar as datas fixas ("01 de dezembro") pela data real. Arquivos: js/dates.js, js/pages/*.

## Fase 1 — Registros de verdade
- [x] 5. **Salvar registro.** Novo registro grava título, texto e data e volta ao Início com aviso "Salvo". Arquivos: js/pages/novo.js.
- [x] 6. **Listas reais.** Início (recentes) e Notas leem do store, com estado vazio. Arquivos: js/pages/inicio.js, notas.js, js/components.js (cartão de registro).
- [x] 7. **Ver, editar e excluir.** Rota `#registro/<id>`; reaproveitar o editor para edição; excluir com confirmação. Arquivos: js/pages/registro.js, novo.js, app.js.
- [x] 8. **Favoritos.** A estrela salva no store; a tela Favoritos filtra. Arquivos: components.js, favoritos.js.
- [ ] 9. **Tags.** Criar, renomear e excluir tags; escolher tags no editor; a tela Tags mostra contagens e abre a lista filtrada. Arquivos: tags.js, novo.js.
- [ ] 10. **Livro.** Folhear os registros reais (setas e deslizar o dedo), indicador "n / total", abrir a página de um registro. Arquivos: diario.js.
- [ ] 11. **Calendário.** Mês real, navegação entre meses, dias com registro marcados; tocar num dia lista os registros dele. Arquivos: calendario.js.
- [ ] 12. **Visualização.** Salvar a escolha (livro/lista/grade/linha do tempo/calendário), a ordenação e o filtro de tag; criar os modos grade e linha do tempo. Arquivos: visualizacao.js, notas.js.
- [ ] 13. **Editor com formatação.** Trocar o textarea por um editor `contenteditable` com HTML limpo (sanitizado); botões B/I/U/S, lista e checklist. Ocultar os botões sem função (π, link, microfone). Arquivos: js/editor.js, novo.js.
- [ ] 14. **Busca.** Botão de busca abre `#busca` com resultados por título, texto e tag enquanto se digita. Arquivos: busca.js, app.js.

## Fase 2 — Configurações e dados
- [x] 15. **Tela Configurações.** `#configuracoes` (botão de engrenagem) com as seções Aparência (tema), Dados, Segurança, Lembrete e Sobre (versão). Por enquanto só a seção de tema funciona. Arquivos: configuracoes.js, app.js.
- [x] 16. **Backup (web).** Exportar e importar JSON em Configurações → Dados, com confirmação antes de substituir. Arquivos: configuracoes.js, store.js.
- [x] 17. **Backup (Android).** Ponte `AndroidApp.saveFile` ("Salvar como" do sistema); a importação usa o seletor da etapa 19 (sem `openFile`). Arquivos: MainActivity.java, configuracoes.js.
- [x] 18. **Armazenamento de imagens.** Mover o store para IndexedDB, migrando os dados do localStorage automaticamente. A API não muda. Arquivos: store.js.
- [x] 19. **Seletor de imagem no Android.** `WebChromeClient.onShowFileChooser` para galeria e câmera. Arquivos: MainActivity.java, AndroidManifest.xml, CameraPhotoProvider.java (provider próprio no lugar do FileProvider do AndroidX).
- [x] 20. **Imagens nos registros.** Botões imagem e câmera anexam uma foto redimensionada (máx. 1600px) e exibem miniaturas no registro. Arquivos: novo.js, registro.js, components.js, store.js. _Fotos ficam como anexos abaixo do texto (o editor da etapa 13 ainda não existe); miniaturas no Livro entram na etapa 10._

## Fase 3 — Segurança e lembrete
- [ ] 21. **Bloqueio com PIN.** Em Configurações → Segurança: criar, trocar e remover o PIN (hash SHA-256 com sal). A tela de bloqueio aparece ao abrir e ao voltar do segundo plano. Arquivos: js/lock.js, configuracoes.js, app.js.
- [ ] 22. **Digital/facial.** Ponte `AndroidApp.biometric()` com `BiometricPrompt` (Android 9+). Opção liga/desliga, só disponível com PIN ativo; o PIN fica como alternativa. Arquivos: MainActivity.java, lock.js, configuracoes.js.
- [ ] 23. **Proteger conteúdo.** Com bloqueio ativo, usar `FLAG_SECURE` para esconder o app na lista de recentes e impedir prints. Arquivos: MainActivity.java.
- [ ] 24. **Lembrete (Android).** `AlarmManager` + canal de notificação + permissão `POST_NOTIFICATIONS`; reagendar ao reiniciar o aparelho. A ponte fica `setReminder(hora)`/`cancelReminder()`. Arquivos: Java (novo ReminderReceiver), Manifest.
- [ ] 25. **Lembrete (tela).** Em Configurações → Lembrete: liga/desliga e horário. No navegador, mostrar "disponível no app". Arquivos: configuracoes.js.

## Fase 4 — Lançamento
- [ ] 26. **Revisão final.** Acessibilidade (rótulos, foco, contraste), textos e testes. Atualizar README e DESIGN.md.
- [ ] 27. **Lançar 2.0.0.** Mover o Não lançado do CHANGELOG para 2.0.0, atualizar VERSION e meta e criar a tag v2.0.0.

## Ajuste de identidade visual
- [x] 28. **Ícones rosa v3.** Usar `diary-icon-rosa-v3-1.png` como ícone do app e `diary-icon-rosa-v3-2.png` na interface. Arquivos: `index.html`, `manifest.webmanifest`, `assets/icon/`, `android/app/src/main/res/mipmap-*/ic_launcher_foreground.png`, `android/app/src/main/res/drawable/ic_launcher_background.xml`, `android/app/src/main/res/mipmap-anydpi/ic_launcher.xml`, `../../VERSION`, `../../CHANGELOG.md`, `../../docs/code/step-by-step.md`.

## Ajuste de paleta
- [x] 29. **Paleta rosa-framboesa.** Harmonizar os tokens claro/escuro com o ícone e alinhar cores de fundo do manifesto e das barras Android. Arquivos: `styles/tokens.css`, `index.html`, `manifest.webmanifest`, `android/app/src/main/res/values/colors.xml`, `android/app/src/main/java/com/meudiario/app/MainActivity.java`, `../../DESIGN.md`, `../../VERSION`, `../../CHANGELOG.md`, `../../docs/code/step-by-step.md`.

## Ajuste do ícone Android
- [x] 30. **Ícone sem cortes.** Reservar a zona segura do primeiro plano do ícone adaptável para evitar que o launcher corte a pena ou o livro. Arquivos: `index.html`, `android/app/src/main/res/drawable/ic_launcher_foreground_safe.xml`, `android/app/src/main/res/mipmap-anydpi/ic_launcher.xml`, `../../VERSION`, `../../CHANGELOG.md`, `../../docs/code/step-by-step.md`.
