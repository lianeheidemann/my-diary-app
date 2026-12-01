/* Screen #notes — all entries, newest first. */
pages.notes = {
  title: 'notes.title',
  sub: 'notes.sub',
  body: async () => entryList(await store.listEntries()),
};
