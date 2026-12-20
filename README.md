# gparkman.dev

Personal developer portfolio and content site.

## Stack

- Astro
- TypeScript
- MDX
- Cloudflare Workers

## Development

```bash
npm install
npm run dev
```

## Checks

```bash
npm run format
npm test
npm run build
```

## Preview

```bash
npm run preview
```

## Content

Posts:

```text
src/content/posts/
```

Projects:

```text
src/content/projects/
```

Markdown and MDX are validated through Astro Content Collections.

## Architecture

```text
src/
├── components/       reusable UI
├── content/          Markdown/MDX
├── data/             site name and contact links
├── layouts/          page layout
├── lib/              GitHub client, post and project selectors, profile card
├── pages/
└── styles/
worker/               runtime route for /readme.svg
```

Normal pages are statically generated.

Only `/readme.svg` runs per request, through the Worker in `worker/index.ts`.

## Deployment

- GitHub repository
- `main` is production
- Cloudflare deploys `main` to `gparkman.dev`

## Dependency policy

This repository uses an npm minimum release age to reduce exposure to fresh supply-chain compromises.

See `.npmrc`.

## Secrets

The profile card at `/readme.svg` reads GitHub stats with a `GITHUB_TOKEN` Worker secret:

```bash
npx wrangler secret put GITHUB_TOKEN
```

Use a fine-grained token with read-only Contents and Metadata access to all repositories.

## Indexing

Astro generates a sitemap at build time.

Drafts never generate pages or cards.

## Development workflow

See [CONTRIBUTING.md](./CONTRIBUTING.md) for branching, pull requests, CI, and deployment workflow.

### GitHub projects

Add a project in `src/content/projects/` with a `category` and a public GitHub
`repo` URL. Every build fetches the repository name, description, top three
languages, last push date and homepage. Frontmatter overrides GitHub metadata.
For private work, omit `repo` and supply `title`, `description` and `category`.

Set `GITHUB_TOKEN` in the build environment to use authenticated GitHub API
limits. A failed request fails the build rather than publishing incomplete content.

Run the GitHub client and profile card tests with:

```bash
npm test
```

### Maintaining the static site

- Posts need `title`, `description` and `publishedAt`, and appear newest first.
- Contact links live in `src/data/site.ts`.
- A project only gets a `/projects/<id>/` page if its file has body text.
- Rebuild to refresh GitHub metadata and regenerate the sitemap.
