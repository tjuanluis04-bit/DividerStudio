window.DS = window.DS || {};
window.structuredClone ||= v => JSON.parse(JSON.stringify(v)); // older WebView
navigator.storage?.persist?.().catch(() => {});
DS.db = (() => {
  let conn;
  const connect = () => conn ||= new Promise((ok, no) => {
    const r = indexedDB.open('divider-studio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('projects', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const run = async (mode, fn) => {
    const db = await connect();
    return new Promise((ok, no) => {
      const t = db.transaction('projects', mode);
      const req = fn(t.objectStore('projects'));
      t.oncomplete = () => ok(req.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  };
  return {
    all: async () => (await run('readonly', s => s.getAll())).sort((a, b) => b.updated - a.updated),
    put: p => run('readwrite', s => s.put(p)),
    remove: id => run('readwrite', s => s.delete(id))
  };
})();
