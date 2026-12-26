// Unsent alerts, kept in IndexedDB so the service worker can send them when the network returns,
// even if the app has been closed. Used by both the page and the service worker.
(() => {
  const open = () => new Promise((resolve, reject) => {
    const request = indexedDB.open("al-ahmad", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("alerts", { keyPath: "id" });
      request.result.createObjectStore("session");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  async function run(store, mode, work) {
    const db = await open();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const request = work(transaction.objectStore(store));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onerror = transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }

  self.AlAhmadOutbox = {
    save: (owner, body) => run("alerts", "readwrite", (store) => store.put({ id: body.id, owner, body })),
    remove: (id) => run("alerts", "readwrite", (store) => store.delete(id)),
    setSession: (session) => run("session", "readwrite", (store) => (session ? store.put(session, "current") : store.delete("current"))),

    // The server ignores a copy it already has, so sending from two places is safe.
    async send() {
      const session = await run("session", "readonly", (store) => store.get("current"));
      if (!session) return;
      let waiting = 0;
      for (const item of await run("alerts", "readonly", (store) => store.getAll())) {
        if (item.owner !== session.username) continue;
        const response = await fetch(`${session.base}/alerts`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.token}` },
          body: JSON.stringify(item.body)
        });
        if (response.ok) await this.remove(item.id);
        else if (response.status !== 401) waiting += 1;
      }
      // An error tells the browser to try again later.
      if (waiting) throw new Error("Alerts are still waiting");
    }
  };
})();
