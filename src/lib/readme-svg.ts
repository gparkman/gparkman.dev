// the animated card shown on github.com/gparkman. the worker in worker/index.ts serves it.

export interface ReadmeStats {
  weekdays: string[];
  commits: number[];
  work: [name: string, date: string][];
  languages: [name: string, percent: number][];
}

const tz = "America/Chicago";
const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: tz });
const label = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    ...options,
  });

const query = `query($since: GitTimestamp!) { viewer { login repositories(first: 100, ownerAffiliations: [OWNER], isFork: false) { nodes {
  isPrivate isArchived nameWithOwner pushedAt
  languages(first: 100) { edges { size node { name } } }
  defaultBranchRef { target { ... on Commit { history(since: $since, first: 100) { nodes { oid author { date user { login } } } } } } }
} } } }`;

interface Repo {
  isPrivate: boolean;
  isArchived: boolean;
  nameWithOwner: string;
  pushedAt: string | null;
  languages: { edges: { size: number; node: { name: string } }[] };
  defaultBranchRef: {
    target: {
      history: {
        nodes: {
          oid: string;
          author: { date: string; user: { login: string } | null };
        }[];
      };
    };
  } | null;
}

async function github<T>(
  token: string,
  path: string,
  body?: object,
): Promise<T> {
  const response = await fetch(`https://api.github.com/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, "User-Agent": "gparkman.dev" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok)
    throw new Error(`GitHub returned ${response.status} for ${path}.`);
  return response.json() as Promise<T>;
}

// private repos count toward commits and languages, but only public repo names are shown.
// shortcut: reads the first 100 repos and 100 commits per repo, raise when either is outgrown.
export async function loadReadmeStats(
  token: string,
  now = new Date(),
): Promise<ReadmeStats> {
  const dates = [6, 5, 4, 3, 2, 1, 0].map((i) =>
    day(new Date(now.getTime() - i * 864e5)),
  );
  const since = new Date(now.getTime() - 8 * 864e5).toISOString();
  const { data } = await github<{
    data: { viewer: { login: string; repositories: { nodes: Repo[] } } };
  }>(token, "graphql", { query, variables: { since } });
  const { login, repositories } = data.viewer;
  const events = await github<
    {
      type: string;
      public: boolean;
      actor: { login: string };
      repo: { name: string };
      created_at: string;
    }[]
  >(token, `users/${login}/events/public?per_page=100`);

  const commits = new Map<string, string>();
  const recent = new Map<string, string>();
  const languages = new Map<string, number>();
  const track = (name: string, iso: string) => {
    if (iso > (recent.get(name) ?? "")) recent.set(name, iso);
  };

  for (const repo of repositories.nodes) {
    if (repo.isArchived) continue;
    for (const { size, node } of repo.languages.edges)
      languages.set(node.name, (languages.get(node.name) ?? 0) + size);
    if (!repo.isPrivate && repo.pushedAt)
      track(repo.nameWithOwner, day(new Date(repo.pushedAt)));
    for (const commit of repo.defaultBranchRef?.target.history.nodes ?? []) {
      if (commit.author.user?.login !== login) continue;
      const iso = day(new Date(commit.author.date));
      if (!dates.includes(iso)) continue;
      commits.set(commit.oid, iso);
      if (!repo.isPrivate) track(repo.nameWithOwner, iso);
    }
  }
  const kinds = [
    "IssuesEvent",
    "PullRequestEvent",
    "PullRequestReviewEvent",
    "PushEvent",
    "CreateEvent",
    "IssueCommentEvent",
  ];
  for (const e of events) {
    if (e.public && e.actor.login === login && kinds.includes(e.type))
      track(e.repo.name, day(new Date(e.created_at)));
  }

  const total = [...languages.values()].reduce((a, b) => a + b, 0) || 1;
  const sorted = [...languages].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 4);
  if (sorted.length > 4)
    top.push(["Other", sorted.slice(4).reduce((a, [, n]) => a + n, 0)]);

  return {
    weekdays: dates.map((iso) => label(iso, { weekday: "narrow" })),
    commits: dates.map(
      (iso) => [...commits.values()].filter((d) => d === iso).length,
    ),
    work: [...recent]
      .sort((a, b) => b[1].localeCompare(a[1]))
      .slice(0, 3)
      .map(([name, iso]) => [
        name.replace(`${login}/`, ""),
        label(iso, { month: "short", day: "numeric" }),
      ]),
    languages: top.map(([name, n]) => [
      name,
      Math.round((10000 * n) / total) / 100,
    ]),
  };
}

// the GP pixel mark from the site logo, 35 x 25 units.
const gp =
  "M4 0L13 0L13 1L14 1L14 2L15 2L15 3L16 3L16 4L17 4L17 5L5 5L5 20L12 20L12 15L8 15L8 10L17 10L17 21L16 21L16 22L15 22L15 23L14 23L14 24L13 24L13 25L4 25L4 24L3 24L3 23L2 23L2 22L1 22L1 21L0 21L0 4L1 4L1 3L2 3L2 2L3 2L3 1L4 1ZM22 0L31 0L31 1L32 1L32 2L33 2L33 3L34 3L34 4L35 4L35 11L34 11L34 12L33 12L33 13L32 13L32 14L31 14L31 15L23 15L23 22L22 22L22 23L21 23L21 24L20 24L20 25L18 25L18 4L19 4L19 3L20 3L20 2L21 2L21 1L22 1ZM23 5L23 10L30 10L30 5Z";
const bg = "#181a1b";
const panel = "#25292a";
const rule = "#464643";
const accent = "#c82b47";
const ink = "#e1e3e7";
const muted = "#c2baae";
const alt = "#e2d5c2";
const ridge = "#82152a";
const rim = "#bd2b44";
const mono = "ui-monospace,Menlo,Consolas,monospace";
const escape = (s: string) =>
  s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function renderReadme(stats: ReadmeStats): string {
  const W = 1000;
  const H = 563;
  const a: string[] = [];
  const out = (s: string) => a.push(s);
  const pulse = (i: number) =>
    `style="animation:fade 3s ease-in-out -${(i % 24) * 0.125}s infinite"`;
  const r = (
    x: number,
    y: number,
    w: number,
    h: number,
    f = panel,
    rad = 0,
    z = "",
  ) =>
    out(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${rad}" ${z}/>`,
    );
  const t = (
    x: number,
    y: number,
    v: string | number,
    size = 17,
    f = ink,
    weight = 400,
    anchor = "start",
    z = "",
  ) =>
    out(
      `<text x="${x}" y="${y}" font-family="${mono}" font-size="${size}" fill="${f}" font-weight="${weight}" text-anchor="${anchor}" ${z}>${v}</text>`,
    );
  const line = (x: number, y: number, X: number, Y: number) =>
    out(
      `<path d="M${x} ${y}L${X} ${Y}" fill="none" stroke="${rule}" stroke-width="1"/>`,
    );
  const logo = (x: number, y: number, k: number) =>
    out(
      // a centered stroke clipped to the shape gives the same see-through outline as the site logo.
      `<g transform="translate(${x} ${y}) scale(${k})"><clipPath id="gp"><path d="${gp}"/></clipPath><path d="${gp}" fill="none" stroke="${ink}" stroke-width="2" clip-path="url(#gp)"/></g>`,
    );
  const heading = (x: number, y: number, v: string) =>
    t(x, y, v, 15, muted, 600);

  function sunset(w: number, h: number) {
    out(
      `<svg x="0" y="0" width="${w}" height="${h}" viewBox="0 0 440 224" preserveAspectRatio="none" shape-rendering="crispEdges">`,
    );
    for (let i = 0; i < 55; i++) {
      const u = (i * 137 + 79) % 437;
      const v = (i * i * 29 + 37) % 127;
      r(u, v, i % 7 ? 2 : 4, 2, i % 5 ? muted : alt, 0, pulse(i));
      if (i % 7 === 0) r(u + 1, v - 2, 2, 6, alt, 0, pulse(i));
    }
    for (let j = -14; j < 15; j++) {
      const hw = Math.floor(Math.sqrt(211 - j * j)) * 4;
      r(
        260 - hw,
        98 + j * 4,
        hw * 2,
        j > 0 ? 3 : 4,
        j < -3 ? alt : j < 4 ? "#bd526a" : ridge,
      );
    }
    for (let i = 0; i < 110; i++) {
      const u = i * 4;
      const back =
        96 +
        Math.round(
          (Math.sin(i * 0.087) * 22 +
            Math.sin(i * 0.241) * 10 +
            Math.cos(i * 0.63) * 3) /
            4,
        ) *
          4;
      r(u, back, 4, 224 - back, ridge);
      r(u, back, 4, 4, rim);
      const mid =
        134 +
        Math.round(
          (Math.cos(i * 0.104) * 25 +
            Math.sin(i * 0.309) * 9 +
            Math.sin(i * 0.57) * 3) /
            4,
        ) *
          4;
      r(u, mid, 4, 224 - mid, rule);
      const front =
        160 +
        Math.round(
          (Math.sin(i * 0.148 + 2) * 15 - Math.cos(i * 0.057) * 22) / 4,
        ) *
          4;
      r(u, front, 4, 224 - front, panel);
      if (i % 3 === 0) {
        const size = ((i * 59) % 27) + 13;
        for (let j = 0; j < 6; j++)
          r(
            u - 1 - j * 1.6,
            front - size + (j * size) / 6,
            3 + j * 3.2,
            size / 5,
            panel,
          );
      }
    }
    for (let i = 0; i < 22; i++) {
      const u = i * 21 - 4;
      const l = 24 + ((i * 83) % 55);
      const v = 217 + Math.cos(i * 0.5) * 8;
      for (let j = 0; j < 9; j++)
        r(u - j * 1.8, v - l + (j * l) / 9, j * 3.6 + 3, l / 7, bg);
      r(u, v - 7, 3, 14, bg);
    }
    out("</svg>");
  }

  function prompt(x: number, y: number, cmd: string) {
    t(x, y, "❯", 20, alt, 700);
    const width = Math.ceil(cmd.length * 10.3) + 4;
    out(
      `<clipPath id="shell"><rect x="${x + 24}" y="${y - 24}" width="${width}" height="32" style="transform-origin:${x + 24}px 0;animation:write 14s steps(${cmd.length}) -5s infinite"/></clipPath>`,
    );
    t(x + 24, y, cmd, 17, ink, 500, "start", 'clip-path="url(#shell)"');
    r(
      x + 25 + width,
      y - 15,
      9,
      18,
      accent,
      0,
      'style="animation:cursor 1.2s steps(1) infinite"',
    );
  }

  function activity(x: number, y: number, w: number, h: number) {
    const dx = w / 7;
    const max = Math.max(...stats.commits, 1);
    stats.commits.forEach((d, i) => {
      const xx = x + dx * (i + 0.5);
      const filled = (9 * d) / max;
      for (let j = 0; j < 9; j++) {
        const top = y + h - (j * h) / 9 - h / 9;
        r(xx - dx * 0.34, top, dx * 0.68, h / 9 - 2, rule);
        if (j < filled)
          r(
            xx - dx * 0.34,
            top,
            dx * 0.68 * Math.min(1, filled - j),
            h / 9 - 2,
            accent,
            0,
            pulse(i + j),
          );
      }
      t(xx, y + h + 22, stats.weekdays[i], 15, muted, 500, "middle");
      t(xx, y - 10, d, 15, ink, 600, "middle");
    });
  }

  function recent(x: number, y: number, w: number, dy: number) {
    stats.work.forEach(([name, date], i) => {
      t(x, y + i * dy, `› ${escape(name)}`, 16, ink);
      t(x + w, y + i * dy, date, 15, muted, 400, "end");
    });
  }

  out(
    `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="grant, CS · University of Oklahoma. GitHub activity and languages." viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
  );
  out(
    "<style>@keyframes fade{0%,100%{opacity:1}50%{opacity:.6}}@keyframes cursor{50%{opacity:0}}@keyframes write{0%,100%{transform:scaleX(0)}27%,95%{transform:scaleX(1)}}@media(prefers-reduced-motion:reduce){svg *{animation:none!important}}</style>",
  );
  r(0, 0, W, H, bg);

  sunset(1000, 223);
  r(0, 222, W, 3, rule);
  prompt(32, 262, "whoami");
  logo(32, 281, 1.2);
  [
    ["degree", "CS · University of Oklahoma"],
    ["build", "backend services + full-stack apps"],
    ["learn", "AI, game dev, web dev and music software"],
    ["offline", "tennis, movies and making music"],
  ].forEach(([k, v], i) => {
    t(32, 345 + i * 31, k, 16, muted);
    t(122, 345 + i * 31, v, 16, ink);
  });
  line(548, 250, 548, 464);
  heading(576, 266, "commits · last 7 days");
  activity(574, 307, 392, 42);
  recent(578, 404, 380, 26);
  let left = 32;
  let u = 32;
  stats.languages.forEach(([name, v], i) => {
    const width = (936 * v) / 100;
    r(
      left,
      478,
      width,
      14,
      ["#ab1933", alt, ridge, muted, rim][i],
      0,
      pulse(i),
    );
    left += width;
    t(u, 520, `${escape(name)} ${v.toFixed(2)}%`, 15, ink);
    u += 936 * [0.18, 0.2, 0.19, 0.25, 0.18][i];
  });

  r(0, H - 25, W, 25, "#841328");
  t(19, H - 8, "gparkman.dev", 14, ink, 700);
  t(W - 19, H - 8, "contact@gparkman.dev", 14, ink, 500, "end");
  out("</svg>");
  return a.join("");
}
