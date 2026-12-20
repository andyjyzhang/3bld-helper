import assert from "node:assert/strict";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, {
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
  assert.match(html, /SPEFFZ LETTERS/);
  assert.match(html, /MEMORIZATION CHECK/);
  assert.match(html, /Check memo/);
  assert.match(html, /href="\/guide"/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("server-renders the method guide with every stage and resource links", async () => {
  const response = await render("/guide");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /<title>Method Guide — Memo Lab<\/title>/i);
  assert.match(html, /From your first blind solve to/);
  for (const stage of ["Old Pochmann", "M2 edges", "Orozco", "3-Style", "Beyond 3-Style"]) {
    assert.match(html, new RegExp(stage));
  }
  assert.match(html, /youtube\.com\/watch\?v=A64Sy4WKiWY/);
  assert.match(html, /jperm\.net\/bld/);
  assert.match(html, /blddb\.net/);
  assert.match(html, /rel="noopener noreferrer"/);
});
