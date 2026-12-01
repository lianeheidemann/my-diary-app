/* Tela #favoritos — registros marcados com a estrela. */
pages.favoritos = {
  title: 'fav.title',
  sub: 'fav.sub',
  body: async () => entryList(await store.listEntries({ favorite: true }), { title: 'fav.empty', hint: 'fav.emptyHint' }),
};
