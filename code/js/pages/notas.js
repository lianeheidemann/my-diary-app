/* Tela #notas — todos os registros, do mais recente ao mais antigo. */
pages.notas = {
  title: 'notes.title',
  sub: 'notes.sub',
  body: async () => entryList(await store.listEntries()),
};
