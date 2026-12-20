export interface Repository {
  title: string;
  description?: string;
  date: Date;
  demo?: string;
  languages: string[];
}

const cache = new Map<string, Promise<Repository>>();

export function getRepository(repoUrl: string): Promise<Repository> {
  let repository = cache.get(repoUrl);
  if (!repository) {
    repository = fetchRepository(repoUrl);
    cache.set(repoUrl, repository);
  }
  return repository;
}

async function request<T>(path: string, repoUrl: string): Promise<T> {
  const headers: Record<string, string> = { "User-Agent": "gparkman.dev" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const response = await fetch(`https://api.github.com/repos/${path}`, {
    headers,
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 404) {
    throw new Error(
      `GitHub repo not found: ${repoUrl}. check the repo URL in the project file; the repo must be public.`,
    );
  }
  if (!response.ok) {
    throw new Error(`GitHub returned ${response.status} for ${repoUrl}.`);
  }
  return response.json() as Promise<T>;
}

async function fetchRepository(repoUrl: string): Promise<Repository> {
  const path = new URL(repoUrl).pathname.slice(1);
  const repo = await request<{
    name: string;
    description: string | null;
    homepage: string | null;
    pushed_at: string;
    private?: boolean;
  }>(path, repoUrl);

  if (repo.private !== false) {
    throw new Error(
      `${repoUrl} is not public. the repo must be public, or the project needs a title and description instead of a repo link, so private details are never published.`,
    );
  }

  const bytes = await request<Record<string, number>>(
    `${path}/languages`,
    repoUrl,
  );

  return {
    title: repo.name,
    description: repo.description || undefined,
    date: new Date(repo.pushed_at),
    demo: validUrl(repo.homepage),
    languages: Object.entries(bytes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => name),
  };
}

function validUrl(value: string | null): string | undefined {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
