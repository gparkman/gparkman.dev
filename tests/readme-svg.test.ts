import assert from "node:assert/strict";
import { test } from "node:test";
import { loadReadmeStats, renderReadme } from "../src/lib/readme-svg.ts";

const now = new Date("2026-12-20T18:00:00Z");
const commit = (oid: string, date: string) => ({
  oid,
  author: { date, user: { login: "gparkman" } },
});
const repo = (
  name: string,
  isPrivate: boolean,
  commits: object[],
  languages: [string, number][],
) => ({
  isPrivate,
  isArchived: false,
  nameWithOwner: `gparkman/${name}`,
  pushedAt: "2026-12-18T18:00:00Z",
  languages: {
    edges: languages.map(([n, size]) => ({ size, node: { name: n } })),
  },
  defaultBranchRef: { target: { history: { nodes: commits } } },
});

globalThis.fetch = (async (url: string) => {
  if (String(url).endsWith("graphql")) {
    return Response.json({
      data: {
        viewer: {
          login: "gparkman",
          repositories: {
            nodes: [
              repo(
                "secret-game",
                true,
                [
                  commit("a", "2026-12-20T15:00:00Z"),
                  commit("b", "2026-12-19T15:00:00Z"),
                ],
                [["C#", 300]],
              ),
              repo(
                "gparkman.dev",
                false,
                [commit("c", "2026-12-20T16:00:00Z")],
                [["Astro", 100]],
              ),
            ],
          },
        },
      },
    });
  }
  return Response.json([]);
}) as typeof fetch;

test("private repos count toward commits and languages without showing their names", async () => {
  const stats = await loadReadmeStats("token", now);
  assert.deepEqual(stats.commits, [0, 0, 0, 0, 0, 1, 2]);
  assert.deepEqual(stats.work, [["gparkman.dev", "Dec 20"]]);
  assert.deepEqual(stats.languages, [
    ["C#", 75],
    ["Astro", 25],
  ]);
  const svg = renderReadme(stats);
  assert.ok(!svg.includes("secret-game"));
  assert.ok(svg.includes("75.00%"));
});
