import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { randomUUID } from "node:crypto";
import { File } from "node:buffer";

function harness() {
  const listeners = new Map(), timers = new Map();
  let next = 0;
  runInNewContext(readFileSync(new URL("../public/whatsapp-share-worker.js", import.meta.url), "utf8"), {
    self: { location: { origin: "https://example.test" }, addEventListener: (type, cb) => listeners.set(type, cb) },
    File, Response, URL, crypto: { randomUUID },
    setTimeout: cb => { timers.set(++next, cb); return next; }, clearTimeout: id => timers.delete(id),
  });
  async function share(files) {
    let response, lifetime;
    listeners.get("fetch")({
      request: { method: "POST", url: "https://example.test/receber-whatsapp",
        headers: new Headers(), formData: async () => ({ getAll: () => files }) },
      waitUntil: p => { lifetime = p; }, respondWith: p => { response = p; },
    });
    const redirect = await response;
    assert.equal(redirect.status, 303);
    return { hash: new URL(redirect.headers.get("location")).hash, lifetime };
  }
  function take(token, source = "https://example.test/nomes") {
    let reply;
    listeners.get("message")({ data: { type: "COLETIVIDADE_TAKE_SHARE", token },
      source: { url: source }, ports: [{ postMessage: result => { reply = result; } }] });
    return reply;
  }
  function expire() { for (const cb of [...timers.values()]) cb(); }
  return { share, take, expire };
}
test("shares a single TXT, accepts fragment-less Client.url, rejects other origin, consumes once", async () => {
  const h = harness(), file = new File(["fixture"], "chat.txt");
  const { hash, lifetime } = await h.share([file]);
  const token = hash.split("=")[1];
  assert.ok(token);
  assert.equal(h.take(token, "https://other.test/nomes"), undefined);
  assert.equal(h.take(token, "https://example.test/ajustes"), undefined);
  const received = h.take(token);
  assert.equal(received.ok, true);
  assert.equal(await received.file.text(), "fixture");
  await lifetime;
  assert.equal(h.take(token).ok, false);
});
test("invalid file, multiple files, empty file, and expiration", async () => {
  const h = harness(), file = new File(["fixture"], "chat.zip");
  for (const files of [[new File(["x"], "bad.jpg")], [file, file], [new File([], "empty.txt")]]) {
    const {hash,lifetime} = await h.share(files);
    assert.equal(hash, "#wa-share-error");
    await lifetime;
  }
  const {hash,lifetime} = await h.share([file]);
  h.expire(); await lifetime;
  assert.equal(h.take(hash.split("=")[1]).ok, false);
});
test("new share invalidates older token", async () => {
  const h = harness();
  const a = await h.share([new File(["a"], "a.txt")]);
  const b = await h.share([new File(["b"], "b.txt")]);
  await a.lifetime;
  assert.equal(h.take(a.hash.split("=")[1]).ok, false);
  assert.equal(await h.take(b.hash.split("=")[1]).file.text(), "b");
  await b.lifetime;
});
