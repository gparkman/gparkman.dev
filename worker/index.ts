// serves the github profile card; every other request goes straight to the static site (see wrangler.jsonc).
import { loadReadmeStats, renderReadme } from "../src/lib/readme-svg.ts";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  GITHUB_TOKEN: string;
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void },
  ) {
    const url = new URL(request.url);
    // the query string is ignored so it can't be used to skip the cache.
    const key = new Request(url.origin + url.pathname);
    const cache = (caches as unknown as { default: Cache }).default;
    const hit = await cache.match(key);
    if (hit) return hit;

    const stats = await loadReadmeStats(env.GITHUB_TOKEN);
    const response = new Response(renderReadme(stats), {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
    ctx.waitUntil(cache.put(key, response.clone()));
    return response;
  },
};
