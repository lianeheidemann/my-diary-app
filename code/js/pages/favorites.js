/* Screen #favorites — pages marked with the star. */
pages.favorites = {
  title: 'fav.title',
  sub: 'fav.sub',
  body: async () => pageList(await store.listPages({ favorite: true }), { title: 'fav.empty', hint: 'fav.emptyHint' }),
};
