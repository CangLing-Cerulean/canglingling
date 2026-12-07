import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

test("serves the continuous-scroll app unchanged without stale paging injection", async () => {
  const script = 'console.log("continuous-scroll");';
  const response = await worker.fetch(new Request("https://example.com/app.js?v=20261207"), {
    ASSETS: { fetch: async () => new Response(script, {headers: {"content-type": "text/javascript", "cache-control": "public, max-age=3600"}}) },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.ok(response.headers.has("content-security-policy"));
  assert.equal(await response.text(), script);
});
