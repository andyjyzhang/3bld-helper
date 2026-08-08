import assert from "node:assert/strict";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the blindfold memo trainer", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Memo Lab — 3×3 Blindfold Trainer<\/title>/i);
  assert.match(html, /OLD POCHMANN/);
  assert.match(html, /Hold this orientation/);
  assert.match(html, /Start memo/);
  assert.match(html, /Learn with guided trace/);
  assert.match(html, /SPACE/);
  assert.match(html, /new scramble/);
  assert.match(html, /MEMORIZATION CHECK/);
  assert.match(html, /Check memo/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});
