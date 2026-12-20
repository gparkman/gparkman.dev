import { getCollection, type CollectionEntry } from "astro:content";
import { getRepository } from "./github.ts";

export interface Project {
  id: string;
  title: string;
  description: string;
  category: string;
  languages: string[];
  repo?: string;
  demo?: string;
  date?: Date;
  hasPage: boolean;
  // where the card links: its own page, then demo, then repo. undefined if none.
  href?: string;
  entry: CollectionEntry<"projects">;
}

export async function getProjects(): Promise<Project[]> {
  const entries = await getCollection("projects", ({ data }) => !data.draft);
  const projects = await Promise.all(
    entries.map(async (entry): Promise<Project & { featured: boolean }> => {
      const { data } = entry;
      const github = data.repo ? await getRepository(data.repo) : undefined;
      const demo = data.demo ?? github?.demo;
      const hasPage = /\S/.test(entry.body ?? "");
      return {
        id: entry.id,
        // the schema guarantees a title and description when there is no repo.
        title: (data.title ?? github?.title)!,
        description: data.description ?? github?.description ?? "",
        category: data.category,
        languages: data.languages ?? github?.languages ?? [],
        repo: data.repo,
        demo,
        date: data.date ?? github?.date,
        hasPage,
        href: hasPage ? `/projects/${entry.id}/` : (demo ?? data.repo),
        entry,
        featured: data.featured,
      };
    }),
  );
  return projects.sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured) ||
      (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0) ||
      a.title.localeCompare(b.title),
  );
}
