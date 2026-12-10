/* global self, File, Response, URL, crypto, setTimeout, clearTimeout */
// A one-shot, memory-only inbox. No cache, IndexedDB, logs or network forwarding.
(() => {
  const inbox = new Map();
  const redirect = (fragment) => Response.redirect(new URL("/nomes#" + fragment, self.location.origin).href, 303);
  self.addEventListener("fetch", (event) => {
    const url = new URL(event.request.url);
    if (event.request.method !== "POST" || url.origin !== self.location.origin || url.pathname !== "/receber-whatsapp") return;
    let release;
    const lifetime = new Promise((resolve) => { release = resolve; });
    event.waitUntil(lifetime);
    event.respondWith((async () => {
      try {
        const length = Number(event.request.headers.get("content-length") || 0);
        if (length > 12500000) throw new Error("size");
        const data = await event.request.formData();
        const items = data.getAll("conversation");
        const file = items[0];
        if (items.length !== 1 || !(file instanceof File) || !file.size ||
            file.size > 12000000 || !/\.(txt|zip)$/i.test(file.name)) throw new Error("file");
        // Only one pending export; replace older exports without retaining them.
        for (const old of inbox.values()) old.clear();
        const token = crypto.randomUUID();
        let timer;
        const clear = () => { clearTimeout(timer); inbox.delete(token); release(); };
        timer = setTimeout(clear, 90000);
        inbox.set(token, {file, clear});
        return redirect("wa-share=" + token);
      } catch {
        release();
        return redirect("wa-share-error");
      }
    })());
  });
  self.addEventListener("message", (event) => {
    const message = event.data;
    if (message?.type !== "COLETIVIDADE_TAKE_SHARE" || !event.ports[0] || !event.source?.url) return;
    const source = new URL(event.source.url);
    // Client.url may omit a fragment or report the initial navigation URL.
    // Same-origin /nomes plus an unguessable one-use token authorizes delivery.
    if (source.origin !== self.location.origin || source.pathname !== "/nomes" ||
        typeof message.token !== "string" || !/^[a-f0-9-]{36}$/i.test(message.token)) return;
    const entry = inbox.get(message.token);
    if (!entry) { event.ports[0].postMessage({ok:false}); return; }
    entry.clear();
    event.ports[0].postMessage({ok:true,file:entry.file});
  });
})();
