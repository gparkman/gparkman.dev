import assert from "node:assert/strict";
import { test } from "node:test";
import { getRepository } from "../src/lib/github.ts";

function stub(repo: object | number, languages: object = {}) {
  globalThis.fetch = (async (url: string) => {
    if (typeof repo === "number") return new Response("{}", { status: repo });
    const body = String(url).endsWith("/languages") ? languages : repo;
    return Response.json(body);
  }) as typeof fetch;
}

const base = {
  name: "demo",
  description: "a demo",
  homepage: "https://demo.example.com",
  pushed_at: "2026-01-02T00:00:00Z",
  private: false,
};

test("public repo", async () => {
  stub(base, { Go: 5, TypeScript: 90, CSS: 20, HTML: 10 });
  const repo = await getRepository("https://github.com/o/public");
  assert.equal(repo.title, "demo");
  assert.equal(repo.description, "a demo");
  assert.equal(repo.demo, "https://demo.example.com/");
  assert.equal(repo.date.toISOString(), "2026-01-02T00:00:00.000Z");
  assert.deepEqual(repo.languages, ["TypeScript", "CSS", "HTML"]);
});

test("private repo throws", async () => {
  stub({ ...base, private: true });
  await assert.rejects(
    getRepository("https://github.com/o/private"),
    /must be public/,
  );
});

test("missing private flag counts as private", async () => {
  stub({ ...base, private: undefined });
  await assert.rejects(
    getRepository("https://github.com/o/unknown"),
    /must be public/,
  );
});

test("404 names the repo", async () => {
  stub(404);
  await assert.rejects(
    getRepository("https://github.com/o/gone"),
    /not found: https:\/\/github.com\/o\/gone/,
  );
});

test("other errors include the status", async () => {
  stub(500);
  await assert.rejects(getRepository("https://github.com/o/broken"), /500/);
});

test("empty and invalid homepages are dropped", async () => {
  for (const [i, homepage] of [
    "",
    null,
    "not a url",
    "ftp://x.com",
  ].entries()) {
    stub({ ...base, homepage });
    const repo = await getRepository(`https://github.com/o/home${i}`);
    assert.equal(repo.demo, undefined);
  }
});

test("results are cached per URL", async () => {
  stub(base);
  const url = "https://github.com/o/cached";
  assert.equal(getRepository(url), getRepository(url));
});
