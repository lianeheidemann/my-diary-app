/* Backups of the diary (adds to store): export everything (data + photos), check and summarize a backup, import it
   (replacing everything) and reset to the samples. */
(() => {
  const { SCHEMA_VERSION, BACKUP_FORMAT, now, copy, ownedImages, seed, renameEntries, migrate } = storeFormat;
  const isBackup = b => b && b.app === 'my-diary' && b.data && Array.isArray(renameEntries(b.data).pages) && Array.isArray(b.data.tags);

  Object.assign(store, {
    /** When the data last changed (ISO time; '' if never saved). */
    async changedAt() { return (await storeCore.load()).changedAt || ''; },
    /** Everything in a single object (data + photos), ready for JSON.stringify. */
    async exportAll() {
      const data = await storeCore.load();
      const all = await storeCore.backend().allImages();
      const used = new Set(data.pages.flatMap(ownedImages));
      const images = Object.fromEntries(Object.entries(all).filter(([id]) => used.has(id)));
      return { app: 'my-diary', format: BACKUP_FORMAT, schemaVersion: SCHEMA_VERSION, exportedAt: now(), data: copy(data), images };
    },
    /** Counts to show before importing. Accepts a backup or nothing (= current data). */
    async summarize(backup) {
      const d = backup ? renameEntries(backup.data) : await storeCore.load();
      const images = backup ? Object.keys(backup.images || {}).length : (await storeCore.load()).pages.reduce((n, e) => n + ownedImages(e).length, 0);
      return { pages: d.pages.length, tags: d.tags.length, images };
    },
    /** Checks that the object is a valid backup. Throws Error('invalid' | 'newer'). */
    validateBackup(backup) {
      if (!isBackup(backup)) throw new Error('invalid');
      if ((backup.schemaVersion || 0) > SCHEMA_VERSION || (backup.format || 0) > BACKUP_FORMAT) throw new Error('newer');
      return true;
    },
    /** Replaces ALL data and photos with the backup's. */
    async importAll(backup) {
      this.validateBackup(backup);
      await storeCore.load();
      storeCore.replace(migrate(copy(backup.data)));
      await storeCore.backend().clearImages();
      for (const [id, url] of Object.entries(backup.images || {})) await storeCore.backend().putImage(id, url);
      await storeCore.persist();
    },

    /** Erases everything and goes back to the samples. */
    async reset() { await storeCore.load(); await storeCore.backend().clearImages(); storeCore.replace(seed()); await storeCore.persist(); },
  });
})();
