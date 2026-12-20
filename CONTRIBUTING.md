# Contributing

This repository uses a feature-branch workflow.

`main` is the production branch and should remain deployable at all times.

## Branching

Do not develop features directly on `main`.

Start from an up-to-date `main` branch:

```bash
git checkout main
git pull
```

Then create a branch for the change:

```bash
git switch -c feature/project-filters
```

Use branch prefixes such as:

```text
feature/   new functionality
fix/       bug fixes
chore/     maintenance and tooling
refactor/  internal code changes
docs/      documentation
```

Examples:

```text
feature/project-filters
fix/mobile-navigation
chore/update-dependencies
refactor/github-client
docs/update-readme
```

## Development

Run the local development server with:

```bash
npm run dev
```

Before pushing a branch, run:

```bash
npm run format
npm test
npm run build
```

You can verify formatting without modifying files with:

```bash
npm run format:check
```

## Commits

Use concise commit messages that describe the change.

Examples:

```text
add project filters
fix navigation overflow on small screens
update project dependencies
document deployment workflow
```

Keep commits focused when practical.

## Pull Requests

Push the branch:

```bash
git push -u origin feature/project-filters
```

Then open a pull request into `main`.

Each pull request should:

- pass CI
- build successfully
- avoid unrelated changes
- be merged only when ready for production

## Production

Merging into `main` triggers the production deployment.

Production is available at:

```text
https://gparkman.dev
```

Avoid:

- committing unfinished work directly to `main`
- force-pushing `main`
- bypassing CI without a clear reason
- committing secrets or local environment files

## Dependency Policy

This repository uses an npm minimum release age to reduce exposure to fresh supply-chain compromises.

The policy is defined in `.npmrc`.

Do not disable or bypass the release-age policy casually.

If a newly released dependency is required for a verified security fix, review the advisory and dependency chain before making a temporary exception.

After dependency changes, run:

```bash
npm audit
```

## Secrets

Never commit real secrets.

Cloudflare production secrets, such as the profile card's `GITHUB_TOKEN`, should be configured through Cloudflare rather than committed to the repository.

Build-time GitHub access uses `GITHUB_TOKEN` in the build environment.
