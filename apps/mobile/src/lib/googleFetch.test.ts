import assert from "node:assert/strict";
import test from "node:test";
import { googleFetch } from "./googleFetch.ts";

test("QA-02 Places responde a tiempo", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ suggestions: [] }), { status: 200 })) as typeof fetch;
  try {
    const response = await googleFetch("https://places.googleapis.com/v1/places:autocomplete");
    assert.equal(response.ok, true);
  } finally {
    globalThis.fetch = original;
  }
});

test("QA-02 si Places no responde, corta con el mensaje de tiempo", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (() => new Promise(() => {})) as typeof fetch;
  try {
    await assert.rejects(
      () => googleFetch("https://places.googleapis.com/v1/places:autocomplete", undefined, 30),
      /tardó demasiado/,
    );
  } finally {
    globalThis.fetch = original;
  }
});
